import re,sys,glob
sys.path.insert(0,'/tmp/tools')
import gen_dark as G
files=sys.argv[1:]
cols=set()
for f in files:
    s=open(f,encoding='utf-8').read()
    for m in re.finditer(r'style=\\?["\']([^"\']*)',s):
        st=m.group(1)
        for c in re.finditer(r'(?:^|;)\s*color:\s*(#[0-9A-Fa-f]{3,6})\b',st): cols.add(c.group(1))
out=[]
for c in sorted(cols):
    p=G.parse(c); n=G.text(p) if p else None
    if not n: continue
    v=c
    sels=[f'[style^="color:{v}" i]',f'[style*=";color:{v}" i]',f'[style*="; color:{v}" i]']
    sels=[s+':not([style*="background" i]):not(.rep *,.wpR *,.cpR *,.rpR *,.vwc *,[style*="background:#fff" i] *,[style*="background: #fff" i] *,[style*="background:white" i] *)' for s in sels]
    out.append(','.join('.yqdk '+s for s in sels)+'{color:'+G.fmt(n)+'!important}')
print('\n'.join(out)); print(len(out),file=sys.stderr)
