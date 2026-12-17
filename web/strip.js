const paper=$('#paper canvas'), ink=paper.getContext('2d')
let frames=[], stripUrl, revision=0
function releaseStrip(){
  revision++
  if(stripUrl) URL.revokeObjectURL(stripUrl)
  stripUrl=null
  for(const frame of frames) frame.close()
  frames=[]
}
function renderStrip(){
  if(frames.length!==4) return
  const version=++revision
  const color=$('#color').value
  ink.fillStyle=color
  ink.fillRect(0,0,1600,4000)
  frames.forEach((frame,i)=>ink.drawImage(frame,80,80+i*870,1440,810))
  ink.textAlign='center'
  ink.fillStyle=color==='#242320'?'#fffdf5':'#302e26'
  ink.font='bold italic 122px Georgia, "Yu Gothic", sans-serif'
  ink.fillText($('#message').value.trim(),800,3740,1440)
  ink.font='bold 72px Consolas, monospace'
  ink.fillText(date,800,3900)
  ink.fillStyle='#d34435'
  ink.font='92px Georgia'
  ink.fillText('♥',515,3900)
  ink.fillText('♥',1085,3900)
  $('#save').hidden=true
  paper.toBlob(blob=>{
    if(version!==revision) return
    if(stripUrl) URL.revokeObjectURL(stripUrl)
    stripUrl=URL.createObjectURL(blob)
    $('#save').href=stripUrl
    $('#save').download='Moxie-strip-'+Date.now()+'.jpg'
    $('#save').hidden=false
  },'image/jpeg',.96)
}
$('#message').oninput=renderStrip
$('#color').onchange=renderStrip
$('#cancel').onclick=()=>job.abort()
async function captureStrip(){
  const sourceStream=stream
  job=new AbortController()
  const signal=job.signal
  $('#cancel').hidden=false
  let fallback=false
  try{
    for(let n=1;n<=4;n++){
      $('#badge').textContent='POSE '+n+' / 4'
      await countdown(delay||3,signal)
      if(sourceStream && sourceStream.getVideoTracks()[0].readyState==='ended') throw Error()
      const raw=await captureFrame()
      $('#finder').animate([{opacity:.25},{opacity:1}],{duration:260})
      $('#badge').textContent='DEVELOPING '+n+' / 4'
      let image=raw
      try{image=await enhance(raw,signal)}
      catch{signal.throwIfAborted();fallback=true}
      frames.push(await createImageBitmap(image))
      signal.throwIfAborted()
    }
    $('article').hidden=true
    $('#paper').hidden=false
    $('#original').hidden=true
    $('#save').textContent='Save strip'
    $('#status').textContent=fallback?'Some photos used original quality':'4 photos  ·  1600 × 4000'
    renderStrip()
    dialog.showModal()
  }catch(error){
    releaseStrip()
    lock(false)
    if(!signal.aborted) throw error
  }finally{
    $('#count').textContent=''
    $('#cancel').hidden=true
    badge()
    if(sourceStream && sourceStream.getVideoTracks()[0].readyState==='ended') $('#connect').click()
  }
}
