"""下载到本地。运行时不访问模型站点。"""
import pathlib
import urllib.request

target = pathlib.Path(".visit-env/models/tiny")
target.mkdir(parents=True, exist_ok=True)
for filename in ("model.bin", "config.json", "tokenizer.json", "vocabulary.txt"):
    temp = target / (filename + ".part")
    urllib.request.urlretrieve("https://huggingface.co/Systran/faster-whisper-tiny/resolve/main/" + filename, temp)
    temp.replace(target / filename)
