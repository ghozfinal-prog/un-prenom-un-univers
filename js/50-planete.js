// ─────────────────────────────────────────────────────────────
// Planète vue de l'espace : mers, relief, nuages, villes la nuit,
// atmosphère, anneaux et lunes. Rayon = 1.
// ─────────────────────────────────────────────────────────────
const P_PLANETE = programme('planete', VS, G + G_ETOILES + G_ATMO + G_ANNEAU + `
in vec2 v; out vec4 o; uniform sampler2D uCarte; uniform sampler3D uN3; uniform vec3 uPos; uniform mat3 uCam; uniform float uTF,uAsp,uHt,uT,uTrame,uPhi,uNuit,uBlanc,uGain;
uniform vec3 uPl,uPl2,uRo,uRo2,uSa,uNe,uEa; uniform vec4 uLune[4]; uniform vec3 uCLune[4]; uniform int uNbL; uniform vec3 uCBl;
vec3 tourne(vec3 p, float a){ // axe des pôles = axe des anneaux
  vec3 z=uAxe; vec3 x=normalize(cross(z,vec3(.13,.2,1.))); vec3 y=cross(z,x); vec3 q=vec3(dot(p,x),dot(p,z),dot(p,y)); q.xz=rot(a)*q.xz; return q; }
vec4 carte(vec3 d, float lod){ return textureLod(uCarte,versEqui(d),lod); }
vec3 sol(vec3 p, vec3 d, float t, float px, out vec3 T){
  vec3 q=tourne(p,uPhi); float an=max(dot(-d,p),.08); float lod=max(0.,log2(t*px/an*float(textureSize(uCarte,0).x)/6.2831853)-.35); float fin=sat(1.-lod*.6);
  vec4 m=carte(q,lod); float det=(textureLod(uN3,q*9.,lod).x-.5)+.5*(textureLod(uN3,q*31.,lod).z-.5); float h=m.x+det*.035*fin; float hum=sat(m.y+det*.35);
  // normale par différences finies
  vec3 tx=normalize(cross(q,vec3(.02,1.,.01))), ty=cross(q,tx); float e=.0035*exp2(lod*.6); float hx=carte(normalize(q+tx*e),lod).x-carte(normalize(q-tx*e),lod).x, hy=carte(normalize(q+ty*e),lod).x-carte(normalize(q-ty*e),lod).x;
  vec3 nl=normalize(q-(tx*hx+ty*hy)/(2.*e)*.052*step(0.,m.x)); 
  // retour dans le monde
  vec3 z=uAxe; vec3 X=normalize(cross(z,vec3(.13,.2,1.))), Y=cross(z,X); vec3 k=nl; k.xz=rot(-uPhi)*k.xz; vec3 N=normalize(X*k.x+z*k.y+Y*k.z);
  float lat=abs(q.y)+det*.12; bool mer=h<0.;
  vec3 c; float spec=0.;
  if(mer){ float pr=exp(h*9.); c=mix(uEa*.45,uEa*2.6+uSa*.05,pr*pr*.8); spec=1.; N=p; }
  else { c=mix(uPl2,uPl,smoothstep(.35,.62,hum)); c=mix(uSa,c,smoothstep(.006,.03,h+det*.02)*smoothstep(.12,.40,hum)); c=mix(c,mix(uRo,uRo2,sat(det*2.+.4)),smoothstep(.15,.34,h+det*.1)); c=mix(c,uNe,smoothstep(.40,.52,h+det*.12+lat*.08)); c*=.85+det*.9; }
  c=mix(c,uNe*.92,smoothstep(.88,.94,lat+(mer?-.03:.02)));
  // nuages et leur ombre
  vec3 qn=tourne(p,uPhi*1.0+uT*.0035); float n0=carte(qn,lod).z; float ndet=textureLod(uN3,qn*14.,lod).x*.6+textureLod(uN3,qn*43.,lod).z*.4; float nu=smoothstep(.10,.95,n0*1.18+(ndet-.5)*.75*fin*smoothstep(.02,.4,n0)); 
  float om=smoothstep(.12,.9,carte(tourne(normalize(p+uSoleil*.014),uPhi+uT*.0035),lod+1.).z);
  float mu=dot(p,uSoleil); vec3 Ls=exp(-epaisseur(p*1.001,uSoleil))*uCSol*smoothstep(-.02,.03,mu);
  // ombre des anneaux
  if(uAnn.w>.5){ float dn=dot(uSoleil,uAxe); float ta=-dot(p,uAxe)/dn; if(ta>0.){ float r=length(p+uSoleil*ta); float x=(r-uAnn.x)/(uAnn.y-uAnn.x); Ls*=1.-.78*anneauD(x,3.); } }
  float dif=max(dot(N,uSoleil),0.); vec3 amb=(uTau/ (uTau.x+uTau.y+uTau.z))*.10*smoothstep(-.22,.35,mu)*uCSol;
  vec3 L=c*(Ls*dif*(1.-.82*om)*3.3+amb*1.4);
  if(spec>0.){ vec3 H=normalize(uSoleil-d); float nh=max(dot(p,H),0.); float ru=.5+.9*det; L+=Ls*(pow(nh,420.)*3.4+pow(nh,60.)*.22*(1.+ru))*(1.-om)*(1.-nu); float fr=pow(1.-max(dot(p,-d),0.),5.); L+=amb*fr*.8; }
  float mun=mu*.86+.10; vec3 Cn=vec3(.93)*(Ls*sat(mun*1.3)*2.1*(.70+.45*(n0-om)) + amb*2.4); Cn+=uCSol*Ls*pow(max(dot(d,uSoleil),0.),6.)*.3;
  L=mix(L,Cn,nu*.96);
  // les villes s'allument quand le soleil est couché
  float nuit=smoothstep(.06,-.10,mu); float vi=carte(q,max(0.,lod-.6)).w; vec3 cv=mix(vec3(1.,.50,.16),vec3(1.,.82,.55),sat(vi*.7)); L+=(c*.6+nu*.5)*vec3(.0035,.0045,.008)*nuit; vi*=.55+1.1*pow(textureLod(uN3,q*22.,max(0.,lod-1.)).x+.18,3.)*2.; L+=cv*vi*nuit*uNuit*(1.-nu*.85)*1.15;
  T=vec3(1.); return L;
}
void main(){
  vec2 n=v*2.-1.; vec3 d=normalize(uCam*vec3(n.x*uTF*uAsp,n.y*uTF,1.)); vec3 p=uPos; float px=2.*uTF/uHt;
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uTrame*.618);
  vec3 c=vec3(0.); vec2 s=sphere(p,d,1.); bool touche=s.x>0.&&s.x<1e8; float tp=touche?s.x:1e9;
  if(!touche){
    c=fondCiel(d)*.62+etoiles(d,px)*.75; float cs=dot(d,uSoleil); float ang=acos(clamp(cs,-1.,1.));
    c+=uCSol*(smoothstep(.030,.026,ang)*160.+exp(-ang*34.)*3.2);
    for(int i=0;i<4;i++){ if(i>=uNbL) break; vec3 ce=uLune[i].xyz; vec2 q=sphere(p-ce,d,uLune[i].w); if(q.x>0.&&q.x<tp){ tp=q.x; vec3 N=normalize(p+d*q.x-ce); vec3 e=vec3(textureLod(uN3,N*.9+float(i),0.).x,textureLod(uN3,N*.9+.3+float(i),0.).x,textureLod(uN3,N*.9+.6,0.).x)-.5; float cr=textureLod(uN3,N*1.7+float(i)*.37,0.).y; vec3 M=normalize(N+e*.55); float b=dot(ce+N*uLune[i].w,uSoleil); float om=b<0.?smoothstep(.98,1.02,length(ce-uSoleil*dot(ce,uSoleil))):1.; c=uCLune[i]*(.45+.75*cr)*max(dot(M,uSoleil),0.)*uCSol*2.1*om+vec3(.002); } }
  }
  float ta; vec4 an=anneau(p,d,touche?tp:1e8,uSoleil,uCSol,px,ta); bool devant=true;
  vec3 T=vec3(1.),At=vec3(0.); float top=1.+uHR*ATM; vec2 a=sphere(p,d,top);
  if(touche){ vec3 q; c=sol(normalize(p+d*tp),d,tp,px,q); }
  if(a.y>0.&&a.x<1e8){ float t0=max(a.x,0.), t1=touche?tp:a.y; if(t1>t0){ At=atmosphere(p,d,t0,t1,14,mix(.5,j,.6),T); devant=ta<t0+.02; } }
  if(devant){ c=c*T+At; c=c*(1.-an.a)+an.rgb; } else { c=c*(1.-an.a)+an.rgb; c=c*T+At; }
  if(uBlanc>0.){ // on entre dans les nuages
    vec3 q=vec3(n.x*uAsp,n.y,0.)*.16; float z=uT*.13; float f=textureLod(uN3,vec3(q.xy/(1.+0.),z),0.).x*.6+textureLod(uN3,vec3(q.xy*2.6,z*1.7),0.).x*.4; float k=sat(uBlanc*2.1-1.1*(1.-f)-(1.-uBlanc)*.35); c=mix(c,uCBl*(1.+1.15*(f-.5)+.22*n.y),smoothstep(0.,1.,k)); }
  o=vec4(c*uGain,1e9);
}`);
