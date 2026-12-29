(()=>{
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s=>document.querySelector(s);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const seg=(s,a,b)=>clamp((s-a)/(b-a));
const eo=t=>1-Math.pow(1-t,3);

/* ---------- monotone cubic tracks: smooth, no overshoot, keyed on reel time ---------- */
function track(keys){
  const n=keys.length, xs=keys.map(k=>k[0]), ys=keys.map(k=>k[1]);
  const d=[],m=[];
  for(let i=0;i<n-1;i++) d.push((ys[i+1]-ys[i])/(xs[i+1]-xs[i]));
  m[0]=d[0]||0; m[n-1]=d[n-2]||0;
  for(let i=1;i<n-1;i++) m[i]=(d[i-1]*d[i]<=0)?0:(d[i-1]+d[i])/2;
  for(let i=0;i<n-1;i++){ if(d[i]===0){m[i]=0;m[i+1]=0;continue;} const a=m[i]/d[i],b=m[i+1]/d[i],h=a*a+b*b; if(h>9){const t=3/Math.sqrt(h);m[i]=t*a*d[i];m[i+1]=t*b*d[i];} }
  // flat ends so motion starts and settles softly
  m[0]=0; m[n-1]=0;
  return x=>{
    if(x<=xs[0]) return ys[0]; if(x>=xs[n-1]) return ys[n-1];
    let i=0; while(x>xs[i+1]) i++;
    const h=xs[i+1]-xs[i], t=(x-xs[i])/h, t2=t*t, t3=t2*t;
    return (2*t3-3*t2+1)*ys[i]+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*ys[i+1]+(t3-t2)*h*m[i+1];
  };
}

/* ---------- scroll → reel time (holds where the reel paused are shortened) ---------- */
const MAP_S=[0,2.5,3.0,10.5,11.1,12.4,15.4,20.9,21.9,23.5,25.5], MAP_T=[3.2,5.7,7.0,14.5,15.7,17.0,17.2,22.6,22.8,24.8,25.0];
const END=MAP_S[MAP_S.length-1];
function storyToTau(s){ for(let i=0;i<MAP_S.length-1;i++){ if(s<=MAP_S[i+1]) return lerp(MAP_T[i],MAP_T[i+1],(s-MAP_S[i])/(MAP_S[i+1]-MAP_S[i])); } return MAP_T[MAP_T.length-1]; }
let K=1;
const track_el=$('#track');
function sizeTrack(){K=innerHeight*0.22; track_el.style.height=(END*K+innerHeight)+'px';}
sizeTrack();

/* ---------- text scramble (reel: glyphs resolve left to right, ~0.028 s per glyph) ---------- */
const GL='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
function scrambler(el, lineDelays){
  const lines=el.dataset.lines?el.dataset.lines.split('|'):[el.dataset.scr];
  const spans=el.dataset.lines?[...el.querySelectorAll('.ln')]:[el.querySelector('span')];
  let start=null;
  return {
    reset(){start=null; spans.forEach(s=>s.textContent=''); el.style.opacity=0;},
    play(now){if(RM) return this.done(); start=now; el.style.opacity=1;},
    done(){start=-1e9; el.style.opacity=1; spans.forEach((s,i)=>s.textContent=lines[i]);},
    tick(now){
      if(start===null) return;
      const t=(now-start)/1000;
      spans.forEach((sp,i)=>{
        const txt=lines[i], lt=t-(lineDelays[i]||0), dur=0.028*txt.length;
        if(lt<0){ if(sp.textContent) sp.textContent=''; return;}
        const resolved=Math.floor(clamp(lt/dur)*txt.length*1.0001);
        if(resolved>=txt.length){ if(sp.textContent!==txt) sp.textContent=txt; return; }
        const seed=Math.floor(t*30); let tail='';
        for(let k=resolved;k<txt.length;k++){const c=txt[k]; tail+= c===' '?' ':GL[(k*7+seed*13+i*3)%GL.length];}
        sp.innerHTML=txt.slice(0,resolved).replace(/&/g,'&amp;')+'<span class="sc">'+tail+'</span>';
      });
    }
  };
}
const heroH=scrambler($('#hero .h'),[0,0.27]), heroE=scrambler($('#hero .eyebrow'),[0]);
const bH=scrambler($('#secB .h'),[0,0.27]), bE=scrambler($('#secB .eyebrow'),[0]);
const cH=scrambler($('#secC .h'),[0,0.27]), cE=scrambler($('#secC .eyebrow'),[0]);
const dH=scrambler($('#secD .h'),[0,0.27]), dE=scrambler($('#secD .eyebrow'),[0]);
const typesH=scrambler($('#secE .h'),[0,0.27]), typesE=scrambler($('#secE .eyebrow'),[0]);
[heroH,heroE,bH,bE,cH,cE,dH,dE,typesH,typesE].forEach(s=>s.reset());
const heroP=$('#hero .p'), heroFor=$('#hero .for'), pri=$('#hero .pri'), sec=$('#hero .sec'), bP=$('#secB .p');

/* ---------- 4x4 matrices (column major) ---------- */
const M={
  persp(f,a,n,fa){const t=1/Math.tan(f/2);return [t/a,0,0,0, 0,t,0,0, 0,0,(fa+n)/(n-fa),-1, 0,0,2*fa*n/(n-fa),0];},
  mul(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;},
  tr(x,y,z){return [1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1];},
  rx(a){const c=Math.cos(a),s=Math.sin(a);return [1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1];},
  ry(a){const c=Math.cos(a),s=Math.sin(a);return [c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1];},
  rz(a){const c=Math.cos(a),s=Math.sin(a);return [c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1];},
  sc(k){return [k,0,0,0,0,k,0,0,0,0,k,0,0,0,0,1];},
  chain(...ms){return ms.reduce((a,b)=>M.mul(a,b));}
};
const CAMZ=6, FOV=30*Math.PI/180, HH=CAMZ*Math.tan(FOV/2);
let HW=HH;
const wx=sx=>(sx-0.5)*2*HW, wy=sy=>(0.5-sy)*2*HH;

/* ---------- WebGL ---------- */
const cv=$('#gl');
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,premultipliedAlpha:false});
let DPR=1,W=1,H=1;
const hasFloat=gl&&gl.getExtension('EXT_color_buffer_float');

/* the loop's knots. Control points are pushed out a little so the B-spline keeps the loop's size,
   and one mirrored point at each end makes it start and stop exactly on the first and last knot. */
const LOOP_KNOTS=[[-5.2,-1.86,0],[-1.95,-0.6,0.21],[-1.25,-0.3,0.11],[-0.86,-0.4,-0.15],[-0.47,-0.62,-0.19],[-0.06,-0.22,0.05],[0.425,0.433,0.22],[0.879,0.92,0.07],[1.303,0.811,-0.18],[1.424,0.223,-0.17],[1.129,-0.416,0.09],[0.542,-0.8,0.22],[-0.06,-0.82,0.02],[0.1,-0.5,-0.2],[1.272,-0.36,-0.13],[5.2,0.2,0.13]];
const LOOP=(()=>{
  const k=LOOP_KNOTS, end=k.length-1, mirror=(a,b)=>a.map((v,c)=>2*v-b[c]);
  const mid=k.map((q,i)=>i===0||i===end?q:q.map((v,c)=>v-(k[i-1][c]-2*v+k[i+1][c])*0.1));
  return [mirror(mid[0],mid[1]),...mid,mirror(mid[end],mid[end-1])].map(q=>`vec3(${q.map(v=>v.toFixed(4)).join(',')})`).join(',');
})();
/* one strand function for every shape; strands are 3D curves seen through a perspective camera */
const STRAND=`
uniform mat4 uVP, uM; uniform int uMode; uniform vec4 uP0,uP1,uP2; uniform float uRev, uTime;
#define PI 3.14159265
const vec3 KQ[18]=vec3[18](${LOOP});
vec3 squig(float u){   // uniform B-spline: curvature is continuous, so the loop has no kinks at its knots
  float t=clamp(u,0.,1.)*15.; int i=int(min(floor(t),14.)); float f=t-float(i), g=1.-f;
  return (g*g*g*KQ[i]+(3.*f*f*f-6.*f*f+4.)*KQ[i+1]+(-3.*f*f*f+3.*f*f+3.*f+1.)*KQ[i+2]+f*f*f*KQ[i+3])/6.;
}
vec3 SP(float u, vec4 s1, vec4 s2){
  float phi=s2.z*2.*PI;
  if(uMode==0){
    // FAN, axis +x from the origin. A strand leaves along the axis (after an optional shared stem),
    // bends early towards its own angle, then flows on in a long soft curve with a gentle wave.
    // Growth = the strand gets longer (arc length is revealed), never a scale-up.
    float L=uP0.x, spr=uP0.y, droop=uP0.z, zs=uP0.w;
    float stem0=uP1.z, kb=uP2.x>0.?uP2.x:1.;
    float lf=stem0+(1.-stem0)*mix(0.5,1.0,s2.x);
    float S=min(u*lf, uRev);                       // arc length shown so far (0..1 of L)
    float stem=uP1.z;
    float th0=s1.x*spr;
    float s0=uP1.x*kb*mix(0.7,1.35,fract(s2.y*3.1));
    float wav=uP1.y*(0.4+abs(s1.x));
    vec2 p=vec2(0.); float ds=S/20.;
    for(int i=0;i<20;i++){
      float s=(float(i)+0.5)*ds; float sb=max(s-stem,0.);
      float sn=sb/kb; float fr=mix(1.6,3.6,fract(s2.w*1.71))*(1.+uP2.y); float sp=0.35+0.55*fract(s2.x*9.13);
      float th=th0*mix(1.-exp(-sb/s0),1.-exp(-pow(sb/s0,2.)),uP1.w)
        + uP1.w*(1.-uP2.z)*th0*0.55*fract(s1.w*5.3+0.2)*sn
        + (wav+uP1.w*mix(0.06,0.2,fract(s2.y*7.1)))*sin(sn*fr+s2.w-uTime*sp*1.4)*smoothstep(0.,0.35,sn)
        - droop/kb*sb*(0.6+0.8*s2.y)*smoothstep(0.,0.1*kb,sb);
      if(droop>0.) th=max(th,-1.62);
      p+=vec2(cos(th),sin(th))*ds;
    }
    p*=L;
    float az=(s2.z-0.5)*1.4;
    vec3 q=vec3(p.x, p.y*cos(az), p.y*sin(az)*zs);
    q.z+=step(0.965,s1.y)*1.7*smoothstep(0.,0.3,S);   // a few strands pass close to the lens (soft, out of focus)
    return q;
  } else if(uMode==1){     // HYPER: straight strands between two rings (beam → twisted bundle → hourglass)
    float X=uP0.x, R=uP0.y*(1.+uP0.w*(s2.x-0.5)), D=uP0.z;
    float ph=mix((floor(s2.z*72.)+0.5)/72.*2.*PI, phi, uP2.x);
    vec3 A=vec3(-X, R*cos(ph), R*sin(ph));
    vec3 B=vec3( X, R*cos(ph+D), R*sin(ph+D));
    vec3 p=mix(A,B,u+(u-0.5)*0.7*(1.-uP1.x)*(1.-uP2.x));   // straight strands run on past both rings, out of frame
    // HORN: line from the anchor (u=1 end), through a node, then a brush that opens softly
    float w=1.-u, st=uP2.y;
    float t=clamp((w-st)/(1.-st),0.,1.);
    float rr=uP2.z*pow(t,1.15)*sqrt(s1.x)*(0.7+0.5*s2.x);
    float ah=phi+0.5*t;
    vec3 h=vec3(mix(X,-X,w), rr*cos(ah)+uP2.w*t*t*(s2.x-0.3), rr*sin(ah)*0.45);
    p=mix(p,h,uP2.x);
    vec3 q=squig(u)*vec3(-1.,-1.,1.)*uP1.w + vec3(0., uP1.y*cos(phi), uP1.y*sin(phi));
    return mix(p,q,uP1.x);
  } else {                 // IRIS: radial fibres on a shallow cone, facing the camera
    float r0=uP0.x, r1=uP0.y*(0.86+0.24*s2.x);
    float r=mix(r0,r1,u);
    float a=phi+uP0.w*u*s1.x;
    return vec3(cos(a)*r, sin(a)*r, -uP0.z*(r-r0));
  }
}`;
const VS_STRAND=`#version 300 es
precision highp float;
in vec2 aB; in vec4 aS1; in vec4 aS2;
${STRAND}
uniform vec2 uRes; uniform float uDpr, uFill, uAlpha, uWidth, uFocus, uDof, uRevFrom;
uniform vec4 uCut;   // x: screen x of the cut edge, y: 1 = keep the right side, z: alpha beyond the edge, w: edge glow
uniform vec3 uHi,uMid,uDeep,uRed;
out vec3 vCol; out float vA; out float vX; out float vCore; out float vSide;
vec2 scr(vec4 c){ return c.xy/c.w*0.5*uRes; }
void main(){
  float u=aB.x; float e=0.006;
  vec4 c0=uVP*uM*vec4(SP(u,aS1,aS2),1.);
  vec4 ca=uVP*uM*vec4(SP(max(u-e,0.),aS1,aS2),1.);
  vec4 cb=uVP*uM*vec4(SP(min(u+e,1.),aS1,aS2),1.);
  if(c0.w<0.08){ gl_Position=vec4(2.,2.,2.,1.); vA=0.; vSide=0.; vX=0.; vCore=0.; vCol=vec3(0.); return; }
  vec2 s0=scr(c0), sa=scr(ca), sb=scr(cb);
  vec2 dir=sb-sa; dir=length(dir)>1e-4?normalize(dir):vec2(1.,0.);
  vec2 n=vec2(-dir.y,dir.x);
  float persp=${CAMZ.toFixed(1)}/c0.w;
  float base=uWidth*uDpr*persp*(0.55+0.9*aS1.y);
  float coc=abs(c0.w-uFocus)*uDof*uDpr;
  float wpx=base+coc;
  vec2 sp=s0+n*aB.y*(wpx*0.5+uDpr*0.9)*1.3;   // 1.3: room for the profile to reach zero inside the ribbon
  gl_Position=vec4(sp/(0.5*uRes)*c0.w, c0.z, c0.w);
  // visibility
  float vis=uAlpha*step(aS1.w,uFill);
  if(uMode==0){
    float kb=uP2.x>0.?uP2.x:1.;
    float lfv=uP1.z+(1.-uP1.z)*mix(0.5,1.0,aS2.x), S=u*lfv;
    vis*=1.-smoothstep(uRev-0.06*kb,uRev+0.0001,S);
    float ub=clamp((S-uP1.z)/(1.-uP1.z),0.,1.);
    vis*=1.-smoothstep(0.55,1.0,ub)*0.9;
    vis*=1.-smoothstep(0.72,1.0,clamp((S-uP1.z)/max(lfv-uP1.z,1e-3),0.,1.));   // every tip tapers out, short strands too
    vis*= uP1.z>0. ? mix(0.012,1.,smoothstep(uP1.z,uP1.z+0.3*kb,S)) : mix(0.1,1.,smoothstep(0.,0.35,S));
  } else {
    float along = uRevFrom>0.5 ? 1.-u : u;
    vis*=1.-smoothstep(uRev-0.04,uRev,along);
    vis*=uMode==1 ? smoothstep(0.,0.1,u)*smoothstep(0.,0.06,1.-u) : 1.-smoothstep(0.6,1.,u);
    if(uMode==1){ float w=1.-u; vis*=mix(1.,mix(0.02,1.,smoothstep(uP2.y,uP2.y+0.05,w)),uP2.x); }
  }
  vis*=clamp(base/wpx,0.,1.)*(0.3+0.9*aS1.z*aS1.z);
  float xs=s0.x/uRes.x+0.5;
  float side = uCut.y>0.5 ? xs-uCut.x : uCut.x-xs;
  float roff=uMode==0?(fract(aS2.w*3.71+aS1.w*1.3)-0.3)*0.035:0.;
  vSide=side+roff;
  float edge=exp(-pow(side*uRes.x/(10.*uDpr),2.))*uCut.w;
  // colour
  vec3 col;
  if(uMode==0){ float m=abs(aS1.x)*0.9+u*0.45; col=mix(uHi,uMid,smoothstep(0.05,0.55,m)); col=mix(col,uDeep,smoothstep(0.55,1.25,m)); }
  else if(uMode==1){ float m=abs(u-0.5)*2.; col=mix(uHi,uMid,smoothstep(0.,0.6,m)); col=mix(col, mix(uDeep,uMid*1.1,aS2.w/6.283), smoothstep(0.55,1.,m));
    col=mix(col, mix(uDeep*1.3,uHi,step(0.7,fract(aS1.w*7.7))), 0.35*fract(aS1.w*3.3)*(1.-uP1.x));
    float ph=aS2.z*6.2832; float rim=pow(abs(cos(ph)),2.);
    vec3 tc=mix(mix(uHi,uMid,0.5+0.25*sin(u*5.)), mix(uMid,uDeep*1.3,0.5+0.5*sin(u*7.+1.)), rim);
    col=mix(col,tc,uP1.x); vis*=mix(1.,mix(1.5,0.12,rim),uP1.x); }
  else { col=mix(uHi,uMid,smoothstep(0.,0.45,u)); col=mix(col,uDeep,smoothstep(0.4,1.,u)); vis*=mix(1.1,0.7,u)*smoothstep(0.,0.08,u); }
  col=mix(col,uRed,step(0.93,fract(aS1.w*5.31+aS2.w)));   // the brand's red, on a few strands
  col+=uHi*edge*0.35;
  vCol=col; vA=vis; vX=aB.y; vCore=clamp(base/3.,0.,1.);
}`;
const FS_STRAND=`#version 300 es
precision highp float;
in vec3 vCol; in float vA; in float vX; in float vCore; in float vSide; uniform vec4 uCut; out vec4 o;
void main(){
  float x=vX*1.3, x2=x*x;
  float prof=exp(-x2*2.4)*(1.-smoothstep(0.7,1.,abs(vX)));   // fades fully to zero: no stair-steps on the ribbon edge
  float hl=exp(-x2*14.)*vCore*0.6;
  // the cut is resolved per pixel, so each strand stops exactly inside its end bead
  float beyond=1.-smoothstep(mix(-0.022,-0.0092,uCut.w),mix(0.006,-0.0068,uCut.w),vSide);
  float a=(prof+hl)*vA*mix(1.,uCut.z,beyond); o=vec4(vCol*a,a);
}`;
const VS_BEAD=`#version 300 es
precision highp float;
in vec4 aS1; in vec4 aS2; in vec2 aBd;
${STRAND}
uniform vec2 uRes; uniform float uDpr, uAlpha; uniform vec4 uCut;
uniform float uFill; out float vA;
vec4 clip(float u){ return uVP*uM*vec4(SP(u,aS1,aS2),1.); }
float sx(vec4 c){ return c.x/c.w*0.5+0.5; }
void main(){
  gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; vA=0.;
  if(aS1.w>uFill) return;   // no strand drawn here, so no bead either
  float r=fract(aS2.w*13.7+aBd.x*5.3);
  float wsz=mix(0.65,1.,clamp(min(uRes.x,uRes.y*1.6)/(1440.*uDpr),0.,1.));
  float stem=uMode==0?uP1.z:0., lf=uMode==0?stem+(1.-stem)*mix(0.5,1.,aS2.x):1., kb=uP2.x>0.?uP2.x:1.;
  float u, core, vis; vec4 c;
  if(aBd.y<0.45){            // end bead: exactly where this strand meets the cut edge
    if(uMode!=0||uCut.w<0.001) return;
    float edgeX=uCut.x-(fract(aS2.w*3.71+aS1.w*1.3)-0.3)*0.035-0.008;
    float a=0., b=-1.;
    for(int i=1;i<=28;i++){ float t=float(i)/28.; vec4 q=clip(t); if(q.w>=0.08&&sx(q)<edgeX){ b=t; break; } a=t; }
    if(b<0.) return;
    for(int i=0;i<6;i++){ float m=0.5*(a+b); vec4 q=clip(m); if(q.w>=0.08&&sx(q)<edgeX) b=m; else a=m; }
    u=b; c=clip(u); core=2.6+r*r*3.4; vis=uCut.w*mix(1.3,2.,r)*(0.8+0.2*aS1.z);
  } else {                   // pulses that travel along the strand
    u=fract(aBd.x+uTime*mix(0.012,0.03,r)); c=clip(u); if(c.w<0.08) return;
    float side=uCut.y>0.5?sx(c)-uCut.x:uCut.x-sx(c);
    core=1.1+r*0.9; vis=0.75*smoothstep(0.,0.02,side)*smoothstep(0.2,0.4,u);
  }
  float s=u*lf;
  vis*=(1.-smoothstep(uRev-0.06,uRev,s))*(1.-smoothstep(0.72,1.,clamp((s-stem)/max(lf-stem,1e-3),0.,1.)));
  if(stem>0.) vis*=smoothstep(stem+0.1*kb,stem+0.35*kb,s);
  vA=uAlpha*vis;
  gl_PointSize=min(core*wsz*(${CAMZ.toFixed(1)}/c.w),9.)*4.*uDpr;   // the bead is the middle quarter, the rest is its halo
  gl_Position=c;
}`;
const FS_BEAD=`#version 300 es
precision highp float; in float vA; out vec4 o; uniform vec3 uHi;
void main(){
  float d=length(gl_PointCoord-0.5)*2., aa=fwidth(d);
  float core=1.-smoothstep(0.25-aa,0.25+aa,d);
  float halo=exp(-d*d*10.)*0.3*(1.-smoothstep(0.75,1.,d));
  float a=(core*1.6+halo)*vA; o=vec4(uHi*a,a);
}`;
const VS_BOKEH=`#version 300 es
precision highp float;
in vec4 aP; uniform vec2 uRes; uniform float uTime, uAlpha, uDpr, uShift;
out float vA;
void main(){
  float sp=0.35+aP.w;
  vec2 p=vec2(fract(aP.x - uTime*0.012*sp - uShift*0.05*sp), fract(aP.y + sin(uTime*0.3+aP.w*9.)*0.01 - uShift*0.03*sp));
  vA=uAlpha*(0.3+0.7*aP.w);
  gl_PointSize=(8.+aP.z*aP.z*110.)*uDpr*uRes.y/(900.*uDpr);
  gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);
}`;
const FS_BOKEH=`#version 300 es
precision highp float; in float vA; out vec4 o; uniform vec3 uMid;
void main(){ float d=length(gl_PointCoord-0.5)*2.; float a=smoothstep(1.,0.2,d)*vA*0.13; o=vec4(uMid*a,a);}`;
const VS_Q=`#version 300 es
in vec2 aQ; out vec2 vUv; void main(){vUv=aQ*0.5+0.5; gl_Position=vec4(aQ,0.,1.);}`;
const FS_BLUR=`#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uD;
void main(){ vec4 c=texture(uT,vUv)*0.227027;
  c+=(texture(uT,vUv+uD*1.3846)+texture(uT,vUv-uD*1.3846))*0.316216;
  c+=(texture(uT,vUv+uD*3.2308)+texture(uT,vUv-uD*3.2308))*0.070270; o=c; }`;
const FS_DOWN=`#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uD;
void main(){ o=texture(uT,vUv)*0.5+(texture(uT,vUv+uD)+texture(uT,vUv-uD)+texture(uT,vUv+vec2(uD.x,-uD.y))+texture(uT,vUv+vec2(-uD.x,uD.y)))*0.125; }`;
const FS_COMP=`#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uS,uB1,uB2; uniform vec3 uBg,uHi; uniform vec4 uGlow, uGlow2; uniform vec2 uRes;
float node(vec2 px, vec4 g){ float d=length(px-g.xy)/(g.w*uRes.y+1.), q=d*d; return (exp(-q*9.)*1.6+exp(-q*0.8)*0.16+exp(-q*0.07)*0.05)*g.z; }
void main(){
  vec3 s=texture(uS,vUv).rgb, b1=texture(uB1,vUv).rgb, b2=texture(uB2,vUv).rgb;
  vec3 c=s+b1*0.26+b2*0.34;
  vec2 px=vec2(vUv.x,1.-vUv.y)*uRes;
  c+=uHi*(node(px,uGlow)+node(px,uGlow2));
  c=vec3(1.)-exp(-c*0.95);
  // half a step of noise hides banding in the dark gradients
  float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))-0.5;
  o=vec4(uBg+c*(1.-uBg)+n/255.,1.);
}`;
function shd(t,src){const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(s);return s;}
function prog(v,f){const p=gl.createProgram();gl.attachShader(p,shd(gl.VERTEX_SHADER,v));gl.attachShader(p,shd(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(p,0,'aQ');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw gl.getProgramInfoLog(p);p.u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);p.u[a.name]=gl.getUniformLocation(p,a.name);}return p;}

let pS,pB,pK,pBl,pD,pC,vaoK,vaoQ;
const rndF=seed=>{let a=seed;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}};
function buf(data,loc,size,div){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);if(loc<0)return;gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0);if(div)gl.vertexAttribDivisor(loc,div);}
/* a strand set: seeds + strand VAO + bead VAO */
function makeSet(n,seed,kfn,nb,SEG){
  const rnd=rndF(seed), randn=()=>{let u=0,v=0;while(!u)u=rnd();while(!v)v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(6.2831853*v);};
  const s1=new Float32Array(n*4), s2=new Float32Array(n*4);
  for(let i=0;i<n;i++){ s1.set([kfn(rnd,randn), rnd(), rnd(), rnd()],i*4); s2.set([rnd(), 0.8+rnd()*0.45, rnd(), rnd()*6.2832],i*4); }
  const base=new Float32Array((SEG+1)*4); for(let i=0;i<=SEG;i++) base.set([i/SEG,-1,i/SEG,1],i*4);
  const vao=gl.createVertexArray(); gl.bindVertexArray(vao);
  buf(base,gl.getAttribLocation(pS,'aB'),2,0); buf(s1,gl.getAttribLocation(pS,'aS1'),4,1); buf(s2,gl.getAttribLocation(pS,'aS2'),4,1);
  let vaoB=null;
  if(nb){
    const b1=new Float32Array(nb*4),b2=new Float32Array(nb*4),bd=new Float32Array(nb*2);
    for(let i=0;i<nb;i++){const isEnd=i<Math.min(n,nb>>1), k=isEnd?i:Math.floor(rnd()*n);   // at most one end bead per strand
      b1.set(s1.subarray(k*4,k*4+4),i*4); b2.set(s2.subarray(k*4,k*4+4),i*4); bd.set([rnd(),isEnd?0.2:0.8],i*2);}
    vaoB=gl.createVertexArray(); gl.bindVertexArray(vaoB);
    buf(b1,gl.getAttribLocation(pB,'aS1'),4,1); buf(b2,gl.getAttribLocation(pB,'aS2'),4,1); buf(bd,gl.getAttribLocation(pB,'aBd'),2,1);
  }
  gl.bindVertexArray(null);
  return {n,vao,vaoB,nb,verts:(SEG+1)*2};
}
let FAN_A,FAN_B,HYP,IRIS,gTime=0;
function initGL(){
  pS=prog(VS_STRAND,FS_STRAND); pB=prog(VS_BEAD,FS_BEAD); pK=prog(VS_BOKEH,FS_BOKEH); pBl=prog(VS_Q,FS_BLUR); pD=prog(VS_Q,FS_DOWN); pC=prog(VS_Q,FS_COMP);
  const fanK=(r,rn)=>clamp(r()<0.7?Math.round(rn()*2.4)/2.4*0.42+rn()*0.04:rn()*0.4,-1.25,1.25);
  const heroK=(r,rn)=>{const sg=r()<0.5?-1:1;let a=Math.pow(r(),0.55);if(r()<0.55)a=Math.round(a*7)/7+rn()*0.03;return clamp(sg*(0.04+0.7*a),-0.8,0.8);};
  FAN_A=makeSet(300,11,heroK,600,128);
  FAN_B=makeSet(460,23,(r,rn)=>{const sg=r()<0.5?-1:1;return sg*(0.03+0.72*Math.pow(r(),0.85));},460,128);
  HYP=makeSet(250,37,(r)=>r(),0,256);
  IRIS=makeSet(720,51,(r,rn)=>rn()*0.5,0,40);
  const NK=30, kp=new Float32Array(NK*4), rnd=rndF(77); for(let i=0;i<NK;i++)kp.set([rnd(),rnd(),rnd(),rnd()],i*4);
  vaoK=gl.createVertexArray(); gl.bindVertexArray(vaoK); buf(kp,gl.getAttribLocation(pK,'aP'),4,1); vaoK.n=NK;
  vaoQ=gl.createVertexArray(); gl.bindVertexArray(vaoQ); buf(new Float32Array([-1,-1,1,-1,-1,1,1,1]),0,2,0);
  gl.bindVertexArray(null);
}
let fS,fH,fA,fB,fC,fD;
const freeFbo=f=>{if(!f)return;gl.deleteTexture(f.t);gl.deleteFramebuffer(f.f);};
function mkFbo(w,h){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,hasFloat?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,hasFloat?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{f,t,w,h};}
const MAX_PIXELS=3840*2160;       // full 4K
const QUALITY=[1,0.8,0.62,0.48];  // steps down only when the device cannot hold a smooth frame rate
let quality=0;
function resize(){
  const area=innerWidth*innerHeight;
  // native sharpness up to 2x; ordinary 1x screens are drawn at 1.5x and scaled down
  DPR=Math.min(clamp(devicePixelRatio||1,1.5,2),Math.sqrt(MAX_PIXELS/area))*QUALITY[quality];
  const w=Math.round(innerWidth*DPR), h=Math.round(innerHeight*DPR);
  HW=HH*innerWidth/innerHeight;
  if(fS&&w===W&&h===H) return;
  W=w; H=h; cv.width=W; cv.height=H;
  if(!gl) return;
  [fS,fH,fA,fB,fC,fD].forEach(freeFbo);
  fS=mkFbo(W,H); fH=mkFbo(W>>1,H>>1); fA=mkFbo(W>>2,H>>2); fB=mkFbo(W>>2,H>>2); fC=mkFbo(W>>3,H>>3); fD=mkFbo(W>>3,H>>3);
}
/* watch real frame times and lower the resolution one step if most of a second runs slow */
const FRAME_SAMPLE=50, SLOW_FRAME_MS=21;
let samples=[];
function watchFrameRate(ms){
  if(ms>250){ samples=[]; return; }   // the tab was in the background
  samples.push(ms); if(samples.length<FRAME_SAMPLE) return;
  const median=samples.sort((a,b)=>a-b)[FRAME_SAMPLE>>1]; samples=[];
  if(median>SLOW_FRAME_MS&&quality<QUALITY.length-1){ quality++; resize(); }
}
const HEX=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
const lin=c=>c.map(v=>Math.pow(v,2.0));
const C_HI=lin(HEX('#d6f7e0')),C_MID=lin(HEX('#3fc472')),C_DEEP=lin(HEX('#0f8f49')),C_BG=HEX('#060a08'),C_RED=lin(HEX('#ff3b3f'));

/* ---------- the scene, keyed to the reel's timeline (mirrored: the reel's left is our right) ---------- */
const portrait=()=>innerWidth/innerHeight<1||innerWidth<=820;
const TR={
  // hero fan: the camera moves into it, the strand ends form the edge, then that curtain slides away
  aGrow: track([[0.2,0],[0.4,0.26],[0.6,0.43],[1.0,0.72],[1.5,0.9],[2.1,1]]),
  aCut:  track([[3.2,0.47],[3.6,0.48],[4.6,0.53],[7.0,0.55],[8.6,0.47],[9.2,0.48],[9.6,0.55]]),
  aBeyond: track([[3.2,0.3],[3.45,0.06],[3.7,0]]),
  aDolly:track([[3.2,0],[3.6,0.5],[4.0,2.4],[4.4,3.2],[5.4,3.5]]),
  aYaw:  track([[3.2,0],[4.6,0.18],[8.6,0.3]]),
  aShift:track([[9.2,0],[9.6,0.03],[10.2,0.08],[11.5,0.35]]),
  aAlpha:track([[10.2,1],[11.6,0]]),
  w2X:   track([[8.5,0.38],[9.1,0.49],[9.25,0.52],[9.8,0.58],[10.5,0.62],[11.5,0.7]]),
  aOx:   track([[7.0,0],[9.2,0]]),
  // node fan: one line grows out of the curtain edge, passes a node, splits into a brush that lengthens and droops,
  // then the camera swings and the brush opens up and down while the node slides to the edge
  nX:    track([[4.6,0.545],[5.3,0.565],[7.0,0.6],[7.4,0.65],[7.8,0.73],[8.2,0.79],[8.6,0.86],[8.9,0.92],[9.2,0.98],[9.6,1.08]]),
  nY:    track([[4.6,0.49],[8.2,0.5],[8.6,0.42],[8.9,0.33],[9.2,0.25],[9.6,0.18]]),
  bTip:  track([[4.15,0],[4.4,0.6],[4.6,1]]),
  bRev:  track([[4.6,0],[4.7,0.2],[4.85,0.38],[5.0,0.52],[5.2,0.68],[5.5,0.86],[5.9,1]]),
  bLen:  track([[4.6,1.3],[7.0,1.3],[7.8,1.12],[8.2,1.15],[9.2,1.3]]),
  bSpr:  track([[4.6,1.0],[7.0,1.1],[7.8,1.8],[8.2,2.2],[9.2,2.2]]),
  bDroop:track([[4.6,2.2],[7.0,2.0],[7.6,0.9],[8.2,0.2],[9.2,0.1]]),
  bAlpha:track([[9.2,1],[10.5,0.6],[11.6,0]]),
  // beam: line + node + brush that grows long and widens, rotates, twists into the hourglass, collapses, loops
  cRev:  track([[9.0,0],[9.3,0.2],[9.6,0.45],[10.0,0.8],[10.4,1]]),
  cHorn: track([[13.0,1],[13.7,0]]),
  cRb:   track([[9.0,0.04],[9.6,0.16],[10.0,0.38],[11.0,0.4],[11.6,0.25],[12.0,0.1],[13.1,0.09]]),
  cAx:   track([[9.0,0.52],[9.8,0.58],[10.5,0.62],[11.0,0.66],[12.0,0.5]]),
  cAy:   track([[9.0,0.5],[11.0,0.5],[12.0,0.5],[15.7,0.47],[16.0,0.5]]),
  cOff:  track([[9.0,1],[11.0,1],[12.0,0]]),
  cRoll: track([[9.0,0],[10.0,-0.04],[11.5,-0.17],[12.0,-0.35],[12.4,-0.52],[12.8,-0.7],[13.1,-1.15],[13.4,-1.8],[13.7,-2.62],[14.0,-3.1],[14.5,-3.1416],[15.7,-3.1416],[16.0,-3.33]]),
  cYaw:  track([[9.0,0.2],[11.0,0.5],[12.0,0.3],[13.4,0.45],[14.0,0.12],[15.7,0.1],[16.0,0.2]]),
  cR:    track([[9.0,0.3],[13.0,0.3],[13.4,0.62],[13.7,1.0],[14.0,1.2],[14.5,1.35],[15.7,1.35],[16.0,0.03]]),
  cD:    track([[9.0,0.3],[13.0,0.6],[13.7,2.4],[14.0,2.75],[16.0,2.75]]),
  cW:    track([[9.0,0.9],[11.0,1.2],[12.0,1.0],[13.1,1.0],[13.7,2.4],[14.0,3.6],[15.7,3.6],[16.0,2.0],[16.4,3.4]]),
  cSq:   track([[16.0,0],[16.4,1]]),
  cSqS:  track([[16.0,0.7],[16.4,0.82],[16.8,0.98],[17.2,1.08],[17.6,1.22],[18.0,1.5],[18.4,1.9]]),
  cSqZ:  track([[16.4,0],[16.8,0.6],[17.2,0.9],[17.6,1.4],[18.0,3.0],[18.4,4.4]]),
  cSqX:  track([[17.4,0],[18.0,0.6],[18.4,0.7]]),
  cSqY:  track([[17.3,0],[17.6,0.04],[18.0,-0.12],[18.4,0.2]]),
  cSqRx: track([[16.0,0],[16.8,0.25],[17.6,0.38],[18.0,0.75],[18.4,0.9]]),
  cAlpha:track([[8.95,0],[9.0,1],[18.2,1],[18.6,0]]),
  // ring → iris
  dAlpha:track([[18.55,0],[18.8,1],[22.8,1],[24.0,0.14]]),
  dR0:   track([[18.6,0.03],[18.8,0.04],[19.2,0.09],[19.6,0.16],[20.2,0.32]]),
  dR1:   track([[18.6,0.05],[18.8,0.09],[19.2,0.19],[19.6,0.45],[20.2,0.95]]),
  dY:    track([[18.6,0.5],[19.2,0.5],[19.6,0.47],[20.2,0.4]]),
  dTilt: track([[18.6,0.8],[19.6,0.75],[20.2,0.5]])
};
// where a point of a shape lands on the canvas, in pixels: joints are placed with this, so they sit on their line
function toCanvas(m,x,y,z){
  const t=M.mul(viewProj(),M.mul(m,M.tr(x,y,z))); return [(t[12]/t[15]*0.5+0.5)*W,(0.5-t[13]/t[15]*0.5)*H];
}
const viewProj=()=>M.mul(M.persp(FOV,W/H,0.05,60),M.tr(0,0,-CAMZ));
// fan origin on screen; the reel is mirrored, so the fan's +x points left
function fanM(ox,oy,ang,yaw,z){
  return M.chain(M.tr(wx(ox),wy(oy),z), [-1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1], M.rz(ang), M.ry(yaw));
}
function scene(tau,introT){
  const P=portrait(); const out=[];
  const grow = RM?1:TR.aGrow(introT);           // strands lengthen from the edge, reel f6–f40
  const fill = RM?1:lerp(0.3,1,eo(clamp((introT-0.3)/1.7)));
  const settle = RM?1:seg(introT,1.9,3.0);                 // reel 2.0–3.0 s: far part dims behind a soft edge
  let glow=[0,0,0,0.02], glow2=[0,0,0,0.02];
  // ---- hero fan
  if(tau<11.6){
    const beyond = tau<=3.2 ? lerp(1,0.3,settle) : TR.aBeyond(tau);
    const sh=TR.aShift(tau);
    const cutX = (tau<=3.2 ? 0.47 : TR.aCut(tau)) + sh;
    const oy=(P?0.36:0.55)+0.25*seg(tau,3.4,4.4)*(1-seg(tau,7.0,8.4));
    out.push({set:FAN_A,mode:0,M:fanM(1.0+sh+TR.aOx(tau),oy,0,TR.aYaw(tau),TR.aDolly(tau)),
      p0:[2.1*HW*(P?1.5:1),(P?2.0:2.05)*lerp(1,0.38,seg(tau,7.0,8.4)),0.35*seg(tau,3.4,4.4)*(1-seg(tau,7.0,8.4)),0.45],p1:[0.3,0.012+0.22*seg(tau,3.4,4.4)-0.17*seg(tau,7.0,8.4),0,1],p2:[0,2.2*seg(tau,3.4,4.4)-1.6*seg(tau,7.0,8.4),0,0],rev:grow,fill:fill*lerp(1,0.3,seg(tau,7.0,8.0)),alpha:TR.aAlpha(tau)*lerp(1,0.8,seg(tau,3.4,4.2))*lerp(1,0.75,seg(tau,7.0,8.0)),focus:CAMZ-TR.aDolly(tau)*0.9,
      cut:[cutX,1,beyond,tau>3.2?seg(tau,3.2,3.4)*(1-seg(tau,7.2,8.2)):settle*0.6],width:2.1,beads:tau>3.2?0.9:settle*0.6});
  }
  // ---- node fan (line → node → brush)
  if(tau>4.1&&tau<11.7){
    const L=TR.bLen(tau)*HW*(P?1.5:1);
    const nx=TR.nX(tau), ny=P?lerp(0.42,TR.nY(tau),seg(tau,8.2,9.2)):TR.nY(tau);
    const ox=Math.max(1.06,nx+0.03), stemW=(ox-nx)*2*HW, Lt=L+stemW, st=stemW/Lt;
    const fan=fanM(ox,ny,0,0.15*seg(tau,5.2,7.0),0);
    out.push({set:FAN_B,mode:0,M:fan,
      p0:[Lt,TR.bSpr(tau)*(P?0.85:1),TR.bDroop(tau),0.55],p1:[0.3,0.03,st,1],p2:[L/Lt,0,0.85*seg(tau,7.2,8.2),0],
      rev:st*TR.bTip(tau)+(1-st)*TR.bRev(tau),fill:lerp(0.55,0.9,seg(tau,7.0,8.2)),alpha:TR.bAlpha(tau)*lerp(0.75,0.8,seg(tau,7.0,8.0)),
      cut:tau>8.45?[TR.w2X(tau),1,1-seg(tau,8.5,9.05),seg(tau,8.55,9.0)*(1-seg(tau,10.4,11.2))]:[-1,1,1,0],width:lerp(2.8,1.9,seg(tau,7.0,8.2)),beads:tau>8.45?0.9:0.6,focus:CAMZ+2.8*(1-seg(tau,7.0,8.0))});
    glow=[...toCanvas(fan,stemW,0,0), 0.8*seg(TR.bTip(tau),0.85,1)*TR.bAlpha(tau), 0.012];
  }
  // ---- beam / hourglass / tube
  if(tau>=9.0&&tau<18.6){
    const X=2*HW*(tau>13.4?lerp(0.62,0.56,seg(tau,13.4,14.0)):0.62)*(P?1.3:1);
    const roll=TR.cRoll(tau), off=TR.cOff(tau)*X;
    const axs=TR.cAx(tau), ays=P&&tau>12?0.44:TR.cAy(tau);
    const ax=wx(axs), ay=wy(ays);
    const sq=TR.cSq(tau), horn=TR.cHorn(tau), stem=0.12;
    let Mx=M.chain(M.tr(ax,ay,0),M.rz(roll),M.tr(-off,0,0),M.ry(TR.cYaw(tau)));
    if(sq>0){ const s=TR.cSqS(tau)*(P?0.75:1); Mx=M.chain(M.tr(lerp(ax,0,sq)+TR.cSqX(tau),lerp(ay,0,sq)+TR.cSqY(tau),TR.cSqZ(tau)),M.rz(lerp(roll,-0.25-Math.PI,sq)),M.rx(TR.cSqRx(tau)),M.sc(lerp(1,s,sq))); }
    const Reff=lerp(TR.cR(tau),TR.cRb(tau),horn);
    out.push({set:HYP,mode:1,M:Mx,p0:[X*(sq>0?lerp(1,1/Math.max(TR.cSqS(tau),1),sq):1),TR.cR(tau)*(P?0.75:1),TR.cD(tau),0.3*horn],p1:[sq,lerp(0.045,0.05,sq),0,1],
      p2:[horn,stem,TR.cRb(tau)*(P?0.75:1),0.06],
      rev:TR.cRev(tau),revFrom:1,fill:1,alpha:TR.cAlpha(tau)*lerp(1,0.3,seg(tau,16.6,17.0)*(1-seg(tau,17.4,17.9)))*(Reff<0.5?lerp(0.25,0.85,clamp(Reff/0.45)):lerp(0.85,0.45,clamp((Reff-0.5)/0.8)))*lerp(lerp(0.42,1,horn),0.3,sq),cut:[-1,1,1,0],width:TR.cW(tau)*lerp(lerp(3.8,0.8,horn),1.9,sq),beads:0,focus:CAMZ+9*seg(tau,12.7,13.2)*(1-seg(tau,13.5,13.9))});
    if(tau<12){ glow2=[...toCanvas(Mx,lerp(X,-X,stem),0,0), 0.8*seg(TR.cRev(tau),0.08,0.16)*(1-seg(tau,10.6,11.6)), 0.012]; }
  }
  // ---- iris
  if(tau>=18.5){
    const r1=TR.dR1(tau)*(P?0.62:1);
    out.push({set:IRIS,mode:2,M:M.chain(M.tr(0,wy(P?lerp(0.5,0.24,seg(tau,19.2,20.2)):TR.dY(tau)),0),M.rx(TR.dTilt(tau))),
      p0:[TR.dR0(tau)*(P?0.62:1),r1,0.25,0.4],p1:[0,0,0,0],rev:1,fill:lerp(0.45,1,seg(tau,19.2,20.2)),alpha:TR.dAlpha(tau),cut:[-1,1,1,0],width:1.6,beads:0});
  }
  return {objs:out, glow, glow2, bokeh:(RM?1:seg(introT,0.9,1.8))*(1-seg(tau,3.3,4.6))};
}

/* ---------- draw ---------- */
let VP=null;
function setCommon(p,o){
  gl.uniformMatrix4fv(p.u.uVP,false,VP); gl.uniformMatrix4fv(p.u.uM,false,o.M);
  gl.uniform1i(p.u.uMode,o.mode); gl.uniform4fv(p.u.uP0,o.p0); gl.uniform4fv(p.u.uP1,o.p1); gl.uniform4fv(p.u.uP2,o.p2||[0,0,0,0]); gl.uniform1f(p.u.uRev,o.rev); gl.uniform1f(p.u.uTime,gTime);
  gl.uniform2f(p.u.uRes,W,H); gl.uniform1f(p.u.uDpr,DPR); gl.uniform4fv(p.u.uCut,o.cut);
}
function drawObj(o){
  if(o.alpha<=0.003) return;
  gl.useProgram(pS); setCommon(pS,o);
  gl.uniform1f(pS.u.uRevFrom,o.revFrom||0); gl.uniform1f(pS.u.uFill,o.fill); gl.uniform1f(pS.u.uAlpha,o.alpha);
  gl.uniform1f(pS.u.uWidth,o.width); gl.uniform1f(pS.u.uFocus,o.focus||CAMZ); gl.uniform1f(pS.u.uDof,o.mode===1?1.2:2.2);
  gl.uniform3fv(pS.u.uHi,C_HI); gl.uniform3fv(pS.u.uMid,C_MID); gl.uniform3fv(pS.u.uDeep,C_DEEP); gl.uniform3fv(pS.u.uRed,C_RED);
  gl.bindVertexArray(o.set.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,o.set.verts,o.set.n);
  if(o.beads>0.01&&o.set.vaoB){
    gl.useProgram(pB); setCommon(pB,o);
    gl.uniform1f(pB.u.uAlpha,o.beads*o.alpha); gl.uniform1f(pB.u.uFill,o.fill); gl.uniform3fv(pB.u.uHi,C_HI);
    gl.bindVertexArray(o.set.vaoB); gl.drawArraysInstanced(gl.POINTS,0,1,o.set.nb);
  }
}
function pass(p,src,dst,dx,dy){gl.bindFramebuffer(gl.FRAMEBUFFER,dst.f);gl.viewport(0,0,dst.w,dst.h);gl.useProgram(p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,src.t);gl.uniform1i(p.u.uT,0);gl.uniform2f(p.u.uD,dx/src.w,dy/src.h);gl.bindVertexArray(vaoQ);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
function render(st,time,story){
  gTime=time;
  VP=viewProj();
  gl.bindFramebuffer(gl.FRAMEBUFFER,fS.f); gl.viewport(0,0,W,H);
  gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE);
  st.objs.forEach(drawObj);
  if(st.bokeh>0.01){gl.useProgram(pK);gl.uniform2f(pK.u.uRes,W,H);gl.uniform1f(pK.u.uTime,time);gl.uniform1f(pK.u.uAlpha,st.bokeh);gl.uniform1f(pK.u.uDpr,DPR);gl.uniform1f(pK.u.uShift,story);gl.uniform3fv(pK.u.uMid,C_MID);gl.bindVertexArray(vaoK);gl.drawArraysInstanced(gl.POINTS,0,1,vaoK.n);}
  gl.disable(gl.BLEND);
  // halve step by step before blurring: thin moving strands would flicker in the glow otherwise
  const k=DPR/1.6, down=(a,b)=>pass(pD,a,b,0.5,0.5), blur=(a,b,dx,dy)=>pass(pBl,a,b,dx*k,dy*k);
  down(fS,fH); down(fH,fB);
  blur(fB,fA,1,0); blur(fA,fB,0,1); blur(fB,fA,2,0); blur(fA,fB,0,2);
  down(fB,fD); blur(fD,fC,1,0); blur(fC,fD,0,1); blur(fD,fC,2,0); blur(fC,fD,0,2);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,W,H); gl.useProgram(pC);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,fS.t);gl.uniform1i(pC.u.uS,0);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,fB.t);gl.uniform1i(pC.u.uB1,1);
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,fD.t);gl.uniform1i(pC.u.uB2,2);
  gl.uniform3fv(pC.u.uBg,C_BG); gl.uniform3fv(pC.u.uHi,C_HI); gl.uniform4f(pC.u.uGlow,...st.glow); gl.uniform4f(pC.u.uGlow2,...st.glow2); gl.uniform2f(pC.u.uRes,W,H);
  gl.bindVertexArray(vaoQ); gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}

/* ---------- DOM, keyed to reel time ---------- */
const hero=$('#hero'), secB=$('#secB'), secC=$('#secC'), secD=$('#secD'), dashWrap=$('#dashWrap'), dash=$('#dash');
const heroUp=track([[3.2,0],[3.9,1]]), bUp=track([[7.0,0],[7.9,1]]), cUp=track([[15.75,0],[16.4,1]]);
const dIn=track([[19.3,0],[20.2,1]]), dRise=track([[19.3,0],[20.2,0.45],[21.4,0.85],[22.6,1]]), dOut=track([[22.8,0],[23.8,1]]);
let bOn=false,cOn=false,dOn=false;
/* sections after the preview: each appears at `from`, and leaves at `to` when another one follows */
const late=[
  {el:$('#secE'),from:23.9,to:Infinity,scr:[typesE,typesH]},
];
function domState(tau,now){
  const vh=innerHeight;
  hero.style.transform=`translate3d(0,${-heroUp(tau)*vh*0.75}px,0)`;
  hero.style.opacity=1-seg(tau,3.6,3.95);
  hero.style.pointerEvents=tau>3.8?'none':'';
  if(tau>=4.8&&!bOn){bOn=true;bE.play(now);bH.play(now);bH._t0=now+250;}
  if(tau<4.7&&bOn){bOn=false;bE.reset();bH.reset();}
  secB.style.transform=`translate3d(0,${-bUp(tau)*vh*0.75}px,0)`;
  secB.style.opacity=bOn?1-seg(tau,7.6,7.95):0;
  bP.style.opacity=bOn?clamp((now-bH._t0)/350):0;
  if(tau>=14.0&&!cOn){cOn=true;cE.play(now);cH.play(now);}
  if(tau<13.9&&cOn){cOn=false;cE.reset();cH.reset();}
  secC.style.transform=`translate3d(0,${-cUp(tau)*vh*0.6}px,0)`;
  secC.style.opacity=cOn?1-seg(tau,16.2,16.45):0;
  if(tau>=16.75&&tau<17.75&&!dOn){dOn=true;dE.play(now);dH.play(now);}
  if((tau<16.6||tau>17.9)&&dOn){dOn=false;dE.reset();dH.reset();}
  secD.classList.toggle('on',dOn);
  secD.style.opacity=dOn?1-seg(tau,17.3,17.75):0;
  secD.style.transform=`translate3d(0,${-seg(tau,17.2,17.9)*vh*0.25}px,0)`;
  secD.style.visibility=dOn?'visible':'hidden';
  dashWrap.style.opacity=dIn(tau)*(1-seg(tau,23.0,23.7));
  const dUp=dRise(tau);
  const endY=portrait()?Math.max(76-dashWrap.offsetTop,Math.min(0,innerHeight-16-dashWrap.offsetTop-dash.offsetHeight)):0;
  dash.style.transform=`translate3d(0,${lerp(innerHeight*0.62,endY,dUp)-dOut(tau)*vh*0.5}px,0) rotateX(${lerp(48,0,dUp)}deg)`;
  for(const s of late){
    const on=tau>=s.from&&tau<s.to+0.5;
    if(on&&!s.on) s.scr.forEach(x=>x.play(now));
    if(!on&&s.on) s.scr.forEach(x=>x.reset());
    s.on=on;
    const out=s.to===Infinity?0:seg(tau,s.to,s.to+0.5);
    s.el.classList.toggle('on',on);
    s.el.style.opacity=on?1-out:0;
    s.el.style.visibility=on?'visible':'hidden';
    s.el.style.transform=`translate3d(0,${-out*vh*0.25}px,0)`;
  }
}
bH._t0=1e12;

/* ---------- intro (time based, reel f6–f45) ---------- */
let t0=null;
const navEls=[...document.querySelectorAll('#nav > *')];
function intro(now){
  const t=(now-t0)/1000;
  navEls.forEach(e=>e.style.opacity=clamp((t-0.067)/0.067));
  if(t>=0.13&&!heroE._p){heroE._p=1;heroE.play(now);heroH.play(now);}
  const pg=eo(clamp((t-0.83)/0.30));
  pri.style.opacity=pg>0?1:0; pri.style.clipPath=`inset(0 ${(1-pg)*100}% 0 0 round 999px)`;
  heroP.style.opacity=clamp((t-0.97)/0.33);
  heroFor.style.opacity=clamp((t-1.1)/0.33);
  sec.style.opacity=clamp((t-1.17)/0.13);
  return t;
}
function finishIntro(){navEls.forEach(e=>e.style.opacity=1);heroE.done();heroH.done();pri.style.opacity=1;pri.style.clipPath='none';heroP.style.opacity=1;heroFor.style.opacity=1;sec.style.opacity=1;}

/* ---------- loop: smoothed scroll (Lenis-like), everything scrubbed ---------- */
let sMid=0, sSm=0, last=null;
function frame(now){
  if(t0===null) t0=now;
  const dt=last===null?16.7:Math.min(64,now-last); if(last!==null&&gl&&!RM) watchFrameRate(now-last); last=now;
  const target=scrollY/K;
  // two filters in a row: the speed changes smoothly too, so a wheel notch never jerks the scene
  const keep=RM?0:Math.exp(-dt/80);
  sMid=target+(sMid-target)*keep; sSm=sMid+(sSm-sMid)*keep;
  if(Math.abs(target-sSm)<0.0002&&Math.abs(target-sMid)<0.0002) sSm=sMid=target;
  const it=RM?9:intro(now);
  const tau=storyToTau(sSm);
  [heroH,heroE,bH,bE,cH,cE,dH,dE,typesH,typesE].forEach(x=>x.tick(now));
  domState(tau,now);
  if(gl&&pS) render(scene(tau,it),RM?0:now/1000,sSm);
  requestAnimationFrame(frame);
}
try{ if(gl) initGL(); }catch(e){ console.error(e); }
resize();
addEventListener('resize',()=>{sizeTrack();resize();});
if(RM) finishIntro();
document.fonts.ready.then(()=>requestAnimationFrame(frame));
setTimeout(()=>{ if(t0===null) requestAnimationFrame(frame); },1500);

/* ---------- links that move along the story ---------- */
function tauToStory(tau){ for(let i=0;i<MAP_T.length-1;i++){ if(tau<=MAP_T[i+1]) return lerp(MAP_S[i],MAP_S[i+1],seg(tau,MAP_T[i],MAP_T[i+1])); } return END; }
const goTo=tau=>scrollTo({top:tauToStory(tau)*K,behavior:RM?'auto':'smooth'});
document.querySelectorAll('[data-goto]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();goTo(+a.dataset.goto);}));
// the hero is fixed, so the browser cannot scroll a focused hero button back into view by itself
hero.addEventListener('focusin',e=>{ if(e.target.matches(':focus-visible')&&storyToTau(scrollY/K)>3.3) scrollTo(0,0); });
})();
