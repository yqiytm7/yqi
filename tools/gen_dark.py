# Builds dark-theme twins for light-only colour rules. Output: CSS text.
import re,sys,colorsys,json
def hx(c):
    c=c.lstrip('#')
    if len(c) in (3,4): c=''.join(x*2 for x in c)
    r,g,b=int(c[0:2],16),int(c[2:4],16),int(c[4:6],16); a=int(c[6:8],16)/255 if len(c)==8 else 1
    return [r,g,b,a]
def parse(t):
    t=t.strip()
    if t.startswith('#'): return hx(t)
    m=re.match(r'rgba?\(([^)]*)\)',t)
    if m:
        p=[float(x) for x in re.split(r'[ ,/]+',m.group(1).strip()) if x]
        return p[:3]+[p[3] if len(p)>3 else 1]
    if t=='white': return [255,255,255,1]
    if t=='black': return [0,0,0,1]
    return None
def lin(v): v/=255; return v/12.92 if v<=0.03928 else ((v+0.055)/1.055)**2.4
def lum(c): return 0.2126*lin(c[0])+0.7152*lin(c[1])+0.0722*lin(c[2])
def ratio(a,b):
    x,y=lum(a),lum(b); return (max(x,y)+.05)/(min(x,y)+.05)
def fmt(c):
    r,g,b=[max(0,min(255,round(v))) for v in c[:3]]
    if c[3]>=0.999: return '#%02x%02x%02x'%(r,g,b)
    return 'rgba(%d,%d,%d,%s)'%(r,g,b,('%.2f'%c[3]).rstrip('0').rstrip('.'))
def hls(c): return colorsys.rgb_to_hls(c[0]/255,c[1]/255,c[2]/255)
def mk(h,l,s,a=1): r,g,b=colorsys.hls_to_rgb(h,l,s); return [r*255,g*255,b*255,a]
CARD=[23,37,21]
GRAD=[False]
CHG=[False]
IDENT=[True]
def text(c):
    if c[3]<0.3: return None
    L=lum(c)
    if L>=0.42: return None
    h,l,s=hls(c)
    if l<0.22: s2=min(s,0.22); l2=0.87
    elif s>0.3: s2=min(s,0.7); l2=max(l,0.66)
    else: s2=min(s,0.2); l2=max(l,0.76)
    n=mk(h,l2,s2,c[3])
    while ratio(n,CARD)<4.8 and l2<0.95: l2+=0.03; n=mk(h,l2,s2,c[3])
    return n
def bg(c):
    if c[3]<0.999:
        if max(c[:3])<60 and c[3]<=0.35: return [255,255,255,min(0.12,c[3]*1.3+0.02)]   # light shadow tint on light -> white tint
        if min(c[:3])>200 and c[3]>=0.6: return CARD[:3]+[c[3]]
        return None
    L=lum(c); h,l,s=hls(c)
    if L>(0.85 if GRAD[0] else 0.75):
        if s<0.12 or L>0.95: return CARD+[1]
        return mk(h,0.15,min(s,0.45))
    if L>0.45 and s<0.25 and not GRAD[0]: return mk(h,0.26,min(s,0.4))
    return None
def border(c):
    if c[3]<0.999:
        if max(c[:3])<60: return [255,255,255,min(0.16,c[3]*1.5+0.04)]
        return None
    if lum(c)>0.55: h,l,s=hls(c); return mk(h,0.27,min(s,0.3))
    return None
COL=re.compile(r'#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|\bwhite\b|\bblack\b')
def conv(prop,val):
    if 'var(' in val or 'color-mix' in val or 'url(' in val or 'light-dark' in val: return None
    p=prop.strip().lower()
    if p in ('color','fill','stroke','-webkit-text-fill-color','caret-color'): f=text
    elif p in ('background','background-color','background-image'): f=bg
    elif p.startswith('border') or p in ('outline','outline-color'): f=border
    else: return None
    ch=[False]; GRAD[0]='gradient' in val
    def rep(m):
        c=parse(m.group(0));
        if not c: return m.group(0)
        n=f(c)
        if n is None: return m.group(0)
        ch[0]=True; return fmt(n)
    out=COL.sub(rep,val)
    return out if ch[0] else None
SKIP_SEL=re.compile(r'\.lt\b|:not\(\.dk\)|\.dk\b|yqdk|data-theme|::?(selection|-webkit-scrollbar)|@|\.wpR|\.cpR\b|\.rpR\b|\.rep\b|\.qr|print|\.clw|\.yqsnap|#ycCall|\.ycHd|\.hero|\.mgh|\.ib\b|\.vwh|\.vwc|logo|\.ll\b|bslg|\bimg\b|\.l2y|\.l3y|\.clg|data-bs|\.pslide|\$|canvas|video|\.qr')
def run(src,scopes,unscoped_prefix='.yqdk '):
    out=[]; seen=set()
    # skip @media print / keyframes blocks roughly
    s=re.sub(r'@media\s*print\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}','',src)
    s=re.sub(r'@(?:-webkit-)?keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}','',s)
    dark=set()
    for m in re.finditer(r'([^{}"\'+;]+)\{([^{}]*)\}',s):
        for one in m.group(1).split(','):
            one=one.strip()
            for pre,dk in scopes:
                if dk in one: dark.add(one.replace(dk,pre))
            for up_ in ('.yqdk ','html.yqdk '):
                if one.startswith(up_): dark.add(one[len(up_):])
    for m in re.finditer(r'([^{}"\'+;]+)\{([^{}]*)\}',s):
        sel=m.group(1).strip(); body=m.group(2)
        if not re.search(r'[.#]',sel): continue
        if not sel or sel.startswith('@') or '%' in sel or SKIP_SEL.search(sel) or len(sel)>400: continue
        if re.search(r'[^\w\s#.\-:>~\[\]=()"*,+^$|]',sel.replace("'",'')) or 'function' in sel or re.search(r'(?<![:\w-])\(',sel) or re.search(r'\b(not|has|is|where|nth-child|nth-of-type)\((?![^)]*\))',sel): continue
        if re.search(r'#yqFront|#yqWst|#yqIntro|#yqPin|\.yf-|#yqCD \.(ch|cp|cu|cb|tb|hk|hg|hb|hgr|gb|dl|hrc|hring|cn|clw|ct|chp|hks4|hkt|hks|spk)\b|#yqCD\.dk',sel): continue
        decls=[]; CHG[0]=False
        if 'background-clip' in body or 'text-fill-color' in body: continue
        keepbg=False
        for d in body.split(';'):
            if ':' not in d: continue
            k,v=d.split(':',1); k=k.strip().lower()
            if k in ('background','background-color','background-image') and COL.search(v) and 'var(' not in v and conv(k,v.replace('!important','')) is None:
                cs=[parse(x) for x in COL.findall(v)]; cs=[c for c in cs if c]
                if any(c[3]>0.5 for c in cs): keepbg=True
        for d in body.split(';'):
            if ':' not in d: continue
            k,v=d.split(':',1); imp='!important' in v; v=v.replace('!important','')
            kk=k.strip().lower()
            if kk not in ('color','fill','stroke','background','background-color','background-image','border','border-color','border-top','border-bottom','border-left','border-right','border-top-color','border-bottom-color','border-left-color','border-right-color','outline','outline-color','-webkit-text-fill-color'): continue
            n=None if (keepbg and kk in ('color','fill','stroke')) else conv(k,v)
            if n: decls.append(k.strip()+':'+n.strip()+('!important' if imp else '')); CHG[0]=True
            elif any(x in v for x in ('url(','"',"'",'+','\\')): continue
            elif COL.search(v) or 'var(' in v or 'light-dark' in v or 'transparent' in v or 'none' in v.strip(): decls.append(k.strip()+':'+v.strip()+('!important' if imp else ''))
        if not decls: continue
        if not CHG[0] and not IDENT[0]: continue
        if CHG[0] and any(d.split(':',1)[0].strip().lower() in ('background','background-color') and '#172515' in d or re.search(r'background[^:]*:[^;]*#[0-3][0-9a-f][0-3]',d) for d in decls) and not any(d.split(':',1)[0].strip().lower()=='color' for d in decls):
            if any(re.search(r'(^|[\s>+~])(input|select|textarea|button|option)\b[^\s>+~]*$',x.strip()) for x in sel.split(',')): decls.append('color:#e2eadf')
        sels=[]
        for one in sel.split(','):
            one=one.strip()
            if one in dark: continue
            done=False
            for pre,dk in scopes:
                if re.search(re.escape(pre)+r'(?![\w-])',one):
                    sels.append(re.sub(re.escape(pre)+r'(?![\w-])',dk,one,count=1)); done=True; break
            if not done:
                if re.match(r'^(html|body|:root)\b',one): sels.append(re.sub(r'^(html|body|:root)\b',lambda q: 'html.yqdk' if q.group(1)!='body' else '.yqdk body',one,count=1))
                else: sels.append(unscoped_prefix+one)
        if not sels: continue
        mq=None
        w0=max(0,m.start()-4000); seg=s[w0:m.start()]; mi=seg.rfind('@media')
        if mi>=0:
            between=seg[mi:]; ob=between.find('{')
            if ob>=0 and between.count('{')-between.count('}')>0: mq=between[:ob].strip()
        if mq and 'print' in mq: continue
        k=','.join(sels)+'{'+';'.join(decls)+'}'
        if mq: k=mq+'{'+k+'}'
        if k in seen: continue
        seen.add(k); out.append(k)
    return out
if __name__=='__main__':
    cfg=json.loads(sys.argv[1]); allout=[]
    for f in cfg['files']:
        src=open(f,encoding='utf-8').read()
        r=run(src,[tuple(x) for x in cfg['scopes']]); allout+=r
        print(f,len(r),file=sys.stderr)
    print('\n'.join(allout))
