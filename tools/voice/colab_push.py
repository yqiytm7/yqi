# Run after colab_train.py. Keeps the trained voice and one short reference clip in a PRIVATE model repo on Hugging Face
# (free). Nothing is made public. The YQI voice server reads the reference clip from there.
import os, glob
from huggingface_hub import HfApi
tok = None
try:
    from google.colab import userdata
    tok = userdata.get('HF_TOKEN')
except Exception as e:
    print('Colab secret HF_TOKEN not found:', e)
api = HfApi(token=tok); me = api.whoami()["name"]; rid = me + "/altron-voice-model"
api.create_repo(rid, repo_type="model", private=True, exist_ok=True)
for f in os.listdir("/content/out"): api.upload_file(path_or_fileobj=os.path.join("/content/out", f), path_in_repo="rvc/" + f, repo_id=rid)
ref = (glob.glob("/content/dataset/v_20261110-WA0090.wav") + glob.glob("/content/dataset/*.wav"))[0]
api.upload_file(path_or_fileobj=ref, path_in_repo="ref.wav", repo_id=rid)
print("PRIVATE REPO:", "https://huggingface.co/" + rid, "| files:", [x for x in api.list_repo_files(rid)])
