import json
css=open('/tmp/gd-all2.css').read().strip().replace('\n','')+open('/tmp/gd-inline.css').read().strip().replace('\n','')
css='@media screen{'+css+'}'
p='/home/user/yqi/stg/app/01-core.js'; s=open(p).read()
anchor='// ---------- readable text in both themes: a last check on every screen.'
assert s.count(anchor)==1
blk=('// ---------- dark theme twins: own dark colours for parts that only had light ones (made by tools/gen_dark.py + tools/gen_inline_dark.py from each light rule: light boxes become dark surfaces, dark text becomes light text of the same hue; every colour rule gets a twin one class stronger so buttons keep their own variants; screen only, print stays light) ----------\n'
 '(function(){ try{ if(document.getElementById("yqDk2")) return; var st = document.createElement("style"); st.id = "yqDk2"; st.textContent = '+json.dumps(css)+'; (document.head || document.documentElement).appendChild(st); }catch(e){} })();\n')
s=s.replace(anchor, blk+anchor); open(p,'w').write(s)
