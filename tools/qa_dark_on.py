import re,sys
sys.path.insert(0,'/tmp/tools'); import gen_dark as G
s=open('/tmp/qa-css.txt').read()
dv={}
for m in re.finditer(r'--([\w-]+):light-dark\(([^,]+),([^)]+)\)',s):
    c=G.parse(m.group(3).strip())
    if c: dv[m.group(1)]=G.lum(c)
out=[];seen=set()
for m in re.finditer(r'([^{}"\'+;]+)\{([^{}]*)\}',s):
    sel=m.group(1).strip(); body=m.group(2)
    if not sel.startswith('.yqa') or 'data-theme' in sel or '@' in sel: continue
    b=re.search(r'background(?:-color)?:\s*var\(--([\w-]+)\)',body)
    c=re.search(r'(?:^|;)\s*color:\s*(#fff\b|#ffffff\b|white)(!important)?',body)
    if not b or not c: continue
    v=b.group(1)
    if dv.get(v,0)<0.3: continue
    sels=','.join(x.strip().replace('.yqa','.yqa[data-theme=dark]',1)+':not(.rep *)' for x in sel.split(',') if x.strip().startswith('.yqa'))
    k=sels+'{color:#08160c'+('!important' if c.group(2) else '')+'}'
    if k not in seen: seen.add(k); out.append(k)
print('\n'.join(out)); print(len(out),file=sys.stderr)
