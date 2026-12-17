const $ = selector => document.querySelector(selector)
const canvas = $('canvas'), ctx = canvas.getContext('2d'), dialog = $('dialog')
const sample = new Image(), camera = document.createElement('video')
camera.muted = true
camera.playsInline = true
const filters = {
  Natural:'none',
  Kyoto:'sepia(.25) saturate(1.24) contrast(1.08)',
  Sakura:'sepia(.16) hue-rotate(-23deg) brightness(1.09) contrast(.91)',
  'Mono':'grayscale(1) contrast(1.16)',
  'Soda':'hue-rotate(24deg) saturate(.78) brightness(1.06)',
  'Dusk':'sepia(.42) hue-rotate(-35deg) contrast(1.32) brightness(.78)'
}
let look='Natural', mirrored=true, hearts=false, videoMode=false, delay=0, recording, start, stream
const pressed=(el,value)=>el.setAttribute('aria-pressed',value)
sample.src='sample.png'
for(const name of Object.keys(filters)){
  const button=document.createElement('button'), thumbnail=document.createElement('canvas')
  thumbnail.width=192
  thumbnail.height=108
  thumbnail.style.filter=filters[name]
  button.append(thumbnail,name)
  button.onclick=()=>{
    look=name
    for(const child of $('#looks').children) pressed(child,child===button)
  }
  $('#looks').append(button)
  pressed(button,name===look)
}
const date = new Date().toLocaleDateString('sv-SE').replaceAll('-','.')
$('#date').textContent=$('#stamp').textContent=date
let lastPreview=-Infinity
function draw(t){
  requestAnimationFrame(draw)
  if(dialog.open) return
  const live=stream && camera.readyState>=2
  const source=live?camera:sample
  const w=live?camera.videoWidth:sample.naturalWidth,h=live?camera.videoHeight:sample.naturalHeight
  if(!w) return
  const scale=Math.max(1280/w,720/h)
  ctx.save()
  if(live?mirrored:!mirrored){ctx.translate(1280,0);ctx.scale(-1,1)}
  if(t-lastPreview>180){
    for(const preview of document.querySelectorAll('#looks canvas')){
      preview.style.transform=(live?mirrored:!mirrored)?'scaleX(-1)':''
      preview.getContext('2d').drawImage(source,(1280-w*scale)*.075,(720-h*scale)*.075,w*scale*.15,h*scale*.15)
    }
    lastPreview=t
  }
  ctx.filter=filters[look]
  ctx.drawImage(source,(1280-w*scale)/2,(720-h*scale)/2,w*scale,h*scale)
  ctx.restore()
  if(hearts){
    for(let i=0;i<18;i++){
      const y=780-(t*.055+i*197)%860
      ctx.fillStyle=['#ffecdf','#ff827b','#e43535'][i%3]
      ctx.font=(24+i%4*8)+'px Georgia'
      ctx.fillText('♥',60+i*68+22*Math.sin(t/650+i),y)
    }
  }
  if(recording) $('#badge').textContent='REC '+new Date(performance.now()-start).toISOString().slice(14,19)
}
requestAnimationFrame(draw)
function badge(){ $('#badge').textContent=stream?'LIVE':'DEMO' }
$('#connect').onclick=async()=>{
  if(stream){
    stream.getTracks().forEach(track=>track.stop())
    stream=camera.srcObject=null
    $('#connect').textContent='Use camera'
    badge()
    return
  }
  $('#connect').disabled=true
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{width:1280,height:720},audio:false})
    camera.srcObject=stream
    await camera.play()
    $('#connect').textContent='Camera off'
    mode(videoMode,stripMode)
    badge()
    stream.getVideoTracks()[0].onended=()=>$('#connect').click()
  }catch{
    stream?.getTracks().forEach(track=>track.stop())
    stream=null
    $('#note').textContent='Camera unavailable. Check camera permissions and try again.'
  }finally{$('#connect').disabled=false}
}
$('#mirror').onclick=()=>pressed($('#mirror'),mirrored=!mirrored)
$('#hearts').onclick=()=>pressed($('#hearts'),hearts=!hearts)
$('#timer').onclick=()=>{
  delay=stripMode?(delay===5?3:5):delay===0?3:delay===3?5:0
  mode(videoMode,stripMode)
}
let stripMode=false
function mode(video,strip=false){
  stripMode=strip
  videoMode=video
  pressed($('#photo'),!video&&!strip)
  pressed($('#strip'),strip)
  pressed($('#movie'),video)
  $('#timer span').textContent=delay?delay+'s':strip?'3s':'Off'
  $('#shoot').ariaLabel=strip?'Start photo strip':video?'Record video':'Take photo'
  $('#note').textContent=strip?'4 poses · '+(delay||3)+'s countdown per photo':video?'Silent video · up to 60 seconds':''
}
$('#strip').onclick=()=>mode(false,true)
$('#photo').onclick=()=>mode(false)
$('#movie').onclick=()=>mode(true)
function lock(value){
  for(const el of document.querySelectorAll('footer button, #connect')) el.disabled=value
}
const urls=[]
function link(id,blob,ext){
  const url=URL.createObjectURL(blob)
  urls.push(url)
  $(id).href=url
  $(id).download='Moxie-'+Date.now()+(id==='#original'?'-original':'')+'.'+ext
  $(id).hidden=false
  return url
}
let job
dialog.onclose=()=>{
  job?.abort()
  $('#clip').pause()
  urls.splice(0).forEach(url=>URL.revokeObjectURL(url))
  lock(false)
  releaseStrip()
  mode(videoMode,stripMode)
}
$('#back').onclick=()=>dialog.close()
function review(video){
  $('article').hidden=false
  $('#paper').hidden=true
  $('#clip').hidden=!video
  $('#print').hidden=video
  $('#original').hidden=$('#save').hidden=true
  $('#save').textContent=video?'Save video':'Save photo'
  dialog.showModal()
}
function captureFrame(){
  return new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96))
}
async function enhance(blob,signal){
  const response=await fetch('/enhance',{method:'POST',body:blob,signal})
  if(!response.ok || response.headers.get('Content-Type')!=='image/jpeg') throw Error()
  return response.blob()
}
async function snap(){
  const blob=await captureFrame()
  review(false)
  $('#print').src=link('#original',blob,'jpg')
  $('#status').textContent='Developing your photo…'
  job=new AbortController()
  const signal=job.signal
  try{
    const enhanced=await enhance(blob,signal)
    if(signal.aborted) return
    $('#print').src=link('#save',enhanced,'jpg')
    $('#status').textContent='Enhanced 2×  ·  2560 × 1440'
  }catch{
    if(!signal.aborted) $('#status').textContent='Enhancement unavailable. Save the original or start the Python app.'
  }
}
function record(){
  const chunks=[],feed=canvas.captureStream(30)
  const recorder=new MediaRecorder(feed)
  recorder.ondataavailable=e=>chunks.push(e.data)
  const timeout=setTimeout(()=>{if(recorder.state==='recording') recorder.stop()},60000)
  recorder.onstop=()=>{
    clearTimeout(timeout)
    feed.getTracks().forEach(track=>track.stop())
    recording=null
    badge()
    $('#shoot').classList.remove('stop')
    const blob=new Blob(chunks,{type:recorder.mimeType})
    if(!blob.size){lock(false);$('#note').textContent='Recording failed. Try again.';return}
    review(true)
    $('#clip').src=link('#save',blob,blob.type.includes('mp4')?'mp4':'webm')
    $('#status').textContent='Your film  ·  '+look
  }
  recorder.start()
  recording=recorder
  start=performance.now()
  $('#shoot').disabled=false
  $('#shoot').classList.add('stop')
  $('#shoot').ariaLabel='Stop recording'
}
async function countdown(seconds,signal){
  for(let i=seconds;i;i--){
    $('#count').textContent=i
    await new Promise(resolve=>setTimeout(resolve,1000))
    signal?.throwIfAborted()
  }
  $('#count').textContent=''
}
$('#shoot').onclick=async()=>{
  if(recording){$('#shoot').disabled=true;recording.stop();return}
  lock(true)
  try{
    if(stripMode) return await captureStrip()
    await countdown(delay)
    if(videoMode) record()
    else await snap()
  }catch{
    lock(false)
    $('#note').textContent='Capture failed. Try a desktop Chromium browser.'
  }
}
document.onkeydown=e=>{
  if(e.code==='Space' && !e.repeat && !dialog.open && e.target===document.body){
    e.preventDefault()
    $('#shoot').click()
  }
}

