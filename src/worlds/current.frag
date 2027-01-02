precision highp float;
uniform vec2 res;
uniform sampler2D field;
uniform vec4 spin,motion, music, shape, profile, direction, mode;
uniform vec3 colors[5];
uniform vec4 touch[8];
varying vec2 vUv;
float hash(vec2 p) {
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 u){
 vec2 i=floor(u),f=fract(u);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float ridge(float d,float k){return 1./(1.+abs(d)*k);}
vec3 dye(float h) {
 h=clamp(h,0.,3.999);
 vec3 a=mix(colors[0],colors[1],smoothstep(.0,1.,h));
 a=mix(a,colors[2],smoothstep(1.,2.,h));
 a=mix(a,colors[3],smoothstep(2.,3.,h));
 return mix(a,colors[4],smoothstep(3.,4.,h));
}
void main(){
 float t=motion.x,s=motion.y,k=shape.x,aspect=res.x/res.y;
 vec2 uv=vUv;
 vec2 q=uv-vec2(.5,.545);
 q.x*=min(1.85,aspect);
 q*=1.-.068*profile.w-.05*spin.w;
 if(abs(spin.z)>.001){
  vec2 d=(uv-spin.xy)*vec2(aspect,1.);
  q+=rot(-3.5*spin.z*exp(-8.*dot(d,d)))*d-d;
 }
 vec2 P=q;
 float ripple=texture2D(field,uv).x*shape.z;
 q+=vec2(.13,.24)*ripple;
 for(int j=0;j<8;j++){
  vec4 m=touch[j]; if(m.w==0.)break; vec2 d=(uv-m.xy)*vec2(aspect,1.);
  float l=length(d);
  float w=exp(-l*6.-m.z*1.4)*m.w*(.73+.32*sin(mode.y*.96+float(j)));
  q+=w*((rot(2.3+sin(m.z*3.))*d-d)*.9+d*sin(l*42.-m.z*9.)*.55);
 }
 float current=mode.y;
 if(mode.w==0.) {
    vec2 radial=q-vec2(direction.y-.5,direction.z-.44);
    float bulb=exp(-7.*dot(radial,radial));
    q-=radial*bulb*direction.w*.87;
 }else if(mode.w==2.){
    q.y+=direction.w*.16*sin(6.*q.x-current*.69+2.*q.y);
 }
 vec2 vortex=q-vec2(.19+.17*cos(.26*current+s),.057*sin(current*.47));
 float curl=(1.13+.54*direction.w)*exp(-6.4*dot(vortex,vortex));
 q+=rot(curl)*vortex-vortex;
 vec2 back=q-vec2(-.48+.19*sin(.19*current+s),.08);
 float reverse=-(1.19+(mode.w==1.?direction.w*2.8:0.))*exp(-8.7*dot(back,back));
 q+=rot(reverse)*back-back;
 q.y+=.05*direction.x*cos(4.*q.x+current*.29);
 q+=vec2(direction.y-.5,direction.z-.44)*.16;
 if(mode.x>.5){
  vec2 z=q*3.;
  float field1=noise(z+vec2(t*.21,s))-.5;
  float field2=noise(z*1.65+field1*2.4-t*.1)-.5;
  vec2 stretch=q*vec2(.77,1.36)+field1*.39+field2*.14;
  float v=length(stretch)*4.8+field2*.74+field1+sin(z.y+t*.25)*.43;
  float structure=cos(v*7.+t*.52+field2*2.)+.16*cos(v*27.);
  float ink=smoothstep(-.42,.36,structure);
  float lines=pow(.5+.5*cos(104.*v+noise(stretch*14.)*2.),15.);
  vec3 paper=vec3(.895,.853,.74);
  vec3 wash=mix(colors[3]*.29,colors[4]*.67,.5+.5*sin(v+field1+t*.25));
  vec3 col=mix(wash,paper,ink*.86);
  col=mix(col,colors[0],smoothstep(.67,.98,sin(2.7*v+t*.19))*(1.-ink));
  col=mix(col,colors[1],lines*.39+.26*ridge(structure,23.));
  col+=.098*(hash(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(col*shape.y,1.);return;
 }
 float identity=profile.x;
 q.x*=1.+.29*identity;
 q.y+=.079*identity*sin(11.*q.x+profile.z*6.+t*.47);
 q=rot(-.19+.49*identity-.24*profile.z+.13*shape.w*sin(t*.18+s))*q;
 q.y-=.075*sin(q.x*3.+.4+t*.13)+.03*sin(t*.47+q.x*6.+s);
 q.x+=.108*sin(q.y*8.-t*.32+s)+.022*cos(q.y*14.+t*.42);
 q.y+=.159*sin(5.55*q.x+1.3+t*.25+s)+.045*sin(9.*q.x+q.y*3.+t*.31);
 float l=length(q);
 q+=.035*music.x*sin(19.*l-3.*t)*q/(l+.1);
 vec2 z=q*vec2(2.,3.);
 float n=noise(z+vec2(t*.21,s))-.5;
 float b=noise(z*2.3+n*2.-t*.24)-.5;
 float e=noise(z*5.+b*1.4+t*.28)-.5;
 q.y+=.11*n+.035*b+.011*e;
 q.x+=.07*b+.018*e;
 vec3 col=vec3(.009,.008,.017);
 for(int i=0;i<3;i++){
  float j=float(i);
  float x=q.x+.18*j;
  float u=t*(.38+j*.04)+s+j*2.14;
  float width=.14+.048*sin(x*5.3+u)+.026*cos(8.*x-u)+.03*music.y+.016*profile.w;
  float y=q.y+(.09+.045*music.z)*sin(4.6*x-u+q.y*5.)+.054*(j-1.)+.042*cos(8.*x+u);
  float a=y/width;
  float f=a+.23*sin(a*2.6+x*3.2+.56*cos(u))+n*.48;
  float outer=exp(-a*a*.58);
  float hue=1.58+1.33*profile.y-.76*identity+2.18*sin(3.9*x+.63*j+f*.58-.7+t*.16)+.75*cos(5.*f+x*3.+j*1.6)+.43*motion.w;
  vec3 tint=dye(hue);
  float v=f*10.+u+x*4.;
  float streams=noise(vec2(v*2.2,x*4.+t*.32))+.5*noise(vec2(v*6.5,x*9.-t*.58));
  float fine=noise(vec2(v*19.*k,x*16.-u));
  float contour=sin(v*1.24+.7*sin(v*.7+x)+x*3.);
  float thread=ridge(contour,22.);
  float fold=.5+.5*cos(v*.56+sin(x*4.+u));
  float light=pow(.5+.5*sin(6.2*x+u+f*1.3),2.);
  float edge=ridge(a-.48*cos(u+x*6.),33.);
  float silk=pow(streams*.75,3.)*(.23+fine*1.6)+.09*fold+thread*(.21+fine*.42);
  float veining=ridge(f-.24*sin(4.*x+t*.31),63.);
  float value=outer*(silk*(.13+1.62*fold)*(.28+light*1.55)+edge*(.35+1.45*light));
  col+=tint*.29*veining;
  col+=tint*tint*tint*value*(.75+.33*music.w);
  col+=tint*outer*(.009+.017*light);
  col+=vec3(1.,.81,.63)*pow(max(0.,value-.36),2.)*.26;
 }
 float grain=hash(gl_FragCoord.xy);
 col+=abs(ripple)*colors[1]*.45;
 col*=shape.y*(1.-smoothstep(.23,.52,abs(P.y)))*1.25;
 col=1.-exp(-col*1.32);
 col+=.047*(grain-.5)*(.34+length(col));
 gl_FragColor=vec4(col,1.);
}
