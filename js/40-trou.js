// ─────────────────────────────────────────────────────────────
// Trou noir : chaque rayon de lumière est suivi pas à pas dans
// l'espace courbé (métrique de Schwarzschild, rayon = 1).
// ─────────────────────────────────────────────────────────────
const P_TROU = programme('trou', VS, G + G_ETOILES + `
in vec2 v; out vec4 o; uniform sampler3D uN3; uniform vec3 uPos; uniform mat3 uCam; uniform float uTF,uAsp,uHt,uT,uTemp,uTaille,uGr,uTrame,uGain; uniform int uPas; uniform vec3 uTeinte;
float dn(float r, float ph, float y, float t){ // filaments étirés par la rotation
  float w=1.35*pow(r,-1.5); float a=(ph-w*t)/6.2831853;
  float n=textureLod(uN3,vec3(r*.21+uGr,a*2.,y*.5+.2),0.).x*.55+textureLod(uN3,vec3(r*.62,a*5.,y+uGr),0.).z*.30+textureLod(uN3,vec3(r*1.7+.3,a*11.,y*1.6),0.).x*.22;
  return n;
}
void disque(vec3 p, vec3 d, float ds, inout vec3 L, inout float T){
  float r=length(p.xz); if(r<2.55||r>uTaille) return;
  float H=.035+.052*(r-2.2)*.55; float y=p.y/H; if(abs(y)>2.6) return;
  float ph=atan(p.z,p.x); const float P=16.; float f1=fract(uT/P), f2=fract(uT/P+.5);
  float n=mix(dn(r,ph,p.y,(f1-.5)*P),dn(r,ph,p.y,(f2-.5)*P),abs(f1*2.-1.));
  float bord=smoothstep(2.55,3.15,r)*smoothstep(uTaille,uTaille*.55,r);
  float den=exp(-y*y*1.1)*bord*smoothstep(.43,.70,n+.06*exp(-(r-3.)*.8))*1.9; den*=.35+1.7*exp(-(r-3.)*.34);
  if(den<.002) return;
  // vitesse orbitale : Doppler + décalage gravitationnel
  float ve=sqrt(.5/max(r-1.,.4)); vec3 dirv=normalize(vec3(-p.z,0.,p.x)); float mu=dot(dirv,-d);
  float g=sqrt(max(1.-1.5/r,.02))/(1.-ve*mu*.88);
  float te=uTemp*pow(3./r,.62)*g; vec3 c=corpsNoir(te)*mix(vec3(1.),uTeinte,.28);
  float I=pow(g,3.5)*pow(3./r,1.5)*(.10+3.4*pow(sat((n-.36)*2.3),2.));
  float a=1.-exp(-den*ds*4.2); L+=T*c*I*a*3.6; T*=1.-a*.90;
}
void main(){
  vec2 n=v*2.-1.; vec3 d=normalize(uCam*vec3(n.x*uTF*uAsp,n.y*uTF,1.)); vec3 p=uPos;
  // le repère du disque est déjà celui du monde (disque dans le plan xz)
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uTrame*.618);
  vec3 L=vec3(0.); float T=1.; bool pris=false; float R=max(length(uPos)+1.,uTaille*1.6);
  float r0=length(p); if(r0>uTaille*1.35){ float b=dot(p,d), c=dot(p,p)-uTaille*uTaille*1.7, h=b*b-c; if(h>0.&&b<0.) p+=d*max(0.,(-b-sqrt(h))*.55); }
  vec3 h=cross(p,d); float h2=dot(h,h); vec3 vi=d; float halo=0.;
  for(int i=0;i<320;i++){
    if(i>=uPas) break;
    float r2=dot(p,p), r=sqrt(r2);
    if(r<1.01){ pris=true; break; } if(r>R&&dot(p,vi)>0.) break; if(T<.01) break;
    float dt=clamp(r*.115,.03,2.2); // plus fin près de l'horizon
    if(r<4.) dt*=mix(.42,1.,sat((r-1.4)/2.6));
    float ay=abs(p.y), rh=length(p.xz); if(rh<uTaille+.8){ float H=.035+.052*(max(rh,2.2)-2.2)*.55; dt=min(dt,max(H*.62,ay*.42)); }
    if(i==0) dt*=j;
    vec3 ac=-1.5*h2*p/(r2*r2*r); vec3 vm=vi+ac*dt*.5; vec3 q=p+vm*dt; float rq=length(q); vec3 a2=-1.5*h2*q/(rq*rq*rq*rq*rq); 
    disque(mix(p,q,.5),normalize(vm),length(vm)*dt,L,T);
    halo+=dt*exp(-abs(r-1.5)*5.);
    vi=vm+a2*dt*.5; p=q;
  }
  if(!pris&&T>.01){ vec3 e=normalize(vi); L+=T*(fondCiel(e)*1.25+etoiles(e,2.*uTF/uHt)*.55); }
  o=vec4(L*uGain,1e9);
}`);
