import type { Point } from "./faceTracker";

export const lensNames = [
  "Puppy", "Bunny", "Coquette", "Sakura crown", "Retro shades",
  "Soft beauty", "Alien eyes", "Kiss marks", "Kawaii stars",
] as const;
export type LensName = typeof lensNames[number] | "Cat ears";
const TAU = Math.PI * 2;
const heart = new Path2D("M0 12 C-28 -6 -17 -22 0 -10 C17 -22 28 -6 0 12");
const star = new Path2D("M0 -14 L4 -4 14 0 4 4 0 14 -4 4 -14 0 -4 -4Z");
const kiss = new Path2D("M-24 0 Q-12 -16 0 -7 Q12 -16 24 0 Q10 16 0 12 Q-10 16 -24 0Z");

const distance = (a: Point, b: Point) => Math.hypot(b.x-a.x,b.y-a.y);
const middle = (a: Point,b: Point): Point => ({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
function ellipse(c: CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,fill:string,rotation=0) {
  c.beginPath(); c.ellipse(x,y,rx,ry,rotation,0,TAU); c.fillStyle=fill; c.fill();
}
function shape(c:CanvasRenderingContext2D,path:string,fill:string,stroke?:string,width=2) {
  const p=new Path2D(path); c.fillStyle=fill; c.fill(p);
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
}
function glow(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,color:string) {
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);g.addColorStop(1,"transparent");
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function symbol(c:CanvasRenderingContext2D,p:Path2D,x:number,y:number,scale:number,color:string,angle=0) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);c.fillStyle=color;c.fill(p);c.restore();
}
function flower(c:CanvasRenderingContext2D,x:number,y:number,s:number,color:string,angle=0) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
  for(let i=0;i<5;i++){c.save();c.rotate(i*TAU/5);ellipse(c,0,-10,7,11,color);c.restore();}
  ellipse(c,0,0,5,5,"#f5b84f");ellipse(c,-1,-1,1.7,1.7,"#fff4d6");c.restore();
}
function bow(c:CanvasRenderingContext2D,x:number,y:number,s:number,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
  const g=c.createLinearGradient(0,-20,0,20);g.addColorStop(0,"#ffdae5");g.addColorStop(.55,"#e95386");g.addColorStop(1,"#a82859");
  c.fillStyle=g;
  c.fill(new Path2D("M0 -2 C-9 -13 -30 -27 -32 -9 Q-36 17 -4 6 L-17 27 -7 21 0 6 10 27 19 23 4 6 Q36 17 32 -9 C30 -27 9 -13 0 -2Z"));
  ellipse(c,0,1,6,7,"#fbadc9");c.restore();
}
function pose(p:Point[]){
  // Eye centers (including mirror reversal) establish screen-space face roll.
  let a=middle(p[33],p[133]), b=middle(p[362],p[263]);
  if(a.x>b.x) [a,b]=[b,a];
  const center=middle(a,b), unit=distance(a,b)/100;
  return {a,b,center,unit,angle:Math.atan2(b.y-a.y,b.x-a.x)};
}
const patch = document.createElement("canvas");
const patchCtx = patch.getContext("2d")!;
// Blend a resized local patch back into the original image, not the whole frame.
function patchEffect(c:CanvasRenderingContext2D,point:Point,radius:number,strength:number,soften=false){
  if(radius<5 || radius>c.canvas.width*.35) return;
  const x=point.x-radius,y=point.y-radius,d=radius*2;
  if(x<0||y<0||x+d>c.canvas.width||y+d>c.canvas.height)return;
  const resolution=soften?Math.max(12,Math.round(d/5)):Math.min(384,Math.max(48,Math.round(d)));
  patch.width=patch.height=resolution;
  patchCtx.globalCompositeOperation="source-over";
  patchCtx.globalAlpha=1;
  const sourceRadius=radius/strength;
  patchCtx.drawImage(c.canvas,point.x-sourceRadius,point.y-sourceRadius,sourceRadius*2,sourceRadius*2,0,0,resolution,resolution);
  patchCtx.globalCompositeOperation="destination-in";
  const half=resolution/2;
  const mask=patchCtx.createRadialGradient(half,half,half*.32,half,half,half);
  mask.addColorStop(0,"#fff");mask.addColorStop(1,"#ffffff00");
  patchCtx.fillStyle=mask;patchCtx.fillRect(0,0,resolution,resolution);
  c.save();c.globalAlpha=soften?.52:1;c.imageSmoothingEnabled=true;
  c.drawImage(patch,x,y,d,d);c.restore();
}

export function drawLens(base:CanvasRenderingContext2D, overlay:CanvasRenderingContext2D, faces:Point[][], lens:LensName, now:number) {
  for(const p of faces){
    const {a,b,center,unit,angle}=pose(p);
    if(!Number.isFinite(unit)||unit<.07||unit>base.canvas.width/70)continue;
    if(lens==="Alien eyes"){
      patchEffect(base,a,unit*33,1.35);patchEffect(base,b,unit*33,1.35);
    }
    if(lens==="Soft beauty"){
      for(const id of [50,280,101,330,151])patchEffect(base,p[id],unit*23,1,true);
    }
    const c=overlay;
    c.save();
    c.translate(center.x,center.y);c.rotate(angle);c.scale(unit,unit);
    const local=(point:Point):Point=>{
      const x=(point.x-center.x)/unit,y=(point.y-center.y)/unit;
      return {x:x*Math.cos(angle)+y*Math.sin(angle),y:-x*Math.sin(angle)+y*Math.cos(angle)};
    };
    const nose=local(p[1]), mouth=local(middle(p[13],p[14])), forehead=local(p[10]);
    const cheeks=[local(p[50]),local(p[280])];
    const blush=(color="#f4779d88")=>cheeks.forEach(q=>glow(c,q.x,q.y,30,18,color));
    const top=Math.max(-125,Math.min(-43,forehead.y));
    if(lens==="Puppy"||lens==="Bunny"||lens==="Cat ears"){
      for(const side of [-1,1]){
        c.save();c.translate(side*55,top+12);c.scale(side,1);
        if(lens==="Puppy"){
          c.rotate(.24);
          shape(c,"M-17 -9 Q4 -30 22 -12 Q49 13 34 75 Q17 91 7 58 L-17 -9Z","#945a38","#613a28",2);
          shape(c,"M1 0 Q19 -10 24 16 Q38 55 26 61 Q14 61 1 0Z","#d29476");
        }else if(lens==="Bunny"){
          c.rotate(.15);
          shape(c,"M-16 9 Q-32 -53 -21 -105 Q-7 -132 8 -100 Q34 -43 16 9Z","#fff1ee","#d3b9c6");
          shape(c,"M-8 -4 Q-19 -56 -12 -97 Q-3 -111 5 -91 Q20 -39 8 -4Z","#f3a4bd");
        }else{
          shape(c,"M-24 14 Q-29 -28 0 -60 Q28 -35 29 14Z","#4e303b","#2e1d26");
          shape(c,"M-14 8 Q-17 -20 0 -44 Q16 -23 20 8Z","#ef9bb9");
        }
        c.restore();
      }
      blush();
      if(lens==="Puppy"){
        ellipse(c,nose.x,nose.y,20,12,"#4a2927");ellipse(c,nose.x-5,nose.y-4,7,3,"#d0a19b");
        if(distance(p[13],p[14])/unit>8){
          c.save();c.translate(mouth.x,mouth.y+3);
          const length=Math.min(47,15+distance(p[13],p[14])/unit*1.3);
          c.fillStyle="#ee8296";c.beginPath();c.roundRect(-13,-3,26,length,13);c.fill();
          c.strokeStyle="#c24f70";c.lineWidth=2;c.beginPath();c.moveTo(0,4);c.lineTo(0,length*.68);c.stroke();c.restore();
        }
      }else{
        ellipse(c,nose.x,nose.y,10,6,"#e987aa");
        for(const q of cheeks){const side=q.x<0?-1:1;
          c.strokeStyle="#fff1e6";c.lineWidth=2;c.lineCap="round";
          for(let i=0;i<3;i++){c.beginPath();c.moveTo(q.x,q.y+4*i);c.lineTo(q.x+side*(24+i*3),q.y-9+i*10);c.stroke();}
        }
      }
    }else if(lens==="Coquette"){
      blush("#ed75968f");bow(c,-64,top+8,.9,-.24);bow(c,64,top+8,.9,.24);
      for(const q of cheeks)symbol(c,star,q.x+(q.x<0?-13:13),q.y-6,.65,"#fff0d9",now/800);
    }else if(lens==="Sakura crown"){
      for(let i=0;i<7;i++){const x=(i-3)*23,y=top-6+Math.abs(i-3)*5;
        c.save();c.translate(x,y);c.rotate((i-3)*.2);ellipse(c,0,7,22,7,"#608c6b",.25);c.restore();
        flower(c,x,y,.8+((i+1)%3)*.14,i%2?"#ffd5e0":"#ed9fba",i*.6);
      }blush("#f0a0af77");
    }else if(lens==="Retro shades"){
      c.lineWidth=5;c.strokeStyle="#2f2427";c.lineCap="round";
      c.beginPath();c.moveTo(-14,1);c.quadraticCurveTo(0,-12,14,1);c.stroke();
      for(const side of [-1,1]){
        c.save();c.translate(side*50,0);
        const g=c.createLinearGradient(0,-26,0,24);g.addColorStop(0,"#413143");g.addColorStop(.6,"#241e28");g.addColorStop(1,"#824f51");
        c.beginPath();c.roundRect(-36,-24,72,48,15);c.fillStyle=g;c.fill();
        c.strokeStyle="#ebc4a3";c.lineWidth=3;c.stroke();
        c.strokeStyle="#ffffff60";c.lineWidth=2;c.beginPath();c.moveTo(-22,-16);c.lineTo(9,-16);c.stroke();c.restore();
      }
    }else if(lens==="Soft beauty"){
      blush("#e47f9180");
      const upper=local(p[0]), left=local(p[61]), right=local(p[291]), lower=local(p[17]);
      c.fillStyle="#c76a7c55";c.beginPath();c.moveTo(left.x,left.y);c.quadraticCurveTo(upper.x,upper.y-3,right.x,right.y);c.quadraticCurveTo(lower.x,lower.y+3,left.x,left.y);c.fill();
      glow(c,nose.x,nose.y-9,11,13,"#fff0db55");
    }else if(lens==="Alien eyes"){
      for(const q of cheeks)glow(c,q.x,q.y,31,20,"#a8f4b577");
      for(const side of [-1,1]){
        c.strokeStyle="#9af3bc";c.lineWidth=2;c.beginPath();c.moveTo(side*31,top);c.quadraticCurveTo(side*44,top-34,side*29,top-49);c.stroke();
        ellipse(c,side*29,top-49,8,8,"#b8ffd2");ellipse(c,side*31,top-51,2,2,"#fff");
      }
    }else if(lens==="Kiss marks"){
      cheeks.forEach((q,i)=>{
        symbol(c,kiss,q.x,q.y,.7,"#c7435cbf",i===0?-.25:.25);
        c.save();c.translate(q.x,q.y);c.rotate(i===0?-.25:.25);c.strokeStyle="#f5b0b29c";c.lineWidth=1.5;c.beginPath();c.moveTo(-12,0);c.quadraticCurveTo(0,3,12,0);c.stroke();c.restore();
      });
    }else if(lens==="Kawaii stars"){
      blush("#ee96bd70");
      cheeks.forEach((q,i)=>{
        symbol(c,star,q.x,q.y,.85,"#ffe59e",now/1200+i);
        symbol(c,heart,q.x+(q.x<0?-23:23),q.y-20,.45,"#f48bb2",.2*Math.sin(now/500+i));
        for(let j=0;j<3;j++)ellipse(c,q.x+(j-1)*7,q.y+13,1.6,1.6,"#a05e68");
      });
    }
    c.restore();
  }
}
