// ─────────────────────────────────────────────────────────────
// Le pays : montagnes érodées, mer, nuages en volume, coucher de
// soleil, anneaux dans le ciel, villages, puis le prénom en étoiles.
// Unité : le kilomètre.
// ─────────────────────────────────────────────────────────────
// Petite carte du ciel, recalculée à chaque image selon le soleil
const P_CIELSOL = programme('cielSol', VS, G + G_ATMO + `
in vec2 v; out vec4 o; uniform float uAlt;
void main(){ float az=(v.x-.5)*2.*PI; float k=v.y*2.-1.; float el=sign(k)*k*k*PI*.5; vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));
  vec3 p=vec3(0.,1.+uAlt,0.); vec2 s=sphere(p,d,1.), a=sphere(p,d,1.+uHR*ATM); float t1=s.x>0.&&s.x<1e8?s.x:a.y; vec3 T; o=vec4(atmosphere(p,d,0.,t1,20,.5,T),lum(T)); }`);

const G_PAYS = G + G_ETOILES + `
uniform sampler2D uRelief,uCielSol; uniform sampler3D uN3; uniform float uL,uMax,uT,uTF,uAsp,uHt,uNuit,uJour,uTrame,uCouv,uGain; uniform vec3 uPos,uSoleil,uLSol,uLNu,uLune1,uCLune1,uLumL; uniform mat3 uCam; uniform float uRLune;
uniform vec3 uPl,uPl2,uRo,uRo2,uSa,uNe,uEa; uniform float uNeige; uniform int uPasM,uPasN; uniform vec2 uVoile; uniform float uFaible;
` + G_ANNEAU + `
vec3 cielSol(vec3 d){ float el=asin(clamp(d.y,-1.,1.)); float k=sign(el)*sqrt(abs(el)/(PI*.5)); return textureLod(uCielSol,vec2(atan(d.z,d.x)/(2.*PI)+.5,k*.5+.5),0.).rgb; }
uniform mat3 uMC; vec3 tourneCiel(vec3 d){ return uMC*d; }
float H(vec2 p, float l){ return textureLod(uRelief,p/uL,l).x; }
float dither(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uTrame*.618); }

vec3 ciel(vec3 d, float px, bool net){
  vec3 b=cielSol(vec3(d.x,max(d.y,.002),d.z)); vec3 c=b; float ny=uNuit*smoothstep(-.01,.16,d.y);
  vec3 e=tourneCiel(d); vec3 st=vec3(0.);
  if(uNuit>.001){ st=(fondCiel(e)*.95+(net?etoiles(e,px)*.45:vec3(0.)))*ny*(1.-.5*uFaible); }
  float cs=dot(d,uSoleil); float ang=acos(clamp(cs,-1.,1.));
  // lune, avec sa phase
  float cl=dot(d,uLune1); float al=acos(clamp(cl,-1.,1.)); float bl=smoothstep(uRLune,uRLune-max(px*1.5,.0006),al);
  if(bl>0.){ vec3 x=normalize(cross(uLune1,vec3(0.,1.,0.))), y=cross(x,uLune1); vec2 q=vec2(dot(d,x),dot(d,y))/sin(uRLune); float z=sqrt(max(0.,1.-dot(q,q))); vec3 N=x*q.x+y*q.y-uLune1*z;
    vec3 n1=vec3(q,z)*.8; float ta=textureLod(uN3,n1*.55+.3,0.).x, cr=textureLod(uN3,n1*1.6,0.).y; vec3 re=vec3(textureLod(uN3,n1*1.4,0.).x,textureLod(uN3,n1*1.4+.4,0.).x,textureLod(uN3,n1*1.4+.7,0.).x)-.5;
    float li=max(dot(normalize(N+re*.6),uSoleil),0.); vec3 L=uCLune1*(.35+.9*ta)*(.65+.6*cr)*li*1.5; st=mix(st,vec3(0.),bl); c=b+L*bl*(.35+.65*uNuit)*1.4; }
  // anneaux, vus d'ici
  float tr; vec4 a=anneau(vec3(0.,1.0005,0.),d,1e8,uSoleil,vec3(1.),px,tr); float vis=smoothstep(.0,.10,d.y); c=c+st*(1.-a.a*vis)+a.rgb*vis*mix(.34,.20,uNuit)*(1.-.55*uFaible);
  // soleil
  c+=uLSol*(smoothstep(.0125,.0100,ang)*46.+exp(-ang*26.)*.8+exp(-ang*7.)*.10)*smoothstep(-.012,.004,d.y);
  // voiles de haute altitude
  if(d.y>.01){ vec2 p=(uPos.xz+d.xz/d.y*8.5)*.012+uT*.00035; float n=textureLod(uDet,p*vec2(1.,2.1),0.).x+.6*textureLod(uDet,p*vec2(3.3,5.1)+.3,0.).y; float w=smoothstep(.12,.95,n+.12)*smoothstep(.01,.16,d.y)*.62; vec3 cv=uLNu*(.20+1.2*pow(max(cs,0.),8.))+b*.75; c=mix(c,cv,w*(.25+.75*uJour)); }
  return c;
}
float marche(vec3 o, vec3 d, float t0, float tm, int n, float px, float lp){
  float t=t0, lt=t0, lh=0.; if(o.y>uMax){ if(d.y>=0.) return -1.; t=max(t,(o.y-uMax)/-d.y); lt=t; }
  lh=o.y+d.y*t-H(o.xz+d.xz*t,0.);
  for(int i=0;i<220;i++){ if(i>=n) break;
    vec3 p=o+d*t; if(t>tm||(p.y>uMax&&d.y>0.)) return -1.;
    float l=max(0.,log2(t*px*float(textureSize(uRelief,0).x)/uL))+lp; float h=p.y-H(p.xz,l);
    if(h<.0006*t){ float k=lh/(lh-h+1e-6); float r=mix(lt,t,sat(k)); return r; }
    lt=t; lh=h; t+=max(h*.48,.0016+.0030*t*(1.+lp)); }
  return t<tm*.98? t : -1.;
}
float ombre(vec3 p, vec3 s){ if(s.y<-.03) return 0.; float r=1., t=.02+.03*dither(); for(int i=0;i<30;i++){ vec3 q=p+s*t; if(q.y>uMax) break; float h=q.y-H(q.xz,1.+float(i)*.06); r=min(r,.5+h/(t*.035)); if(r<=0.) break; t+=max(.02,h*.7)+t*.05; } return smoothstep(0.,1.,r); }
vec3 brume(vec3 c, vec3 o, vec3 d, float t){
  float hf=.75; float dy=d.y*t; float I=abs(dy)<1e-3?exp(-o.y/hf):hf*(exp(-o.y/hf)-exp(-(o.y+dy)/hf))/dy; float od=t*(.0085+.042*max(I,0.));
  vec3 hd=normalize(vec3(d.x,max(d.y,0.)*.4+.035,d.z)); vec3 b=cielSol(hd); float cs=max(dot(d,uSoleil),0.); b+=uLSol*(.030*pow(cs,5.)+.10*pow(cs,60.));
  b=mix(b,vec3(.0016,.0022,.0045)*1.1+fondCiel(tourneCiel(hd))*.05,uNuit*.4);
  vec3 T=exp(-od*vec3(.80,1.,1.32)); return c*T+b*(1.-T); }
vec3 sol(vec3 p, vec3 d, float t, float px, bool loin){
  float l=max(0.,log2(t*px*float(textureSize(uRelief,0).x)/uL)); vec4 m=textureLod(uRelief,p.xz/uL,l); vec2 s=m.yz;
  float f1=smoothstep(9.,1.,t), f2=smoothstep(3.,.3,t), f3=smoothstep(.8,.08,t); vec4 a=textureLod(uDet,p.xz*.55,max(0.,l-1.)), b=loin?vec4(0.):textureLod(uDet,p.xz*2.7,max(0.,l+1.2)), c3=loin?vec4(0.):textureLod(uDet,p.xz*13.,max(0.,l+3.));
  float raide=length(s); vec2 g=(a.zw*.30+b.zw*.46*f1+c3.zw*.46*f2)*(.20+1.1*sat(raide*1.2)); vec3 N=normalize(vec3(-s.x-g.x,1.,-s.y-g.y)); float ny=normalize(vec3(-s.x,1.,-s.y)).y;
  float det=a.x*.5+b.x*.35*f1+c3.x*.3*f2; float h=p.y;
  // roche en strates
  float st=textureLod(uDet,vec2(h*1.15+a.x*.05,.3+p.x*.004),0.).x+.6*textureLod(uDet,vec2(h*4.3+a.y*.08,.7),0.).x; float gr=textureLod(uN3,p*vec3(1.1,3.2,1.1),l*.5).x-.5+.7*(textureLod(uN3,p*vec3(4.3,9.,4.3),l*.7).z-.5)*f1; vec3 roche=mix(uRo,uRo2,sat(.45+st*.75+det*.6+gr*1.3)); roche*=1.+gr*1.1;
  vec3 herbe=mix(uPl,uPl2,sat(.30+a.y*1.1+det*.7+h*.28)); float bois=smoothstep(-.05,.35,a.x+b.y*.4)*smoothstep(.95,.35,h+a.y*.3); herbe*=1.-.55*bois*(.7+.9*b.x*f1); herbe=mix(herbe,herbe*vec3(1.25,1.1,.8),sat(c3.y*1.5*f2+b.y));
  float th=smoothstep(.70,.86,ny+det*.13-smoothstep(.75,1.75,h)*.22); vec3 c=mix(roche,herbe,th); 
  c=mix(uSa,c,smoothstep(.012,.05,h+det*.028)); 
  float nl=uNeige+a.y*.42+det*.2; float ne=smoothstep(nl,nl+.15,h+b.x*.10*f1)*smoothstep(.60,.74,ny+det*.18+gr*.12); c=mix(c,uNe*.93,ne);
  c*=.80+.5*det;
  float om=loin?smoothstep(-.05,.2,dot(N,uSoleil)):ombre(p+N*.004,uSoleil); float dif=max(dot(N,uSoleil),0.);
  vec3 sky=cielSol(normalize(N+vec3(0.,.9,0.)))*1.25+vec3(.0010,.0014,.0026)*uNuit; float ao=sat(.62+.5*ny+.22*(m.x>0.?a.x:0.)); 
  vec3 L=c*(uLSol*dif*om*3.0+sky*ao*2.3+uLSol*.055*max(dot(N,normalize(vec3(-uSoleil.x,.25,-uSoleil.z))),0.)*(1.-om*.4));
  L+=c*uLumL*max(dot(N,uLune1),0.)*uNuit;
  if(ne>0.) L+=uLSol*om*pow(max(dot(reflect(d,N),uSoleil),0.),18.)*.22*ne;
  vec3 v=m.w*mix(vec3(1.,.44,.12),vec3(1.,.72,.38),h33(ivec3(floor(p.xz*60.),3)).x); L+=v*smoothstep(.12,.75,uNuit+.0)*3.2;
  return L;
}
float densite(vec3 p, bool fin){ float y=(p.y-3.5)/1.25; if(y<0.||y>1.) return 0.; vec3 q=p+vec3(uT*.018,0.,uT*.007); float c=textureLod(uDet,q.xz*.017,0.).x*1.1+.05; float b=textureLod(uN3,q*vec3(.115,.16,.115),0.).y; float f=smoothstep(0.,.22,y)*smoothstep(1.,.35,y); float d=b*1.05+c*.62-1.05+uCouv; d=d*f; if(fin&&d>0.) d-=(1.-textureLod(uN3,q*.62,0.).y)*.20+(textureLod(uN3,q*1.9,0.).x-.5)*.10; return max(d,0.)*9.; }
vec4 nuages(vec3 o, vec3 d, float tm, float j){
  float a=(3.5-o.y)/d.y, b=(4.75-o.y)/d.y; float t0=max(min(a,b),0.), t1=min(max(a,b),tm); if(o.y>3.5&&o.y<4.75) t0=0.; if(t1<=t0||t0>34.) return vec4(0.,0.,0.,1.); t1=min(t1,t0+(t0<.1?7.:11.));
  float n=float(uPasN), dt=(t1-t0)/n; vec3 L=vec3(0.); float T=1.; float cs=dot(d,uSoleil); float ph=.30+1.7*pow(max(cs,0.),10.)+.35*pow(max(cs,0.),2.); vec3 amb=cielSol(vec3(0.,1.,0.))*1.5+cielSol(normalize(vec3(d.x,.12,d.z)))*.55+vec3(.0007,.0009,.0017)*uNuit;
  for(int i=0;i<48;i++){ if(i>=uPasN||T<.03) break; vec3 p=o+d*(t0+dt*(float(i)+j)); float de=densite(p,true); if(de>0.){ float s=0.; for(int k=1;k<4;k++) s+=densite(p+uSoleil*.13*float(k*k)*.55,false); float li=exp(-s*.42)*(1.-exp(-de*2.2)*.55)+.14*exp(-s*.10); float e=exp(-de*dt*1.9); vec3 S=uLNu*li*ph*2.7+amb*(.32+.68*sat((p.y-3.5)/1.1)); L+=T*S*(1.-e); T*=e; } }
  float fd=exp(-t0*.060); return vec4(L*fd,mix(1.,T,fd));
}
`;
const P_PAYS = programme('pays', VS, G_PAYS + `
in vec2 v; out vec4 o;
void main(){
  vec2 n=v*2.-1.; vec3 d=normalize(uCam*vec3(n.x*uTF*uAsp,n.y*uTF,1.)); vec3 p=uPos; float px=2.*uTF/uHt; float j=dither();
  float tm=46.; float tw=d.y<0.?-p.y/d.y:1e9; float t=marche(p,d,.004,min(tm,tw+.05),uPasM,px,0.); vec3 c; float dist=1e9; bool eau=false;
  if(t>0.&&t<tw){ c=brume(sol(p+d*t,d,t,px,false),p,d,t); dist=t; }
  else if(tw<tm*1.6){ // la mer
    eau=true; dist=tw; vec3 q=p+d*tw; float l=max(0.,log2(tw*px*1024.*1.3)); float fo=H(q.xz,min(l,4.)); float pr=max(-fo,0.);
    float ca=1./(1.+tw*.55); vec2 w=textureLod(uDet,q.xz*1.3+vec2(uT*.011,uT*.007),l).zw*.55+textureLod(uDet,q.xz*3.7-vec2(uT*.02,-uT*.013),l+1.5).zw*.35+textureLod(uDet,q.xz*17.+vec2(-uT*.05,uT*.06),l+3.7).zw*.30; vec3 N=normalize(vec3(-w.x*.055,1.,-w.y*.055)); N=normalize(mix(vec3(0.,1.,0.),N,.35+.65*ca));
    vec3 r=reflect(d,N); r.y=abs(r.y)+.001; r=normalize(r); float fr=.02+.98*pow(1.-sat(dot(-d,N)),5.); fr=min(fr,.92);
    float tr=marche(q+vec3(0.,.002,0.),r,.01,24.,uPasM/3,px*3.,1.2); vec3 R; if(tr>0.) R=brume(sol(q+r*tr,r,tr+tw,px*2.,true),q,r,tr); else { R=ciel(r,px*2.5,true); }
    float cs=max(dot(r,uSoleil),0.); vec3 H2=normalize(uSoleil-d); float nh=max(dot(normalize(vec3(-w.x*.16,1.,-w.y*.16)),H2),0.); R+=uLSol*pow(nh,700.)*26.*smoothstep(-.02,.02,uSoleil.y);
    vec3 sky=cielSol(vec3(0.,1.,0.)); vec3 fond=uEa*(uLSol*max(uSoleil.y,0.)*2.2+sky*1.6)+uSa*exp(-pr*vec3(46.,20.,15.))*(uLSol*max(uSoleil.y,0.)*.8+sky*.7)*.75;
    float ec=smoothstep(.012,.0,pr)*smoothstep(.15,.62,textureLod(uDet,q.xz*9.+uT*.012,l+2.5).x+.35+.3*sin(pr*900.-uT*1.1)); 
    c=mix(fond,R,fr); c=mix(c,vec3(.85)*(uLSol*max(uSoleil.y,.0)*2.+sky*1.4),ec*.55); c=brume(c,p,d,tw);
  } else c=ciel(d,px,true), dist=1e8;
  if(uCouv>-.5){ vec4 nu=nuages(p,d,min(dist,60.),j); c=c*nu.a+nu.rgb; }
  if(uVoile.x>0.){ float f=textureLod(uN3,vec3(n.x*uAsp*.14,n.y*.14+uT*.05,uT*.11),0.).x*.65+textureLod(uN3,vec3(n.x*uAsp*.4,n.y*.4+uT*.09,uT*.2),0.).x*.35; float k=smoothstep(0.,1.,sat(uVoile.x*2.1-1.1*(1.-f)-(1.-uVoile.x)*.35)); c=mix(c,uLNu*(.42+.5*(f-.5)+.10*n.y)*uVoile.y,k); }
  o=vec4(c*uGain,eau?-dist:dist);
}`);

// Copie de l'image avant d'ajouter les grains du final
const P_POSE = programme('pose', VS, `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uI; void main(){ o=vec4(textureLod(uI,v,0.).rgb,1.); }`);

// Les lumières montent du lac et écrivent le prénom
const P_FINAL = programme('final', `${G_PART}
uniform vec3 uCe,uDr,uAv,uC1,uC2; uniform float uEch,uTd,uDuree,uMir,uNbL; flat out float vD; flat out float vM;
void main(){
  uint id=uint(gl_VertexID); ivec2 tx=ivec2(gl_VertexID%${NP.cote},gl_VertexID/${NP.cote}); vec4 r=r4(id), q=r4b(id); vec4 nm=texelFetch(uNom,tx,0); bool lib=nm.w<0.;
  float t=uT; vec3 sr=uCe; sr.y=0.; float ds=length(uCe.xz-uPos.xz); // départ : la surface de l'eau
  float de=pow(q.x,.75)*1.25+.06; vec3 b=vec3(uPos.x,0.,uPos.z)+uAv*(ds*de)+uDr*(r.x*2.-1.)*ds*(.25+.85*de);
  float t0=r.y*5.5; float m=max(0.,t-t0); b.y=.002+.05*(1.-exp(-m*.35))*(.3+r.z)*ds*.5+.0;
  vec3 no=textureLod(uN3,b*.13+vec3(0.,t*.012,t*.02),0.).xyz-.5; vec3 no2=textureLod(uN3,b*.5+vec3(t*.03,0.,-t*.02),0.).xyz-.5; b+=(no.xyz*vec3(1.,.5,1.)*1.0+no2*.22)*ds*.16*smoothstep(0.,4.,m); b.y=abs(b.y)+.001;
  vec3 p=b; float e=smoothstep(0.,1.5,m); vec3 c1=mix(vec3(1.,.55,.20),vec3(1.,.78,.45),r.w); vec3 col=c1; float s=.0011*ds; float pic=0.;
  if(!lib){
    float ta=uTd+nm.w*uDuree+uDuree/max(uNbL,1.)*.0; float k=sat((t-(ta-3.3)-r.z*.7)/(2.9)); k=k*k*(3.-2.*k); k=pow(k,1.25);
    vec3 ci=uCe+(uDr*nm.x+vec3(0.,1.,0.)*nm.y+uAv*nm.z)*uEch; ci+=(textureLod(uN3,ci*.9+t*.03,0.).xyz-.5)*uEch*.10;
    vec3 mi=mix(b,ci,.5)+uDr*(r.x-.5)*ds*.35+vec3(0.,.12*ds*(r.y-.3),0.); p=mix(mix(b,mi,k),mix(mi,ci,k),k);
    pic=exp(-pow(max(0.,t-ta),1.)*1.1)*step(ta-.05,t); vec3 et=mix(mix(uC1,uC2,sat(nm.w+.35*(r.w-.5))),vec3(1.,.97,.93),q.w>.965?.85:.38); col=mix(c1,et,k); float sc=.72+.6*sin(t*(1.+3.*q.y)+q.z*40.); e*=mix(.035+.75*step(.955,q.y),((.30+.5*q.z*q.z)*sc+pic*2.2)*(q.w>.965?9.:1.),k); s=mix(s,uEch*.011,k);
  } else { e*=q.y>.72?.62:.10; float mo=max(0.,t-uTd-r.z*20.); p.y+=ds*.03*mo*r.x; e*=.6+.4*sin(t*(1.+2.*q.z)+q.w*30.); }
  vM=0.; vec3 pr=p;
  if(uMir>0.){ float et=length(p-uPos); vec3 on=textureLod(uN3,vec3(p.x*1.7,t*.16,p.z*1.7+q.z*.4),0.).xyz-.5; p.y=-p.y; p.y+=(q.y-.5)*.07*ds*(.35+abs(p.y)/ds)+on.y*.05*ds; p.x+=on.x*.018*ds; vM=1.; e*=uMir; }
  projeter(p,s,col*e); vD=length(p-uPos);
}`, `#version 300 es
precision highp float; precision highp sampler2D; flat in vec3 vC; in float vK; flat in float vD; flat in float vM; out vec4 o; uniform sampler2D uI; uniform vec2 uTaille;
void main(){ float a=textureLod(uI,gl_FragCoord.xy/uTaille,0.).a; if(vM>.5){ if(a>0.) discard; } else if(a>0.&&a<vD) discard; else if(a<0.&&-a<vD*.2) discard;
  vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); float g=exp(-r*3.2)-.041; float b=smoothstep(1.,.82,r)*(.55+.45*r)*.42; o=vec4(vC*max(0.,mix(g,b,vK)),0.); }`);
