# YQI · Altron voice: train an RVC voice model with Applio on Google Colab (T4 GPU).
# The voice files are uploaded by hand to /content (v_*.wav); nothing private is kept in this repo.
import glob, os, shutil, subprocess, sys
NAME = os.environ.get("VNAME", "altron_voice"); EPOCHS = os.environ.get("VEPOCHS", "300")
PY = "/content/Applio/.venv/bin/python"; os.chdir("/content/Applio")
ds = "/content/dataset"; os.makedirs(ds, exist_ok=True)
for f in glob.glob("/content/v_*.wav"): shutil.move(f, os.path.join(ds, os.path.basename(f)))
print("dataset files:", len(os.listdir(ds)), flush=True)
cores = str(os.cpu_count() or 2)
def run(*a):
    print("\n>>>", " ".join(a), flush=True); r = subprocess.run([PY, "core.py", *a])
    if r.returncode: sys.exit("step failed: " + a[0])
run("preprocess", "--model-name", NAME, "--dataset-path", ds, "--sample-rate", "40000", "--cpu-cores", cores, "--cut-preprocess", "Automatic", "--chunk-len", "3.0", "--overlap-len", "0.3", "--normalization-mode", "none")
run("extract", "--model-name", NAME, "--f0-method", "rmvpe", "--sample-rate", "40000", "--cpu-cores", cores, "--gpu", "0", "--embedder-model", "contentvec", "--include-mutes", "2")
run("train", "--model-name", NAME, "--save-every-epoch", "50", "--total-epoch", EPOCHS, "--sample-rate", "40000", "--batch-size", "8", "--gpu", "0", "--vocoder", "HiFi-GAN", "--save-only-latest", "--pretrained")
run("index", "--model-name", NAME, "--index-algorithm", "Auto")
out = "/content/out"; os.makedirs(out, exist_ok=True)
logs = os.path.join("/content/Applio/logs", NAME)
pth = sorted(glob.glob(os.path.join(logs, NAME + "*.pth")) + glob.glob(os.path.join("/content/Applio/logs", NAME + "*.pth")), key=os.path.getmtime)
idx = glob.glob(os.path.join(logs, "*.index"))
idx = [i for i in idx if "added" in os.path.basename(i)] or idx
if pth: shutil.copy(pth[-1], os.path.join(out, NAME + ".pth"))
if idx: shutil.copy(idx[0], os.path.join(out, NAME + ".index"))
print("\nDONE ->", os.listdir(out), flush=True)
