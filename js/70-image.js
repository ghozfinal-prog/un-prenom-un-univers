// ─────────────────────────────────────────────────────────────
// Finition : halo lumineux, reflets d'objectif, rendu des couleurs
// ─────────────────────────────────────────────────────────────
const P_BAS = programme('bas', VS, `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uI; uniform float uPrem;
vec3 S(vec2 d){ vec3 c=textureLod(uI,v+d/vec2(textureSize(uI,0)),0.).rgb; return min(c,vec3(uPrem>.5?90.:1e4)); }
float k(vec3 c){ return uPrem>.5?1./(1.+max(c.r,max(c.g,c.b))*.5):1.; }
void main(){ vec3 a=S(vec2(0)),b=S(vec2(-1,-1)),c=S(vec2(1,-1)),d=S(vec2(-1,1)),e=S(vec2(1,1)),f=S(vec2(-2,0)),g=S(vec2(2,0)),h=S(vec2(0,-2)),i=S(vec2(0,2)); 
  float wa=k(a)*.2,wb=k(b)*.125,wc=k(c)*.125,wd=k(d)*.125,we=k(e)*.125,wf=k(f)*.075,wg=k(g)*.075,wh=k(h)*.075,wi=k(i)*.075;
  vec3 r=(a*wa+b*wb+c*wc+d*wd+e*we+f*wf+g*wg+h*wh+i*wi)/(wa+wb+wc+wd+we+wf+wg+wh+wi); if(any(isnan(r))||any(isinf(r))) r=vec3(0.); o=vec4(r,1.); }`);
const P_HAUT = programme('haut', VS, `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uI,uB; uniform float uK;
void main(){ vec2 e=1./vec2(textureSize(uI,0)); vec3 c=vec3(0.); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ float w=(i==0?2.:1.)*(j==0?2.:1.); c+=w*textureLod(uI,v+vec2(i,j)*e,0.).rgb; } o=vec4(mix(textureLod(uB,v,0.).rgb,c/16.,uK),1.); }`);
const P_FIN = programme('fin', VS, G + `
in vec2 v; out vec4 o; uniform sampler2D uI,uB; uniform float uHalo,uExpo,uFondu,uBandes,uGrain,uT,uAsp,uVis,uCA; uniform vec3 uFlash,uSol; uniform vec2 uAstre;
vec3 rend(vec3 x){ // courbe de film (ACES, approximation de S. Hill)
  x=max(x,0.); x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x; vec3 a=x*(x+.0245786)-.000090537, b=x*(.983729*x+.4329510)+.238081; x=a/b;
  x=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x; return pow(sat(x),vec3(1./2.2)); }
vec3 I(vec2 u){ return textureLod(uI,u,0.).rgb; }
vec3 T(vec2 u){ return rend(I(u)*uExpo); }
void main(){
  vec2 e=1./vec2(textureSize(uI,0)); vec2 c=v-.5; 
  // anticrénelage léger, sur l'image déjà étalonnée
  vec3 m=T(v), a=T(v+e*vec2(-.75,-.25)), b=T(v+e*vec2(.25,-.75)), d=T(v+e*vec2(.75,.25)), f=T(v+e*vec2(-.25,.75)); float lm=lum(m),la=lum(a),lb=lum(b),ld=lum(d),lf=lum(f); float mn=min(lm,min(min(la,lb),min(ld,lf))), mx=max(lm,max(max(la,lb),max(ld,lf))); float ct=smoothstep(.06,.28,mx-mn);
  vec3 net=I(v); vec3 moy=(I(v+e*vec2(-.75,-.25))+I(v+e*vec2(.25,-.75))+I(v+e*vec2(.75,.25))+I(v+e*vec2(-.25,.75)))*.25; vec3 x=mix(net+(net-moy)*.22*(1.-ct),min(moy,net*3.+.05),ct*.62); x=max(x,0.);
  vec2 k=c*dot(c,c)*uCA*.35; x.r=mix(x.r,I(v-k).r,.8); x.b=mix(x.b,I(v+k).b,.8);
  vec3 h=textureLod(uB,v,0.).rgb; x=mix(x,h,uHalo);
  if(uVis>0.){ vec2 q=(v-uAstre)*vec2(uAsp,1.); float r=length(q); x+=uSol*uVis*(.030/(abs(q.y)*70.+.35)*exp(-abs(q.x)*2.4)*.55+.0035/(r*r+.004)*.6+.05*exp(-r*3.2)); vec2 g=(.5-v)*vec2(uAsp,1.), u=(uAstre-.5)*vec2(uAsp,1.); for(int i=0;i<4;i++){ float s=i==0?.32:(i==1?.6:(i==2?-.38:1.1)); float R=i==0?.035:(i==1?.075:(i==2?.05:.13)); float z=length(g-u*s); x+=uSol*uVis*(i==1?vec3(.3,.8,1.):(i==3?vec3(.9,.5,.3):vec3(.6,.9,.6)))*smoothstep(R,R*.86,z)*(.35+.65*smoothstep(R*.5,R,z))*.010; } }
  x+=uFlash; x*=uExpo; x*=1.-dot(c,c)*.72; x=rend(x);
  float g=fract(sin(dot(gl_FragCoord.xy+fract(uT)*vec2(113.,71.),vec2(12.9898,78.233)))*43758.5453)-.5; x+=g*uGrain*(1.-.6*lum(x)); x*=uFondu;
  float bo=max(0.,(1.-uAsp/2.39)*.5)*uBandes; bo=min(bo,.115*uBandes); if(v.y<bo||v.y>1.-bo) x=vec3(0.);
  o=vec4(x,1.); }`);

const CIB = { w: 0, h: 0 };
function preparerCibles(w, h) {
  w = Math.max(64, Math.round(w)); h = Math.max(64, Math.round(h));
  if (CIB.w === w && CIB.h === h) return;
  ['a', 'b'].forEach((k) => { detruire(CIB[k]); CIB[k] = null; });
  (CIB.bas || []).forEach(detruire); (CIB.haut || []).forEach(detruire);
  CIB.w = w; CIB.h = h; CIB.a = cible(w, h, '16'); CIB.b = cible(w, h, '16'); CIB.bas = []; CIB.haut = [];
  let x = w, y = h;
  for (let i = 0; i < 7; i++) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); CIB.bas.push(cible(x, y, '16')); CIB.haut.push(cible(x, y, '16')); if (Math.min(x, y) < 8) break; }
}
function halo(src) {
  let s = src;
  CIB.bas.forEach((c, i) => { vers(c); utiliser(P_BAS, { uI: s.t, uPrem: i ? 0 : 1 }); plein(); s = c; });
  const n = CIB.bas.length; let bas = CIB.bas[n - 1];
  for (let i = n - 2; i >= 0; i--) { vers(CIB.haut[i]); utiliser(P_HAUT, { uI: bas.t, uB: CIB.bas[i].t, uK: .62 }); plein(); bas = CIB.haut[i]; }
  return { t: bas.t, n };
}
