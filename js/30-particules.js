// ─────────────────────────────────────────────────────────────
// Particules : le prénom, l'effondrement, le Big Bang, la toile
// cosmique et la galaxie. Chaque grain connaît sa place à chaque
// instant : le film peut donc être mis en pause ou rembobiné.
// ─────────────────────────────────────────────────────────────
const NP = { cote: [0, 362, 512, 724][NIVEAU] }; // de 131 044 à 524 176 grains

// Simulation de l'écran titre : ressort vers la cible + souris
const P_SIM = programme('sim', VS, G + `
in vec2 v; layout(location=0) out vec4 oP; layout(location=1) out vec4 oV;
uniform sampler2D uP, uV, uNom; uniform sampler3D uN3; uniform float uDt, uT; uniform vec4 uSouris; uniform float uInit;
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy); vec4 cib=texelFetch(uNom,c,0); uint id=uint(c.x+c.y*${NP.cote});
  vec3 r=vec3(h1(id*3u),h1(id*3u+1u),h1(id*3u+2u));
  if(uInit>.5){ oP=vec4((r*2.-1.)*vec3(16.,8.,8.),1.); oV=vec4(0.); return; }
  vec3 p=texelFetch(uP,c,0).xyz, w=texelFetch(uV,c,0).xyz;
  vec3 e=cib.xyz-p; float k=mix(9.,26.,r.x);
  vec3 a=e*k-w*mix(5.2,8.5,r.y);
  vec3 n=textureLod(uN3,p*.07+vec3(0.,0.,uT*.02),0.).xyz-.5; a+=n.yzx*(cib.w<0.?5.:min(6.,length(e)*9.+.25));
  vec2 s=p.xy-uSouris.xy; float d2=dot(s,s); a.xy+=normalize(s+1e-4)*uSouris.z*exp(-d2*1.6); a.z+=uSouris.z*.6*exp(-d2*2.)*(r.z-.5);
  w+=a*uDt; p+=w*uDt; oP=vec4(p,1.); oV=vec4(w,0.);
}`);

const G_PART = G + `
uniform sampler2D uNom, uSim; uniform sampler3D uN3; uniform float uT, uTF, uAsp, uHt, uE, uFoc, uOuv; uniform vec3 uPos; uniform mat3 uCam;
flat out vec3 vC; out float vK;
vec4 r4(uint i){ return vec4(h1(i*8u+1u),h1(i*8u+2u),h1(i*8u+3u),h1(i*8u+4u)); }
vec4 r4b(uint i){ return vec4(h1(i*8u+5u),h1(i*8u+6u),h1(i*8u+7u),h1(i*8u+8u)); }
vec3 dirS(vec2 r){ float z=r.x*2.-1., a=r.y*6.2831853, s=sqrt(max(0.,1.-z*z)); return vec3(s*cos(a),z,s*sin(a)); }
float gau(vec2 r){ return sqrt(-2.*log(max(1e-6,1.-r.x)))*cos(6.2831853*r.y); }
// projette un grain ; s = rayon dans le monde, e = énergie lumineuse
void projeter(vec3 p, float s, vec3 col){
  vec3 q=(p-uPos)*uCam; // repère caméra
  if(q.z<.02){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; vC=vec3(0.); vK=0.; return; }
  float px=s/(q.z*uTF)*uHt; float coc=uOuv*abs(1./q.z-1./uFoc)*uHt; float t=sqrt(px*px+coc*coc);
  float d=max(t,1.35); d=min(d,uHt*.16);
  gl_PointSize=d+1.; gl_Position=vec4(q.x/(uTF*uAsp),q.y/uTF,0.,q.z);
  vC=col*uE*(uHt*uHt/1166400.)/(d*d)*smoothstep(.02,.4,q.z); vK=sat((d-3.)/14.);
}
`;
const FS_GRAIN = `#version 300 es
precision highp float; flat in vec3 vC; in float vK; out vec4 o;
void main(){ vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); float g=exp(-r*3.2)-.041; float b=smoothstep(1.,.82,r)*(.55+.45*r)*.42; o=vec4(vC*max(0.,mix(g,b,vK)),0.); }`;

// Fonction du film de 0 à 51 s
const P_GRAINS = programme('grains', `${G_PART}
uniform vec4 uOnde[18]; uniform vec3 uC0, uC1, uC2; uniform float uBras, uTors, uBarre, uSens, uTb, uGal, uMel, uPart;
vec3 galaxie(uint id, vec4 r, vec4 q, float t, out vec3 col, out float s, out float e){
  float a, th, z; vec3 p; float typ=q.w; s=.011; e=1.;
  if(typ<.17){ // bulbe
    float R=.95*pow(-log(1.-r.x*.985),.72); p=dirS(r.yz)*R*vec3(1.2,.72,1.2); float w=1.5/(R+.35); p.xz=rot(uSens*w*t*.35)*p.xz;
    col=mix(uC0,vec3(1.,.86,.62),.45)*(.6+.8*q.x); e=1.15; return p;
  }
  uint gr=id/40u; vec4 gq=r4(gr+900001u); bool amas=typ>.80;
  if(amas){ r=mix(gq,r,vec4(0.)); r.x=.10+.86*gq.x; r.y=gq.y; }
  a=-4.6*log(1.-r.x*(1.-exp(-17./4.6)))+.55; if(amas) a=2.4+gq.x*12.;
  float om=1.9/(a+1.4);
  th=r.y*6.2831853+uSens*om*t*.30;
  float sp=uTors*log(a*.42+.6)*uSens+uSens*t*.045;
  float ph=uBras*(th-sp); float force=smoothstep(.8,3.2,a)*smoothstep(17.,10.,a)*(amas?1.02:.86);
  th-=force*sin(ph)/uBras; // la densité s'accumule sur les bras
  float bras=.5+.5*cos(uBras*(th-sp));
  if(uBarre>0.){ float b=smoothstep(3.6,1.4,a)*uBarre; th-=b*sin(2.*(th-uSens*t*.045))*.5; }
  z=gau(q.xy)*(.10+.24*exp(-a*.35))*(1.+.4*(1.-bras));
  a+=gau(r.zw)*(.16+.02*a);
  p=vec3(cos(th)*a,z,sin(th)*a);
  if(amas){ vec4 l=r4b(id+77u); vec3 g=vec3(gau(l.xy),gau(l.zw)*.55,gau(l.yz)); p+=g*(.05+.17*gq.z); }
  vec3 jeune=mix(uC1,vec3(.72,.84,1.),.35+.3*q.z), vieux=mix(uC0,vec3(1.,.82,.6),.4);
  col=mix(vieux,jeune,smoothstep(.8,6.,a)*(.45+.55*bras)); e=(.42+.85*bras)*(.35+1.5*pow(q.z,3.))*smoothstep(18.,9.,a);
  if(amas){ col=mix(gq.w<.45?uC2:jeune*1.1,vec3(1.),.12+.25*q.z); e*=1.7; }
  if(q.x>.996){ e*=16.; s*=2.2; col=mix(col,vec3(1.),.4); } // géantes
  return p;
}
void main(){
  uint id=uint(gl_VertexID); ivec2 tx=ivec2(gl_VertexID%${NP.cote},gl_VertexID/${NP.cote});
  vec4 r=r4(id), q=r4b(id); vec4 nm=texelFetch(uNom,tx,0); vec3 si=texelFetch(uSim,tx,0).xyz;
  vec3 p, col; float s=.012, e=1.;
  bool fond=nm.w<0.;
  vec3 cn=mix(mix(uC1,uC2,sat(nm.x*.09+.5+.25*(r.z-.5))),vec3(1.),.10+.34*r.w*r.w);
  if(uT<uTb){
    // ── le prénom, puis l'effondrement ──
    p=si; float tr=smoothstep(1.6,4.6,uT);
    vec3 n=textureLod(uN3,si*.11+vec3(0.,uT*.05,0.),0.).xyz-.5; p+=n*tr*1.1;
    float dl=fond?r.x*1.2:.35+.9*r.x+.09*length(si.xy); float k=sat((uT-3.0-dl)/(3.0+r.y*.9)); k=k*k*k;
    float R=length(p.xy); float ang=k*k*(7.+5.*r.z)+k*2.; p.xy=rot(ang)*p.xy*(1.-k); p.z*=(1.-k)*(1.-k);
    p+= (r.xyz-.5)*.10*k*(1.-smoothstep(6.4,8.0,uT)*.86);
    col=mix(cn,vec3(1.,.93,.85),k); e=fond?mix(.10,.8,k):1.; e*=1.-smoothstep(7.0,8.0,uT); e*=mix(1.,.20,k); if(q.x>.985&&!fond) e*=4.+3.*sin(uT*2.+q.y*40.);
  } else {
    // ── Big Bang puis toile cosmique (approximation de Zel'dovich) ──
    float t=uT-uTb;
    vec3 u=dirS(r.xy); float R=pow(r.z,.3333); vec3 l=u*R; // place de départ dans la boule
    float ex=1.-exp(-t*.21); float D=smoothstep(.6,13.,t)*1.0;
    vec3 psi=vec3(0.); for(int i=0;i<18;i++) psi+=uOnde[i].xyz*sin(dot(l,uOnde[i].xyz)*uOnde[i].w+float(i)*2.4);
    vec3 w=(l+psi*D)*26.*ex; 
    // front de choc : une part des grains part plus vite que le reste
    float vite=step(.86,q.x); w=mix(w,u*(2.+30.*pow(q.y,1.4))*(1.-exp(-t*.55)),vite*(1.-smoothstep(5.,12.,t)));
    w+=(textureLod(uN3,l*1.2+t*.01,0.).xyz-.5)*7.*ex*exp(-t*.25);
    float chaud=exp(-t*.30); vec3 feu=mix(vec3(1.,.36,.10),vec3(1.,.93,.86),sat(chaud*1.6-.2+r.w*.4));
    float gr=length(psi)*.5; vec3 froid=mix(uC1,uC2,sat(.5+psi.y*2.2+(r.w-.5)*.5)); froid=mix(froid,vec3(1.,.86,.72),.16+.5*smoothstep(.10,.32,gr));
    col=mix(froid,feu,smoothstep(.10,.7,chaud)); e=mix(.85,1.6,chaud)*(q.x>.992?7.:1.); s=.03;
    p=w;
    if(uMel>0.){ // la gravité rassemble tout en galaxie
      vec3 cg; float sg,eg; vec3 g=galaxie(id,r,q,uGal,cg,sg,eg);
      float k=sat(uMel*1.75-.75*sat(length(w)/27.)); k=k*k*(3.-2.*k);
      float an=(1.-k)*k*3.4*uSens; vec3 m=mix(w,g,k); m.xz=rot(an)*m.xz; m.y*=1.-.35*k*(1.-k);
      p=m; col=mix(col,cg,k); s=mix(s,sg,k); e=mix(e,eg*.9,k);
    }
    e*=uPart;
  }
  projeter(p,s,col*e);
}`, FS_GRAIN);

// Nuages de gaz de la galaxie : grands disques très transparents
const P_GAZ = programme('gaz', `${G_PART}
uniform vec3 uC0,uC1,uC2; uniform float uBras,uTors,uSens,uGal,uForce; uniform int uGenre; flat out vec4 vG;
void main(){
  uint id=uint(gl_VertexID)+uint(uGenre)*50000u; vec4 r=r4(id), q=r4b(id);
  float a=.9+13.*pow(r.x,.8); float om=1.9/(a+1.4); float th=r.y*6.2831853+uSens*om*uGal*.30;
  float sp=uTors*log(a*.42+.6)*uSens+uSens*uGal*.045; if(uGenre==1) sp-=uSens*.16;
  float f=smoothstep(.6,2.6,a)*.97; th-=f*sin(uBras*(th-sp))/uBras; float br=.5+.5*cos(uBras*(th-sp));
  a+=gau(r.zw)*.35; vec3 p=vec3(cos(th)*a,gau(q.xy)*.09,sin(th)*a);
  float s=(uGenre==1?.50:.78)*(.5+q.z)*(.55+.075*a); vec3 col=mix(mix(uC0,vec3(1.,.75,.5),.5),mix(uC1,uC2,step(.62,q.w)),smoothstep(1.,5.,a));
  vec3 v=(p-uPos)*uCam; if(v.z<.3){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; vC=vec3(0.); vK=0.; vG=vec4(0.); return; }
  float d=min(s/(v.z*uTF)*uHt,uHt*.5); gl_PointSize=d; gl_Position=vec4(v.x/(uTF*uAsp),v.y/uTF,0.,v.z);
  float fo=uForce*smoothstep(.3,2.5,v.z)*(.25+.75*br)*smoothstep(14.5,8.,a);
  vC=uGenre==1?vec3(.55*fo):col*fo*.019*(.4+q.z); vK=0.; vG=vec4(r.xy*7.,q.x*6.28,0.);
}`, `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; flat in vec3 vC; in float vK; flat in vec4 vG; out vec4 o; uniform sampler2D uDet; uniform int uGenre;
void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p); if(r>1.) discard; float c=cos(vG.z),s=sin(vG.z); vec2 u=mat2(c,-s,s,c)*p*.11+vG.xy;
  float n=textureLod(uDet,u,1.).x+.6*textureLod(uDet,u*2.7,1.).y; float a=smoothstep(1.,.0,r+n*.55); a*=a*clamp(.55+n*1.4,0.,2.);
  o=uGenre==1?vec4(0.,0.,0.,clamp(vC.x*a,0.,1.)):vec4(vC*a,0.); }`);

// Fond des scènes de particules : ciel lointain, éclat central, onde de choc
const P_FOND = programme('fond', VS, G + G_ETOILES + `
in vec2 v; out vec4 o; uniform vec3 uPos; uniform mat3 uCam; uniform float uTF,uAsp,uHt,uCiel1,uEcl,uRay,uOnde1,uT; uniform vec3 uTeinte; uniform sampler2D uDet; uniform sampler3D uN3; uniform float uFeu,uTb2; uniform int uPasF; uniform vec3 uC1,uC2;
void main(){
  vec2 n=v*2.-1.; vec3 d=normalize(uCam*vec3(n.x*uTF*uAsp,n.y*uTF,1.)); vec3 c=vec3(0.);
  if(uFeu>.002){ // gaz brûlant en expansion, traversé pas à pas
    float R=.8+29.*(1.-exp(-uTb2*.21)); float b=dot(uPos,d), k=dot(uPos,uPos)-R*R, h=b*b-k; if(h>0.){ h=sqrt(h); float t0=max(-b-h,0.), t1=-b+h; if(t1>t0){ float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); float dt=(t1-t0)/float(uPasF); float T=1.;
      for(int i=0;i<24;i++){ if(i>=uPasF||T<.03) break; vec3 p=uPos+d*(t0+dt*(float(i)+j)); float r=length(p)/R; vec3 q=p/R; float n1=textureLod(uN3,q*.62+uTb2*.006,0.).x, n2=textureLod(uN3,q*1.9-uTb2*.012,0.).w, n3=textureLod(uN3,q*4.7,0.).x; float m=n1*.9+n2*.34+n3*.22; float de=smoothstep(.66,.98,m)*smoothstep(1.04,.60,r+(n2-.5)*.7+(n3-.5)*.3); float ch=sat(uFeu*1.05-r*.62+n2*.55+(m-.8)*.9-.10); vec3 e=mix(mix(uC2*.35,vec3(1.,.16,.03),sat(ch*2.2)),vec3(1.,.78,.50),sat(ch*2.-.95)); float a=1.-exp(-de*dt/R*8.); c+=T*e*a*(.05+2.1*ch*ch*ch)*uFeu; T*=1.-a*.75; } } } }
  if(uCiel1>0.) c+=(fondCiel(d)*.55+etoiles(d,2.*uTF/uHt)*.6)*uCiel1;
  vec3 z=-uPos*uCam; vec2 ce=z.z>0.?z.xy/(z.z*uTF):vec2(9.); vec2 q=vec2(n.x*uAsp,n.y)-ce; float r=length(q);
  if(uEcl>0.) c+=uTeinte*uEcl*(.010/(r*r+uRay*uRay)+.06/(r+.05));
  if(uOnde1>0.){ float an=atan(q.y,q.x); float st=textureLod(uDet,vec2(an/6.2831853*2.,.1+uT*.01),2.).x+textureLod(uDet,vec2(an/6.2831853*7.,.6-uT*.02),2.).y; c+=uTeinte*uOnde1*pow(sat(.62+st*.9),3.)*exp(-r*1.3)*2.; }
  o=vec4(c,1e9);
}`);

const SIM = {};
// Texte → positions des grains. w = rang de la lettre (0..1), ou -1 pour la poussière
const toile = document.createElement('canvas'); toile.width = 2048; toile.height = 640;
const ctxT = toile.getContext('2d', { willReadFrequently: true });
const POLICE = '"Jost", "Futura", "Century Gothic", "Segoe UI", sans-serif';
function ciblesTexte(texteBrut, o = {}) {
  const texte = texteBrut.trim().replace(/\s+/g, ' ').slice(0, 28);
  const N = NP.cote * NP.cote, buf = new Float32Array(N * 4), R = hasard('grains');
  const larg = o.larg || 11.5;
  let pts = null, ordre = null, lt = 0, ht = 0;
  if (texte) {
    const W = toile.width, H = toile.height;
    ctxT.fillStyle = '#000'; ctxT.fillRect(0, 0, W, H); ctxT.fillStyle = '#fff';
    ctxT.textAlign = 'left'; ctxT.textBaseline = 'alphabetic';
    let t = 430; ctxT.font = `500 ${t}px ${POLICE}`;
    const esp = (x) => { try { ctxT.letterSpacing = x * .035 + 'px'; } catch {} };
    esp(t); const l0 = ctxT.measureText(texte).width; t = Math.min(430, (t * (W - 90)) / l0);
    ctxT.font = `500 ${t}px ${POLICE}`; esp(t);
    const l = ctxT.measureText(texte).width, x0 = (W - l) / 2;
    lt = l; ht = t * .7; const m = ctxT.measureText(texte), y0 = H / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    ctxT.fillText(texte, x0, y0);
    const im = ctxT.getImageData(0, 0, W, H).data; pts = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (im[(y * W + x) * 4] < 128) continue;
      const bord = im[(y * W + Math.min(W - 1, x + 5)) * 4] < 128 || im[(y * W + Math.max(0, x - 5)) * 4] < 128 || im[(Math.min(H - 1, y + 5) * W + x) * 4] < 128 || im[(Math.max(0, y - 5) * W + x) * 4] < 128;
      pts.push(x, y); if (bord) pts.push(x, y, x, y);
    }
    // Rang de chaque lettre selon sa position, dans le sens de lecture
    const rtl = /[\u0590-\u08FF]/.test(texte), li = [...texte], vis = li.filter((c) => c !== ' ').length;
    const bornes = []; let ac = '', rang = 0;
    for (const c of li) { const a = ctxT.measureText(ac).width; ac += c; const b = ctxT.measureText(ac).width; if (c !== ' ') bornes.push([a, b, rang++]); }
    ordre = (x) => { let u = x - x0; if (rtl) return Math.min(vis - 1, Math.floor(((l - u) / l) * vis)) / Math.max(1, vis); for (const [a, b, k] of bornes) if (u < b) return k / Math.max(1, vis); return (vis - 1) / Math.max(1, vis); };
  }
  const gros = pts ? Math.min(1.5, .95 * toile.width / Math.max(60, lt)) : 1, n = pts ? pts.length / 2 : 0, ech = (larg / toile.width) * gros, part = o.part ?? .80; SIM.large = lt * ech; SIM.haut = ht * ech;
  for (let i = 0; i < N; i++) {
    const j = i * 4;
    if (n && R() < part) {
      const k = Math.floor(R() * n) * 2, x = pts[k] + R(), y = pts[k + 1] + R();
      buf[j] = (x - toile.width / 2) * ech; buf[j + 1] = (toile.height / 2 - y) * ech + (o.haut ?? .55); buf[j + 2] = (R() - .5) * .16; buf[j + 3] = ordre(x);
    } else if (n || o.vide) { // poussière autour
      buf[j] = R.gauss() * 7; buf[j + 1] = R.gauss() * 3.4; buf[j + 2] = R.gauss() * 4 - 1.5; buf[j + 3] = -1;
    } else { // rien d'écrit : un anneau qui attend
      const a = R() * 6.2831853, q = R() < .82, r = q ? 2.55 + R.gauss() * .10 + Math.sin(a * 5) * .02 : 2.55 + R.gauss() * 1.7;
      buf[j] = Math.cos(a) * r * 1.35; buf[j + 1] = Math.sin(a) * r * .46 + .55 + Math.cos(a) * .35; buf[j + 2] = Math.sin(a) * r * .9; buf[j + 3] = q ? .5 : -1;
    }
  }
  return buf;
}
function preparerSim() {
  const c = NP.cote;
  SIM.nom = texture(c, c, '32');
  SIM.a = cible(c, c, '32', { n: 2 }); SIM.b = cible(c, c, '32', { n: 2 });
  SIM.neuf = true;
}
function poserTexte(tex, buf) { gl.bindTexture(gl.TEXTURE_2D, tex.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, tex.w, tex.h, gl.RGBA, gl.FLOAT, buf); }
function avancerSim(dt, t, souris) {
  const pas = Math.max(1, Math.min(4, Math.ceil(dt / .017)));
  for (let i = 0; i < pas; i++) {
    vers(SIM.b);
    utiliser(P_SIM, { uP: SIM.a.tex[0], uV: SIM.a.tex[1], uNom: SIM.nom, uN3: Q.n3, uDt: Math.min(dt / pas, .02), uT: t, uSouris: souris, uInit: SIM.neuf ? 1 : 0 });
    plein(); SIM.neuf = false;
    [SIM.a, SIM.b] = [SIM.b, SIM.a];
  }
}
