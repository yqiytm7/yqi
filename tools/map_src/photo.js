/* ====================================================================================================
   The realistic picture of the map (1 Jan 2027): the same mill, line and labels, drawn with real surfaces, light, shadows and the town around.
   Only the outside is here; a building that is opened is drawn by the map itself, with its real floors. Everything works in metres: 1 unit of the map = 1.6 m.
   Shapes, light and surfaces are files of map3r/ (made by code, no bought or copied models); they load only when this picture is on.
   photoLoad(R3, light mode, progress) -> photoWorld
   ==================================================================================================== */
const PHB='map3r/',PHV='@@PHV@@';
const photoGet=async(LITE,pr)=>{const u=f=>PHB+f+'?v='+PHV,get=async f=>{const r=await fetch(u(f));if(!r.ok)throw Error(f+' '+r.status);return r},J=await(await get('world.json')).json(),F=Object.keys(J.files),TT={},P=[],L=F.filter(f=>LITE?F.indexOf(f.replace('.','_s.'))<0:!/_s\./.test(f)),all=L.reduce((a,f)=>a+J.files[f],0);let got=0,bin=null;
 const blob=async f=>{const r=await get(f),rd=r.body&&r.body.getReader?r.body.getReader():null;if(!rd){const b=await r.blob();got+=b.size;pr(got/all);return b}const q=[];for(;;){const{done,value}=await rd.read();if(done)break;q.push(value);got+=value.length;pr(Math.min(.99,got/all))}return new Blob(q)};
 await Promise.all(L.map(async f=>{const b=await blob(f);if(f==='world.bin'){const h=new Uint8Array(await b.slice(0,2).arrayBuffer());bin=await(h[0]===31&&h[1]===139?new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b.arrayBuffer());return}
  const im=await createImageBitmap(b,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'}),n=f.replace(/(_s)?\..*$/,''),c=/^(env|sky|light)$/.test(n),t=new X3.Texture(im);t.flipY=false;t.generateMipmaps=!c;t.minFilter=c?X3.LinearFilter:X3.LinearMipmapLinearFilter;t.magFilter=X3.LinearFilter;t.wrapS=X3.RepeatWrapping;t.wrapT=c?X3.ClampToEdgeWrapping:X3.RepeatWrapping;t.anisotropy=LITE?4:8;t.needsUpdate=true;TT[n]=t}));
 return{J,bin,TT,LITE}};
const nextF=()=>new Promise(r=>setTimeout(r,0));
/* surfaces go to the card one by one, so that the page never stands still */
const photoLoad=async(R,G,...more)=>{tmk('files');const w=photoWorld(R,G.J,G.bin,G.TT,G.LITE);tmk('world');/* the driver makes the shaders beside the rest of the work; w.wp: they are ready */w.wp=w.warm(...more).then(()=>tmk('shaders'),e=>console.warn(e));await nextF();for(const k in G.TT){R.initTexture(G.TT[k]);await nextF()}tmk('surf');return w};
/* shaders are made by the card's driver side by side, before the first picture: three.js alone waits for each one. The driver keeps them, so the real ones are ready at once */
const shaderWarm=async(R,sc,cam,L,again)=>{const gl=R.getContext(),x=gl.getExtension('KHR_parallel_shader_compile');L=L.filter(m=>m.material&&!Array.isArray(m.material)&&(again||!R.properties.get(m.material).currentProgram));if(!x||!L.length)return;const g0=gl.getProgramParameter,l0=gl.linkProgram,c0=R.debug.checkShaderErrors,Q=[];
 try{R.debug.checkShaderErrors=false;gl.linkProgram=p=>{Q.push(p);l0.call(gl,p)};gl.getProgramParameter=(p,n)=>n===gl.ACTIVE_UNIFORMS||n===gl.ACTIVE_ATTRIBUTES?0:g0.call(gl,p,n);R.compile(Object.create(sc,{traverse:{value:f=>L.forEach(f)}}),cam)}catch(e){console.warn(e)}finally{delete gl.linkProgram;delete gl.getProgramParameter;if(gl.linkProgram!==l0)gl.linkProgram=l0;if(gl.getProgramParameter!==g0)gl.getProgramParameter=g0;R.debug.checkShaderErrors=c0}
 const t=performance.now();while(performance.now()-t<9000&&Q.some(p=>gl.isProgram(p)&&!g0.call(gl,p,x.COMPLETION_STATUS_KHR)))await new Promise(r=>setTimeout(r,16));/* three.js made its lists while the shaders were not ready: they are filled now, so that nothing is made a second time. Without that the surfaces are thrown away and made again */
 const all=[...new Set(L.map(m=>m.material))];try{Q.forEach(p=>{if(gl.isProgram(p))g0.call(gl,p,gl.LINK_STATUS)});const own=new Set(Q);R.info.programs.forEach(p=>{if(!own.has(p.program))return;const u=p.getUniforms(),n=new u.constructor(gl,p.program);u.seq=n.seq;u.map=n.map});all.forEach(m=>{const q=R.properties.get(m),p=q.currentProgram;if(p){const u=p.getUniforms();q.uniformsList=u.constructor.seqWithValue(u.seq,q.uniforms)}})}catch(e){console.warn(e);all.forEach(m=>m.dispose())}};
function photoWorld(R,J,bin,TT,LITE){
const X=X3,PI=Math.PI,KB=J.kb,KM={},FAR=/^(h\d|o\d|w[A-D]|mosq|contL|tree\dL|palm\dL|rick)/,sc=new X.Scene(),cam=new X.PerspectiveCamera(30,1,2,6000);sc.matrixAutoUpdate=false;cam.matrixAutoUpdate=false;
/* what the picture costs: easy = fewer looks for shadow and mirror, nm = fine relief of the surfaces */
const QL=LITE?{easy:1,nm:0,thin:5}:{easy:0,nm:1,thin:1};
const SUN=new X.Vector3(...J.dir),BT={value:Array.from({length:20},()=>new X.Vector4(0,1,0,0))},FC={value:Array.from({length:72},()=>new X.Vector3())};
/* the board picture is redrawn for the names of YQI's stops and for the order on the train */
const SC=document.createElement('canvas');SC.width=SC.height=2048;const SX=SC.getContext('2d');{const i=TT.sign.image;SX.save();SX.translate(0,2048);SX.scale(1,-1);SX.drawImage(i,0,0,2048,2048);SX.restore()}const ST3=new X.CanvasTexture(SC);ST3.anisotropy=8;TT.sign=ST3;
const text=(k,t,bg,fg,num)=>{const r=J.sr[k];if(!r)return;const x=r[0]*2048,y=(1-r[3])*2048,w=(r[2]-r[0])*2048,h=(r[3]-r[1])*2048;SX.fillStyle=bg;SX.fillRect(x-2,y-2,w+4,h+4);let X0=x+w/2;SX.textBaseline='middle';SX.textAlign='center';const ft=f=>`800 ${f}px "Inter Tight",Inter,Arial,sans-serif`;if(num){SX.fillStyle='#fff';SX.beginPath();SX.arc(x+h*.52,y+h*.5,h*.34,0,7);SX.fill();SX.fillStyle=bg;SX.font=ft(h*.42);SX.fillText(num,x+h*.52,y+h*.53);SX.textAlign='left';X0=x+h*1.1}let f=h*.6;SX.font=ft(f);const m=x+w-(num?X0:x)-h*.3;while(SX.measureText(t).width>m&&f>8){f-=1;SX.font=ft(f)}SX.fillStyle=fg;SX.fillText(t,X0,y+h*.53);ST3.needsUpdate=true};
const tex=n=>{if(!TT[n])throw Error('picture '+n);return TT[n]};
/* ---- shadows: the mill (sharp), the town (wide), and what moves ---- */
const DV='#ifdef USE_INSTANCING\n#define IM instanceMatrix\n#else\n#define IM mat4(1.)\n#endif\n',dep=new X.ShaderMaterial({side:X.DoubleSide,uniforms:{bt:BT},vertexShader:DV+'attribute float aI;uniform vec4 bt[20];vec3 mvb(vec3 p){vec4 b=bt[int(aI+.5)];p.y=.16+(p.y-.16)*b.y;p.xz+=b.xz;if(b.y<.02)p.y=-90.;return p;}\nvarying float z;void main(){gl_Position=projectionMatrix*(viewMatrix*(IM*vec4(mvb(position),1.)));z=gl_Position.z*.5+.5;}',fragmentShader:'varying float z;void main(){vec4 e=fract(vec4(1.,255.,65025.,16581375.)*min(z,.99999));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}'});
const smap=(n,w,h)=>{const c=new X.OrthographicCamera(-w,w,h,-h,10,3200),t=new X.WebGLRenderTarget(n,n,{minFilter:X.NearestFilter,magFilter:X.NearestFilter,generateMipmaps:false});return{c,t,m:new X.Matrix4(),n,aim(x,y,z){c.position.set(x,y,z).addScaledVector(SUN,1500);c.up.set(0,1,0);c.lookAt(x,y,z);c.updateMatrixWorld();this.m.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse)}}};
const S0=smap((LITE?2048:4096),232,150),S1=smap(LITE?1024:2048,1000,620),S2=smap(LITE?1024:2048,60,44);S0.aim(28,0,5);S1.aim(28,0,0);S2.aim(0,0,0);
/* ---- the surfaces ---- */
const U={bt:BT,fc:FC,nt:{value:0},sw:{value:0},lo:{value:0},am:{value:new X.Vector3(1,1,1)},en:{value:new X.Vector3(1,1,1)},sun:{value:new X.Vector3(...J.sun).multiplyScalar(J.e/PI)},L:{value:SUN},env:{value:tex('env')},sky:{value:tex('sky')},lm:{value:tex('light')},nz:{value:tex('noise')},sh:{value:J.sh.map(v=>new X.Vector3(...v))},s0:{value:S0.t.texture},s1:{value:S1.t.texture},s2:{value:S2.t.texture},m0:{value:S0.m},m1:{value:S1.m},m2:{value:S2.m},sn:{value:new X.Vector3(1/S0.n,1/S1.n,1/S2.n)},ex:{value:1.05},cp:{value:new X.Vector3()},tm:{value:0}};
const COM=`
uniform sampler2D env,sky,nz;uniform vec3 cp,L,sun,am,en;uniform float ex,nt,sw,lo;
vec3 dq(vec3 c){return pow(c,vec3(2.2))*${J.rng.toFixed(1)};}
vec2 eq(vec3 d){return vec2(atan(d.x,-d.z)*.1591549+.5,acos(clamp(d.y,-1.,1.))*.3183099);}
vec3 lv(vec2 u,float k){return dq(texture2D(env,vec2(u.x,1.-(clamp(u.y,.006,.994)+k)/5.)).rgb);}
vec3 mir(vec3 d,float r){vec2 u=eq(d);
#ifdef EASY
 return lv(u,r<.12?0.:r<.3?1.:r<.5?2.:r<.75?3.:4.)*en;
#endif
float k=r<.18?r/.18:r<.35?1.+(r-.18)/.17:r<.6?2.+(r-.35)/.25:3.+min((r-.6)/.3,1.);float f=floor(min(k,3.));return mix(lv(u,f),lv(u,f+1.),k-f)*en;}
vec3 air(vec3 d){return lv(vec2(eq(d).x,.488),1.)*en;}
vec3 fogc(vec3 c,vec3 p){vec3 v=p-cp;float d=length(v);vec3 n=v/d;float h=exp(-max(p.y,0.)/420.);float f=1.-exp(-pow(d/2150.,1.45)*h);return mix(c,air(normalize(vec3(n.x,.03,n.z))),clamp(f,0.,1.));}
vec3 film(vec3 c){if(lo>0.)return c*lo;c*=ex;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.30);float l=dot(c,vec3(.3,.59,.11));return clamp(mix(vec3(l),c,1.10),0.,1.);}
`;
const VS=DV+`attribute vec4 aC,aB;attribute vec2 aL;attribute float aI;uniform vec4 bt[20];uniform vec3 fc[72];varying vec3 vG;varying float vI;
#ifdef USE_INSTANCING
attribute vec4 iC;
#endif
varying vec3 vP,vN,vC,vB;varying vec2 vU,vL;varying float vA,vH;void main(){vec3 p0=position;
#ifdef KIT
const int bi=0;vec4 b0=vec4(0.,1.,0.,0.);
#else
int bi=int(aI+.5);vec4 b0=bt[bi];
#endif
vI=aI;vG=vec3(0.);
#ifdef PAD
if(b0.y>.97)p0.y=-90.;
#else
p0.y=.16+(p0.y-.16)*b0.y;p0.xz+=b0.xz;if(b0.y<.02)p0.y=-90.;
#endif
#ifdef WIN
float fl=floor((position.y-.16)/4.6+.001);if(bi>0&&bi<18&&fl>=0.&&fl<4.)vG=fc[(bi-1)*4+int(fl)];
#endif
vec4 w=IM*vec4(p0,1.);vP=w.xyz;vN=mat3(IM)*normal;vU=uv;vH=position.y;vC=aC.rgb*1.2;vC*=vC*(.72+.28*vC);vB=aB.rgb;vB*=vB*(.72+.28*vB)*2.;vL=aL;vA=1.;
#ifdef USE_INSTANCING
vC*=iC.rgb;vA=iC.a;
#endif
gl_Position=projectionMatrix*(viewMatrix*w);}`;
const FS=`${COM}
uniform sampler2D map,nm,lm,s0,s1,s2;uniform vec3 sh[9],sn;uniform mat4 m0,m1,m2;uniform vec4 pr;uniform vec2 far;uniform float tm;
varying vec3 vP,vN,vC,vB,vG;varying vec2 vU,vL;varying float vA,vH,vI;
float ud(vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
float one(sampler2D s,vec2 u,float z){return step(z,ud(texture2D(s,u)));}
#ifdef EASY
float pcf(sampler2D s,vec3 q,float t,float b){vec2 p=q.xy/t-.5,f=fract(p),u=(floor(p)+.5)*t;float z=q.z-b;return mix(mix(one(s,u,z),one(s,u+vec2(t,0.),z),f.x),mix(one(s,u+vec2(0.,t),z),one(s,u+t,z),f.x),f.y);}
#else
float pcf(sampler2D s,vec3 q,float t,float b){vec2 p=q.xy/t-.5,f=fract(p),u=(floor(p)-.5)*t;float z=q.z-b,a=0.;for(int y=0;y<4;y++){float wy=y==0?1.-f.y:y==3?f.y:1.;for(int x=0;x<4;x++){float wx=x==0?1.-f.x:x==3?f.x:1.;a+=wx*wy*one(s,u+vec2(float(x),float(y))*t,z);}}return a/9.;}
#endif
float in1(vec3 q){vec2 e=min(q.xy,1.-q.xy);return step(.006,min(e.x,e.y));}
float shade(vec3 p,vec3 n,float nl){float k=1.;vec3 o=p+n*(.10+.16*(1.-nl));vec3 q=(m0*vec4(o,1.)).xyz;if(in1(q)>.5)k=pcf(s0,q,sn.x,.00006);else{q=(m1*vec4(p+n*.9,1.)).xyz;if(in1(q)>.5)k=pcf(s1,q,sn.y,.0004);}
 q=(m2*vec4(o,1.)).xyz;if(in1(q)>.5)k=min(k,pcf(s2,q,sn.z,.00004));return k;}
vec3 irr(vec3 n){return max(vec3(0.),.886227*sh[0]+1.023328*(sh[1]*n.y+sh[2]*n.z+sh[3]*n.x)+.858086*(sh[4]*n.x*n.y+sh[5]*n.y*n.z+sh[7]*n.x*n.z)+.247708*sh[6]*(3.*n.z*n.z-1.)+.429043*sh[8]*(n.x*n.x-n.y*n.y))/3.14159;}
void main(){
 vec3 g=normalize(vN),V=cp-vP;float D=length(V);V/=D;
#ifdef TWO
 if(dot(g,V)<0.&&!gl_FrontFacing)g=normalize(g+V*.0);
#endif
 vec3 n=g,a=vC;float ro=pr.x,me=pr.y;
#ifdef MAP
 vec4 t=texture2D(map,vU);a*=pow(t.rgb,vec3(2.2));
#endif
#ifdef NM
 vec3 q=texture2D(nm,vU).rgb;ro=q.b;vec2 d2=q.xy*2.-1.;float fd=pr.w*clamp(1.4-D/160.,0.,1.);d2*=fd;
 {vec3 dx=dFdx(vP),dy=dFdy(vP);vec2 ux=dFdx(vU),uy=dFdy(vU);vec3 r1=cross(dy,g),r2=cross(g,dx);vec3 T=r1*ux.x+r2*uy.x,B=r1*ux.y+r2*uy.y;float m=max(dot(T,T),dot(B,B));if(m>0.){float s=inversesqrt(m);n=normalize(T*s*d2.x+B*s*d2.y+g);}}
#endif
#ifdef GRIME
 vec3 z1=texture2D(nz,vP.xz*.0061+vP.y*.004).rgb,z2=texture2D(nz,vP.zx*.031+vP.y*.013).rgb;float up=smoothstep(.6,.9,g.y);a*=1.+(z1.r-.5)*.55+(z2.b-.5)*.30;
 float wl=1.-up;float h2=dot(vP.xz,vec2(-g.z,g.x));float st=texture2D(nz,vec2(h2*.055,vP.y*.011)).g;a*=1.-wl*clamp((st-.50)*1.1,0.,.17);a=mix(a,a*vec3(.78,.70,.58),wl*smoothstep(1.6,-.1,vP.y)*.65);
 a=mix(a,vec3(.33,.275,.20)*(.8+.5*z2.r),up*clamp((z1.b*.6+z2.r*.6-.60)*1.8,0.,.30)*pr.z);
#endif
#ifdef WIN
 float wv=fract(sin(dot(floor(vP.xz*.7+vP.y*.31),vec2(12.99,78.23)))*4375.5);a*=vec3(.075,.085,.09)*(.7+.9*wv);ro=.05+.03*wv;
#endif
#ifdef CELLS
 {vec2 c=vU*vec2(6.,12.),f=abs(fract(c)-.5);float w=fwidth(c.x)+fwidth(c.y);float ln=max(smoothstep(.47-w,.5,f.x),smoothstep(.47-w,.5,f.y))*(1.-smoothstep(.2,.9,w));vec2 e=min(vU,1.-vU);float fr=step(min(e.x*1.03,e.y*2.1),.028);a=mix(mix(vec3(.010,.018,.045),vec3(.22),ln*.55+.02),vec3(.62),fr);ro=mix(.09,.35,fr);me=0.;}
#endif
 float nl=max(dot(n,L),0.),gl=dot(g,L);vec3 amb;float oc;
 if(vL.x<.99999){vec3 b=pow(texture2D(lm,vL).rgb,vec3(2.2))*2.;
#ifdef KIT
  amb=irr(n)*b.r*vA;oc=clamp(b.r*1.1,0.,1.)*vA;
#else
  amb=b;oc=clamp(dot(b,vec3(.33))*3.1,0.,1.);
#endif
 }else{
#ifdef KIT
  amb=irr(n)*vB.r*vA;oc=clamp(vB.r*1.1,0.,1.)*vA;
#else
  amb=vB;oc=clamp(dot(vB,vec3(.33))*3.1,0.,1.);
#endif
 }
#ifdef NM
 amb*=1.+.35*(irr(n)-irr(g))/max(irr(g),vec3(.02));
#endif
 amb*=am;if(vI>17.5&&vP.y>9.7&&vP.y<14.4)amb+=nt*vec3(.34,.29,.21)*oc;
#if !defined(WIN)&&!defined(LAMP)
 {float su=sw*.8*SNK*smoothstep(.25,.7,oc)*smoothstep(.45,.85,g.y);
#ifdef LEAF
 su=sw*.38*smoothstep(-.3,.7,g.y);
#endif
 a=mix(a,vec3(.56,.61,.69)*(.9+.2*texture2D(nz,vP.xz*.02).r),su);ro=mix(ro,.8,su);me*=1.-su;}
#endif
 float sd=gl>0.||pr.y<-.5?shade(vP,g,max(gl,0.)):0.;
#ifdef LEAF
 vec3 lt=a*sun*(max(gl,0.)*.75+.30+.35*max(-gl,0.)*vec3(1.05,1.1,.5))*shade(vP,L*.8,1.)*mix(.35,1.,vB.r);gl_FragColor=vec4(film(fogc(a*amb*1.15+lt,vP)),1.);return;
#endif
#ifdef LAMP
 vec3 c0=a*(1.6+2.4*nt);gl_FragColor=vec4(film(fogc(c0,vP)),1.);return;
#endif

#ifdef WIN
 oc=max(oc,.7);
#endif
 vec3 f0=mix(vec3(FZ),a,max(me,0.)),df=a*(1.-max(me,0.));float r2=ro;
#ifndef EASY
 {vec3 ddx=dFdx(n),ddy=dFdy(n);r2=min(1.,sqrt(ro*ro+min(.18,.5*(dot(ddx,ddx)+dot(ddy,ddy)))));}
#endif
 float nv=max(dot(n,V),.02);vec3 H=normalize(L+V);float nh=max(dot(n,H),0.),lh=max(dot(L,H),0.),al=r2*r2,a2=al*al,dd=nh*nh*(a2-1.)+1.,k=al*.5;float sp=a2/(4.*dd*dd)/((nv*(1.-k)+k)*(nl*(1.-k)+k)+1e-4);vec3 F=f0+(1.-f0)*pow(1.-lh,5.);
 vec3 Rr=reflect(-V,n);float fr=pow(1.-nv,5.)*(1.-r2)*(1.-r2);vec3 Fe=f0*(1.-.45*r2)+(max(vec3(1.-r2),f0)-f0)*fr;
 vec3 rf=mir(Rr,r2);float hor=clamp(1.+1.4*dot(Rr,g),0.,1.);
 vec3 c=df*amb+(df*nl+min(sp*F,vec3(14.))*nl)*sun*sd*step(0.,gl)+rf*Fe*mix(oc,1.,.12)*hor;
#ifdef WIN
 c+=vG*(.035+.20*nt)+step(.45,wv)*nt*vec3(1.,.64,.30)*(.16+.5*wv);
#endif
 float A=1.;
#ifdef CLEAR
 A=clamp(.16+pow(1.-nv,4.)*.7,0.,.9);c=rf*Fe*1.2/A+vec3(.01)+min(sp*F,vec3(8.))*nl*sun*sd;
#endif
 gl_FragColor=vec4(film(fogc(c,vP)),A);}`;
const TX={conc:1,tile:1,tact:1,asph:1,plas:1,sheet:1,soil:1,lawn:1,slab:1,roof:1,train:1},PR={sheet:[.5,.0,.4,.8],asph:[.9,0,.35,1],conc:[.9,0,.5,1],roof:[.9,0,.6,1],soil:[1,0,.2,1],lawn:[1,0,.3,1],slab:[.9,0,.5,1],tile:[.5,0,.22,1],tact:[.6,0,.3,1],plas:[.9,0,.2,1],paint:[.42,0,.2,0],metal:[.36,.75,0,0],glass:[.06,0,0,0],lamp:[1,0,0,0],sign:[.5,0,0,0],leaf:[.8,0,0,0],solar:[.1,0,0,0],clear:[.04,0,0,0],train:[.3,0,0,.7]},MC={};
const mat=(m,kit,pad)=>{const k=m+(kit?'K':'')+(pad?'P':'');if(MC[k])return MC[k];const d={};if(TX[m]){d.MAP=1;if(QL.nm)d.NM=1}if(QL.easy)d.EASY=1;if(m==='sign')d.MAP=1;if(!kit&&TX[m]&&m!=='train'||/conc|plas|roof|sheet/.test(m))d.GRIME=1;if(m==='glass')d.WIN=1;d.FZ=m==='glass'?'.14':m==='train'?'.055':'.04';if(m==='solar')d.CELLS=1;if(m==='leaf'){d.LEAF=1;d.TWO=1}if(m==='lamp')d.LAMP=1;if(m==='clear')d.CLEAR=1;if(kit)d.KIT=1;if(pad)d.PAD=1;d.SNK=({asph:'.3',solar:'.6',train:'.2',clear:'0.',sign:'0.',metal:'.6',paint:'.75'})[m]||'.95';
 const q=new X.ShaderMaterial({defines:d,vertexShader:VS,fragmentShader:FS,uniforms:{...U,pr:{value:new X.Vector4(...PR[m])},map:{value:TX[m]||m==='sign'?tex(m+(m==='sign'?'':'_c')):null},nm:{value:TX[m]&&QL.nm?tex(m+'_n'):null}},side:m==='leaf'||m==='clear'?X.DoubleSide:X.FrontSide,transparent:m==='clear',depthWrite:m!=='clear',extensions:{derivatives:true}});return MC[k]=q};
/* ---- meshes ---- */
const GEO={},geo=n=>{if(GEO[n])return GEO[n];const h=J.obj[n],b=new X.BufferGeometry(),st=36,f=new X.InterleavedBuffer(new Float32Array(bin,h.v,h.nv*9),9),i8=new X.InterleavedBuffer(new Int8Array(bin,h.v,h.nv*st),st),u16=new X.InterleavedBuffer(new Uint16Array(bin,h.v,h.nv*18),18),u8=new X.InterleavedBuffer(new Uint8Array(bin,h.v,h.nv*st),st),A=(k,q,c,s,z)=>b.setAttribute(k,new X.InterleavedBufferAttribute(q,c,s,z));
 A('position',f,3,0);A('normal',i8,3,12,true);A('aI',i8,1,15,false);A('uv',f,2,4);A('aL',u16,2,12,true);A('aC',u8,4,28,true);A('aB',u8,4,32,true);b.setIndex(new X.BufferAttribute(h.nv<65536?new Uint16Array(bin,h.i,h.ni):new Uint32Array(bin,h.i,h.ni),1));return GEO[n]=b};
const part=(n,g)=>{const s=geo(n),b=new X.BufferGeometry();for(const k in s.attributes)b.setAttribute(k,s.attributes[k]);b.setIndex(s.index);b.setDrawRange(g[1],g[2]);return b},SH=new Set(),NOSH={clear:1};
/* only what the camera can see goes to the card: every kind of thing of the town has one list of places, and the ones in view come first. Shadows are made with the whole list */
const GR=[],CP4=new X.Matrix4(),CF=new X.Frustum();let cK=null,cAll=1;
const ball=n=>{const h=J.obj[n],f=new Float32Array(bin,h.v,h.nv*9);let a=1e9,b=-1e9,q=0;for(let i=1;i<f.length;i+=9){if(f[i]<a)a=f[i];if(f[i]>b)b=f[i]}const c=(a+b)/2;for(let i=0;i<f.length;i+=9){const y=f[i+1]-c,d=f[i]*f[i]+y*y+f[i+2]*f[i+2];if(d>q)q=d}return[c,Math.sqrt(q)*1.02]};
const full=()=>{if(cAll)return;cAll=1;cK=null;GR.forEach(g=>{g.at.array.set(g.a0);g.ct.array.set(g.c0);for(let i=0;i<g.N;i++)g.ix[i]=i;g.at.updateRange.count=g.ct.updateRange.count=-1;g.at.needsUpdate=g.ct.needsUpdate=true;g.M.forEach(m=>{m.count=g.N})})};
const cull=c=>{CP4.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);const e=CP4.elements;if(cK){let i=0;while(i<16&&e[i]===cK[i])i++;if(i===16)return}cK=e.slice();cAll=0;CF.setFromProjectionMatrix(CP4);const P=CF.planes.slice(0,4).map(p=>[p.normal.x,p.normal.y,p.normal.z,p.constant]);
 for(const g of GR){if(g.far&&!farOn)continue;const S=g.S,a=g.at.array,k=g.ct.array;let v=0,ch=0;for(let i=0;i<g.N;i++){const o=i*4,x=S[o],y=S[o+1],z=S[o+2],q=-S[o+3];let j=0;for(;j<4;j++){const p=P[j];if(p[0]*x+p[1]*y+p[2]*z+p[3]<q)break}if(j<4)continue;if(g.ix[v]!==i){const d=v*16,s=i*16;for(let t=0;t<16;t++)a[d+t]=g.a0[s+t];for(let t=0;t<4;t++)k[v*4+t]=g.c0[o+t];g.ix[v]=i;ch=1}v++}
  if(ch){g.at.updateRange.count=Math.max(g.at.updateRange.count,v*16);g.ct.updateRange.count=Math.max(g.ct.updateRange.count,v*4);g.at.needsUpdate=g.ct.needsUpdate=true}if(g.v!==v||g.M[0].count!==v){g.v=v;g.M.forEach(m=>{m.count=v})}}};
const inst=(n,A,scn=sc,town)=>{const h=J.obj[n];if(!h||!A.length)return[];const N=A.length/8,mx=new Float32Array(N*16),cl=new Float32Array(N*4),M4=new X.Matrix4(),q=new X.Quaternion(),Y=new X.Vector3(0,1,0),p=new X.Vector3(),s=new X.Vector3();
 for(let i=0;i<N;i++){const a=A.subarray?A.subarray(i*8,i*8+8):A.slice(i*8,i*8+8);M4.compose(p.set(a[0],a[1],a[2]),q.setFromAxisAngle(Y,a[3]),s.setScalar(a[4])).toArray(mx,i*16);const ps=/^p\d/.test(n)&&a[5]<.9;cl.set(ps?[1,1,1,a[5]]:[Math.pow(Math.max(a[5],0),2.2),Math.pow(Math.max(a[6],0),2.2),Math.pow(Math.max(a[7],0),2.2),1],i*4)}
 const at=new X.InstancedBufferAttribute(mx,16),ct=new X.InstancedBufferAttribute(cl,4),out=h.g.filter(g=>!(LITE&&(/^o\d/.test(n)&&/conc|paint/.test(g[0])||/^w[A-D]/.test(n)&&g[0]==='metal'))).map(g=>{const b=part(n,g),m=new X.InstancedMesh(b,mat(g[0],1),N);m.instanceMatrix=at;b.setAttribute('iC',ct);m.frustumCulled=false;m.matrixAutoUpdate=false;m.userData={n,m:g[0],sh:!NOSH[g[0]],far:FAR.test(n)?1:0};scn.add(m);if(KB[n]||/^p\d/.test(n)&&scn===sc)(KM[n]=KM[n]||[]).push(m);return m});
 if(town&&N>3&&!KM[n]&&out.length){at.setUsage(X.DynamicDrawUsage);ct.setUsage(X.DynamicDrawUsage);const[cy,br]=ball(n),S=new Float32Array(N*4),ix=new Int32Array(N);for(let i=0;i<N;i++){const k=A[i*8+4];S.set([A[i*8],A[i*8+1]+cy*k,A[i*8+2],br*k],i*4);ix[i]=i}GR.push({n,N,M:out,at,ct,a0:mx.slice(),c0:cl.slice(),S,ix,v:N,far:FAR.test(n)})}return out};
const mill=J.obj.mill.g.map(g=>{const m=new X.Mesh(part('mill',g),mat(g[0],0));m.frustumCulled=false;m.matrixAutoUpdate=false;m.renderOrder=g[0]==='clear'?5:0;m.userData={n:'mill',m:g[0],sh:!NOSH[g[0]]};sc.add(m);return m});
const DROP=LITE?{palm1:'palm1L',palm2:'palm2L',tree1:'tree1L',tree2:'tree2L',p0:'p0L',p1:'p1L',p2:'p2L',p3:'p3L',p4:'p4L',p5:'p5L',h0:'h0L',h1:'h1L',h2:'h2L',h3:'h3L',h4:'h4L',h5:'h5L',cont:'contL'}:{};
const arr=n=>new Float32Array(bin,J.kit[n].o,J.kit[n].n*8);/* lighter mode: fewer plants far off */
const thin=(a,k)=>{const q=[];for(let i=0;i<a.length;i+=8)if((i/8)%k===0)q.push(...a.subarray(i,i+8));return new Float32Array(q)};
for(const n in J.kit)if(n!=='T'){const a=arr(n);inst(DROP[n]||n,LITE&&/^(tree\dL|bush|palm2L)$/.test(n)?thin(a,n==='bush'?4:QL.thin):a,sc,1)}
/* the land under the town, and the sky */
{const g=new X.CircleGeometry(5200,72).rotateX(-PI/2),m=new X.Mesh(g,new X.ShaderMaterial({defines:QL.easy?{EASY:1}:{},uniforms:{...U,mc:{value:tex('macro')},so:{value:tex('soil_c')},as:{value:tex('asph_c')}},extensions:{derivatives:true},vertexShader:'varying vec3 vP;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
 fragmentShader:COM+FS.slice(FS.indexOf('uniform sampler2D map'),FS.indexOf('void main(){\n')).replace(/varying[^;]*;/g,'').replace('uniform sampler2D map,nm,lm,','uniform sampler2D mc,so,as,')+`varying vec3 vP;void main(){vec2 u=vec2((vP.x+1280.)/2600.,1.-(vP.z+1300.)/2600.);vec2 e=smoothstep(vec2(0.),vec2(.05),min(u,1.-u));float in_=e.x*e.y;vec3 k=pow(texture2D(mc,clamp(u,.002,.998)).rgb,vec3(2.2)),so_=pow(texture2D(so,vP.xz/6.).rgb,vec3(2.2)),as_=pow(texture2D(as,vP.xz/4.).rgb,vec3(2.2)),wl=pow(texture2D(so,vP.xz/310.).rgb,vec3(2.2));float gy=1.-smoothstep(.02,.07,max(k.r,max(k.g,k.b))-min(k.r,min(k.g,k.b)));vec3 a=mix(so_*k/vec3(.262,.218,.158),as_*k/vec3(.10),gy);float D=length(cp-vP);a=mix(a,k,smoothstep(200.,620.,D)*.8);a=mix(wl*.9,a,in_);a=mix(a,vec3(.56,.61,.69),sw*.55);float nl=L.y;vec3 g=vec3(0.,1.,0.);vec3 c=a*(irr(g)*.92*am+sun*nl*shade(vP,g,nl));gl_FragColor=vec4(film(fogc(c,vP)),1.);}`}));m.position.y=-.32;m.renderOrder=3;m.frustumCulled=false;m.userData={sh:0};sc.add(m);m.updateMatrix()}
{const m=new X.Mesh(new X.PlaneGeometry(2,2),new X.ShaderMaterial({uniforms:{...U,iv:{value:new X.Matrix4()}},depthWrite:false,depthFunc:X.LessEqualDepth,vertexShader:'uniform mat4 iv;varying vec3 d;uniform vec3 cp;void main(){vec4 a=iv*vec4(position.xy,1.,1.);d=a.xyz/a.w-cp;gl_Position=vec4(position.xy,.999999,1.);}',fragmentShader:COM+`varying vec3 d;void main(){vec3 n=normalize(d);vec2 u=eq(n);float h=${J.skyh.toFixed(6)};vec3 c=dq(texture2D(sky,vec2(u.x,1.-min(u.y,h-.002)/h)).rgb);vec3 a=air(vec3(n.x,.03,n.z));c=c*en+nt*vec3(.006,.010,.024)*(1.-n.y);c=mix(c,a,exp(-max(n.y,0.)*34.)*.8);{vec3 q=floor(n*430.);float h1=fract(sin(dot(q,vec3(12.98,78.23,45.16)))*43758.54);c+=nt*step(.9982,h1)*smoothstep(.03,.3,n.y)*vec3(.5,.55,.65)*fract(h1*977.);}float k=max(dot(n,L),0.);c+=sun*(pow(k,2600.)*2.+pow(k,260.)*.10)*(1.+nt*3.);gl_FragColor=vec4(film(c),1.);}`}));m.renderOrder=4;m.frustumCulled=false;m.onBeforeRender=(r,s,c)=>{m.material.uniforms.iv.value.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse)};m.userData={sh:0};sc.add(m)}
/* the ground where a building is taken away */
{const P=[],I=[],Q=[];[0,1,2].map(k=>.886227*J.sh[0][k]+1.023328*J.sh[1][k]-.247708*J.sh[6][k]-.429043*J.sh[8][k]).forEach(v=>Q.push(Math.pow(Math.max(0,v/PI)/2,1/2.2)));const g=new X.BufferGeometry(),N=[],U2=[],L2=[],C2=[],B2=[];J.foot.forEach(([x0,z0,x1,z1],i)=>{[[x0,z1],[x1,z1],[x1,z0],[x0,z1],[x1,z0],[x0,z0]].forEach(([x,z])=>{P.push(x,.19,z);I.push(i+1);N.push(0,1,0);U2.push(x/3,-z/3);L2.push(1,1);C2.push(.72,.71,.67,1);B2.push(...Q,1)})});[['position',P,3],['aI',I,1],['normal',N,3],['uv',U2,2],['aL',L2,2],['aC',C2,4],['aB',B2,4]].forEach(([k,a,n])=>g.setAttribute(k,new X.Float32BufferAttribute(a,n)));const m=new X.Mesh(g,mat('conc',0,1));m.frustumCulled=false;m.matrixAutoUpdate=false;m.userData={n:'pad',sh:0};sc.add(m)}
/* things on a roof go with their building; people on the platforms go with the line */
const K0={};for(const n in KM){const m=KM[n][0];K0[n]=new Float32Array(m.instanceMatrix.array)}const kit=i=>{for(const n in KM){const A=K0[n],r=KB[n]&&i<17?KB[n][i]:null;if(i<17&&!r)continue;const b=BT.value[i+1],off=b.y<.5;let ch=0;for(let k=r?r[0]:0;k<(r?r[1]:A.length/16);k++){const o=k*16;if(i===17&&!(A[o+13]>9))continue;ch=1;KM[n].forEach(m=>{const d=m.instanceMatrix.array;for(let j=0;j<16;j++)d[o+j]=off&&j<12?0:A[o+j];d[o+12]+=b.x;d[o+14]+=b.z;if(off)d[o+13]=-90})}if(ch)KM[n].forEach(m=>{m.instanceMatrix.needsUpdate=true})}};
/* lamps of the streets: pools of light at night */
const rad=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.35,'#555');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,64,64);return new X.CanvasTexture(c)})(),LA=arr('lamp'),POOL=new X.InstancedMesh(new X.PlaneGeometry(1,1).rotateX(-PI/2),new X.MeshBasicMaterial({map:rad,color:'#000',transparent:true,blending:X.AdditiveBlending,depthWrite:false,fog:false}),LA.length/8);{const m=new X.Matrix4();for(let i=0;i<LA.length/8;i++){const o=i*8;m.makeScale(26,1,26);m.setPosition(LA[o]+Math.sin(LA[o+3])*2.2,.34,LA[o+2]+Math.cos(LA[o+3])*2.2);POOL.setMatrixAt(i,m)}}POOL.frustumCulled=false;POOL.userData={sh:0};POOL.visible=false;sc.add(POOL);
/* ---- the way of the line ---- */
const LEN=J.LEN,RR=J.R,Q=RR*PI/2,way=s=>{s=(s%LEN+LEN)%LEN;for(let k=0;k<4;k++){const a=(k+1)*PI/2,[x,z,l]=J.SEG[k],dx=Math.sin(a),dz=Math.cos(a);if(s<=l)return[x+dx*s,z+dz*s,a];s-=l;if(s<Q){const t=a+s/RR,n=a-PI/2,cx=x+dx*l-RR*Math.sin(n),cz=z+dz*l-RR*Math.cos(n);return[cx+RR*Math.sin(t-PI/2),cz+RR*Math.cos(t-PI/2),t]}s-=Q}return[J.SEG[0][0],J.SEG[0][1],PI/2]},pt=(s,p,y=0)=>{const[x,z,a]=way(s),n=a-PI/2;return[x+Math.sin(n)*p,y,z+Math.cos(n)*p,a]};
/* ---- trains: 0 runs, the others (one at every station) are orders on hold ---- */
const RAIL=J.DK+.352,CL=15,TR=Array.from({length:13}),mk=(n,c)=>inst(n,new Float32Array(c*8).fill(1),sc),cabM=mk('cab',TR.length*2),midM=mk('mid',TR.length),dorM=mk('door',TR.length*3*3*4);
const m4=new X.Matrix4(),m5=new X.Matrix4(),qa=new X.Quaternion(),UP=new X.Vector3(0,1,0),v1=new X.Vector3(),v2=new X.Vector3(1,1,1);
const carM=(s,off,back,out)=>{const a=pt(s-4.8,off),b=pt(s+4.8,off),h=Math.atan2(b[0]-a[0],b[2]-a[2])+(back?PI:0);return out.compose(v1.set((a[0]+b[0])/2,RAIL,(a[2]+b[2])/2),qa.setFromAxisAngle(UP,h),v2)};
const DZ1=[2.4,6.6,10.8].map(v=>v-CL/2),DZ0=[2.6,7.5,12.4].map(v=>v-CL/2);
const train=(t,s,off,open)=>{[[1,0],[0,0],[-1,1]].forEach(([k,back],c)=>{carM(s+k*CL,off,back,m4);const cab=c!==1;(cab?cabM:midM).forEach(m=>m.setMatrixAt(cab?t*2+(c?1:0):t,m4));let i=(t*3+c)*12;(cab?DZ1:DZ0).forEach(z=>[1,-1].forEach(sd=>{/* outer side of the line is the platform */const plat=(back?-sd:sd)>0?open:0;[1,-1].forEach(l=>{m5.makeRotationY(sd>0?0:PI);const zz=(cab?-1:-1)*0+z,x=0;m5.setPosition(0,0,zz+l*(.37+plat*.70));const q=m4.clone().multiply(m5);dorM.forEach(m=>m.setMatrixAt(i,q));i++})}))});[cabM,midM,dorM].flat().forEach(m=>{m.instanceMatrix.needsUpdate=true})};
/* the platform lies on the side of +x of a car that runs forward */
const noTrain=t=>{m4.makeScale(0,0,0);m4.setPosition(0,-90,0);cabM.forEach(m=>{m.setMatrixAt(t*2,m4);m.setMatrixAt(t*2+1,m4);m.instanceMatrix.needsUpdate=true});midM.forEach(m=>{m.setMatrixAt(t,m4);m.instanceMatrix.needsUpdate=true});dorM.forEach(m=>{for(let i=t*36;i<t*36+36;i++)m.setMatrixAt(i,m4);m.instanceMatrix.needsUpdate=true})};
/* signals */
const LG=new X.InstancedMesh(new X.SphereGeometry(.17,14,10),new X.ShaderMaterial({uniforms:U,vertexShader:'attribute vec3 iK;varying vec3 k,n;void main(){k=iK;n=normal;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'uniform float ex;varying vec3 k,n;void main(){gl_FragColor=vec4(pow(clamp(k,0.,1.),vec3(1./2.2)),1.);}'}),48),LK=new Float32Array(144),GK=new Float32Array(72);J.mov.forEach((m,i)=>{for(let f=0;f<2;f++)for(let j=0;j<2;j++){const h=m[3]+(f?PI:0);LG.setMatrixAt(i*4+f*2+j,m4.makeTranslation(m[0]+Math.sin(h)*.17,m[1]-j*.62,m[2]+Math.cos(h)*.17))}});LG.geometry.setAttribute('iK',new X.InstancedBufferAttribute(LK,3));LG.frustumCulled=false;LG.userData={sh:0};sc.add(LG);
const GW=new X.InstancedMesh(new X.PlaneGeometry(1,1),new X.ShaderMaterial({transparent:true,depthWrite:false,blending:X.AdditiveBlending,uniforms:{...U},vertexShader:'attribute vec3 iK;varying vec3 k;varying vec2 u;void main(){k=iK;u=position.xy*2.;vec4 c=viewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=clamp(-c.z*.030,1.1,7.);c.xy+=position.xy*s;c.z+=.6;gl_Position=projectionMatrix*c;}',fragmentShader:'varying vec3 k;varying vec2 u;void main(){float d=length(u);gl_FragColor=vec4(k*pow(max(0.,1.-d),2.6)*.9,1.);}'}),24);J.mov.forEach((m,i)=>[0,1].forEach(j=>GW.setMatrixAt(i*2+j,m4.makeTranslation(m[0],m[1]-j*.62,m[2]))));GW.geometry.setAttribute('iK',new X.InstancedBufferAttribute(GK,3));GW.frustumCulled=false;GW.renderOrder=6;GW.userData={sh:0};sc.add(GW);
let RED=[];const lamps=()=>{J.mov.forEach((_,i)=>{const r=RED[i],a=r?[1,.035,.02]:[.05,.012,.01],b=r?[.01,.04,.02]:[.05,.95,.32];for(let f=0;f<2;f++){LK.set(a,(i*4+f*2)*3);LK.set(b,(i*4+f*2+1)*3)}GK.set(r?[1,.08,.04]:[0,0,0],i*6);GK.set(r?[0,0,0]:[.03,.5,.18],i*6+3)});LG.geometry.attributes.iK.needsUpdate=GW.geometry.attributes.iK.needsUpdate=true};lamps();
/* traffic on the big road */
const CK=['car1','car2','car3','truck1','truck2','rick'],PAL=[[.80,.82,.83],[.72,.74,.75],[.55,.58,.6],[.03,.035,.04],[.16,.18,.2],[.2,.015,.02],[.02,.06,.16],[.8,.8,.8]],TRF=arr('T'),CR=[];let se=5;const rn=()=>(se=se*16807%2147483647)/2147483647;
const bend=(x,z)=>{const d=Math.max(-182-x,x-238,-190-z,z-214,0),r=1-Math.exp(-Math.pow(d/420,1.5));return[x+r*(95*Math.sin(z/430+.8)+38*Math.sin(x/260+z/310)),z+r*(80*Math.sin(x/390+2.1)+30*Math.sin(z/240-x/330+1))]};
for(let i=0;i<TRF.length/8;i+=LITE?2:1){const z=TRF[i*8+2],t=rn(),k=t<.42?0:t<.6?1:t<.74?2:t<.82?3:t<.9?4:5;CR.push({x:TRF[i*8],z,k,d:z<196?1:-1,v:(Math.abs(z-196.5)<6?15:Math.abs(z-196.5)<10?12.5:9.5)*(.92+.16*rn()),c:PAL[rn()*8|0]})}
const CM=CK.map((n,k)=>{const L=CR.filter(c=>c.k===k),A=new Float32Array(Math.max(1,L.length)*8).fill(1),M=inst(n,A,sc);M.forEach(m=>{m.userData.far=1;L.forEach((c,i)=>m.geometry.attributes.iC.setXYZW(i,k===5?1:c.c[0],k===5?1:c.c[1],k===5?1:c.c[2],1));m.userData.mv=1;m.count=L.length});return{M,L}});
const drive=dt=>CM.forEach(({M,L})=>{L.forEach((c,i)=>{c.x+=c.v*c.d*dt;if(c.x>690)c.x=-630;if(c.x<-630)c.x=690;const a=bend(c.x,c.z),b=bend(c.x+c.d*2,c.z);m4.compose(v1.set(a[0],0,a[1]),qa.setFromAxisAngle(UP,Math.atan2(b[0]-a[0],b[1]-a[1])),v2);M.forEach(m=>m.setMatrixAt(i,m4))});M.forEach(m=>{m.instanceMatrix.needsUpdate=true})});
/* the trucks of the map drive on the mill's own roads */
const WT=[['truck1',3,[0,2,4]],['truck2',2,[1,3]]].map(([n,c,ix])=>({ix,M:inst(n,new Float32Array(c*8).fill(1),sc)}));WT.forEach(w=>w.M.forEach(m=>{w.ix.forEach((t,i)=>{const c=[[.86,.86,.83],[.8,.45,.04],[.68,.72,.74],[.25,.38,.46],[.86,.86,.83]][t];m.geometry.attributes.iC.setXYZW(i,...c,1)});m.userData.mv=1}));
[cabM,midM,dorM].flat().forEach(m=>{m.userData.mv=1});
/* ---- shadow pictures ---- */
const SV=[];sc.traverse(m=>{if(m.isMesh)SV.push(m)});const shoot=(S,pick)=>{const vis=SV.map(m=>m.visible),c=R.getClearColor(new X.Color()).clone(),a=R.getClearAlpha(),ac=R.autoClear;SV.forEach(m=>{m.visible=m.visible&&!!m.userData.sh&&pick(m)});sc.overrideMaterial=dep;R.autoClear=false;R.setClearColor(0xffffff,1);R.setRenderTarget(S.t);R.clear();R.render(sc,S.c);R.setRenderTarget(null);R.setClearColor(c,a);R.autoClear=ac;sc.overrideMaterial=null;SV.forEach((m,i)=>{m.visible=vis[i]})};
const big=/^(wA|wB|wC|wD|o\d|h\d|mosq|tree|palm|cont|mill)/,farM=SV.filter(m=>m.userData.far),fineM=SV.filter(m=>!m.userData.far&&!m.userData.mv&&/^(mill|chill|vent|ac|solar|lamp)$/.test(m.userData.n)&&m.userData.m==='metal');let ls=0,nearT=0,shots=0;const stK=new Float64Array(96);let first=1,still=0,hk='',rk='',t2=0,farOn=1;
const day=U.sun.value.clone(),moon=new X.Vector3(.16,.23,.42),v3=new X.Vector3(),v4=new X.Vector3();
/* does the picture reach the land outside the wall? */
const sees=()=>{for(const[x,y]of[[-1,1],[1,1],[-1,-1],[1,-1]]){v3.set(x,y,.5).unproject(cam).sub(cam.position);if(v3.y>-.02)return 1;const k=-cam.position.y/v3.y,a=cam.position.x+v3.x*k,b=cam.position.z+v3.z*k;if(a<-150||a>204||b<-160||b>152)return 1}return 0};
/* q: cam, dt, night, snow, line, run (train on), s (metres), op doors, held [stations], red [12], trucks [[x,z,turn]], b [[move x, height, move z]] of every building, fc(floor colours) */
const step=q=>{const c=q.cam;cam.fov=c.fov;cam.aspect=c.aspect;cam.near=c.near*1.6;cam.far=c.far*1.6;cam.view=c.view?{...c.view}:null;cam.updateProjectionMatrix();cam.position.copy(c.position).multiplyScalar(1.6);cam.quaternion.copy(c.quaternion);cam.matrix.compose(cam.position,cam.quaternion,v2);cam.matrixWorld.copy(cam.matrix);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();U.cp.value.copy(cam.position);
 const n=q.night;U.nt.value=n;U.sw.value=q.snow;U.sun.value.copy(day).multiplyScalar(Math.pow(1-n,1.5)).addScaledVector(moon,n);const du=4*n*(1-n);U.am.value.set(1-n*.955,1-n*.935,1-n*.875);U.en.value.set(1-n*.965+du*.25,1-n*.95+du*.04,1-n*.90);U.ex.value=1.05*(1+n*.75);POOL.visible=n>.04;POOL.material.color.setRGB(.55*n,.38*n,.19*n);
 let mvd=0;q.b.forEach((b,i)=>{const v=BT.value[i+1];if(Math.abs(v.x-b[0])+Math.abs(v.z-b[2])>.01||Math.abs(v.y-b[1])>.004){const o=v.y<.5,x=v.x,z=v.z;v.set(b[0],b[1],b[2],0);mvd=1;if(o!==v.y<.5||Math.abs(x-v.x)+Math.abs(z-v.z)>.01)kit(i)}});{const v=BT.value[18],y=q.line?1:0;if(v.y!==y){v.y=y;mvd=1;kit(17)}}
 const H=q.run?q.held:[],h=H.join();if(h!==hk||first){hk=h;H.forEach((h2,i)=>train(i+1,J.SS[h2],10.1,0));const t=1+H.length;cabM.forEach(m=>{m.count=t*2});midM.forEach(m=>{m.count=t});dorM.forEach(m=>{m.count=t*36});mvd=1}const r=q.red.join();if(r!==rk){rk=r;RED=q.red;lamps()}LG.visible=GW.visible=!!q.line;if(q.run)train(0,q.s,0,q.op);else noTrain(0);
 drive(q.dt);WT.forEach(w=>w.M.forEach(m=>{w.ix.forEach((t,i)=>{const p=q.trucks[t];m4.compose(v1.set(p[0]*1.6,0,p[1]*1.6),qa.setFromAxisAngle(UP,p[2]),v2);m.setMatrixAt(i,m4)});m.instanceMatrix.needsUpdate=true}));
 farOn=q.close?sees():1;farM.forEach(m=>{m.visible=!!farOn});if(QL.easy){const k=cam.position.y<150;fineM.forEach(m=>{m.visible=k})}
 if(mvd)still=first?0:performance.now();if(first||still&&(q.cut||performance.now()-still>260)){full();farM.forEach(m=>{m.visible=true});still=0;noTrain(0);shoot(S0,m=>(!m.userData.mv||/cab|mid/.test(m.userData.n))&&!/L$/.test(m.userData.n));if(first)shoot(S1,m=>!m.userData.mv&&big.test(m.userData.n));if(q.run)train(0,q.s,0,q.op);first=0;shots++;farM.forEach(m=>{m.visible=!!farOn})}
 /* the train's own shadow: on a lighter card only when the train stands near enough to see it, for the kept picture cannot follow a shadow that moves */
 const w=q.run?way(q.s):0;const sm=Math.abs(q.s-ls)>.001;ls=q.s;nearT=w&&(!LITE||!sm&&Math.hypot(w[0]-cam.position.x,w[1]-cam.position.z,cam.position.y)<230)?1:0;if(nearT){S2.aim(w[0],J.DK,w[1]);shoot(S2,m=>/^(cab|mid)$/.test(m.userData.n))}else S2.aim(0,-9000,0);
 stK[0]=n/.004;stK[1]=q.snow/.01;stK[2]=q.line?9:0;for(let i=0;i<20;i++){const v=BT.value[i];stK[3+i*3]=v.x/.03;stK[4+i*3]=v.y/.004;stK[5+i*3]=v.z/.03}for(let i=0;i<18;i++){let a=0;for(let j=0;j<4;j++){const v=FC.value[i*4+j];a+=v.r!=null?v.r+v.g*1.7+v.b*2.3:v.x+v.y*1.7+v.z*2.3}stK[63+i]=a/.6}stK[81]=shots*9;stK[82]=nearT?9+(LITE?q.s/.02:0):0;stK[83]=q.red.reduce((a,v,i)=>a+(v?i*7+9:0),0)};
const draw=lin=>{cull(cam);U.lo.value=lin?U.ex.value*lin:0;R.render(sc,cam)};
/* ---- the picture that stands still (1 Jan 2027): most of the time the camera does not move. Then the mill, the line and the town are drawn once, very sharp, and kept with their depth;
   every next frame only the trains, the cars and the map's own things are drawn over it. While the camera moves the picture is drawn in the same full size: the size was measured
   and costs a small card almost nothing, its time goes into the shapes. A picture in a smaller size is never shown. ---- */
const GL2=R.capabilities.isWebGL2;SV.forEach(m=>{m.material.toneMapped=false;if(m.userData.mv)m.layers.set(1)});[LG,GW].forEach(m=>m.layers.set(1));[S0,S1,S2].forEach(x=>x.c.layers.enable(1));cam.layers.enable(1);dep.toneMapped=false;
/* from high up and in movement nobody sees these: people, lamps, air coolers, bushes, stems, frames under the trains */
const SMALL=LITE?SV.filter(m=>{const n=m.userData.n||'',k=m.userData.m;return/^(p\dL?|vent|ac|chill|lamp|bush|tank)$/.test(n)||/^(palm|tree|h\d|o\d|car|truck|rick)/.test(n)&&/paint|metal|lamp/.test(k)&&!/^(car|truck)/.test(n)||/^(car|truck|cab|mid)/.test(n)&&/metal|lamp/.test(k)||/^(solar|w[A-D])$/.test(n)&&k==='metal'||n==='door'}):[],camB=new X.PerspectiveCamera();camB.matrixAutoUpdate=false;
const pic=(w,h,s)=>{const t=new X.WebGLRenderTarget(w,h,{samples:s,stencilBuffer:true,minFilter:X.LinearFilter,magFilter:X.LinearFilter,generateMipmaps:false});t.depthTexture=new X.DepthTexture(w,h,X.UnsignedInt248Type);t.depthTexture.format=X.DepthStencilFormat;t.scissorTest=true;return t};
const bs=new X.Scene(),bq=new X.Mesh(new X.PlaneGeometry(2,2),new X.ShaderMaterial({uniforms:{c:{value:null},d:{value:null},x:{value:new X.Vector2()}},toneMapped:false,depthFunc:X.AlwaysDepth,extensions:{fragDepth:true},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',/* x: size of a dot of the small picture; its steps are smoothed along the edges */
 fragmentShader:'uniform sampler2D c,d;uniform vec2 x;varying vec2 u;float l(vec3 a){return dot(a,vec3(.3,.59,.11));}void main(){vec3 m=texture2D(c,u).rgb;if(x.x>0.){float a=l(texture2D(c,u+x*vec2(-1.,1.)).rgb),b=l(texture2D(c,u+x).rgb),e=l(texture2D(c,u-x).rgb),f=l(texture2D(c,u+x*vec2(1.,-1.)).rgb),k=l(m);vec2 g=vec2(e+f-a-b,a+e-b-f);float q=1./(min(abs(g.x),abs(g.y))+max((a+b+e+f)*.03,.008));g=clamp(g*q,-6.,6.)*x;vec3 A=.5*(texture2D(c,u-g*.1667).rgb+texture2D(c,u+g*.1667).rgb),B=A*.5+.25*(texture2D(c,u-g*.5).rgb+texture2D(c,u+g*.5).rgb);float h=l(B),mn=min(k,min(min(a,b),min(e,f))),mx=max(k,max(max(a,b),max(e,f)));m=h<mn||h>mx?A:B;}gl_FragColor=vec4(m,1.);gl_FragDepthEXT=texture2D(d,u).r;}'}));bq.frustumCulled=false;bs.add(bq);
let wy=0,RA=null,RB=null,RM=null,RW=0,RH=0,kS=null,kB=null,tq=-9,band=-1,mvg=0,pv=null,cuts=0;const KN=107,kN=()=>{const k=new Float64Array(KN),p=cam.position,q=cam.quaternion,e=Math.max(.004,p.y*.0006),v=cam.view;k.set([p.x/e,p.y/e,p.z/e,q.x/3e-4,q.y/3e-4,q.z/3e-4,q.w/3e-4,cam.fov/.02,v?v.offsetX/.6:0,v?v.offsetY/.6:0,cam.aspect*2e3],0);k.set(stK,11);return k},df=(a,b)=>{let m=0;for(let i=0;i<KN;i++){const d=Math.abs(a[i]-b[i]);if(d>m){m=d;wy=i}}return m};
const world=(t,c,y0,y1)=>{const a=R.autoClear;R.autoClear=false;t.scissor.set(0,y0,t.width,y1-y0);R.setRenderTarget(t);R.clear();cull(c);c.layers.set(0);R.render(sc,c);R.setRenderTarget(null);R.autoClear=a},
 put=t=>{const a=R.autoClear;R.autoClear=false;bq.material.uniforms.c.value=t.texture;bq.material.uniforms.d.value=t.depthTexture;t===RM?bq.material.uniforms.x.value.set(1/t.width,1/t.height):bq.material.uniforms.x.value.set(0,0);R.render(bs,cam);cam.layers.set(1);R.render(sc,cam);cam.layers.enable(0);R.autoClear=a};
/* weak: keep the still picture; cut: the camera has jumped, the new picture is made whole and sharp in this frame */
const show=(weak,cut)=>{if(!GL2||!weak){mvg=1;cam.layers.enable(0);cam.layers.enable(1);draw(0);return}U.lo.value=0;const W=R.domElement.width,H=R.domElement.height,now=performance.now();
 if(W!==RW||H!==RH){[RA,RB,RM].forEach(t=>t&&t.dispose());RA=RB=RM=null;RW=W;RH=H;kS=null;band=-1}
 const w=W,h=H,K=kN();if(cut){kS=null;cuts=0;band=-1;tq=-999}else if(pv&&df(K,pv)>.15)tq=now;pv=K;mvg=now-tq<110;
 if(mvg){band=-1;if(!RM||RM.width!==w||RM.height!==h){if(RM)RM.dispose();RM=pic(w,h,0)}const L=cam.position.y>110?SMALL.map(m=>m.visible):null;if(L)SMALL.forEach(m=>{m.visible=false});world(RM,cam,0,h);cuts=1;put(RM);if(L)SMALL.forEach((m,i)=>{m.visible=L[i]});return}
 if(!kS||df(K,kS)>1||band>=0){if(!RB)RB=pic(W,H,4);const n=!kS&&!cuts?1:2;if(band<0){band=0;kB=K;camB.position.copy(cam.position);camB.matrixWorld.copy(cam.matrixWorld);camB.matrixWorldInverse.copy(cam.matrixWorldInverse);camB.projectionMatrix.copy(cam.projectionMatrix);camB.projectionMatrixInverse.copy(cam.projectionMatrixInverse)}
  const a=Math.round(H*band/n),b=Math.round(H*(band+1)/n);world(RB,camB,a,b);if(++band>=n){band=-1;const t=RA;RA=RB;RB=t;kS=kB;cuts=0}}
 put(cuts&&RM?RM:RA)};
/* shaders of the kept picture and of what moves over it */
const warm=async(...more)=>{const t=GL2&&LITE?pic(4,4,0):null,all=[...SV,LG,GW,POOL].filter((m,i,a)=>a.indexOf(m)===i),g1=mill[0].geometry,one=(m,i)=>{const o=i?new X.InstancedMesh(g1,m,1):new X.Mesh(g1,m);return o},xt=[one(dep),one(dep,1)];/* the shadows' own surface, and clear panes, which are drawn in two goes: back, front */new Set(all.map(m=>m.material)).forEach(m=>{if(m.transparent&&m.side===X.DoubleSide&&m.isShaderMaterial)[X.BackSide,X.FrontSide].forEach(side=>{const c=new X.ShaderMaterial({defines:{...m.defines},vertexShader:m.vertexShader,fragmentShader:m.fragmentShader,uniforms:m.uniforms,side,transparent:true,depthWrite:m.depthWrite,extensions:{derivatives:true}});c.toneMapped=m.toneMapped;xt.push(one(c))})});R.setRenderTarget(t);const p=shaderWarm(R,sc,cam,all.filter(m=>!t||m.layers.mask===1).concat(xt));R.setRenderTarget(null);/* all at once: the card's driver works on them side by side */await Promise.all([p,t?shaderWarm(R,sc,cam,all.filter(m=>m.layers.mask===2).concat(bq),1):0,...more.map(f=>f())]);if(t)t.dispose()};
return{step,draw,show,warm,text,moving:()=>mvg,why:()=>[wy,pv&&kS?+df(pv,kS).toFixed(2):-1],ready:()=>!!kS&&!mvg&&band<0&&!cuts,FC:FC.value,J,LITE,sc,cam,free(){SV.forEach(m=>{m.geometry.dispose();m.material.dispose()});Object.values(TT).forEach(t=>t.dispose());[S0,S1,S2].forEach(x=>x.t.dispose());[RA,RB,RM].forEach(t=>t&&t.dispose())}}}
