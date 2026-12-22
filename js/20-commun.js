// ─────────────────────────────────────────────────────────────
// Morceaux de GLSL partagés + cuisson des textures (bruit, ciel,
// planète, relief). Aucune image n'est chargée : tout est calculé.
// ─────────────────────────────────────────────────────────────
const VS = `#version 300 es
out vec2 v;
void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); v = p; gl_Position = vec4(p*2.-1., 0., 1.); }`;

const G = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D;
#define PI 3.14159265359
uint uh(uint x){ x^=x>>16; x*=0x7feb352dU; x^=x>>15; x*=0x846ca68bU; x^=x>>16; return x; }
uvec3 pcg3(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
vec3 h33(ivec3 p){ return vec3(pcg3(uvec3(p)))*(1./4294967296.); }
float h1(uint x){ return float(uh(x))*(1./4294967296.); }
float sat(float x){ return clamp(x,0.,1.); }
vec3 sat(vec3 x){ return clamp(x,0.,1.); }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float lum(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
`;

const G_BRUIT3 = `
// bruit de gradient 3D (non périodique)
float gn3(vec3 p){
  ivec3 i = ivec3(floor(p)); vec3 f = p-vec3(i); vec3 u = f*f*f*(f*(f*6.-15.)+10.);
  float r[8];
  for(int k=0;k<8;k++){ ivec3 o=ivec3(k&1,(k>>1)&1,k>>2); r[k]=dot(h33(i+o+ivec3(9000))*2.-1., f-vec3(o)); }
  return mix(mix(mix(r[0],r[1],u.x),mix(r[2],r[3],u.x),u.y), mix(mix(r[4],r[5],u.x),mix(r[6],r[7],u.x),u.y), u.z);
}
float fbm3(vec3 p, int n){ float a=.5, s=0.; for(int i=0;i<12;i++){ if(i>=n) break; s+=a*gn3(p); p=p*2.03+vec3(17.1,3.7,9.2); a*=.5; } return s; }
float crete3(vec3 p, int n){ float a=.5, s=0., w=1.; for(int i=0;i<12;i++){ if(i>=n) break; float x=1.-abs(gn3(p))*1.9; x*=x; s+=a*x*w; w=sat(x*1.4); p=p*2.07+vec3(5.1,13.7,1.2); a*=.5; } return s; }
`;

// Température → couleur (corps noir, approximation)
const G_NOIR = `
vec3 corpsNoir(float T){
  T = clamp(T, 1000., 40000.);
  float x = 1000./T; vec3 c;
  float t = T*.01;
  c.r = t<=66. ? 1. : 1.292936*pow(t-60., -.1332047);
  c.g = t<=66. ? .3900816*log(t)-.6318414 : 1.1298909*pow(t-60., -.0755148);
  c.b = t>=66. ? 1. : (t<=19. ? 0. : .5432068*log(t-10.)-1.1962541);
  return pow(sat(c), vec3(2.2));
}`;

// Étoiles + fond de ciel cuit
const G_ETOILES = G_NOIR + `
uniform sampler2D uCiel;
vec2 versEqui(vec3 d){ return vec2(atan(d.z,d.x)/(2.*PI)+.5, acos(clamp(d.y,-1.,1.))/PI); }
vec3 etoiles(vec3 d, float px){
  vec3 a = abs(d); vec3 q; float face;
  if(a.x>=a.y&&a.x>=a.z){ q=vec3(d.y,d.z,a.x); face=d.x>0.?0.:1.; }
  else if(a.y>=a.z){ q=vec3(d.x,d.z,a.y); face=d.y>0.?2.:3.; }
  else { q=vec3(d.x,d.y,a.z); face=d.z>0.?4.:5.; }
  vec2 uv = q.xy/q.z; vec3 col = vec3(0.);
  for(int k=0;k<3;k++){
    float S = k==0?22.:(k==1?58.:130.);
    vec2 g = uv*S; vec2 c = floor(g);
    vec3 h = h33(ivec3(ivec2(c)+ivec2(500), int(face)*7+k*31+3));
    vec3 h2 = h33(ivec3(ivec2(c)+ivec2(900), int(face)*5+k*17+71));
    vec2 s = c+.15+.7*h.xy;
    vec3 sd = normalize(vec3(s/S,1.)); vec3 dd = normalize(vec3(uv,1.));
    float dist = length(sd-dd);
    float sig = max(px*.75, .00042);
    float mag = pow(h.z, k==0?9.:(k==1?15.:22.))*(k==0?3.6:(k==1?2.2:1.2));
    float I = mag*exp(-dist*dist/(sig*sig))*min(1., (.0011*.0011)/(sig*sig));
    col += I*corpsNoir(mix(3200., 14000., h2.x*h2.x))*2.4;
  }
  return col;
}
vec3 fondCiel(vec3 d){ return textureLod(uCiel, versEqui(d), 0.).rgb; }
`;

// Diffusion atmosphérique, partagée par la planète et le ciel vu du sol
const G_ATMO = `
uniform vec3 uTau,uAbs; uniform float uHR; uniform float uMie; uniform vec3 uSoleil; uniform vec3 uCSol;
const float ATM = 6.;
vec2 sphere(vec3 o, vec3 d, float r){ float b=dot(o,d), c=dot(o,o)-r*r, h=b*b-c; if(h<0.) return vec2(1e9,-1e9); h=sqrt(h); return vec2(-b-h,-b+h); }
vec3 epaisseur(vec3 p, vec3 s){ // vers le soleil
  float top = 1.+uHR*ATM; float L = sphere(p,s,top).y; float dt = L/6.; vec2 o=vec2(0.);
  for(int i=0;i<6;i++){ float f=(float(i)+.5)/6.; float t=L*f*f; float w=2.*f*dt; vec3 q=p+s*t; float h=max(length(q)-1.,0.); o+=vec2(exp(-h/uHR), exp(-h/(uHR*.18)))*w; }
  return ((uTau*1.35+uAbs)*o.x+vec3(uMie)*o.y*2.2)/uHR;
}
vec3 atmosphere(vec3 o, vec3 d, float t0, float t1, int N, float jit, out vec3 T){
  float dt=(t1-t0)/float(N); vec2 od=vec2(0.); vec3 R=vec3(0.), M=vec3(0.);
  for(int i=0;i<24;i++){
    if(i>=N) break;
    vec3 p=o+d*(t0+dt*(float(i)+jit)); float r=length(p), h=max(r-1.,0.);
    vec2 den=vec2(exp(-h/uHR), exp(-h/(uHR*.18)))*dt; od+=den*.5;
    float mu=dot(p,uSoleil); float occ = mu<0. ? length(p-uSoleil*mu) : 2.;
    float ombre = smoothstep(.985,1.004,occ);
    if(ombre>0.){ vec3 a=exp(-epaisseur(p,uSoleil)-((uTau*1.35+uAbs)*od.x+vec3(uMie)*od.y*2.2)/uHR)*ombre; R+=a*den.x; M+=a*den.y; }
    od+=den*.5;
  }
  float c=dot(d,uSoleil); float g=.78;
  float pr=.0596831*(1.+c*c); float pm=.1193662*((1.-g*g)*(1.+c*c))/((2.+g*g)*pow(1.+g*g-2.*g*c,1.5));
  T=exp(-((uTau*1.35+uAbs)*od.x+vec3(uMie)*od.y*2.2)/uHR);
  // un peu de lumière diffusée plusieurs fois, pour des bords moins noirs
  return uCSol*20.*(R*uTau*(pr+.010)+M*uMie*pm)/uHR;
}`;

// Anneaux : densité selon le rayon (0 = bord intérieur, 1 = bord extérieur)
const G_ANNEAU = `
uniform sampler2D uDet; uniform vec3 uAxe; uniform vec4 uAnn; uniform vec3 uCAnn; // uAnn = r intérieur, r extérieur, graine, présence
float anneauD(float x, float lod){
  if(x<=0.||x>=1.) return 0.;
  float a=textureLod(uDet, vec2(x*.23+uAnn.z, .37), max(lod-1.,0.)).x, b=textureLod(uDet, vec2(x*1.1+uAnn.z, .71), lod).x, c=textureLod(uDet, vec2(x*4.3, .13+uAnn.z), lod+2.).x;
  float d = .55+a*1.5+b*.75+c*.45;
  d *= smoothstep(0.,.05,x)*smoothstep(1.,.955,x);
  d *= 1.-.93*smoothstep(.022,.010,abs(x-.63))*step(.3,uAnn.w);
  d *= 1.-.8*smoothstep(.010,.004,abs(x-.865));
  return sat(d*.85);
}
// renvoie couleur prémultipliée + opacité
vec4 anneau(vec3 o, vec3 d, float tmax, vec3 sol, vec3 csol, float px, out float ta){
  ta=1e9; if(uAnn.w<.5) return vec4(0.);
  float dn=dot(d,uAxe); if(abs(dn)<1e-5) return vec4(0.);
  float t=-dot(o,uAxe)/dn; if(t<0.||t>tmax) return vec4(0.);
  vec3 p=o+d*t; float r=length(p); float x=(r-uAnn.x)/(uAnn.y-uAnn.x);
  if(x<0.||x>1.) return vec4(0.);
  ta=t; float lod=log2(max(1., t*px/max(abs(dn),.05)*160.));
  float den=anneauD(x,lod); float a=1.-exp(-den*1.6/max(abs(dn),.12)*.6);
  float b=dot(p,sol); float ombre = b<0. ? smoothstep(.97,1.03,length(p-sol*b)) : 1.;
  float c=dot(d,sol); float cote = dot(sol,uAxe)*dn<0. ? 1. : .42; // face éclairée ou à contre-jour
  float phase=.42*cote + .9*pow(max(c,0.),6.)*(1.-den*.5);
  vec3 teint=mix(uCAnn, vec3(.95,.88,.8), .35+.4*textureLod(uDet, vec2(x*.4,.9+uAnn.z), 1.).x);
  return vec4(teint*csol*phase*ombre*a*1.9, a);
}`;

// ── cuisson ──────────────────────────────────────────────────
const P_BRUIT3D = programme('bruit3D', VS, G + `
in vec2 v; out vec4 o; uniform float uZ;
float gp(vec3 p, int per, int s){ // gradient périodique
  ivec3 i=ivec3(floor(p)); vec3 f=p-vec3(i); vec3 u=f*f*f*(f*(f*6.-15.)+10.); float r[8];
  for(int k=0;k<8;k++){ ivec3 q=ivec3(k&1,(k>>1)&1,k>>2); ivec3 c=(i+q+per*8)%per; r[k]=dot(h33(c+ivec3(s))*2.-1., f-vec3(q)); }
  return mix(mix(mix(r[0],r[1],u.x),mix(r[2],r[3],u.x),u.y), mix(mix(r[4],r[5],u.x),mix(r[6],r[7],u.x),u.y), u.z);
}
float wo(vec3 p, int per, int s){ // Worley périodique
  ivec3 i=ivec3(floor(p)); vec3 f=p-vec3(i); float d=9.;
  for(int a=-1;a<2;a++) for(int b=-1;b<2;b++) for(int c=-1;c<2;c++){ ivec3 q=ivec3(a,b,c); vec3 h=h33(((i+q+per*8)%per)+ivec3(s)); vec3 e=vec3(q)+h-f; d=min(d,dot(e,e)); }
  return 1.-sqrt(d);
}
void main(){
  vec3 p=vec3(v,uZ); float a=0.,w=0.,k=.5; int per=4;
  for(int i=0;i<5;i++){ a+=k*gp(p*float(per),per,11+i*97); k*=.55; per*=2; }
  w=.6*wo(p*5.,5,301)+.28*wo(p*11.,11,401)+.12*wo(p*23.,23,501);
  float b=0.; k=.5; per=8; for(int i=0;i<4;i++){ b+=k*gp(p*float(per),per,711+i*37); k*=.5; per*=2; }
  float c=0.; k=.5; per=4; for(int i=0;i<4;i++){ c+=k*(1.-abs(gp(p*float(per),per,911+i*53))*2.2); k*=.5; per*=2; }
  o=vec4(a*.95+.5, w, b*.95+.5, sat(c));
}`);

// Bruit 2D de détail périodique : x,y = fbm centrés, zw = pente du premier
const P_DETAIL = programme('detail', VS, G + `
in vec2 v; out vec4 o;
float gp(vec2 p, int per, int s){ ivec2 i=ivec2(floor(p)); vec2 f=p-vec2(i); vec2 u=f*f*f*(f*(f*6.-15.)+10.); float r[4];
  for(int k=0;k<4;k++){ ivec2 q=ivec2(k&1,k>>1); vec2 g=h33(ivec3((i+q+per*4)%per,s)).xy*2.-1.; r[k]=dot(g,f-vec2(q)); }
  return mix(mix(r[0],r[1],u.x),mix(r[2],r[3],u.x),u.y); }
float F(vec2 p, int s){ float a=.6,r=0.; int per=6; for(int i=0;i<7;i++){ r+=a*gp(p*float(per),per,s+i*13); a*=.53; per*=2; } return r; }
void main(){ float e=1./1024.; float a=F(v,7), b=F(v,307); o=vec4(a*1.5,b*1.5,(F(v+vec2(e,0),7)-F(v-vec2(e,0),7))/(2.*e)*.1,(F(v+vec2(0,e),7)-F(v-vec2(0,e),7))/(2.*e)*.1); }`);

// Voie lactée et nébuleuses vues du ciel
const P_CIEL = programme('ciel', VS, G + G_BRUIT3 + `
in vec2 v; out vec4 o; uniform vec3 uG, uC1, uC2, uC0, uAxeG;
void main(){
  float th=v.y*PI, ph=(v.x-.5)*2.*PI; vec3 d=vec3(sin(th)*cos(ph),cos(th),sin(th)*sin(ph));
  vec3 w=vec3(fbm3(d*1.7+uG,4),fbm3(d*1.7+uG+7.,4),fbm3(d*1.7+uG+13.,4));
  float lat=dot(d,uAxeG)+w.x*.16; vec3 t1=normalize(cross(uAxeG,vec3(.3,1,.2))); float lon=dot(d,t1);
  float bande=exp(-lat*lat/.022), coeur=exp(-lat*lat/.05)*pow(sat(lon*.5+.5),6.);
  float grain=fbm3(d*7.+w*1.5+uG,8);
  float pous=crete3(d*3.2+w*1.3-uG,7); float poussiere=smoothstep(.30,.75,pous)*exp(-lat*lat/.007);
  vec3 c=mix(uC1,vec3(.75,.8,1.),.55)*bande*(.35+grain*1.1)*.075;
  c+=mix(uC0,vec3(1.,.8,.55),.5)*coeur*(.6+grain)*.17;
  c*=1.-.86*poussiere;
  float n1=fbm3(d*2.4+w*2.2+uG*1.3,8), n2=fbm3(d*3.1-w*2.6-uG*.7,8), n3=crete3(d*2.2+w*1.7+uG,6);
  c+=uC1*pow(sat(n1*1.9+.02),2.6)*.13; c+=uC2*pow(sat(n2*1.9),3.)*.17*(.4+n3);
  // étoiles innombrables et indistinctes de la bande
  vec3 h=h33(ivec3(d*900.+2000.)); c+=vec3(.8,.85,1.)*pow(h.x,26.)*bande*.35;
  o=vec4(max(c,0.),1.);
}`);

// Carte de la planète : R relief, V humidité, B nuages, A villes
const P_PLANETE_CARTE = programme('planeteCarte', VS, G + G_BRUIT3 + `
in vec2 v; out vec4 o; uniform vec3 uG; uniform float uMer, uRelief;
float relief(vec3 d){
  vec3 w=vec3(fbm3(d*1.3+uG,5),fbm3(d*1.3+uG+31.,5),fbm3(d*1.3+uG+57.,5));
  float c=fbm3(d*1.55+w*1.35+uG*.5,10)*1.55+.5-uMer;
  float m=crete3(d*4.6+w*1.1-uG,8); float z=smoothstep(.0,.22,c+fbm3(d*3.+uG,3)*.25);
  return c + z*m*m*.42*uRelief;
}
void main(){
  float th=v.y*PI, ph=(v.x-.5)*2.*PI; vec3 d=vec3(sin(th)*cos(ph),cos(th),sin(th)*sin(ph));
  float h=relief(d);
  float hum=fbm3(d*2.6-uG,6)*1.4+.5;
  // nuages : tourbillons étirés par les vents
  vec3 q=d; float la=d.y; q.xz=rot(la*la*2.6)*q.xz;
  vec3 w=vec3(fbm3(q*2.1+uG+3.,5),fbm3(q*2.1+uG+23.,5),fbm3(q*2.1+uG+43.,5));
  vec3 w2=vec3(fbm3(q*4.+w*3.2,4),fbm3(q*4.+w*3.2+9.,4),fbm3(q*4.+w*3.2+19.,4));
  float n=fbm3(vec3(q.x,q.y*1.7,q.z)*2.7+w*2.7+w2*.8+uG*2.,9);
  float bandes=.10*cos(la*9.)-.05; float nu=smoothstep(-.03,.46,n+bandes);
  // villes : grappes près des côtes et des plaines
  float cote=smoothstep(.0,.02,h)*smoothstep(.20,.03,h);
  float pop=smoothstep(.02,.32,fbm3(d*7.+uG*3.,5)+.04)*cote;
  float g1=pow(sat(fbm3(d*70.+uG,4)*1.7+.42),4.), g2=pow(h33(ivec3(d*430.+3000.)).x,5.);
  o=vec4(h,hum,nu,pop*(g1*1.8+g2*1.2));
}`);

// Relief du pays survolé, périodique. Trois étapes : une ébauche (carte
// graphique), une vraie érosion par la pluie (processeur), puis les ravines fines.
const G_REL = G + `
uniform int uS;
vec3 gd(vec2 p, int per, int s){ // valeur + dérivées, périodique
  ivec2 i=ivec2(floor(p)); vec2 f=p-vec2(i); vec2 u=f*f*f*(f*(f*6.-15.)+10.), du=30.*f*f*(f*(f-2.)+1.);
  vec2 g[4]; float r[4];
  for(int k=0;k<4;k++){ ivec2 q=ivec2(k&1,k>>1); float an=h33(ivec3((i+q+per*4)%per,s+uS)).x*6.2831853; g[k]=vec2(cos(an),sin(an)); r[k]=dot(g[k],f-vec2(q)); }
  float va=mix(mix(r[0],r[1],u.x),mix(r[2],r[3],u.x),u.y);
  vec2 de=mix(mix(g[0],g[1],u.x),mix(g[2],g[3],u.x),u.y)+du*vec2(mix(r[1]-r[0],r[3]-r[2],u.y),mix(r[2]-r[0],r[3]-r[1],u.x));
  return vec3(va,de);
}
float fb(vec2 p, int per, int n, int s){ float a=1., r=0.; for(int i=0;i<9;i++){ if(i>=n) break; r+=a*gd(p*float(per),per,s+i*7).x; a*=.5; per*=2; } return r; }
`;
const P_EBAUCHE = programme('ebauche', VS, G_REL + `
in vec2 v; out vec4 o; uniform float uMerT, uHaut;
void main(){
  vec2 w=vec2(fb(v,4,3,501),fb(v,4,3,541))*.050+vec2(fb(v,13,3,581),fb(v,13,3,611))*.012; vec2 p=v+w;
  float c=fb(p,3,6,17)*1.25-uMerT; float zone=smoothstep(-.08,.36,c+fb(p+.37,5,2,71)*.30);
  float m=0., a=1., k=1.; int per=6; for(int i=0;i<7;i++){ float n=gd((p+float(i)*.137)*float(per),per,111+i*9).x; float r=1.-abs(n)*1.75; r=max(r,0.); r*=r; m+=r*a*k; k=sat(r*1.7)*.9+.08; a*=.47; per*=2; }
  float h=c*.62+zone*(pow(max(m-.20,0.),1.4)*1.28)*uHaut; h=h>0.?h*smoothstep(-.10,.30,h):h*.7;
  o=vec4(h,0.,0.,1.);
}`);
const P_RELIEF = programme('relief', VS, G_REL + `
in vec2 v; out vec4 o; uniform sampler2D uE; uniform float uL, uRide;
float t(ivec2 p){ ivec2 s=textureSize(uE,0); return texelFetch(uE,(p+s)%s,0).x; }
vec4 bs(float f){ float g=1.-f; return vec4(g*g*g, 3.*f*f*f-6.*f*f+4., 3.*g*g*g-6.*g*g+4., f*f*f)/6.; }
float cub(vec2 u){ vec2 q=u*vec2(textureSize(uE,0))-.5; ivec2 i=ivec2(floor(q)); vec2 f=q-vec2(i); vec4 a=bs(f.x), b=bs(f.y); float r=0.; for(int y=0;y<4;y++) for(int x=0;x<4;x++) r+=t(i+ivec2(x-1,y-1))*a[x]*b[y]; return r; }
// Ravines : ondes alignées sur la pente (idée du filtre d'érosion de clayjohn)
vec3 ravines(vec2 p, vec2 dir, int per, int s){
  ivec2 ip=ivec2(floor(p)); vec2 fp=p-vec2(ip); vec3 va=vec3(0.); float wt=0.;
  for(int i=-1;i<=2;i++) for(int j=-1;j<=2;j++){ ivec2 c=ip+ivec2(i,j); vec2 h=h33(ivec3((c+per*4)%per,s+uS)).xy-.5; vec2 pp=fp-vec2(i,j)-h*.9; float w=exp(-dot(pp,pp)*2.2); wt+=w; float mag=dot(pp,dir)*6.2831853; va+=vec3(cos(mag),-sin(mag)*dir)*w; }
  return va/wt;
}
void main(){
  float e=1./512.; float h=cub(v); vec2 d=vec2(cub(v+vec2(e,0))-cub(v-vec2(e,0)),cub(v+vec2(0,e))-cub(v-vec2(0,e)))/(2.*e*uL);
  float pt=length(d); vec2 n=d/max(pt,1e-4); vec3 r=vec3(0.); float amp=1., f=88.;
  for(int i=0;i<5;i++){ vec2 q=n+r.yz*.35; vec2 dir=vec2(-q.y,q.x)*.95; vec3 x=ravines(v*f,dir,int(f),611+i*13); r+=vec3(x.x,x.yz)*amp; amp*=.47; f*=2.; }
  float force=smoothstep(.10,.75,pt); h+=r.x*uRide*force*smoothstep(.0,.25,h);
  float g=0.; float a=.0055; int per=200; for(int i=0;i<3;i++){ g+=gd(v*float(per),per,901+i).x*a; a*=.5; per*=2; } h+=g*smoothstep(.01,.12,h)*(.5+pt);
  o=vec4(h,pt,0.,1.);
}`);

// Érosion : des dizaines de milliers de gouttes creusent les vallées
function eroder(h, n, R, gouttes) {
  const m = n - 1, B = []; let sw = 0; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const w = Math.max(0, 3 - Math.hypot(x, y)); if (w > 0) { B.push([x, y, w]); sw += w; } }
  const bx = new Int8Array(B.map((b) => b[0])), by = new Int8Array(B.map((b) => b[1])), bw = new Float32Array(B.map((b) => b[2] / sw)), nb = B.length;
  let faits = 0, essais = 0;
  while (faits < gouttes && essais < gouttes * 4) {
    essais++; let x = R() * n, y = R() * n; if (h[(y & m) * n + (x & m)] < .03) continue; faits++;
    let dx = 0, dy = 0, v = 1, eau = 1, sed = 0;
    for (let k = 0; k < 64; k++) {
      const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, i0 = i & m, i1 = (i + 1) & m, j0 = (j & m) * n, j1 = ((j + 1) & m) * n, a = h[j0 + i0], b = h[j0 + i1], c = h[j1 + i0], d = h[j1 + i1];
      const gx = (b - a) * (1 - fy) + (d - c) * fy, gy = (c - a) * (1 - fx) + (d - b) * fx, ha = a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy;
      dx = dx * .08 - gx * .92 * 30; dy = dy * .08 - gy * .92 * 30; const l = Math.hypot(dx, dy); if (l < 1e-6) break; dx /= l; dy /= l; x += dx; y += dy;
      const p = Math.floor(x), q = Math.floor(y), ux = x - p, uy = y - q, p0 = p & m, p1 = (p + 1) & m, q0 = (q & m) * n, q1 = ((q + 1) & m) * n, hb = h[q0 + p0] * (1 - ux) * (1 - uy) + h[q0 + p1] * ux * (1 - uy) + h[q1 + p0] * (1 - ux) * uy + h[q1 + p1] * ux * uy, dh = hb - ha;
      const cap = Math.max(-dh, .0004) * v * eau * 5.5;
      if (dh > 0 || sed > cap) { const s = dh > 0 ? Math.min(dh, sed) : (sed - cap) * .28; sed -= s; h[j0 + i0] += s * (1 - fx) * (1 - fy); h[j0 + i1] += s * fx * (1 - fy); h[j1 + i0] += s * (1 - fx) * fy; h[j1 + i1] += s * fx * fy; }
      else { const s = Math.min((cap - sed) * .30, -dh); for (let z = 0; z < nb; z++) h[((j + by[z]) & m) * n + ((i + bx[z]) & m)] -= s * bw[z]; sed += s; }
      v = Math.sqrt(Math.max(.05, v * v - dh * 6)); eau *= .982; if (hb < -.01) break;
    }
  }
  // éboulis : aucune pente plus raide que le talus
  const cel = TERRE.L / n, mx = cel * 1.15; for (let r = 0; r < 14; r++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i; for (const q of [j * n + ((i + 1) & m), ((j + 1) & m) * n + i]) { const d = h[o] - h[q]; if (d > mx) { const s = (d - mx) * .25; h[o] -= s; h[q] += s; } else if (d < -mx) { const s = (-d - mx) * .25; h[o] += s; h[q] -= s; } } }
}
// Passe 2 : hauteur + pentes + lumières des villages
const P_RELIEF2 = programme('relief2', VS, G + `
in vec2 v; out vec4 o; uniform sampler2D uH; uniform float uL; uniform int uS;
float H(ivec2 p){ ivec2 s=textureSize(uH,0); return texelFetch(uH,(p+s)%s,0).x; }
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy); ivec2 s=textureSize(uH,0); float e=uL/float(s.x);
  float h=H(p); vec2 d=vec2(H(p+ivec2(1,0))-H(p-ivec2(1,0)),H(p+ivec2(0,1))-H(p-ivec2(0,1)))/(2.*e);
  float pl=smoothstep(.32,.06,length(d)); float bas=smoothstep(.006,.02,h)*smoothstep(.26,.07,h);
  vec2 g=vec2(p)/float(s.x); ivec2 c=ivec2(floor(g*28.)); float am=0.;
  for(int i=-1;i<2;i++) for(int j=-1;j<2;j++){ ivec2 q=c+ivec2(i,j); vec3 r=h33(ivec3((q+28)%28,uS+5)); vec2 ce=(vec2(q)+r.xy)/28.; if(r.z>.35) am+=exp(-dot(g-ce,g-ce)*float(28*28)*22.)*1.2; }
  vec3 r=h33(ivec3(p/2,uS+77)); vec3 r2=h33(ivec3(p,uS+78));
  float li=step(1.-am*.16,r.x)*step(.45,r2.x)*pl*bas*(0.4+2.2*r2.y*r2.y);
  o=vec4(h,d,li);
}`);

const Q = { n3: null, det: null };
function cuireCommuns() {
  // Bruit 3D 96³ dans une texture à mipmaps
  const N = 96, t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, t);
  gl.texStorage3D(gl.TEXTURE_3D, 6, gl.RGBA8, N, N, N);
  for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_3D, k, x);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.viewport(0, 0, N, N);
  for (let z = 0; z < N; z++) {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, z);
    utiliser(P_BRUIT3D, { uZ: (z + .5) / N });
    plein();
  }
  gl.deleteFramebuffer(fb);
  Q.n3 = { t, cible: gl.TEXTURE_3D };
  mips(Q.n3);
  const d = cible(1024, 1024, '16', { mips: true, rep: true });
  vers(d); utiliser(P_DETAIL, {}); plein(); mips(d.t);
  Q.det = d.t;
}

const TERRE = { L: 40, N: NIVEAU === 1 ? 1024 : 2048, n: 512 }; // carte du pays : 40 km répétés
function cuireUnivers(A) {
  const g = A.decal, pl = A.planete;
  for (const k of ['ciel', 'carte', 'relief']) { detruire(Q['_' + k]); Q['_' + k] = null; }
  const R = hasard(A.cle + '|ciel');
  Q.axeG = V.norm([R.entre(-.6, .6), R.entre(.25, .7), R.entre(.4, 1)]);
  const c = Q._ciel = cible(TERRE.N, TERRE.N / 2, '16', { mips: false, rep: 'x' });
  vers(c); utiliser(P_CIEL, { uG: g.slice(0, 3), uC1: A.gal.c1, uC2: A.gal.c2, uC0: A.gal.c0, uAxeG: Q.axeG }); plein();
  Q.ciel = c.t;
  const p = Q._carte = cible(TERRE.N, TERRE.N / 2, '16', { mips: true, rep: 'x' });
  vers(p); utiliser(P_PLANETE_CARTE, { uG: g.slice(1, 4), uMer: pl.mer, uRelief: pl.relief }); plein(); mips(p.t);
  Q.carte = p.t;
  const N = TERRE.N, n = TERRE.n, h = cible(N, N, '32'), buf = new Float32Array(n * n * 4);
  const S = hasard(A.cle + '|relief'), eb = cible(n, n, '32');
  vers(eb); utiliser(P_EBAUCHE, { uS: A.graineI % 100000, uMerT: S.entre(-.16, .0), uHaut: S.entre(.85, 1.15) }); plein();
  gl.readPixels(0, 0, n, n, gl.RGBA, gl.FLOAT, buf);
  const br = new Float32Array(n * n); for (let i = 0; i < n * n; i++) br[i] = buf[i * 4];
  eroder(br, n, S, 90000); for (let i = 0; i < n * n; i++) buf[i * 4] = br[i];
  poserTexte(eb.t, buf);
  vers(h); utiliser(P_RELIEF, { uS: A.graineI % 100000, uE: eb.t, uL: TERRE.L, uRide: S.entre(.040, .060) }); plein(); detruire(eb);
  const r = Q._relief = cible(N, N, '16', { mips: true, rep: true });
  vers(r); utiliser(P_RELIEF2, { uH: h.t, uL: TERRE.L, uS: A.graineI % 100000 }); plein(); mips(r.t);
  Q.relief = r.t;
  // Copie réduite côté processeur : elle sert à choisir le trajet et au vol libre
  const pt = cible(n, n, '32');
  vers(pt); utiliser(P_COPIE, { uT: r.t, uLod: Math.log2(N / n) }); plein();
  gl.readPixels(0, 0, n, n, gl.RGBA, gl.FLOAT, buf);
  detruire(pt); detruire(h);
  TERRE.h = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) TERRE.h[i] = buf[i * 4];
}
const P_COPIE = programme('copie', VS, G + `in vec2 v; out vec4 o; uniform sampler2D uT; uniform float uLod; void main(){ o=textureLod(uT,v,uLod); }`);
function hauteur(x, z) { // hauteur du sol, interpolée
  const n = TERRE.n, u = ((x / TERRE.L) % 1 + 1) % 1 * n - .5, w = ((z / TERRE.L) % 1 + 1) % 1 * n - .5;
  const i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j;
  const H = (p, q) => TERRE.h[((q + n) % n) * n + ((p + n) % n)];
  return (H(i, j) * (1 - a) + H(i + 1, j) * a) * (1 - b) + (H(i, j + 1) * (1 - a) + H(i + 1, j + 1) * a) * b;
}
