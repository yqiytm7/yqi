import re,json,os
D=os.path.dirname(os.path.abspath(__file__))
css=open(D+'/ql.css').read()
def pre(css,p):
    out=[];i=0
    # handle @media blocks
    def rules(block):
        res=[]
        for m in re.finditer(r'([^{}]+)\{([^{}]*)\}',block):
            sel=','.join(p+' '+x.strip() for x in m.group(1).split(','))
            sel=sel.replace(p+' .qlW',p+'.qlW') if False else sel
            res.append(sel+'{'+m.group(2)+'}')
        return ''.join(res)
    parts=re.split(r'(@media[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\})',css)
    for part in parts:
        if part.startswith('@media'):
            h=part[:part.index('{')]; body=part[part.index('{')+1:-1]
            out.append(h+'{'+rules(body)+'}')
        else: out.append(rules(part))
    return ''.join(out)
raw=re.sub(r'\s*\n\s*','',css)
P=pre(raw,'#yqSh .qlW').replace('#yqSh .qlW .qlW','#yqSh .qlW')
P+='@keyframes qlpu{50%{box-shadow:0 0 0 5px rgba(201,138,0,.3)}}@keyframes qlup{from{transform:translateY(20px);opacity:0}}'
R=pre(raw,'.qlW').replace('.qlW .qlW','.qlW')
js=(open(D+'/ql.js').read()+'\n'+open(D+'/org.js').read()).replace('__QLCSS__',json.dumps(P)).replace('__QLCSSRAW__',json.dumps(R))
f=os.path.join(D,'..','..','stg','app','09-wastage.js'); s=open(f).read()
A='// ===== QL module start =====\n';B='// ===== QL module end =====\n'
if A in s: s=s[:s.index(A)]+s[s.index(B)+len(B):]
if not s.endswith('\n'): s+='\n'
s+=A+js+('\n' if not js.endswith('\n') else '')+B
open(f,'w').write(s); print('ok',len(js))
