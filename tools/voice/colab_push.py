# Run after colab_train.py and after signing in to Hugging Face in this notebook (notebook_login).
# Makes a PRIVATE Space "<you>/altron-voice" with the server and the trained model. Nothing is made public.
import os, shutil, urllib.request
from huggingface_hub import HfApi
tok = None
try:
    from google.colab import userdata
    tok = userdata.get('HF_TOKEN')
except Exception as e:
    print('Colab secret HF_TOKEN not found, using notebook login:', e)
api = HfApi(token=tok); me = api.whoami()["name"]; rid = me + "/altron-voice"
d = "/content/space"; os.makedirs(d + "/model", exist_ok=True)
base = "https://raw.githubusercontent.com/yqiytm7/yqi/main/tools/voice/space/"
for f in ("Dockerfile", "server.py", "README.md"): urllib.request.urlretrieve(base + f, os.path.join(d, f))
for f in os.listdir("/content/out"): shutil.copy(os.path.join("/content/out", f), os.path.join(d, "model", f))
api.create_repo(rid, repo_type="space", space_sdk="docker", private=True, exist_ok=True)
api.upload_folder(folder_path=d, repo_id=rid, repo_type="space", commit_message="Altron voice server + model")
print("SPACE:", "https://huggingface.co/spaces/" + rid, "| API:", "https://" + rid.replace("/", "-").replace("_", "-").lower() + ".hf.space")
