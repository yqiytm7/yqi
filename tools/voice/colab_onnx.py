# Colab (CPU is enough): turn the trained RVC voice into browser (ONNX) files and test them.
# Reads HF_TOKEN from Colab secrets. Voice files stay in the private Hugging Face repo, never in GitHub.
import os, sys, subprocess, time, json
subprocess.run("pip -q install onnx onnxruntime gTTS librosa soundfile huggingface_hub", shell=True)
from google.colab import userdata
from huggingface_hub import hf_hub_download, HfApi
import numpy as np, torch, librosa, soundfile as sf, onnxruntime as ort

TOK = userdata.get("HF_TOKEN"); REPO = "hamza122005/altron-voice-model"; OUT = "/content/onnx"; os.makedirs(OUT, exist_ok=True)
pth = hf_hub_download(REPO, "rvc/altron_voice.pth", token=TOK)
ref = hf_hub_download(REPO, "ref.wav", token=TOK)
if not os.path.exists("/content/applio/rvc"):
    subprocess.run("rm -rf /content/applio; git clone -q --depth 1 https://github.com/IAHispano/Applio /content/applio", shell=True)
sys.path.insert(0, "/content/applio"); os.chdir("/content/applio")
import inspect
from rvc.lib.algorithm.synthesizers import Synthesizer

def oexport(model, args, path, **kw):
    try: torch.onnx.export(model, args, path, dynamo=False, **kw)
    except TypeError: torch.onnx.export(model, args, path, **kw)

# 1) RVC voice model
cpt = torch.load(pth, map_location="cpu", weights_only=False)
print("model:", cpt.get("version"), cpt.get("sr"), "f0", cpt.get("f0"), "vocoder", cpt.get("vocoder"), "cfg", len(cpt["config"]))
cfg = list(cpt["config"]); cfg[-3] = cpt["weight"]["emb_g.weight"].shape[0]
SR = cfg[-1] if isinstance(cfg[-1], int) else {"32k": 32000, "40k": 40000, "48k": 48000}[cfg[-1]]
sig = inspect.signature(Synthesizer.__init__).parameters; kw = {}
if "use_f0" in sig: kw["use_f0"] = True
if "text_enc_hidden_dim" in sig: kw["text_enc_hidden_dim"] = 768
if "vocoder" in sig: kw["vocoder"] = cpt.get("vocoder", "HiFi-GAN")
print("synth args:", list(sig)[:30])
base = Synthesizer(*cfg, **kw)
miss = base.load_state_dict(cpt["weight"], strict=False)
bad = [k for k in miss.missing_keys if not k.startswith("enc_q")]
print("missing:", bad[:8], len(bad), "unexpected:", miss.unexpected_keys[:8], len(miss.unexpected_keys))
try: base.dec.remove_weight_norm()
except Exception as e: print("keep weight norm:", e)
class Net(torch.nn.Module):
    def __init__(s, n): super().__init__(); s.n = n
    def forward(s, phone, phone_lengths, pitch, pitchf, ds, rnd):
        g = s.n.emb_g(ds).unsqueeze(-1)
        m_p, logs_p, x_mask = s.n.enc_p(phone, pitch, phone_lengths)
        z_p = (m_p + torch.exp(logs_p) * rnd) * x_mask
        z = s.n.flow(z_p, x_mask, g=g, reverse=True)
        return s.n.dec(z * x_mask, pitchf, g=g)
base.eval(); net = Net(base)
net.eval()
n = 200
oexport(net, (torch.rand(1, n, 768), torch.tensor([n]).long(), torch.randint(5, 255, (1, n)), torch.rand(1, n) * 200 + 80, torch.LongTensor([0]), torch.rand(1, 192, n)),
        OUT + "/rvc.onnx", input_names=["phone", "phone_lengths", "pitch", "pitchf", "ds", "rnd"], output_names=["audio"],
        dynamic_axes={"phone": [1], "pitch": [1], "pitchf": [1], "rnd": [2]}, do_constant_folding=False, opset_version=17)

# 2) Content encoder (ContentVec, layer 12)
from transformers import HubertModel
hb = HubertModel.from_pretrained("lengyue233/content-vec-best").eval()
class HB(torch.nn.Module):
    def __init__(s, m): super().__init__(); s.m = m
    def forward(s, x): return s.m(x).last_hidden_state
oexport(HB(hb), (torch.randn(1, 16000),), OUT + "/hubert.onnx", input_names=["source"], output_names=["feats"],
        dynamic_axes={"source": {1: "T"}, "feats": {1: "F"}}, opset_version=17)
from onnxruntime.quantization import quantize_dynamic, QuantType
quantize_dynamic(OUT + "/hubert.onnx", OUT + "/hubert_q8.onnx", weight_type=QuantType.QUInt8)
for f in sorted(os.listdir(OUT)): print(f, round(os.path.getsize(OUT + "/" + f) / 1e6, 1), "MB")

# 3) Test: a different (Google) voice -> boss voice
from gtts import gTTS
gTTS("السلام علیکم، میں الٹرون ہوں۔ آج کی ویسٹیج رپورٹ تیار ہے، کٹنگ میں تھوڑا مسئلہ ہے۔", lang="ur").save("/content/src.mp3")
def med_f0(a):
    f, v, _ = librosa.pyin(a, fmin=50, fmax=1100, sr=16000, frame_length=1024, hop_length=160)
    return f, float(np.nanmedian(f[v])) if np.any(v) else 150.0
src, _ = librosa.load("/content/src.mp3", sr=16000)
boss, _ = librosa.load(ref, sr=16000)
f0, src_med = med_f0(src); _, boss_med = med_f0(boss)
shift = 12 * np.log2(boss_med / src_med); print("src f0", round(src_med), "boss f0", round(boss_med), "shift", round(shift, 1))
sh = ort.InferenceSession(OUT + "/hubert.onnx"); sq = ort.InferenceSession(OUT + "/hubert_q8.onnx"); sr_ = ort.InferenceSession(OUT + "/rvc.onnx")
def convert(hs, a, f0):
    t = time.time()
    feats = hs.run(None, {"source": a[None].astype(np.float32)})[0]
    feats = np.repeat(feats, 2, axis=1)
    p = min(feats.shape[1], len(a) // 160); feats = feats[:, :p]
    f = np.nan_to_num(f0[:p]) * 2 ** (shift / 12)
    mel = 1127 * np.log(1 + f / 700); lo, hi = 1127 * np.log(1 + 50 / 700), 1127 * np.log(1 + 1100 / 700)
    mel[mel > 0] = (mel[mel > 0] - lo) * 254 / (hi - lo) + 1; mel = np.clip(mel, 1, 255)
    out = sr_.run(None, {"phone": feats.astype(np.float32), "phone_lengths": np.array([p], np.int64), "pitch": np.rint(mel).astype(np.int64)[None],
                         "pitchf": f.astype(np.float32)[None], "ds": np.array([0], np.int64), "rnd": (np.random.randn(1, 192, p) * 0.66666).astype(np.float32)})[0]
    print("time", round(time.time() - t, 2), "s for", round(len(a) / 16000, 1), "s audio"); return out.squeeze()
o1 = convert(sh, src, f0); o2 = convert(sq, src, f0)
sf.write("/content/boss_fp32.wav", o1, SR); sf.write("/content/boss_q8.wav", o2, SR)
json.dump({"sr": SR, "boss_f0": boss_med}, open(OUT + "/meta.json", "w")); print("meta", SR, boss_med)
from IPython.display import Audio, display
print("1) Google voice (original):"); display(Audio("/content/src.mp3"))
print("2) Boss voice (full):"); display(Audio("/content/boss_fp32.wav"))
print("3) Boss voice (small/fast):"); display(Audio("/content/boss_q8.wav"))
api = HfApi(token=TOK)
for f in ["rvc.onnx", "hubert_q8.onnx", "meta.json"]:
    api.upload_file(path_or_fileobj=OUT + "/" + f, path_in_repo="onnx/" + f, repo_id=REPO)
print("DONE uploaded")
