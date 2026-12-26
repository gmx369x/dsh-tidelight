// TideLight opening, written 2026-12-26. GPL-3.0-only. See NOTICE.
// Dark themes play a rendered film of a whale surfacing (see NOTICE for the model's credit). Light themes, and dark ones
// that cannot load the film, get a small ray-marched sea. Both end with water draining off the screen.
const tideRiseSeconds=2.7, tideFilmSeconds=3.2;
// The desktop app shows its window first and is then busy starting plugins for a few seconds. Wait for the picture, and then
// for a quiet moment, so the whale does not stutter. A slow computer gets the opening anyway, after tideRiseSettle.
const tideRisePatience=9000, tideRiseSettle=3000, tideRiseCalm=250;
const tideRiseVertex='#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}';
const tideShaderHead=`#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uSec,uLight,uPitch,uGlow,uExpose,uOff,uTop,uBlow,uDrain;
uniform vec3 uHue,uLow,uHigh;
uniform sampler2D uNoise;
out vec4 color;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(uNoise,(i+f+.5)/256.,0.).x;}
`;
const tideSeaPicture=`
const float R=6.4;
const vec2 YAW=vec2(.9336,.3584);
const vec3 MOON=vec3(.3363,.1698,.9263);
const vec3 BLOW=vec3(.35,.75,.1);

float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=textureLod(uNoise,(i.xy+vec2(37.,239.)*i.z+f.xy+.5)/256.,0.).yx;return mix(a.x,a.y,f.z);}
float fbm2(vec2 p){return n2(p)*.5+n2(p*2.03+7.1)*.27+n2(p*4.1+3.7)*.15+n2(p*8.3+1.3)*.08;}
float fbm3(vec3 p){return n3(p)*.52+n3(p*2.1+5.2)*.28+n3(p*4.3+1.7)*.2;}

// ---- sea surface: sharp-crested swell, each octave nudged by the slope of the last
float swell(vec2 p,int octaves){
  float a=.6,k=.52,w=1.,speed=1.25,sum=0.,total=0.;
  for(int i=0;i<octaves;i++){
    vec2 d=vec2(sin(a),cos(a));
    float x=dot(d,p)*k+uSec*speed,e=exp(sin(x)-1.);
    p-=d*e*cos(x)*w*.34/k*.52;
    sum+=e*w;total+=w;w*=.765;k*=1.31;speed*=1.12;a+=2.399;
  }
  return sum/total;
}
const float SEA=1.05;
float sea(vec2 p,int octaves){return (swell(p,octaves)-.42)*SEA;}

// ---- whale: a tapered body bent over a circle, so moving it forward rolls the back through the surface
float ellipsoid(vec3 p,vec3 r){float a=length(p/r)+1e-4,b=length(p/(r*r))+1e-3;return a*(a-1.)/b;}
float girth(float s){
  float u=clamp((s+7.)/12.,0.,.9995),head=max(0.,(u-.58)/.42);
  return mix(.17,1.08,smoothstep(0.,.6,u))*sqrt(max(1e-4,1.-head*head*(.3+.7*head)));
}
vec3 along(vec3 p){
  p.xz=vec2(p.x*YAW.x+p.z*YAW.y,p.z*YAW.x-p.x*YAW.y);
  vec2 c=vec2(p.x,p.y-uTop+R);
  return vec3(R*atan(c.x,c.y)-uOff,length(c)-R,p.z);
}
float whale(vec3 p){
  vec3 b=along(p);
  float s=clamp(b.x,-7.,5.),r=girth(s),q=length(b.yz*vec2(1.1,.94))-r;
  vec2 o=vec2(max(q,0.),b.x-s);float d=sqrt(dot(o,o)+1e-8)+min(q,0.);
  // splash ridge that runs from the blowhole to the snout
  d-=.05*exp(-abs(b.z)*9.)*smoothstep(2.2,3.6,b.x)*smoothstep(0.,.2,b.y);
  vec3 f=b-vec3(-2.5,.86,0.);f.x+=f.y*1.05;
  float fin=ellipsoid(f,vec3(.62,.5,.085)),h=clamp(.5+.5*(d-fin)/.2,0.,1.);
  d=mix(d,fin,h)-.2*h*(1.-h);
  vec3 t=vec3(b.x+7.15,b.y,abs(b.z)-1.05);t.x+=t.z*.52+.25;t.y-=t.z*t.z*.1;
  return min(d,ellipsoid(t,vec3(.56,.085,1.35)))*.72;
}
vec3 whaleNormal(vec3 p){
  vec3 n=vec3(0.);
  for(int i=min(0,int(uSec));i<4;i++){
    vec3 e=.5773*(2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.);
    n+=e*whale(p+e*.014);
  }
  return normalize(n);
}

// ---- sky
vec3 air(vec3 rd){
  float y=max(rd.y,0.);
  vec3 night=mix(vec3(.018,.036,.062)+uHue*.02,vec3(.0014,.0032,.0095),pow(min(1.,y*2.1),.55));
  vec3 day=mix(vec3(.62,.36,.25),vec3(.075,.17,.36),pow(min(1.,y*1.9),.55));
  float m=max(dot(rd,MOON),0.);
  night+=vec3(.36,.45,.62)*(pow(m,220.)*.4+pow(m,24.)*.055);
  day+=vec3(1.,.55,.26)*(pow(m,160.)*.8+pow(m,9.)*.26);
  return mix(night,day,uLight);
}
vec3 aurora(vec3 rd,int layers,float jitter){
  if(rd.y<.015) return vec3(0.);
  vec3 sum=vec3(0.);float fall=1.,inv=1./float(layers);
  for(int i=0;i<layers;i++){
    float h=(float(i)+jitter)*inv;
    vec2 q=rd.xz/(rd.y+.13)*(.62+h*.5);
    q.x+=uSec*.05;
    float bend=n2(q*.85+vec2(0.,uSec*.09))*2.6;
    float fold=n2(vec2(q.x*1.15+bend,q.y*.5-bend*.6)+11.);
    float curtain=pow(1.-abs(fold*2.-1.),9.);
    float rays=.45+.75*n2(vec2(q.x*13.+bend*5.,q.y*1.4+uSec*.35));
    float lift=smoothstep(0.,.1,h)*exp(-h*2.7);
    sum+=mix(uLow,uHigh,smoothstep(.05,.8,h))*curtain*rays*lift;
  }
  return sum*inv*5.2*smoothstep(.015,.2,rd.y)*(1.-uLight*.8);
}
vec3 sky(vec3 rd,int layers,float jitter){
  vec3 c=air(rd)+aurora(rd,layers,jitter);
  float bank=smoothstep(.44,.78,fbm2(vec2(rd.x*3.2/(rd.y+.35)+uSec*.01,rd.y*11.)))*smoothstep(.34,.02,rd.y);
  return mix(c,air(vec3(rd.x,.04,rd.z))*mix(.55,1.05,uLight),bank*.62);
}
vec3 heavens(vec3 rd,vec3 c){
  vec2 g=vec2(atan(rd.x,rd.z)*92.,asin(rd.y)*92.),i=floor(g);
  float s=hash(i),r=length(fract(g)-.5-(vec2(hash(i+3.1),hash(i+7.7))-.5)*.6);
  c+=mix(vec3(.7,.82,1.),vec3(1.,.88,.72),hash(i+1.7))*step(.955,s)*exp(-r*r*90.)*pow(fract(s*91.),3.)*2.2*(1.-uLight)*smoothstep(.02,.2,rd.y);
  float a=acos(clamp(dot(rd,MOON),-1.,1.));
  vec2 face=(rd-MOON*dot(rd,MOON)).xy*56.;
  float disc=1.-smoothstep(.0285,.0298,a);
  vec3 lit=mix(vec3(.9,.95,1.)*(.5+.62*smoothstep(.25,.75,fbm2(face*1.5+4.))),vec3(3.2,2.4,1.6),uLight);
  return mix(c,lit,disc*.94);
}

// ---- breath: a rising, widening plume of mist, lit from behind
vec4 plume(vec3 ro,vec3 rd,float far,float jitter){
  if(uBlow<=0.) return vec4(0.);
  vec2 off=BLOW.xz-ro.xz;
  float mid=dot(off,rd.xz)/dot(rd.xz,rd.xz),wide=.35+uBlow*1.15,near=mid-wide*1.25,step_=wide*2.5/18.;
  float rise=3.1*(1.-exp(-uBlow*4.2)),through=1.,light=0.,fade=smoothstep(0.,.05,uBlow)*exp(-max(0.,uBlow-.42)*2.1);
  for(int i=0;i<18;i++){
    float t=near+(float(i)+jitter)*step_;
    if(t>far) break;
    vec3 p=ro+rd*t-BLOW;
    if(p.y<-.35||p.y>rise+.7) continue;
    float y=max(p.y,0.);
    p.x-=uBlow*y*.13;
    float w=.1+y*(.15+.2*uBlow)+uBlow*.17;
    float shell;
    p.xz+=(vec2(n3(vec3(p.x*1.9,p.y*1.5-uBlow*4.,p.z*1.9)),n3(vec3(p.z*1.9+9.,p.y*1.5-uBlow*4.,p.x*1.9)))-.5)*w*1.1;
    shell=1.-smoothstep(.1,1.2,length(p.xz)/w);
    float mist=fbm3(vec3(p.xz*3.1,p.y*2.1-uBlow*7.5)+vec3(0.,0.,3.));
    float d=shell*smoothstep(.36,.82,mist+shell*.24)*smoothstep(rise+.6,rise-.9,p.y)*fade*(1.25-y*.2);
    if(d<=0.) continue;
    float slab=1.-exp(-d*step_*4.6);
    light+=through*slab*(.55+.75*mist);
    through*=1.-slab;
  }
  float glare=pow(max(dot(rd,MOON),0.),5.);
  vec3 tone=mix(vec3(.3,.38,.5)*(.55+2.3*glare)+uLow*.17+uHigh*.05,vec3(.78,.66,.58)*(.62+glare*1.1),uLight);
  return vec4(tone*light,1.-through);
}

vec3 hide(vec3 p,vec3 rd,vec3 n,out vec3 look,out float weight){
  vec3 b=along(p);
  float grain=fbm3(vec3(b.x*2.4,b.y*5.,b.z*5.)),fine=n3(p*23.);
  float throat=smoothstep(-.05,-.5,b.y/max(girth(b.x),.2))*smoothstep(-1.,1.6,b.x);
  float grooves=sin(atan(b.z,b.y)*34.);
  n=normalize(n+(vec3(n3(p*9.),n3(p*9.+4.),n3(p*9.+9.))-.5)*.17+(fine-.5)*.09+vec3(0.,grooves,0.)*throat*.12);
  float sheet=smoothstep(.42,.75,n2(vec2(b.x*7.,atan(b.z,b.y)*3.-uSec*2.3+n2(b.xz*3.))));
  vec3 skin=mix(vec3(.013,.019,.028),vec3(.042,.054,.068),smoothstep(.35,.75,grain));
  skin=mix(skin,vec3(.2,.22,.23),max(throat*.7,smoothstep(.76,.84,n3(p*8.5+20.))*.22));
  skin*=mix(1.,1.35,uLight);
  float up=.5+.5*n.y,sun=max(dot(n,MOON),0.),rim=pow(1.-max(dot(n,-rd),0.),4.);
  vec3 around=air(vec3(n.x,abs(n.y),n.z));
  around=mix(around,vec3(dot(around,vec3(.33)))*vec3(1.05,1.,1.02),.8*uLight);
  vec3 c=skin*(around*3.4*up+mix(vec3(.75,.88,1.1),vec3(3.2,2.4,1.8),uLight)*sun*1.7+(uLow*.55+uHigh*.2)*up*(1.-uLight));
  vec3 mirror=reflect(rd,n);mirror.y=abs(mirror.y)+.01;look=normalize(mirror);
  weight=(.05+.7*rim)*(.75+sheet*.7)*(1.-.78*uLight);
  float hot=max(dot(look,MOON),0.);
  c+=mix(vec3(.75,.86,1.),vec3(1.1,.72,.45),uLight)*(pow(hot,60.)*(.35+sheet*mix(.75,.25,uLight))+pow(hot,700.)*4.);
  // water still running off the skin just above the surface
  float wet=smoothstep(.5,.0,p.y-sea(p.xz,4));
  wet*=smoothstep(.5,.8,n3(vec3(p.xz*17.,p.y*3.+uSec*4.))*.7+n3(vec3(p.xz*41.,p.y*6.+uSec*7.))*.3)*mix(.5,.3,uLight);weight*=1.-wet;
  return mix(c,mix(vec3(.2,.27,.33)+uLow*.12,vec3(.85,.9,.93),uLight),wet);
}

vec3 picture(vec2 uv,float jitter){
  vec3 ro=vec3(-.5+uSec*.12,1.62,-10.2);
  float cp=cos(uPitch),sp=sin(uPitch);
  vec3 v=normalize(vec3(uv,1.95)),rd=vec3(v.x,v.y*cp+v.z*sp,v.z*cp-v.y*sp);
  float far=1e4,weight=1.;vec3 c=vec3(0.),look=rd;int layers=24;
  // whale, only inside its bounding sphere
  float hit=-1.;
  {
    float b=dot(ro,rd),q=b*b-dot(ro,ro)+66.;
    if(q>0.&&uOff>-9.){
      float t=max(0.,-b-sqrt(q)),end=-b+sqrt(q);
      for(int i=0;i<72;i++){
        vec3 p=ro+rd*t;
        if(p.y<-1.&&rd.y<0.) break;
        float d=whale(p);
        if(d<.004){hit=t;break;}
        t+=d;if(t>end) break;
      }
    }
  }
  float wet=-1.;
  if(rd.y<-.0006){
    float t=(ro.y-SEA*.56)/-rd.y,end=(ro.y+SEA*.42)/-rd.y;
    if(t<70.){
      for(int i=0;i<44;i++){
        vec3 p=ro+rd*t;
        float d=p.y-sea(p.xz,6);
        if(d<.004*t*.3||t>end) break;
        t+=max(d*.82,.006*t);
      }
    } else t=ro.y/-rd.y;
    wet=min(t,end);
  }
  if(hit>0.&&(wet<0.||hit<wet)){
    vec3 p=ro+rd*hit;
    c=hide(p,rd,whaleNormal(p),look,weight);far=hit;layers=6;
  } else if(wet>0.){
    vec3 p=ro+rd*wet;far=wet;
    float e=.006+wet*.0016;
    int fineness=wet<14.?17:wet<40.?13:9;
    float h0=sea(p.xz,fineness);
    vec3 n=normalize(vec3(h0-sea(p.xz+vec2(e,0.),fineness),e,h0-sea(p.xz+vec2(0.,e),fineness)));
    n=normalize(mix(n,vec3(0.,1.,0.),min(.9,.62*sqrt(wet*.0095))));
    float facing=max(dot(n,-rd),0.),fresnel=.02+.98*pow(1.-facing,5.);
    vec2 rough=vec2(jitter,fract(jitter*57.3))-.5;
    vec3 r=reflect(rd,normalize(n+vec3(rough.x,0.,rough.y)*(.05+.05/(1.+wet*.1))));r.y=abs(r.y)+.004;r=normalize(r);
    vec3 dark=vec3(0.);look=r;layers=7;weight=1.;
    // the whale and its breath mirrored in the swell
    float near=length(p.xz-vec2(0.,0.));
    if(near<9.&&uOff>-9.){
      float t=.12;
      for(int i=0;i<18;i++){float d=whale(p+r*t);if(d<.03){dark=mix(vec3(.006,.01,.016),vec3(.12,.15,.18),uLight);weight=.1;break;}t+=max(d,.05);if(t>9.) break;}
    }
    float crest=smoothstep(-.12,.46,h0);
    vec3 deep=mix(vec3(.0012,.0055,.011),vec3(.008,.05,.075),uLight),shallow=mix(vec3(.004,.034,.046)+uHue*.012,vec3(.035,.2,.23),uLight);
    vec3 body=mix(deep,shallow,crest*crest*(.35+.65*pow(max(dot(rd,MOON),0.),3.)));
    c=mix(body,dark,fresnel);weight*=fresnel;
    float g=max(dot(r,MOON),0.);
    c+=mix(vec3(.82,.92,1.),vec3(1.5,1.05,.7),uLight)*(pow(g,420.)*7.+pow(g,60.)*.28)*(.4+fresnel);
    // foam: thrown up around the body, trailing in its wake, and thin lace on the crests
    float body_=whale(vec3(p.x,max(p.y,-.1),p.z))/.72;
    float churn=(1.-smoothstep(.0,.95,body_))*step(-8.,uOff);
    vec3 w=along(vec3(p.x,.2,p.z));
    float trail=exp(-w.z*w.z*1.3)*smoothstep(5.,2.,w.x)*smoothstep(-9.5,-5.,w.x)*smoothstep(-7.,-1.,uOff)*.6;
    vec2 fp=mat2(.8,.6,-.6,.8)*p.xz*2.6+n.xz*2.2;
    fp+=(vec2(n2(fp*.7+3.),n2(fp.yx*.7+8.))-.5)*2.4+(vec2(n2(fp*2.6),n2(fp.yx*2.6+5.))-.5)*.8;
    float web=min(abs(n2(fp*1.3+uSec*.5)-.5),min(abs(n2(fp*2.9-uSec*.4)-.5)*1.3,abs(n2(fp*6.1+4.)-.5)*1.7));
    float lace=(1.-smoothstep(.01,.13,web))*(.4+.6*n2(fp*11.));
    float foam=clamp(max(churn*1.25,trail)*(lace+churn*churn*(.25+.6*n2(fp*7.)))+lace*smoothstep(.36,.56,h0)*.4*exp(-wet*.05),0.,1.);
    vec3 white=mix(vec3(.2,.27,.34)+uLow*.14+vec3(.22,.27,.33)*max(n.y*.4+dot(n,MOON),0.),vec3(.72,.7,.69),uLight);
    c=mix(c,white,foam*.88);weight*=1.-foam*.88;
    // living light in the disturbed water
    c+=mix(uHue,uLow,.45)*(churn*churn*.34+trail*.05)*(.25+lace)*(1.-uLight*.85);
    float clear=exp(-wet*.0085);c=mix(air(vec3(rd.x,.02,rd.z)),c,clear);weight*=clear;
  }
  c+=sky(look,layers,jitter)*weight;
  if(far>9e3) c=heavens(rd,c);
  vec4 breath=plume(ro,rd,far,jitter);
  c=c*(1.-breath.a)+breath.rgb;
  // the tide line: light gathering where the sea meets the sky
  float line=abs(rd.y+.004);
  c+=mix(uHue,uLow,.35)*(exp(-line*230.)*1.5+exp(-line*26.)*.2)*uGlow*(.55+.45*n2(vec2(uv.x*3.+uSec,2.)))*exp(-uv.x*uv.x*.4);
  return c;
}
vec3 grade(vec3 c,vec2 q){
  c*=1.-dot(q,q)*mix(1.05,.28,uLight);
  c=max(c,0.)*1.2;
  return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
}`;
// The film fills the window like a cover image. Narrow windows keep the whale in view.
const tideFilmPicture=`
uniform sampler2D uFilm;
vec3 picture(vec2 uv,float jitter){
  float shape=uRes.x/uRes.y/(16./9.);
  vec2 q=uv/max(shape,1.);
  vec2 at=vec2(q.x*.28125+.5-.05*max(0.,1.-shape),q.y*.5+.5);
  return pow(texture(uFilm,at).rgb,vec3(2.2));
}
vec3 grade(vec3 c,vec2 q){return clamp(c,0.,1.);}`;
const tideDrain=`
float caustic(vec2 p){
  float a=abs(n2(p+uSec*.6)-.5),b=abs(n2(p*1.35-uSec*.5+9.)-.5);
  return pow(1.-min(1.,(a+b)*1.9),5.);
}
void main(){
  vec2 px=gl_FragCoord.xy,at=px/uRes,uv=(px*2.-uRes)/uRes.y;
  float jitter=hash(px+fract(uSec)*61.),alpha=1.,edge=1.,sheet=smoothstep(0.,.3,uDrain),slope=0.,over=-1.;
  if(uDrain>0.){
    float fall=1.16-1.45*uDrain;
    float sway=sin(uv.x*1.9+uSec*4.6)*.034+sin(uv.x*4.3-uSec*6.1)*.014+(n2(vec2(uv.x*3.2,uSec*2.1))-.5)*.085+(n2(vec2(uv.x*11.,uSec*3.4))-.5)*.022;
    slope=cos(uv.x*1.9+uSec*4.6)*.065-cos(uv.x*4.3-uSec*6.1)*.06;
    over=at.y-(fall+sway*min(1.,uDrain*5.));
    // the sheet is thick: it bends the picture most just under its lip
    float lens=exp(min(over,0.)*17.)*sheet;
    uv+=vec2(slope*1.2,-.16)*lens;
    uv+=(vec2(n2(uv*5.+vec2(0.,uSec*3.)),n2(uv*5.+vec2(7.,uSec*3.)))-.5)*.075*sheet;
  }
  vec3 c=picture(uv,jitter)*uExpose;
  if(uDrain>0.){
    float depth=clamp(-over*2.2,0.,1.);
    vec3 water=mix(vec3(.004,.03,.044)+uHue*.018,vec3(.05,.15,.18),uLight);
    c=mix(c,c*mix(vec3(.45,.86,.95),vec3(.82,.98,1.),uLight)+water,sheet*.8);
    c+=caustic(uv*vec2(3.4,4.6))*mix(uLow*.2+.05,vec3(.3),uLight)*sheet*(1.-depth*.6);
    float px1=1./uRes.y;
    float lip=exp(-pow((over+.005)/(px1*2.4+.0016),2.)),under=exp(-pow((over+.021)/.011,2.));
    c*=1.-under*.45*sheet;
    c+=mix(vec3(.62,.8,.95)+uHue*.35,vec3(1.),uLight)*lip*(.65+.8*n2(vec2(uv.x*6.,uSec*3.)))*sheet;
    float bubbles=smoothstep(.6,.74,n2(vec2(uv.x*46.,over*70.+uSec*5.)))*exp(-pow((over+.017)/.014,2.));
    c+=mix(vec3(.4,.5,.58),vec3(.9),uLight)*bubbles*.55*sheet;
    alpha=1.-smoothstep(-px1*1.2,px1*1.2,over);
    alpha*=mix(1.,.8+.2*depth,sheet);
  }
  c=grade(c,at-.5);
  c=pow(c,vec3(1./2.2))+(jitter-.5)/140.;
  vec4 result=vec4(clamp(c,0.,1.)*alpha,alpha);
  if(over>0.&&uDrain>0.){
    // a thin wet film and runnels stay behind for a moment
    float lane=uv.x*30.,id=floor(lane),run=hash(vec2(id,4.)),x=fract(lane)-.5-(n2(vec2(id*3.,at.y*9.))-.5)*.35;
    float tail=smoothstep(.36*run,0.,over)*step(.52,run),bead=exp(-x*x*70.)*tail*(.5+.5*n2(vec2(id,at.y*26.+uSec*4.)));
    float film=exp(-over*21.)*.13+bead*.3;
    vec3 tint=mix(vec3(.55,.75,.92)+uHue*.25,vec3(1.),uLight);
    result=vec4(tint*film,film*.72)*(1.-smoothstep(.75,1.,uDrain));
  }
  color=result;
}`;
const tideRiseUniforms=['uRes','uSec','uLight','uPitch','uGlow','uExpose','uOff','uTop','uBlow','uDrain','uHue','uLow','uHigh','uNoise'];
function tideNoise() {
  // Seeded, so every opening has the same sea. Green repeats red shifted, which lets one lookup blend two depth slices.
  const size=256,red=new Uint8Array(size*size),data=new Uint8Array(size*size*4);
  let seed=20261226;
  for(let i=0;i<red.length;i++) {seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9|0;red[i]=(seed^seed>>>13)>>>9&255;}
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const i=y*size+x;
    data[i*4]=red[i];data[i*4+1]=red[(y-239+size&255)*size+(x-37+size&255)];data[i*4+3]=255;
  }
  return data;
}
function createTideScene(canvas,film) {
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,powerPreference:'high-performance'});
  if(!gl) {film?.dispose();return null;}
  const parallel=gl.getExtension('KHR_parallel_shader_compile'),program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,tideRiseVertex],[gl.FRAGMENT_SHADER,tideShaderHead+(film?tideFilmPicture:tideSeaPicture)+tideDrain]]) {
    const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  let at,video;
  return {
    seconds:film?tideFilmSeconds:tideRiseSeconds,
    failed:()=>Boolean(film?.failed()),
    // Asking for the link status would block the app, so poll without waiting where the browser allows it.
    ready:()=>(!film || film.ready()) && (!parallel || gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR)),
    start() {
      if(gl.isContextLost() || !gl.getProgramParameter(program,gl.LINK_STATUS)) {
        if(!gl.isContextLost()) console.warn('TideLight opening:',gl.getAttachedShaders(program).map(s=>gl.getShaderInfoLog(s)).join('\n')||gl.getProgramInfoLog(program));
        return false;
      }
      gl.useProgram(program);gl.bindVertexArray(gl.createVertexArray());
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,tideNoise());
      for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
      at=Object.fromEntries(tideRiseUniforms.map(name=>[name,gl.getUniformLocation(program,name)]));
      gl.uniform1i(at.uNoise,0);
      if(film) {
        gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,video=gl.createTexture());
        for(const [key,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,key,value);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
        gl.uniform1i(gl.getUniformLocation(program,'uFilm'),1);
        film.play();
      }
      return true;
    },
    draw(seconds,look) {
      const f=film?tideFilmFrame(seconds):tideRiseFrame(seconds);
      if(video) {const picture=film.frame();if(picture) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,picture);}
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform2f(at.uRes,canvas.width,canvas.height);
      for(const [name,value] of Object.entries(f)) gl.uniform1f(at[name],value);
      gl.uniform1f(at.uLight,look.light?1:0);
      gl.uniform3fv(at.uHue,look.hue);gl.uniform3fv(at.uLow,look.low);gl.uniform3fv(at.uHigh,look.high);
      gl.drawArrays(gl.TRIANGLES,0,3);
    },
    lost:()=>gl.isContextLost(),
    dispose() {film?.dispose();gl.getExtension('WEBGL_lose_context')?.loseContext();}
  };
}
// The film travels the same authenticated route as the plugin's other requests, so nothing leaves this computer.
function loadTideFilm() {
  const video=document.createElement('video'),abort=new AbortController();
  let url,failed=false,fresh=true;
  const fail=()=>{failed=true;};
  video.muted=true;video.playsInline=true;video.preload='auto';video.onerror=fail;
  fetch(new URL(prismPackage+'/whale-night.mp4',document.baseURI),{signal:abort.signal}).then(async result=>{
    if(!result.ok) throw Error('HTTP '+result.status);
    const blob=await result.blob();
    if(abort.signal.aborted) return;
    video.src=url=URL.createObjectURL(blob);video.load();
  }).catch(fail);
  const watch=()=>{fresh=true;if(!abort.signal.aborted) video.requestVideoFrameCallback?.(watch);};
  watch();
  return {
    failed:()=>failed,
    ready:()=>video.readyState>=3,
    play:()=>{video.play().catch(fail);},
    // The film has fewer frames than the screen, so upload each one only once.
    frame() {
      if(!fresh || video.readyState<2) return null;
      fresh=!video.requestVideoFrameCallback;
      return video;
    },
    dispose() {abort.abort();video.onerror=null;video.pause();video.removeAttribute('src');video.load();if(url) URL.revokeObjectURL(url);}
  };
}
function tideFilmFrame(seconds) {
  const part=(from,to)=>Math.max(0,Math.min(1,(seconds-from)/(to-from))),fade=part(0,.3),drain=part(2.35,tideFilmSeconds);
  return {uSec:seconds+3.4,uExpose:fade*fade*(3-2*fade),uDrain:drain*drain*(1.7-.7*drain)};
}
// The whole performance as a function of time, so any moment can be drawn on its own.
function tideRiseFrame(seconds) {
  const part=(from,to)=>Math.max(0,Math.min(1,(seconds-from)/(to-from))),soft=x=>x*x*(3-2*x),out=x=>1-(1-x)**3;
  const swim=part(.2,2.35),drain=part(1.92,tideRiseSeconds);
  return {uSec:seconds+3.4,
    uPitch:.62-.655*out(part(0,.85)),
    uGlow:1.5*soft(part(0,.3))*(1-.86*soft(part(.55,1.3))),
    uExpose:soft(part(0,.45)),
    uOff:-9+13.6*(swim*.72+soft(swim)*.28),
    uTop:-1.5+1.62*Math.sin(Math.PI*Math.min(1,.12+swim*.8)),
    uBlow:Math.max(0,seconds-.98),
    uDrain:drain*drain*(1.7-.7*drain)};
}
function tideColour(value) {
  const probe=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
  probe.fillStyle='#669DF6';probe.fillStyle=value.trim();probe.fillRect(0,0,1,1);
  return [...probe.getImageData(0,0,1,1).data.slice(0,3)].map(v=>(v/255)**2.2);
}
function tideLook() {
  const root=document.documentElement,hue=tideColour(getComputedStyle(root).getPropertyValue('--ag-cs-accent')||'#669DF6');
  const blend=(a,k)=>a.map((v,i)=>v+(hue[i]-v)*k),chosen=prefs.accent!=='follow';
  return {light:root.dataset.agCsTheme==='light',hue,low:blend([.05,.72,.5],chosen?.7:.16),high:blend([.36,.13,.86],chosen?.55:.14)};
}
let tideRiseStop;
function playTideRise({onStart,onEnd}={}) {
  tideRiseStop?.();
  const layer=document.createElement('div'),look=tideLook();
  let canvas=document.createElement('canvas');
  layer.className='tide-opening';layer.dataset.light=look.light?'1':'0';layer.setAttribute('aria-hidden','true');
  layer.append(document.createElement('i'),canvas);
  // The top layer keeps it above open dialogs without moving the keyboard focus.
  layer.popover='manual';document.body.append(layer);layer.showPopover();
  let scene=createTideScene(canvas,look.light?undefined:loadTideFilm()),born=performance.now();
  let frame,last,seen,ready,calm,clock=0,running=false,slow=0,scale=Math.min(devicePixelRatio||1,1.5),closed=false;
  const pixels=1.9e6;
  const size=()=>{
    const w=innerWidth,hgt=innerHeight,k=Math.min(scale,Math.sqrt(pixels/(w*hgt)));
    canvas.width=Math.max(2,Math.round(w*k));canvas.height=Math.max(2,Math.round(hgt*k));
  };
  const stop=()=>{
    if(closed) return;
    closed=true;cancelAnimationFrame(frame);clearTimeout(guard);
    for(const type of ['pointerdown','keydown']) window.removeEventListener(type,skip,true);
    window.removeEventListener('resize',size);
    layer.remove();scene?.dispose();
    if(tideRiseStop===stop) tideRiseStop=undefined;
    onEnd?.();
  };
  const leave=ms=>{
    if(layer.dataset.leaving) return;
    layer.dataset.leaving='1';
    layer.animate([{opacity:1},{opacity:0}],{duration:ms,easing:'ease-out',fill:'forwards'}).finished.then(stop,stop);
    setTimeout(stop,ms+120);
  };
  const skip=event=>{
    // A click only dismisses the opening. Typing goes on to the app, so no letter is lost.
    if(event.type==='pointerdown') {event.preventDefault();event.stopPropagation();}
    leave(170);
  };
  const tick=now=>{
    if(closed) return;
    frame=requestAnimationFrame(tick);
    if(scene?.failed() && clock<.3) {
      // No film: use the live sea on a fresh canvas.
      scene.dispose();const next=document.createElement('canvas');canvas.replaceWith(next);canvas=next;
      scene=createTideScene(canvas);born=now;clock=0;running=false;ready=undefined;delete layer.dataset.running;
    }
    if(!running) {
      if(seen===undefined || now-seen>50) calm=now;
      seen=now;
      if(!scene || now-born>tideRisePatience && ready===undefined) {leave(320);return;}
      if(ready===undefined && scene.ready()) ready=now;
      if(ready===undefined || now-calm<tideRiseCalm && now-ready<tideRiseSettle) return;
      if(!scene.start()) {leave(320);return;}
      running=true;size();last=now;layer.dataset.running='1';onStart?.();
    }
    if(scene.lost()) {stop();return;}
    const gap=now-last;last=now;
    // Fewer pixels, not fewer frames, when the graphics chip cannot keep up.
    slow=gap>42?slow+1:Math.max(0,slow-.5);
    if(slow>=3 && scale>.4) {scale*=.68;slow=0;size();}
    clock+=Math.min(gap,60)/1000;
    if(clock>=scene.seconds) {stop();return;}
    scene.draw(clock,look);
  };
  const guard=setTimeout(stop,tideRisePatience*2+tideRiseSettle+tideFilmSeconds*2000);
  for(const type of ['pointerdown','keydown']) window.addEventListener(type,skip,true);
  window.addEventListener('resize',size);
  tideRiseStop=stop;
  frame=requestAnimationFrame(tick);
  return stop;
}
const tideRiseKey=storageNamespace+'/opening-played';
// Once per window: a new chat, a reload or a plugin update does not play it again. It counts as played when somebody could
// see it, so a window that is still hidden, for example behind the welcome screen, plays it when it appears.
function openWithTide() {
  let gone=false,played=false;
  const allowed=()=>prefs.tideRise && prefs.motion && !prefersReducedMotion();
  const mark=()=>{played=true;try {sessionStorage.setItem(tideRiseKey,'1');} catch {}};
  const begin=()=>{
    if(gone || played || document.hidden || tideRiseStop) return;
    if(!allowed()) {mark();return;}
    playTideRise({onStart:mark,onEnd:()=>{if(!gone && !document.hidden) mark();}});
  };
  try {if(sessionStorage.getItem(tideRiseKey)) return ()=>tideRiseStop?.();} catch {return ()=>tideRiseStop?.();}
  document.addEventListener('visibilitychange',begin);begin();
  return ()=>{gone=true;document.removeEventListener('visibilitychange',begin);tideRiseStop?.();};
}
