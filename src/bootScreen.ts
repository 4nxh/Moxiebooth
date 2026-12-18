// This LCD-only animation never modifies the camera's capture canvas.
const delay = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const screen = () => document.getElementById("boot-screen") as HTMLCanvasElement;

export async function powerOn() {
  const canvas = screen();
  const bounds = canvas.getBoundingClientRect();
  canvas.width = 640;
  canvas.height = Math.max(120, Math.round(640 * bounds.height / Math.max(1,bounds.width)));
  const w=canvas.width,h=canvas.height,ctx=canvas.getContext("2d")!;
  canvas.hidden=false;
  canvas.dataset.phase="power";
  document.getElementById("lamp")?.classList.add("booting");
  const image=new Image();
  image.src="/moxie-emblem.png";
  let decoded=false;
  await Promise.all([
    delay(reduced()?0:260),
    Promise.race([image.decode().then(()=>{decoded=true;}).catch(()=>{}),delay(650)]),
  ]);
  const glow=ctx.createRadialGradient(w/2,h*.44,0,w/2,h/2,Math.hypot(w,h)*.57);
  glow.addColorStop(0,"#fff9ef");
  glow.addColorStop(.68,"#f0e5d7");
  glow.addColorStop(1,"#b6a899");
  ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  const logoW=Math.min(w*.65,h*1.15),logoH=logoW*522/1035;
  if(decoded){
    ctx.save();ctx.globalCompositeOperation="multiply";
    ctx.drawImage(image,100,360,1035,522,(w-logoW)/2,h*.44-logoH/2,logoW,logoH);
    ctx.restore();
  }else{
    ctx.fillStyle="#a91817";ctx.textAlign="center";
    ctx.font="italic bold "+Math.round(logoW/5.4)+"px Georgia";
    ctx.fillText("Moxie Booth",w/2,h*.48,logoW);
  }
  ctx.fillStyle="#63514a";ctx.textAlign="center";
  ctx.font=Math.round(w*.023)+"px monospace";
  ctx.fillText("M B - 0 1   /   D I G I T A L  C A M E R A",w/2,h*.77,w*.88);
  ctx.fillStyle="#7b463716";
  for(let y=0;y<h;y+=3)ctx.fillRect(0,y,w,1);
  canvas.dataset.phase="logo";
  await delay(reduced()?150:900);
}

export async function dissolveBoot() {
  const canvas=screen();
  try{
    if(reduced()||document.hidden)return;
    const ctx=canvas.getContext("2d")!,w=canvas.width,h=canvas.height;
    const source=document.createElement("canvas");
    source.width=w;source.height=h;
    source.getContext("2d")!.drawImage(canvas,0,0);
    const low=document.createElement("canvas"),tiny=low.getContext("2d")!;
    const duration=650,start=performance.now();
    canvas.dataset.phase="dissolve";
    await new Promise<void>(resolve=>{
      let done=false,raf=0;
      const finish=()=>{if(!done){done=true;cancelAnimationFrame(raf);clearTimeout(timeout);resolve();}};
      const timeout=window.setTimeout(finish,duration+120);
      const step=(now:number)=>{
        if(done)return;
        const p=Math.min(1,(now-start)/duration);
        if(p>=1||document.hidden){finish();return;}
        const block=p<.2?4:p<.45?8:p<.7?16:24;
        const cols=Math.ceil(w/block),rows=Math.ceil(h/block);
        low.width=cols;low.height=rows;
        tiny.drawImage(source,0,0,cols,rows);
        ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=false;
        ctx.drawImage(low,0,0,w,h);
        const threshold=Math.max(0,(p-.08)/.92),cellW=w/cols,cellH=h/rows;
        for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
          const hash=Math.imul(x+1,73856093)^Math.imul(y+1,19349663);
          const noise=((Math.imul(hash^(hash>>>16),0x45d9f3b)>>>0)%1000)/1000;
          if(noise*.78+x/cols*.22<threshold)
            ctx.clearRect(Math.floor(x*cellW),Math.floor(y*cellH),Math.ceil(cellW)+1,Math.ceil(cellH)+1);
        }
        raf=requestAnimationFrame(step);
      };
      raf=requestAnimationFrame(step);
    });
  }finally{
    canvas.hidden=true;canvas.dataset.phase="done";
    document.getElementById("lamp")?.classList.remove("booting");
  }
}
