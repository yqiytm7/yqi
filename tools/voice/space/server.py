# POST /convert  (body: an audio file: wav / mp3 / ogg)  ->  the same speech in the trained voice (wav)
import glob, inspect, os, subprocess, sys, tempfile, threading, time, uuid
from fastapi import FastAPI, Request, Response, HTTPException
APPLIO = "/app/Applio"; os.chdir(APPLIO); sys.path.insert(0, APPLIO)
PTH = (glob.glob("/app/model/*.pth") or [""])[0]; IDX = (glob.glob("/app/model/*.index") or [""])[0]
app = FastAPI(); LOCK = threading.Lock(); FN = None
try:
    import core
    FN = getattr(core, "run_infer_script", None)
except Exception as e:
    print("import core failed, using the command line:", e, flush=True)
VALS = dict(pitch=0, f0_up_key=0, index_rate=0.7, volume_envelope=0.8, rms_mix_rate=0.8, protect=0.5, hop_length=128, f0_method="rmvpe", f0method="rmvpe",
            split_audio=False, f0_autotune=False, f0_autotune_strength=1.0, clean_audio=False, clean_strength=0.5, export_format="WAV", embedder_model="contentvec",
            embedder_model_custom=None, formant_shifting=False, formant_qfrency=1.0, formant_timbre=1.0, post_process=False, sid=0, filter_radius=3, upscale_audio=False)
def via_import(inp, out):
    ps = inspect.signature(FN).parameters; kw = {}
    for n, p in ps.items():
        if n in ("input_path",): kw[n] = inp
        elif n in ("output_path",): kw[n] = out
        elif n in ("pth_path", "pth_file", "model_path"): kw[n] = PTH
        elif n in ("index_path", "index_file"): kw[n] = IDX
        elif n in VALS: kw[n] = VALS[n]
        elif p.default is not inspect.Parameter.empty: kw[n] = p.default
        else: kw[n] = False
    FN(**kw)
def via_cli(inp, out):
    subprocess.run([sys.executable, "core.py", "infer", "--pitch", "0", "--volume-envelope", "0.8", "--index-rate", "0.7", "--protect", "0.5", "--f0-method", "rmvpe",
                    "--input-path", inp, "--output-path", out, "--pth-path", PTH, "--index-path", IDX, "--export-format", "WAV", "--embedder-model", "contentvec"], check=True)
@app.get("/")
def home(): return {"ok": True, "model": os.path.basename(PTH), "index": os.path.basename(IDX)}
@app.post("/convert")
async def convert(req: Request):
    data = await req.body()
    if not data or len(data) > 8_000_000: raise HTTPException(400, "send an audio file up to 8 MB")
    d = tempfile.mkdtemp(); inp = os.path.join(d, "in.wav"); out = os.path.join(d, "out.wav")
    open(inp, "wb").write(data); t0 = time.time()
    with LOCK:
        try:
            if FN: via_import(inp, out)
            else: raise RuntimeError("no import")
        except Exception as e:
            print("import path failed:", e, flush=True); via_cli(inp, out)
    outs = [out] + glob.glob(os.path.join(d, "out*.wav"))
    f = next((x for x in outs if os.path.exists(x) and os.path.getsize(x) > 1000), None)
    if not f: raise HTTPException(500, "conversion failed")
    return Response(open(f, "rb").read(), media_type="audio/wav", headers={"x-seconds": f"{time.time() - t0:.1f}"})
