import grades from "./grades.json";
import { colorGains } from "./adjustments";
const surface = document.createElement("canvas");
const gl = surface.getContext("webgl2", { alpha: false, antialias: false })!;
const vert = `#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 uv=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const frag = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 pixel;
uniform sampler2D tex;
uniform int effect;
uniform vec2 crop;
uniform vec4 tone;
uniform vec3 tint;
uniform vec2 lens;
uniform vec3 manualGain;
void main(){
 vec2 p=(uv-.5)*crop+.5;
 if(effect==12){
  vec2 q=uv-.5;
  p=.5+q*crop*(.56+1.76*dot(q,q));
  p=clamp(p,vec2(.001),vec2(.999));
 }
 if(effect==13)p.x=.5-abs(uv.x-.5)*crop.x;
 if(effect==14)p=(floor(p*vec2(120.,68.))+.5)/vec2(120.,68.);
 vec3 c=texture(tex,p).rgb;
 float y=dot(c,vec3(.299,.587,.114));
 if(effect==1){
  c=mix(vec3(y),c,.84)*vec3(.98,.89,.78)+vec3(.095,.07,.065);
  c*=1.-.42*dot(uv-.5,uv-.5);
 }else if(effect==2){
  c=c*vec3(.86,.96,1.)+vec3(.01,.11,.15)*(1.-y);
  c-=.10*smoothstep(.6,1.,y);
 }else if(effect==3||effect==4){
  vec3 b=c;float total=1.;
  for(int i=0;i<12;i++){
   float a=float(i)*2.4;
   vec3 s=texture(tex,p+vec2(cos(a),sin(a))*sqrt(float(i)+1.)*.002*crop).rgb;
   float weight=effect==4?exp(-dot(c-s,c-s)*45.):1.;
   b+=s*weight;total+=weight;
  }
  b/=total;
  if(effect==3)c=c*vec3(.97,.80,.87)+vec3(.10,.035,.08)+b*.14;
  else c=pow(mix(c,b,.68),vec3(.85))*1.045;
 }else if(effect==5)c=vec3((y-.48)*1.45+.5);
 else if(effect==6){
  c.r=texture(tex,p+vec2(.004,0)).r;
  c.b=texture(tex,p-vec2(.004,0)).b;
  c=mix(vec3(y),c,.82)*.94+.06;
 }
 else if(effect==9)c=c*vec3(1.12,.93,.69)+vec3(.11,.04,.01)*(1.-y);
 else if(effect==10)c=mix(vec3(.055,.018,.20),vec3(1.,.23,.67),y)*.52+c*vec3(.51,.63,.96)+vec3(0.,.16,.24)*(1.-y);
 else if(effect==11)c=mix(vec3(.012,.06,.24),vec3(.88,.98,.96),smoothstep(.08,.9,y));
 else if(effect==14)c=floor(c*6.+.5)/6.;
 else if(effect==15)c=mix(c,vec3(1.,.33,.07),.82*pow(uv.x,5.))+.08;
 else if(effect==16)c=c*vec3(.86,.94,1.02)+vec3(.06,.075,.10);
 if(effect>=18){
   if(lens.x>0.){
     vec2 d=lens.x*crop/vec2(960.,540.);
     vec3 sum=4.*c;
     for(int i=0;i<8;i++){
       float angle=.785398*float(i);
       sum+=texture(tex,p+d*vec2(cos(angle),sin(angle))).rgb;
     }
     c=sum/12.;
   }
   c=(c*tone.x-.5)*tone.y+.5;
   c=mix(vec3(dot(c,vec3(.213,.715,.072))),c,tone.z);
   vec3 brown=vec3(dot(c,vec3(.393,.769,.189)),dot(c,vec3(.349,.686,.168)),dot(c,vec3(.272,.534,.131)));
   c=mix(c,brown,tone.w)+tint/255.;
   c*=1.-lens.y*smoothstep(.2,.72,length(uv-.5));
 }
 pixel=vec4(clamp(c*manualGain,0.,1.),1.);
}`;
let program: WebGLProgram;
function setup() {
  program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader)!);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  for (const edge of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, edge, gl.CLAMP_TO_EDGE);
}
export function filter(
  src: HTMLImageElement | HTMLVideoElement,
  w: number,
  h: number,
  id: number,
  mirror: boolean,
  zoom: number,
) {
  if (!gl) return null;
  if (!program) setup();
  if (surface.width !== w || surface.height !== h) {
    surface.width = w;
    surface.height = h;
  }
  gl.viewport(0, 0, w, h);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.uniform1i(gl.getUniformLocation(program, "effect"), id);
  const preset = grades[id - 18];
  if (preset) {
    gl.uniform4f(
      gl.getUniformLocation(program, "tone"),
      preset.brightness,
      preset.contrast,
      preset.saturate,
      preset.sepia,
    );
    gl.uniform3fv(
      gl.getUniformLocation(program, "tint"),
      preset.tint ?? [0, 0, 0],
    );
    gl.uniform2f(
      gl.getUniformLocation(program, "lens"),
      preset.blur,
      preset.vignette,
    );
  }
  gl.uniform2f(
    gl.getUniformLocation(program, "crop"),
    (mirror ? -1 : 1) / zoom,
    1 / zoom,
  );
  gl.uniform3f(gl.getUniformLocation(program, "manualGain"), ...colorGains());
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return surface;
}
const grain = document.createElement("canvas");
grain.width = grain.height = 256;
const noise = grain.getContext("2d")!,
  pixels = noise.createImageData(256, 256);
for (let i = 0; i < pixels.data.length; i += 4) {
  pixels.data[i] =
    pixels.data[i + 1] =
    pixels.data[i + 2] =
      Math.random() > 0.5 ? 255 : 0;
  pixels.data[i + 3] = Math.random() * 24;
}
noise.putImageData(pixels, 0, 0);
const heart = new Path2D("M0 9 C-22 -5 -6 -16 0 -7 C6 -16 22 -5 0 9");
const petal = new Path2D("M0 9 Q-10 2 -3 -10 L0 -7 L3 -10 Q10 2 0 9");
const star = new Path2D("M0 -12 Q1 -1 9 0 Q1 1 0 12 Q-1 1 -9 0 Q-1 -1 0 -12");
export function decorate(c: CanvasRenderingContext2D, id: number, t: number) {
  const { width: w, height: h } = c.canvas;
  c.save();
  if (id === 16 || id === 17) {
    for (let i = 0; i < (id === 16 ? 90 : 16); i++) {
      const phase = (t * (0.00006 + (i % 7) * 0.000009) + i * 0.618) % 1;
      const x = w * (((i * 0.38197) % 1) + 0.02 * Math.sin(t / 780 + i));
      const y = h * (id === 16 ? phase : 1 - phase);
      const radius =
        w * (id === 16 ? 0.001 + (i % 5) * 0.0007 : 0.014 + (i % 6) * 0.006);
      c.beginPath();
      c.arc(x, y, radius, 0, Math.PI * 2);
      if (id === 16) c.fillStyle = "#ffffffda";
      else {
        const sheen = c.createRadialGradient(x, y, 0, x, y, radius);
        sheen.addColorStop(0, "#ffffff00");
        sheen.addColorStop(0.77, "#a5eaff24");
        sheen.addColorStop(0.94, "#ffa9df85");
        sheen.addColorStop(1, "#fff9");
        c.fillStyle = sheen;
      }
      c.fill();
      if (id === 17) {
        c.beginPath();
        c.arc(x, y, radius * 0.78, 3.55, 4.55);
        c.strokeStyle = "#fffd";
        c.lineWidth = radius * 0.1;
        c.stroke();
      }
    }
  }
  const strength = grades[id - 18]?.grain;
  if (id === 1 || strength) {
    if (strength) c.globalAlpha = Math.min(1, strength / 27);
    c.translate((-t * 13) % 128, (-t * 17) % 128);
    c.fillStyle = c.createPattern(grain, "repeat")!;
    c.fillRect(0, 0, w + 128, h + 128);
  }
  if (id === 6) {
    c.fillStyle = "#100c203d";
    for (let y = 0; y < h; y += h / 180) c.fillRect(0, y, w, h / 400);
  }
  if ([3, 4, 8].includes(id))
    for (let i = 0; i < 30; i++) {
      const speed = (t * 0.00012 + i * 0.618) % 1;
      const y = id === 4 ? (i * 0.371) % 1 : id === 8 ? 1 - speed : speed;
      c.save();
      c.translate(
        (((i * 0.2731) % 1) + 0.023 * Math.sin(t / 800 + i)) * w,
        y * h,
      );
      const scale =
        (w / 930) *
        (0.48 + (i % 7) / 7) *
        (id === 4 ? 0.6 + 0.5 * Math.sin(t / 250 + i) : 1);
      c.scale(scale, scale);
      c.rotate(id === 3 ? t / 700 + i : 0.18 * Math.sin(i));
      c.fillStyle =
        id === 4
          ? "#fffbd9"
          : id === 3
            ? "#ffcedeeb"
            : ["#ffbac3", "#ffefeb", "#fa7e96"][i % 3];
      c.fill(id === 4 ? star : id === 3 ? petal : heart);
      c.restore();
    }
  c.restore();
}
