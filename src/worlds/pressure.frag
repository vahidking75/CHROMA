// Height and vertical momentum on a damped wave lattice. Advect both
// quantities before applying the discrete Laplacian and external impulses.
varying vec2 vUv;
uniform sampler2D field;
uniform vec4 touch[8], motion, music;
uniform vec2 res;
uniform float stepSize;
void main(){
 vec2 d=vec2(1./224.,1./144.);
 vec2 flow=vec2(sin(vUv.y*12.+motion.x),cos(vUv.x*11.-motion.x));
 vec2 uv=vUv-flow*d*.26*stepSize;
 vec2 hv=texture2D(field,uv).xy;
 float neighbors=texture2D(field,uv+vec2(d.x,0.)).x+texture2D(field,uv-vec2(d.x,0.)).x
 +texture2D(field,uv+vec2(0.,d.y)).x+texture2D(field,uv-vec2(0.,d.y)).x;
 float impulse=0.;
 for(int i=0;i<8;i++){
  if(touch[i].w==0.)break;
  vec2 delta=(vUv-touch[i].xy)*vec2(res.x/res.y,1.);
  impulse+=touch[i].w*exp(-dot(delta,delta)*1450.-touch[i].z*6.)*.016;
 }
 vec2 center=vUv-.5-.24*vec2(sin(motion.x*1.7),cos(motion.x*2.1));
 impulse+=exp(-dot(center,center)*520.)*.021*music.w;
 hv.y+=stepSize*(.29*(neighbors-4.*hv.x)-.044*hv.x+impulse);
 hv.x+=stepSize*hv.y;
 gl_FragColor=vec4(clamp(hv*vec2(.984,.957),-.6,.6),0.,1.);
}
