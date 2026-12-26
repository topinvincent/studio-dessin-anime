// Slime en temps réel : volume calculé dans un shader WebGL (surface en relief, transparence, reflets, inclusions),
// et petite physique de gelée (ressorts) pour l'écrasement, l'étirement et les rebonds.
import { NEUTRE } from './expressions.js';
export const COULEURS = [
  ['Myrtille', '#4a5cf0'], ['Lagon', '#12b5d6'], ['Menthe', '#2fd39a'], ['Pomme', '#7ed321'], ['Citron', '#ffd21f'], ['Mandarine', '#ff8a1f'],
  ['Fraise', '#ff3b5c'], ['Bonbon', '#ff6fc0'], ['Raisin', '#9a4dff'], ['Chocolat', '#8a5236'], ['Lait', '#f3f0ff'], ['Réglisse', '#2a2740'],
];
export const MATIERES = ['Transparent', 'Crémeux', 'Nacré', 'Métal', 'Lumineux'];
export const DEDANS = ['Rien', 'Paillettes', 'Bulles', 'Billes', 'Étoiles', 'Cœurs'];
export const FORMES = ['Boule', 'Flaque', 'Cube', 'Grand'];
export const TETES = ['Rien', 'Oreilles de chat', 'Antennes', 'Cornes', 'Feuilles'];
export const YEUX = [['Turquoise', '#18c9c0'], ['Bleu', '#3d7bff'], ['Vert', '#3fbf4a'], ['Noisette', '#a8662c'], ['Violet', '#9a4dff'], ['Rose', '#ff4f9a'], ['Doré', '#f2a900']];
export const DEFAUT = { c1: 0, c2: 8, matiere: 0, dedans: 1, forme: 0, tete: 4, yeux: 0, taille: 1 };

const rgb = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const VISAGE_Y = [1.0, .74, 1.0, 1.32], YEUX_Z = [.72, .76, .66, .58], BOUCHE_Z = [.95, 1.02, .83, .82];

const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;
uniform vec2 R; uniform float T,nuit;
uniform vec3 c1,c2,iris,encre; uniform int mat,ded,forme,tete;
uniform float sy,saut,rot,visY,tailleO; uniform vec2 pench,oreilles; uniform float bras;
uniform vec4 creux; uniform vec4 tire; uniform vec3 ancre; uniform float onde;
uniform vec4 paupG,paupD,sourcil,bouche,boucheB,teinte; uniform vec3 motif; uniform vec2 regard,gouttes; uniform vec4 pose,filA; uniform vec2 filB; uniform float eclat_,cote; uniform vec4 bol; uniform vec3 bolC; uniform float moue,pupille,zO,zB,joue,gonfle;
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 h3(vec3 p){return vec3(h1(p),h1(p+31.7),h1(p+77.3));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float cap(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(r1,r2,h);}
// repère du slime au repos (sans écrasement, penché ni rotation)
// pose : position de la base (xy) et angle ; ro(a) tourne de -a
vec3 local(vec3 p){p.xy=ro(pose.z)*(p.xy-pose.xy);p.y-=saut;float e=inversesqrt(sy);p.y/=sy;p.xz/=e;p.xz-=pench*p.y*p.y*.35;p.xz=ro(rot)*p.xz;return p;}
float corps(vec3 q){
 float d;
 if(forme==0) d=smin(ell(q-vec3(0,.84,0),vec3(1.02,.9,.95)),ell(q-vec3(0,.06,0),vec3(1.28,.2,1.15)),.42);
 else if(forme==1) d=smin(ell(q-vec3(0,.52,0),vec3(1.12,.68,1.)),ell(q-vec3(0,.05,0),vec3(1.55,.2,1.3)),.5);
 else if(forme==2){vec3 b=abs(q-vec3(0,.82,0))-vec3(.6,.5,.5);d=length(max(b,0.))+min(max(b.x,max(b.y,b.z)),0.)-.32;d=smin(d,ell(q-vec3(0,.05,0),vec3(1.2,.16,1.08)),.3);}
 else d=smin(smin(ell(q-vec3(0,1.3,0),vec3(.8,.78,.74)),ell(q-vec3(0,.62,0),vec3(.96,.72,.88)),.35),ell(q-vec3(0,.05,0),vec3(1.25,.18,1.1)),.4);
 // plis épais en bas et grosses coulures
 float an=atan(q.x,q.z);
 d-=.035*sin(an*7.+sin(q.y*5.)*1.2)*exp(-q.y*3.2);
 return smax(d,-q.y,.12);
}
const float ECART=.36;
float rO(){return .262*tailleO;}
vec4 paupiere(float x){return x>0.?paupD:paupG;}
vec2 sourc(float x){return x>0.?sourcil.zw:sourcil.xy;}
// contour de la bouche vu de face : négatif dedans
void bords(vec2 m,out float yu,out float yl,out float g){float w=bouche.x,x=clamp(m.x,-w,w),x2=x*x/(w*w),k=pow(max(0.,1.-x2),.62);
 yu=bouche.y*(x2-.5)*w+bouche.z*bouche.w*k+boucheB.x*x+boucheB.y*sin(x*34.);yl=yu-bouche.z*k;g=1./sqrt(1.+pow(2.*bouche.y*x/w,2.)+bouche.z*bouche.z*6.*x2/(w*w));}
float levres(vec2 m){float yu,yl,g;bords(m,yu,yl,g);float v=max(m.y-yu,yl-m.y);v*=mix(g,1.,smoothstep(0.,.07,v));float h=abs(m.x)-bouche.x;return h>0.?length(vec2(h,max(v,0.))):max(v,h);}
vec2 posB(vec3 q){return q.xy-vec2(0.,visY-.41);}
float langue(vec3 q){if(bouche.z<.04)return 9.;vec2 m=posB(q);float bas=-bouche.y*.5*bouche.x-bouche.z*(1.-bouche.w),o=boucheB.z;
 vec3 l=vec3(m.x,m.y-bas-bouche.z*.1,q.z-zB+.15);float d=ell(l,vec3(bouche.x*.66,min(bouche.z*.36,.09),.15));
 if(o>.01){vec3 a=vec3(0.,.0,.0),c=vec3(0.,-.03-.12*o,.08+.17*o),pa=l*vec3(.62,1.,1.)-a;float h=clamp(dot(pa,c)/dot(c,c),0.,1.);d=smin(d,length(pa-c*h)-mix(.05,.062,h),.05);}
 return d+.01*exp(-m.x*m.x*1100.);}
float dents(vec3 q){if(bouche.z<.04||boucheB.w<.05)return 9.;vec2 m=posB(q);float yu,yl,g;bords(m,yu,yl,g);
 float bas=boucheB.w>1.5?yl-.02:yu-.062*min(boucheB.w,1.);float d=max(max(m.y-yu-.02,bas-m.y),abs(m.x)-bouche.x);
 float t=.098,c=(fract(m.x/t+.5)-.5)*t;float z=abs(q.z-zB+.115+m.x*m.x*.6)-.035;d=smax(smax(d,z,.03),abs(c)-t*.5+.002,.025);
 if(boucheB.w>1.5)d=smax(d,.004-abs(m.y-.5*(yu+yl)),.02);return d*.8;}
float globe(vec3 q){vec3 e=vec3(abs(q.x)-ECART,q.y-visY,q.z-zO);float r=rO();if(length(e)>r+.2)return length(e)-r;
 vec3 g=normalize(vec3(regard.x*sign(q.x),regard.y,1.));return smin(length(e)-r,length(e-g*r*.42)-r*.63,.03);}
float slime(vec3 p){
 vec3 q=local(p);float d=corps(q);
 bool pres=d<.24;
 if(pres&&q.z>.15&&abs(q.y-visY)<.8){
  vec4 paup=paupiere(q.x);vec2 so=sourc(q.x);
  // orbites, paupières et sourcils : la même matière que le corps
  vec3 e=vec3(abs(q.x)-ECART,q.y-visY,q.z-zO);float r=rO(),l=length(e);
  d=smin(d,l-r*.96,.13);d=smax(d,-(l-r-.012),.03);
  float ph=atan(e.y,max(e.z,.001)),co=paup.z*e.x*e.x+paup.w*e.x;
  float co2=abs(l-r-.03)-.019;
  float hau=smax(co2,(paup.x+co-ph)*r,.05),bas=smax(co2,(ph-paup.y-co)*r,.05);
  if(e.z<0.){hau=co2;bas=co2;}
  d=smin(d,min(hau,bas),.035);
  vec3 b=e-vec3(0.,r+.12+so.y,.07);b.xy=ro(so.x)*b.xy;b.y+=b.x*b.x*1.6;d=smin(d,length(vec3(max(abs(b.x)-.115,0.),b.y,b.z))-.044*(1.-2.*abs(b.x)),.05);
  // joues gonflées
  if(gonfle>.02){vec3 j=e-vec3(.2,-.36,-.02);d=smin(d,length(j)-.1-.12*gonfle*(1.+cote*sign(q.x)),.16);}
  // bouche creusée, bord ourlé
  float m=levres(posB(q)),pr=q.z-zB;
  d-=(.026+.07*moue)*exp(-pow((m-.03)/(.042+.03*moue),2.))*smoothstep(-.3,-.05,pr);
  float cav=max(m-.006,-pr-.34);d=smax(d,-cav,.04);
  // larmes et goutte de sueur, en relief
  if(gouttes.x>.02){for(int i=0;i<2;i++){float f=fract(T*.45+float(i)*.5+(q.x>0.?.23:0.));vec2 g=vec2(e.x-.05,e.y+r*.9+f*.55);g.y*=g.y>0.?.6:1.;d-=.05*gouttes.x*smoothstep(.0,.15,f)*smoothstep(1.,.8,f)*smoothstep(.062,.0,length(g));}}
  if(gouttes.y>.02&&q.x>0.){float f=fract(T*.3);vec2 g=vec2(e.x-.3,e.y-.2+f*.22);g.y*=g.y>0.?.55:1.;d-=.05*gouttes.y*smoothstep(1.,.75,f)*smoothstep(.07,.0,length(g));}
 }
 if(!pres&&q.y<visY+.15)d-=.1;
 float o=q.x>0.?oreilles.y:oreilles.x;vec3 m=vec3(abs(q.x),q.y-visY-.62,q.z);
 if(tete==1){vec3 e=m-vec3(.5,-.12,0);e.xy=ro(-.45-o)*e.xy;float t=clamp(e.y/.62,0.,1.);d=smin(d,(length(vec3(e.x,e.y-t*.62,e.z*1.7))-mix(.27,.045,t))*.7,.16);}
 else if(tete==2){vec3 e=m-vec3(.3,-.02,0);e.xy=ro(-.3-o)*e.xy;e.x-=.18*e.y*e.y;d=smin(d,cap(e,vec3(0,-.1,0),vec3(0,.6,0),.065,.045),.14);d=smin(d,length(e-vec3(0,.68,0))-.135,.08);}
 else if(tete==3){vec3 e=m-vec3(.48,-.14,.05);e.xy=ro(-.35-o)*e.xy;e.x+=.5*e.y*e.y;d=smin(d,cap(e,vec3(0),vec3(0,.52,0),.17,.03)*.8,.12);}
 else if(tete==4){vec3 e=m-vec3(.36,-.06,0);e.xy=ro(-.62-o)*e.xy;float w=.2*sin(clamp(e.y/.92,0.,1.)*3.1)+.035;float l=(length(vec3(e.x*.21/w,e.y-clamp(e.y,0.,.86),e.z*2.4))-.2)*.42;l+=.012*exp(-abs(e.x)*40.);d=smin(d,l,.1);}
 vec3 b=vec3(abs(q.x),q.y,q.z)-vec3(forme==3?.86:1.,.62,.32);if(q.x>0.)b.y-=bras*.42;
 d=smin(d,length(b)-.17,.22);
 vec3 c=p-creux.xyz;float r2=dot(c,c);d+=creux.w*(exp(-r2*9.)-.35*exp(-r2*2.2));
 if(tire.w>.01){vec3 pa=p-ancre,ba=tire.xyz-ancre;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-4),0.,1.);float L=length(ba);
  float g=mix(.34,.2,h)-min(L*.09,.13)*sin(h*3.14);d=smin(d,length(pa-ba*h)-g*tire.w,.3*tire.w+.01);}
 // fils collés à l'ancienne paroi (filA : ancre et tangente, filB.x : épaisseur)
 if(filB.x>.01){vec2 dx=vec2(cos(pose.z),sin(pose.z));vec3 fin=vec3(pose.xy+vec2(-dx.y,dx.x)*.14,0.);
  for(int i=0;i<3;i++){float u=float(i)-1.;vec3 A=vec3(filA.xy+filA.zw*u*.72,.12*u);vec3 B=fin+vec3(dx*u*.62,0.);vec3 pa=p-A,ba=B-A;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-4),0.,1.);
   float cu=1.-smoothstep(.0,.55,filB.x);h=h<.5?min(h,.5*(1.-cu)):max(h,1.-.5*(1.-cu));
   float g=(.075+.24*pow(abs(h-.45)*1.9,2.2))*min(filB.x*3.,1.)*(i==1?1.:.75);d=smin(d,length(pa-ba*h-vec3(0.,-.05*sin(h*3.14),0.))-g,.14);}}
 // bouchée qui descend
 if(bol.w>.01)d=smin(d,length((q-bol.xyz)*vec3(.8,1.,1.))-bol.w*1.75,.3);
 // gouttes projetées par les secousses
 if(eclat_>.03){for(int i=0;i<4;i++){float u=float(i),a=u*1.65+T*2.6;float R1=.86+.62*eclat_+.08*sin(T*9.+u*2.);vec3 c=q-vec3(cos(a)*R1,.85+.55*sin(T*4.+u*1.9),-.15-abs(sin(a))*R1*.5);d=smin(d,length(c)-(.09+.03*sin(u*4.))*min(eclat_*1.6,1.),.16);}}
 d+=onde*sin(q.y*9.-T*17.)*.022;
 d+=.007*sin(q.x*6.+T*1.1)*sin(q.y*5.-T*.9)*sin(q.z*6.+T*.7);
 return d;
}
float map(vec3 p){float d=slime(p);vec3 q=local(p);if(q.z>.0)d=min(d,min(globe(q),min(langue(q),dents(q))));return d;}
vec3 normale(vec3 p){vec2 e=vec2(.0035,-.0035);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
float boite(vec2 p,vec2 b,float s){vec2 d=abs(p)-b;return smoothstep(s,-s,length(max(d,0.))+min(max(d.x,d.y),0.));}
// lumière de studio reflétée dans le slime
vec3 env(vec3 r){
 vec3 c=mix(vec3(.62,.42,.3),vec3(.95,.97,1.1),smoothstep(-.5,.9,r.y));c=mix(c,mix(vec3(.05,.05,.14),vec3(.2,.24,.5),smoothstep(-.4,1.,r.y)),nuit);
 vec2 a=vec2(r.x,r.z)/max(r.y+.35,.05);
 float w=boite(a-vec2(-.72,.5),vec2(.2,.27),.05)*step(.05,r.y);w*=1.-.75*(boite(a-vec2(-.72,.5),vec2(.018,1.),.012)+boite(a-vec2(-.72,.5),vec2(1.,.018),.012));
 float s=smoothstep(.16,.0,abs(r.x-.8))*smoothstep(-.3,.1,r.y)*smoothstep(.8,.3,r.y);
 return c+(w*5.+s*1.1)*mix(vec3(1.,.97,.92),vec3(.6,.7,1.),nuit);
}
vec3 fond(vec2 uv,vec3 ro_,vec3 rd){
 vec3 j=mix(vec3(1.,.72,.5),vec3(1.,.87,.74),smoothstep(-1.4,1.6,uv.y));vec3 n=mix(vec3(.035,.045,.14),vec3(.1,.13,.34),smoothstep(-1.4,1.6,uv.y));
 vec3 c=mix(j,n,nuit)*(1.-.12*dot(uv,uv)*.25);
 if(rd.y<-.001){vec3 g=ro_+rd*(-ro_.y/rd.y);float ha=max(0.,pose.y)+saut;vec2 z=g.xz-vec2(.12+pose.x,-.1);float l=length(z*vec2(.72,.86)/(1.+ha*.3));
  float so=smoothstep(1.5,.35,l)*(1.-min(ha,1.)*.8)*smoothstep(.0,.8,cos(pose.z)+min(ha,.4));
  c*=mix(vec3(1.),mix(vec3(.45,.33,.36),c1*.7+.18,.45),so*.75);
  c+=c1*(mat==4?.5+nuit*.5:.16)*smoothstep(1.9,.6,l)*(1.-min(ha,1.)*.7);}
 return c;
}
float coeur(vec2 p){p.y+=.35;p.x=abs(p.x);p*=.95;if(p.y+p.x>1.)return length(p-vec2(.25,.75))-.3536;return sqrt(min(dot(p-vec2(0,1),p-vec2(0,1)),dot(p-.5*max(p.x+p.y,0.),p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y);}
float etoile(vec2 p){float a=atan(p.x,p.y),k=6.2832/5.;a=mod(a+k*.5,k)-k*.5;p=length(p)*vec2(cos(a),abs(sin(a)));vec2 A=vec2(.9,0),B=vec2(.36,.262);vec2 e=B-A;return dot(p-A,normalize(vec2(-e.y,e.x)))*-1.;}
// ce qui flotte dans le slime : la cellule est cherchée le long du rayon
vec4 inclusion(vec3 q,vec3 rd){
 q.xy=ro(.62)*q.xy;q.yz=ro(.81)*q.yz;rd.xy=ro(.62)*rd.xy;rd.yz=ro(.81)*rd.yz;
 float T1=ded==1?.085:(ded==2?.27:.36);vec3 id=floor(q/T1),h=h3(id+3.);
 if(ded==1){vec3 c=(id+.3+.4*h)*T1-q;float t=dot(c,rd);float d=length(c-rd*t);vec3 n=normalize(h3(id+9.)-.5);
  float e=pow(abs(dot(n,normalize(vec3(sin(T*.5+h.x*6.)*.3-.3,.75,.6)))),14.);
  float k=smoothstep(.021,.012,d)*step(.35,h.z);return vec4(mix(vec3(1.,.85,.5),mix(vec3(1.),c2*1.4+.35,h.y),.7)*(.35+3.6*e),k*(.3+.7*e));}
 if(h.z<.45)return vec4(0);
 vec3 c=(id+.36+.28*h)*T1;if(ded==2)c.y+=.03*sin(T*.8+h.x*9.);c-=q;float t=dot(c,rd);vec3 v=c-rd*t;float d=length(v);
 if(ded==2){float r=.03+.05*h.x;float k=d/r;if(k>1.)return vec4(0);v.yz=v.yz*ro(.81);v.xy=v.xy*ro(.62);float hi=smoothstep(.35,.1,length(v.xy/r-vec2(.38,-.42)));return vec4(vec3(1.),pow(k,5.)*.5+hi*.9);}
 vec3 col=.5+.5*cos(6.2832*(h.y+vec3(0.,.33,.67)));col=mix(col*col,vec3(1.),.25);
 if(ded==3){float r=.06+.045*h.x;float k=d/r;if(k>1.)return vec4(0);v.yz=v.yz*ro(.81);v.xy=v.xy*ro(.62);vec3 n=normalize(vec3(-v.xy,sqrt(max(0.,r*r-d*d))));return vec4(col*(.35+.75*max(0.,dot(n,normalize(vec3(-.5,.8,.6)))))+pow(max(0.,dot(n,normalize(vec3(-.4,.6,.8)))),40.),smoothstep(1.,.93,k));}
 v.yz=v.yz*ro(.81);v.xy=v.xy*ro(.62);vec2 u=ro(h.x*6.+T*.15)*v.xy/.1;float s=ded==4?etoile(u):coeur(ro(h.x*1.2-.6)*-v.xy/.13+vec2(0.,.5));
 vec3 cc=ded==4?mix(vec3(1.,.78,.15),vec3(1.,.95,.7),h.y):mix(vec3(1.,.06,.2),vec3(1.,.45,.65),h.y);
 return vec4(cc*(.8+.5*h.x),smoothstep(.06,-.04,s)*step(d,.17));
}
float eclat(vec3 n,vec3 rd,vec3 L,float k){return pow(max(0.,dot(n,normalize(L-rd))),k);}
vec3 oeil(vec3 q,vec3 n,vec3 rd,vec3 L){
 float s=sign(q.x),r=rO();vec3 e=vec3(q.x-ECART*s,q.y-visY,q.z-zO);
 vec3 g=normalize(vec3(regard,1.)),gx=normalize(cross(vec3(0,1,0),g)),gy=cross(g,gx);
 vec3 u=normalize(e);float dg=dot(u,g);vec2 w=vec2(dot(u,gx),dot(u,gy));
 // blanc de l'oeil : légèrement rosé vers les coins, humide
 float vn=noise(vec3(w*13.,s*3.)),ve=smoothstep(.06,.0,abs(vn-.5))*smoothstep(.62,1.,length(w))*.16;
 vec3 c=mix(vec3(.93,.93,.95),vec3(.9,.66,.64),smoothstep(.5,1.05,length(w))*.45);c=mix(c,vec3(.75,.12,.12),ve);
 // iris vu à travers la cornée : le rayon est dévié puis touche un disque en retrait
 vec3 rr=refract(rd,n,.75);float pl=.66*r;float t=(pl-dot(e,g))/min(dot(rr,g),-.15);vec3 h=e+rr*max(t,0.);vec2 i=vec2(dot(h,gx),dot(h,gy))/(r*.74);float R0=length(i);
 if(dg>.4){
  float an=atan(i.y,i.x),fi=noise(vec3(cos(an)*9.,sin(an)*9.,R0*2.5)),f2=noise(vec3(cos(an)*22.,sin(an)*22.,R0*4.+5.));
  float P=pupille;vec3 ir=iris*(.32+.95*fi*fi+.45*f2);ir=mix(ir,iris*1.5+vec3(.12,.1,.05),smoothstep(P+.26,P+.04,R0)*.5*f2+.1);
  // lumière qui traverse l'iris du côté opposé au reflet
  ir*=.55+1.5*smoothstep(-.2,.9,dot(i,normalize(vec2(.55,-.8))))*smoothstep(1.,.6,R0);
  ir*=mix(1.,.12,smoothstep(.72,1.,R0));
  float pu=smoothstep(P+.035,P-.035,R0);if(motif.x>.01){float hc=coeur(i/.95+vec2(0.,.52));ir=mix(ir,mix(vec3(.25,.0,.04),vec3(1.,.04,.18)*(1.1-.5*i.y),smoothstep(.05,-.05,hc)),motif.x);pu*=1.-motif.x;}
  if(motif.y>.01){float hc=etoile(i/.82);ir=mix(ir,mix(ir*.35,vec3(1.,.72,.12)*(1.25-.3*i.y),smoothstep(.05,-.05,hc)),motif.y);pu*=1.-motif.y;}
  if(motif.z>.01){float sp=sin(R0*17.-atan(i.y,i.x)-T*5.);ir=mix(ir,mix(vec3(.95),vec3(.03),smoothstep(-.2,.2,sp)),motif.z);pu*=1.-motif.z;}
  ir=mix(ir,vec3(.004),pu);
  c=mix(c,ir,smoothstep(1.06,.95,R0));
 }
 vec4 paup=paupiere(s);float ex=e.x*s,ph=atan(e.y,max(e.z,.001)),co=paup.z*ex*ex+paup.w*ex;
 float om=smoothstep(-.02,.42,paup.x+co-ph)*smoothstep(-.02,.22,ph-paup.y-co);
 c*=(.62+.45*max(0.,dot(u,L)))*mix(.22,1.,om);
 vec3 rf=reflect(rd,n);float F=.03+.9*pow(1.-max(0.,dot(n,-rd)),5.);
 return c+env(rf)*F*om+vec3(1.)*(2.2*smoothstep(.55,.8,eclat(n,rd,L,90.))+.55*smoothstep(.4,.7,eclat(n,rd,normalize(vec3(.55,-.1,.8)),160.)))*om;
}
void main(){
 float z=min(R.x/3.3,R.y/3.15);vec2 uv=(gl_FragCoord.xy-.5*R)/z;
 float a=.15;vec3 ww=vec3(0,-sin(a),-cos(a)),uu=vec3(1,0,0),vv=cross(uu,ww);vec3 ce=vec3(0,max(1.12,R.y/z*.5-.5),0);
 vec3 O=ce-ww*7.;vec3 rd=normalize(ww*7.+uu*uv.x+vv*uv.y);
 vec3 bg=fond(uv,O,rd),col=bg;
 vec2 ax=vec2(-sin(pose.z),cos(pose.z));vec3 oc=O-vec3(pose.xy+ax*(1.1+saut*.5),0);
 if(filB.x>.01)oc.xy=O.xy-.5*(pose.xy+ax+filA.xy);float b=dot(oc,rd),c=dot(oc,oc)-(filB.x>.01?filB.y:(tire.w>.01||eclat_>.03?6.2:3.9))-saut*1.5;float di=b*b-c;
 if(di>0.){
  float t=-b-sqrt(di),fin=-b+sqrt(di);bool ok=false;
  for(int i=0;i<64;i++){float d=map(O+rd*t);if(d<.0018){ok=true;break;}t+=d*.76;if(t>fin)break;}
  if(ok){
   vec3 p=O+rd*t,n=normale(p),q=local(p);
   vec3 L=normalize(vec3(-.5,.85,.55));
   float dS=slime(p),dG=q.z>0.?globe(q):9.,dL=q.z>0.?langue(q):9.,dD=q.z>0.?dents(q):9.;
   if(dD<dS&&dD<dG&&dD<dL){col=vec3(.93,.91,.84)*(.3+.75*max(0.,dot(n,L)))*smoothstep(-.24,-.03,q.z-zB)+.6*eclat(n,rd,L,70.);}
   else if(dG<dS&&dG<dL){col=oeil(q,n,rd,L);}
   else if(dL<dS){vec2 m=posB(q);float en=smoothstep(-.32,-.03,q.z-zB);col=mix(vec3(.5,.04,.08),vec3(.95,.22,.27),en)*(.3+.75*max(0.,dot(n,L)))*(.8+.35*noise(q*55.))*mix(.35,1.,en)+.55*eclat(n,rd,L,45.)*en;col*=1.-.4*exp(-m.x*m.x*1500.);}
   else {
   // grain gélatineux : fin relief de surface
   float e=.02;vec3 qb=q*(mat==1?5.:3.2)+vec3(0,T*.06,0);float n0=noise(qb);n=normalize(n+(vec3(noise(qb+vec3(e*4.,0,0)),noise(qb+vec3(0,e*4.,0)),noise(qb+vec3(0,0,e*4.)))-n0)*(mat==1?-1.1:-.75));
float ndv=max(0.,dot(n,-rd)),F=.04+.96*pow(1.-ndv,5.);
   vec3 r2=refract(rd,n,.75);
   // marbrure des deux couleurs
   float sw=noise(q*1.7+vec3(0,T*.05,0)+1.6*noise(q*2.3+4.));vec3 base=mix(c1,c2,smoothstep(.42,.66,sw));base=mix(base,teinte.rgb,teinte.a*smoothstep(-.1,.9,q.y));
   // traversée du volume : épaisseur et inclusions
   float ep=0.;vec4 inc=vec4(0);vec3 dl=normalize(local(p+r2*.01)-q);
   for(int i=0;i<13;i++){float s=.05+float(i)*.125;vec3 g=q+dl*s;if(corps(g)<0.){ep+=.125;
     if(ded>0&&inc.a<.95&&(ded!=1||i<7)){vec4 k=inclusion(g,dl);k.rgb*=mix(vec3(1.),base+.15,1.-exp(-s*1.1));inc.rgb+=(1.-inc.a)*k.a*k.rgb;inc.a+=(1.-inc.a)*k.a;}}}
   ep=mix(ep,max(ep,.62),smoothstep(-.05,.06,corps(q)));
   vec3 clair=mix(base,vec3(1.),.1);
   vec3 abso=(1.-min(base,vec3(.97)))*1.55+.1;vec3 tr=exp(-abso*ep);
   float lu=.5+.5*dot(n,L),occ=clamp(.35+q.y*.8,0.,1.);
   float sss=pow(clamp(dot(rd,normalize(L*vec3(1,-1,1)+n*.4))*.5+.5,0.,1.),3.)*exp(-ep*.8);
   vec3 rf=reflect(rd,n),ev=env(rf);
   vec3 der=mix(bg,vec3(1.),.12)*(.85+.3*n.y);
   vec3 cv;
   if(mat==0){cv=der*tr*.95+clair*(.2+.5*lu*lu)*(1.-tr*.6)*occ+base*sss*.5;cv+=base*.55*smoothstep(1.2,.0,q.y)*(1.-ep*.3)*.4;}
   else if(mat==1){cv=mix(clair,vec3(1.),.14)*(.2+.85*lu*lu)*mix(.6,1.,occ)+base*sss*.35;inc.a*=.75;inc.rgb*=.75;}
   else if(mat==2){vec3 na=.5+.5*cos(6.2832*(ndv*1.1+sw*1.3+vec3(0.,.33,.67)));cv=mix(clair*(.25+.8*lu*lu),na*(.35+.8*lu),.32)*mix(.65,1.,occ)+pow(1.-ndv,2.)*na*.35;cv+=.35*pow(max(0.,dot(rf,L)),6.);inc.a*=.8;inc.rgb*=.8;}
   else if(mat==3){cv=mix(base,vec3(1.),.12)*(ev*.85+.08)*mix(.55,1.,occ);inc*=.35;}
   else {float pu=.88+.12*sin(T*1.8);cv=base*(1.15+.9*exp(-ep*.7))*pu*mix(.8,1.,nuit)+pow(ndv,2.)*base*.55+pow(1.-ndv,3.)*mix(base,vec3(1.),.5)*.7;}
   cv=cv*(1.-inc.a)+inc.rgb*(.55+.6*lu);
   if(bol.w>.01&&q.z>0.){vec2 v=(q.xy-bol.xy)*vec2(.8,1.);float g=length(v)+.022*sin(v.x*31.+T)+.022*sin(v.y*27.-T*.7);cv=mix(cv,bolC*(.45+.7*lu),.72*smoothstep(bol.w*1.35,bol.w*.55,g)*min(bol.w*8.,1.));}
   float creuxB=0.,mat_=1.;
   if(q.z>.15){
    vec4 paup=paupiere(q.x);vec2 so=sourc(q.x);vec3 e=vec3(abs(q.x)-ECART,q.y-visY,q.z-zO);float r=rO(),l=length(e);
    // pommettes rosées, diffuses dans la matière
    vec2 j=vec2(abs(q.x)-.63,q.y-visY+.27)/vec2(.19,.12);cv=mix(cv,vec3(1.,.2,.3)*(.45+.6*lu),joue*.42*exp(-dot(j,j)*1.6));
    // plis et bord des paupières : ombre douce dans le creux
    float ph=atan(e.y,max(e.z,.001)),co=paup.z*e.x*e.x+paup.w*e.x,bo=min(abs(ph-paup.x-co),abs(ph-paup.y-co));
    float pa=smoothstep(r+.1,r+.03,l);cv*=1.-.5*pa*smoothstep(.16,.0,bo);mat_*=1.-.92*pa*smoothstep(.13,.02,bo);mat_*=1.-.6*smoothstep(.04,.0,abs(l-r-.06));cv*=1.-.2*smoothstep(.05,.0,abs(l-r-.07));
    vec2 b=e.xy-vec2(0.,r+.12+so.y);b=ro(so.x)*b;b.y+=b.x*b.x*1.6;float so1=smoothstep(.07,.02,length(vec2(max(abs(b.x)-.115,0.),b.y)));cv=mix(cv,cv*cv*.55+base*.05,so1*.7);mat_=1.-.75*so1;
    float dr=0.;if(gouttes.x>.02)for(int i=0;i<2;i++){float f=fract(T*.45+float(i)*.5+(q.x>0.?.23:0.));vec2 g=vec2(e.x-.05,e.y+r*.9+f*.55);g.y*=g.y>0.?.6:1.;dr=max(dr,gouttes.x*smoothstep(.0,.15,f)*smoothstep(1.,.8,f)*smoothstep(.058,.045,length(g)));}
    if(gouttes.y>.02&&q.x>0.){float f=fract(T*.3);vec2 g=vec2(e.x-.3,e.y-.2+f*.22);g.y*=g.y>0.?.55:1.;dr=max(dr,gouttes.y*smoothstep(1.,.75,f)*smoothstep(.062,.048,length(g)));}
    cv=mix(cv,cv*.45+vec3(.5,.62,.72)*(.35+.6*lu),dr);
    // intérieur de la bouche : chair sombre et humide, lèvres teintées
    float m=levres(posB(q)),pr=q.z-zB;creuxB=smoothstep(.012,-.012,m)*smoothstep(.05,-.04,pr);
    cv=mix(cv,cv*mix(vec3(1.),vec3(1.,.45,.5),.55),smoothstep(.075,.02,abs(m-.018)));mat_*=1.-.85*smoothstep(.03,.0,abs(m));
    vec3 ch=mix(vec3(.035,.002,.008),vec3(.5,.05,.09)+base*.06,smoothstep(-.3,.02,pr))*(.4+.8*lu);cv=mix(cv,ch,creuxB);
    if(bouche.z<.05)cv*=1.-.72*smoothstep(.026,.0,abs(m))*step(abs(posB(q).x),bouche.x+.02);
   }
   vec3 H=normalize(L-rd);float sp=pow(max(0.,dot(n,H)),mat==1?70.:260.);
   col=cv+mat_*((mat==3?vec3(0.):ev*F*(mat==1?.55:.95))+sp*(mat==1?.5:1.6)*(1.-creuxB*.6))+mat_*(ev-min(ev,vec3(1.3)))*(mat==1?.035:.13);
   col+=clair*pow(1.-ndv,2.5)*(mat==3?.0:.22)*(1.-creuxB);
   if(creuxB>.5)col=mix(col,cv,.75);
   }
  }
 }
 col=col/(1.+max(vec3(0.),col-.8)*.55);
 gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(.4545)),1.);
}`;

const ecartAngle = (a, b) => { const d = a - b; return Math.atan2(Math.sin(d), Math.cos(d)); };

export class Slime {
  constructor(canvas) {
    this.c = canvas; this.o = { ...DEFAUT }; this.t = 0; this.echelle = .8; this.n = 0; this.rate = 0;
    this.sy = { x: 1, v: 0 }; this.px = { x: 0, v: 0 }; this.oG = { x: 0, v: 0 }; this.oD = { x: 0, v: 0 }; this.cr = { x: 0, v: 0, p: [0, 1, 1], on: false };
    this.ti = { p: [0, 1, 0], v: [0, 0, 0], a: [0, 1, 0], k: 0, on: false, cible: [0, 1, 0] }; this.saut = 0; this.vs = 0; this.onde = 0; this.nuit = 0;
    this.f = { ...NEUTRE };
    // posture : quel bord de l'écran sert de sol (Q, en radians), où il est (b), son angle, et ce qui le retient
    this.cote = 0; this.bol = [0, 0, 0, 0]; this.bolC = [.4, .2, .1];
    this.ang = 0; this.Q = 0; this.b = [0, 0]; this.vb = [0, 0]; this.va = 0; this.phase = 0; this.tp = 0; this.depuis = 0; this.fil = { k: 0, p: [0, 0], t: [1, 0] }; this.incl = 0; this.energie = 0; this.evenement = () => {};
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.gl = null; });
    canvas.addEventListener('webglcontextrestored', () => this.init());
    this.init();
  }
  init() {
    const gl = this.c.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) return; const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const p = gl.createProgram(), v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error('Slime : ' + (gl.getShaderInfoLog(f) || gl.getProgramInfoLog(p))); return; }
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; this.u[k] = gl.getUniformLocation(p, k); }
    this.gl = gl;
  }
  get visY() { return VISAGE_Y[this.o.forme]; }
  // point de l'écran <-> monde, dans le plan du slime
  vue() { const r = this.c.getBoundingClientRect(), z = Math.min(r.width / 3.3, r.height / 3.15); return { r, z, cy: Math.max(1.12, r.height / z * .5 - .5) }; }
  // coordonnées propres au slime (pieds en 0,0, tête vers +y), quelle que soit sa posture
  versLocal(x, y) { const c = Math.cos(this.ang), s = Math.sin(this.ang), X = x - this.b[0], Y = y - this.b[1]; return [c * X + s * Y, -s * X + c * Y]; }
  versMonde(x, y) { const c = Math.cos(this.ang), s = Math.sin(this.ang); return [this.b[0] + c * x - s * y, this.b[1] + s * x + c * y]; }
  monde(x, y) { const { r, z, cy } = this.vue(); return this.versLocal((x - r.left - r.width / 2) / z, cy - (y - r.top - r.height / 2) / z / Math.cos(.15)); }
  ecran(lx, ly) { const { r, z, cy } = this.vue(), [x, y] = this.versMonde(lx, ly); return [r.left + r.width / 2 + x * z, r.top + r.height / 2 - (y - cy) * z * Math.cos(.15)]; }
  // milieu du bord qui sert de sol
  base(q) { const { r, z, cy } = this.vue(), W = r.width / z / 2, H = r.height / z / 2, c = Math.cos(q), s = Math.sin(q); return Math.abs(s) > .7 ? [Math.sign(s) * (W - .3), cy - .1] : c > 0 ? [0, 0] : [0, cy + H - .75]; }
  // la gravité désigne un autre bord : il reste collé un instant, puis tombe
  viser(q) { q = Math.round(q / (Math.PI / 2)) * (Math.PI / 2); if (Math.abs(ecartAngle(q, this.Q)) < .1) return; this.Q = q; if (this.phase === 0) this.coller(); }
  coller() { this.phase = 1; this.tp = 0; this.depuis = Math.round(this.ang / (Math.PI / 2)) * (Math.PI / 2); this.incl = 0; this.evenement('colle'); }
  // la page a tourné de d : dans la vraie vie, lui n'a pas bougé
  tourner(d) { this.ang += d; this.Q += d; this.depuis += d; const c = Math.cos(d), s = Math.sin(d), { cy } = this.vue(), t = (x, y) => [c * x - s * y, s * x + c * y], [x, y] = t(this.b[0], this.b[1] - cy); this.b = [x, y + cy]; this.vb = t(...this.vb); this.fil.k = 0; if (this.phase === 0) this.coller(); }
  pencher(gx, gy) { if (this.phase) { this.incl = 0; return; } const c = Math.cos(this.ang), s = Math.sin(this.ang), l = c * gx + s * gy; this.incl = Math.abs(l) < .08 ? 0 : Math.max(-.3, Math.min(.3, l * .42)); }
  secouer(fx, fy, fz, dt) { const c = Math.cos(this.ang), s = Math.sin(this.ang), m = Math.hypot(fx, fy, fz); this.px.v += (c * fx + s * fy) * dt * 1.5; this.sy.v += (-s * fx + c * fy) * dt * .8; if (m > 7) { this.energie = Math.min(1.3, this.energie + (m - 7) * dt * .14); this.onde = Math.min(1, this.onde + m * dt * .12); } }
  chute(h) {
    const Q = this.Q, n = [Math.sin(Q), -Math.cos(Q)], [tx, ty] = this.base(Q);
    if (this.phase === 0) { this.b = [tx, ty]; this.ang = Q; this.fil.k = Math.max(0, this.fil.k - h * 3); return; }
    if (this.phase === 1) {
      const [x, y] = this.base(this.depuis), q = this.depuis, e = Math.min(1, (this.tp += h) / .8), k = e * e; this.fil = { k: Math.min(1, e * 2), p: [x, y], t: [Math.cos(q), Math.sin(q)] };
      this.b = [x + n[0] * .5 * k - Math.sin(q) * .25 * k, y + n[1] * .5 * k + Math.cos(q) * .25 * k]; this.ang = q + ecartAngle(Q, q) * .22 * k; this.px.v += (n[0] * Math.cos(q) + n[1] * Math.sin(q)) * 9 * h;
      if (e >= 1) { this.phase = 2; this.vb = [n[0] * 1.3, n[1] * 1.3]; this.va = 0; this.evenement('lache'); } return;
    }
    const dx = tx - this.b[0], dy = ty - this.b[1], t = [-n[1], n[0]], dt = dx * t[0] + dy * t[1]; let vn = this.vb[0] * n[0] + this.vb[1] * n[1], vt = this.vb[0] * t[0] + this.vb[1] * t[1], dn = dx * n[0] + dy * n[1];
    const l = Math.hypot(this.b[0] - this.fil.p[0], this.b[1] - this.fil.p[1]); this.fil.k = Math.min(this.fil.k, Math.max(0, 1.25 - l / 1.9)) * (l > 1.2 ? Math.exp(-h * 3) : 1);
    vn += 15 * this.retenue(l) * h; vt += (dt * 38 - vt * 8.5) * h; dn -= vn * h; const st = vt * h;
    this.b = [this.b[0] + n[0] * vn * h + t[0] * st, this.b[1] + n[1] * vn * h + t[1] * st];
    const a = ecartAngle(Q, this.ang); this.va += (a * 62 - this.va * 11) * h; this.ang += this.va * h;
    if (dn <= 0) { this.b[0] += n[0] * dn; this.b[1] += n[1] * dn; if (vn > 1.6) { this.sy.v -= Math.min(6.5, vn * 1.5); this.onde = 1; this.evenement('plouf', vn); } vn = vn > 1.6 ? -vn * .2 : 0; if (Math.abs(a) < .03 && Math.abs(dt) < .03 && !vn) { this.phase = 0; this.ang = Q; this.va = 0; } }
    this.vb = [n[0] * vn + t[0] * vt, n[1] * vn + t[1] * vt];
  }
  retenue(l) { return this.fil.k > .05 ? Math.max(.3, 1 - .8 * this.fil.k) : 1; }
  profondeur(x, y) { const w = [1.05, 1.2, .95, .95][this.o.forme], h = [.95, .75, .9, 1.15][this.o.forme]; const k = 1 - (x / w) ** 2 - ((y - h * .9) / h) ** 2; return k > 0 ? Math.sqrt(k) * .95 : -1; }
  dessus(x, y) { return this.profondeur(x, y) >= 0; }
  appuyer(x, y) { const z = this.profondeur(x, y); this.cr.p = [...this.versMonde(x, y + this.saut), Math.max(0, z)]; this.cr.on = z >= 0; this.sy.v -= 1.6; this.px.v -= x * 1.1; this.onde = Math.min(1, this.onde + .5); }
  glisser(x, y) {
    const z = this.profondeur(x, y);
    if (!this.ti.on && z >= 0) { this.cr.p = [...this.versMonde(x, y + this.saut), z]; return false; }
    if (this.phase) return false;
    if (!this.ti.on) { this.ti.on = true; this.cr.on = false; this.tl = [x * .72, Math.max(.35, y * .8)]; this.ti.a = [...this.versMonde(...this.tl), .25]; this.ti.p = [...this.ti.a]; this.ti.v = [0, 0, 0]; }
    const a = this.tl, dx = x - a[0], dy = Math.max(.15, y) - a[1], l = Math.hypot(dx, dy), m = Math.min(1, 1.15 / (l || 1)); this.ti.cible = [...this.versMonde(a[0] + dx * m, a[1] + dy * m), .35]; return true;
  }
  relacher() { const t = this.ti.on; this.cr.on = false; this.ti.on = false; if (t) { this.onde = 1; this.sy.v += 2.2; this.px.v -= this.etirement()[0] * 4; } return t; }
  etirement() { const c = Math.cos(this.ang), s = Math.sin(this.ang), X = this.ti.p[0] - this.ti.a[0], Y = this.ti.p[1] - this.ti.a[1]; return [c * X + s * Y, -s * X + c * Y]; }
  sauter(v = 3) { if (this.saut <= 0 && !this.phase) { this.vs = v; this.sy.v += 3.5; } }
  avancer(dt, E) {
    const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
    const res = (s, c, k, a) => { s.v += (-(s.x - c) * k - s.v * a) * h; s.x += s.v * h; };
    if (this.phase && this.ti.on) this.ti.on = false;
    const [etir, haut] = this.ti.on ? this.etirement() : [0, 0], colle = this.phase === 1 ? .16 * Math.min(1, this.tp / .8) : 0;
    for (let i = 0; i < n; i++) {
      this.t += h; this.chute(h); this.energie = Math.max(0, this.energie - h * .55); const resp = Math.sin(this.t * (E.dort ? 1.3 : 2.2)) * (E.dort ? .035 : .018);
      res(this.sy, 1 + resp + this.f.ec + colle + (this.cr.on ? -.05 : 0) + haut * .1 - (E.dort ? .12 : 0) + (E.rond ? -.08 : 0), 170, 6.5); this.sy.x = Math.min(1.35, Math.max(.6, this.sy.x));
      res(this.px, etir * .22 + this.f.px + this.incl + this.f.tremble * Math.sin(this.t * 47) * .035 + (E.rire ? Math.sin(this.t * 17) * .05 : 0), 110, 5.5); this.px.x = Math.max(-.5, Math.min(.5, this.px.x));
      res(this.oG, -this.f.or * .0 + this.f.or + Math.sin(this.t * 1.3) * .05 - this.px.v * .05, 130, 6); res(this.oD, -this.f.or * .0 + this.f.or + Math.sin(this.t * 1.3 + .5) * .05 + this.px.v * .05, 130, 6);
      res(this.cr, this.cr.on ? .3 : 0, 260, 13);
      for (let j = 0; j < 3; j++) { const c = this.ti.on ? this.ti.cible[j] : this.ti.a[j]; this.ti.v[j] += (-(this.ti.p[j] - c) * (this.ti.on ? 220 : 240) - this.ti.v[j] * (this.ti.on ? 22 : 11)) * h; this.ti.p[j] += this.ti.v[j] * h; }
      this.ti.k += ((this.ti.on ? 1 : 0) - this.ti.k) * Math.min(1, h * (this.ti.on ? 12 : 3.2));
      if (this.vs || this.saut > 0) { this.vs -= 13 * h; this.saut += this.vs * h; if (this.saut <= 0) { this.saut = 0; this.sy.v -= Math.min(5, -this.vs * 1.5); this.onde = 1; this.vs = 0; } }
      this.onde *= Math.exp(-h * 2.6);
    }
    const g = Math.min(1, dt * 11), f = this.f; for (const k in f) f[k] += ((E.f[k] ?? NEUTRE[k]) - f[k]) * g; this.nuit += ((E.nuit ? 1 : 0) - this.nuit) * Math.min(1, dt * 2.5);
  }
  // baisse la finesse tant que cela rend l'image plus fluide, puis s'arrête
  regler(ms) {
    this.moy = this.moy ? this.moy + (Math.min(ms, 120) - this.moy) * .05 : ms; if (++this.n < 45 || this.fige) return; this.n = 0;
    if (this.moy > 24 && this.echelle > .45) {
      if (this.avant && this.moy > this.avant * .93) { if (++this.rate >= 2) { this.fige = true; this.echelle = Math.min(1, this.echelle + .3); return; } } else this.rate = 0;
      this.avant = this.moy; this.echelle = Math.max(.45, this.echelle - (this.moy > 45 ? .2 : .1));
    } else if (this.moy < 17.5 && this.echelle < 1 && !this.avant) this.echelle = Math.min(1, this.echelle + .05);
  }
  dessiner(E, ms) {
    const gl = this.gl; if (!gl) return; const c = this.c, W = c.clientWidth, H = c.clientHeight; if (!W || !H) return;
    // la définition s'adapte à la puissance de l'appareil
    if (ms) this.regler(ms);
    const d = Math.min(window.devicePixelRatio || 1, 2) * .8 * this.echelle, lim = Math.min(1, 900 / (Math.max(W, H) * d)), w = Math.round(W * d * lim), hh = Math.round(H * d * lim);
    if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; }
    const u = this.u, o = this.o, f = this.f, F = (k, ...v) => gl['uniform' + v.length + 'f'](u[k], ...v), I = (k, v) => gl.uniform1i(u[k], v);
    gl.viewport(0, 0, w, hh); F('R', w, hh); F('T', this.t % 600); F('nuit', this.nuit);
    const a = rgb(COULEURS[o.c1][1]); F('c1', ...a); F('c2', ...rgb(COULEURS[o.c2][1])); F('iris', ...rgb(YEUX[o.yeux][1]));
    const lum = a[0] * .3 + a[1] * .6 + a[2] * .1; F('encre', ...(lum < .035 ? [.8, .78, .95] : a.map(x => x * .035 + .008)));
    I('mat', o.matiere); I('ded', o.dedans); I('forme', o.forme); I('tete', o.tete); F('visY', this.visY); F('tailleO', o.taille * f.ey);
    F('sy', this.sy.x); F('saut', this.saut); F('rot', E.rot || 0); F('pench', this.px.x, 0); F('oreilles', this.oG.x + (E.frG || 0), this.oD.x + (E.frD || 0)); F('bras', f.bras);
    F('creux', ...this.cr.p, this.cr.x); F('tire', ...this.ti.p, this.ti.k); F('ancre', ...this.ti.a); F('onde', this.onde); F('pose', ...this.b, this.ang, 0); { const l = Math.hypot(this.b[0] - this.fil.p[0], this.b[1] - this.fil.p[1]) / 2 + 2.55; F('filA', ...this.fil.p, ...this.fil.t); F('filB', this.fil.k, l * l); } F('cote', this.cote); F('bol', ...this.bol); F('bolC', ...this.bolC); F('eclat_', Math.max(0, this.energie - .25));
    const k = E.ferme || 0, pau = (n, c) => { const q = Math.max(k, -c), y = E.yeuxFerme ?? -.3; F(n, f.pu + (y - f.pu) * q, f.pl + (y - f.pl) * q, f.cv + (-c > k ? (-7 - f.cv) * -c : 0), f.inc * (1 - q)); };
    pau('paupG', f.dG); pau('paupD', f.dD); F('regard', f.rx + E.regard[0], f.ry + E.regard[1]); F('sourcil', f.sa + f.saG, f.sy + f.syG, f.sa + f.saD, f.sy + f.syD);
    F('motif', f.coeur, f.etoile, f.spirale); F('pupille', f.pp); F('boucheB', f.sk, f.on, f.la, f.de); F('moue', f.mo); F('gonfle', f.gf); F('teinte', f.tr ** 2.2, f.tv ** 2.2, f.tb ** 2.2, f.tk); F('gouttes', f.larme, f.sueur);
    F('zO', YEUX_Z[o.forme]); F('zB', BOUCHE_Z[o.forme]); F('bouche', f.w, f.c, Math.max(0, f.o), f.h); F('joue', f.joue);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
