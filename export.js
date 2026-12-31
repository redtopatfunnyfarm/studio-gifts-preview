// Browser-only copies. No work is queued with the Studio or a printer.
(() => {
  const page = document.body.dataset.page;
  const tool = document.querySelector('#tool');
  const save = (blob,name) => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),6000);
  };
  if(page === 'gifts'){
    let photoVersion=0;
    document.addEventListener('gift-opening',()=>photoVersion++);
    document.addEventListener('collage-opening',()=>photoVersion++);
    for (const product of tool.querySelectorAll('article')) {
      const name = product.querySelector('h2').textContent;
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label','Save preview of '+name);
      button.textContent = 'Save preview';
      button.onclick=()=>{
        const snapshot=photoVersion;
        product.querySelector('canvas').toBlob(blob=>{
          if(blob && snapshot===photoVersion)save(blob,name+' preview.png');
        });
      };
      product.append(button);
    }
    return;
  }
  const panel = document.createElement('section');
  panel.className = 'exports';
  tool.after(panel);
  const action = document.createElement('button');
  const note = document.createElement('p');
  note.setAttribute('role','status');
  panel.append(action,note);
  const element = id=>document.getElementById(id);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if(page==='restore'){
    // The scan editor enables the PNG action once a valid image and its controls are ready.
    action.disabled=true;
    action.textContent='Download PNG';
    note.textContent='Loading the photo editor…';
    return;
  }
  if(page==='books'){
    action.textContent='Print or save a PDF proof';
    note.textContent='One photo per page. Choose Save as PDF in the print window. This proof is for review.';
    action.onclick=async()=>{
      if(!window.proofPages) return;
      const pages=window.proofPages();
      const proof=document.createElement('div');
      proof.id='paperProof';
      const cover=document.createElement('h1');
      cover.textContent=element('workTitle').value+' · '+element('binding').value;
      cover.style.color=element('cover').value;
      proof.append(cover);
      for(const item of pages){
        const sheet=document.createElement('figure');
        const img=new Image();
        img.src=item.image.src;
        img.style.objectFit=element('layout').value;
        const caption=document.createElement('figcaption');
        caption.textContent=item.caption;
        sheet.append(img,caption);
        proof.append(sheet);
      }
      document.body.append(proof);
      try{
        await Promise.all([...proof.querySelectorAll('img')].map(img=>img.decode()));
        window.print();
      }catch{note.textContent='Unable to prepare the proof. Try selecting the photos again.'}
      finally{proof.remove()}
    };
    return;
  }
  if(!window.MediaRecorder || !canvas.captureStream || !MediaRecorder.isTypeSupported('video/webm')){
    action.hidden=true;
    note.textContent='Use Chrome or Edge to save a silent WebM preview.';
    return;
  }
  const audioArea=document.createElement('fieldset');
  audioArea.innerHTML='<legend>Optional soundtrack</legend><p>Select an audio file you own or have permission to use. It stays in this browser. The picture preview above is silent. Your soundtrack starts at the beginning of the downloaded movie and stops at the last slide.</p><label>Song file <input type="file" id="soundFile" accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/webm"></label><audio hidden controls id="listen" preload="metadata"></audio><p id="songLength" role="status"></p><label><input type="checkbox" id="licence"> I have permission to include this track.</label> <button type="button" id="removeSound">Remove audio</button>';
  action.after(audioArea);
  const player=element('listen');
  const track=element('soundFile');
  const consent=element('licence');
  const hint=element('songLength');
  let address=null;
  const remove=element('removeSound');
  function reset(){
    player.pause();
    player.removeAttribute('src');
    player.load();
    player.hidden=true;
    if(address)URL.revokeObjectURL(address);
    address=null;
    consent.checked=false;
    track.value='';
    hint.textContent='';
    consent.parentElement.hidden=remove.hidden=true;
    action.textContent='Save silent video preview';
  }
  function duration(){
    if(!address || !Number.isFinite(player.duration))return;
    const length=element('sequence').children.length*Number(element('timing').value);
    hint.textContent='Track · '+Math.ceil(player.duration)+' seconds. Video · '+length+' seconds. '+(player.duration<length?'The last part will play silently.':player.duration>length?'The audio will end with the video.':'The lengths match.');
  }
  player.onloadedmetadata=duration;
  element('timing').addEventListener('change',duration);
  new MutationObserver(duration).observe(element('sequence'),{childList:true});
  player.onerror=()=>{if(address){reset();hint.textContent='Cannot play this recording. Try an MP3 or WAV file.'}};
  track.onchange=()=>{
    const file=track.files[0];
    reset();
    if(!file)return;
    if(file.size>60000000 || !file.type.startsWith('audio/')){hint.textContent='Choose an audio file under 60 MB.';return}
    address=URL.createObjectURL(file);
    player.src=address;
    player.hidden=consent.parentElement.hidden=remove.hidden=false;
    action.textContent='Save preview with audio';
  };
  let stopRecording=null;
  document.addEventListener('movie-changing',()=>stopRecording?.());
  tool.addEventListener('input',()=>stopRecording?.());
  tool.addEventListener('click',event=>{
    if(['earlier','later'].includes(event.target.id))stopRecording?.();
  });
  document.addEventListener('movie-replaced',()=>{
    reset();
    note.textContent='720p WebM · Select audio again if you want a soundtrack.';
  });
  remove.onclick=reset;
  reset();
  note.textContent='720p WebM · Keep this tab open while it plays through once.';
  action.onclick=async()=>{
    if(!window.proofPages || action.getAttribute('aria-disabled')==='true') return;
    if(address&&!consent.checked){hint.textContent='Confirm that you have the rights to use the song first.';consent.focus();return}
    note.textContent='Starting the recording. Keep this tab open and visible.';
    player.pause();
    const pages=window.proofPages();
    const seconds=Number(element('timing').value);
    const title=element('workTitle').value;
    const effect=element('motion').value;
    canvas.width=1280;
    canvas.height=720;
    const stream=canvas.captureStream(24);
    const parts=[];
    let mixer=null;
    let song=null;
    let recorder;
    let canceled=false;
    const cancel=()=>{
      canceled=true;
      if(recorder && recorder.state!=='inactive')recorder.stop();
    };
    stopRecording=cancel;
    function unlock(){
      if(stopRecording===cancel)stopRecording=null;
      action.removeAttribute('aria-disabled');
      audioArea.disabled=false;
      player.hidden=!address;
      stream.getTracks().forEach(track=>track.stop());
      if(mixer)mixer.close().catch(()=>{});
    }
    action.setAttribute('aria-disabled','true');
    audioArea.disabled=true;
    player.hidden=true;
    try{
      if(address){
        mixer=new AudioContext();
        await mixer.resume();
        const file=await (await fetch(address)).arrayBuffer();
        const audio=await mixer.decodeAudioData(file);
        song=mixer.createBufferSource();
        song.buffer=audio;
        const sink=mixer.createMediaStreamDestination();
        song.connect(sink);
        stream.addTrack(sink.stream.getAudioTracks()[0]);
      }
      if(canceled){unlock();return}
      recorder=new MediaRecorder(stream,{mimeType:'video/webm'});
    }catch{
      unlock();
      if(canceled)return;
      note.textContent='This browser could not record the file. Try another audio format or remove the song.';
      return;
    }
    const endIfHidden=()=>{if(document.hidden)cancel()};
    document.addEventListener('visibilitychange',endIfHidden);

    recorder.ondataavailable=e=>{if(e.data.size) parts.push(e.data)};
    recorder.onstop=()=>{
      stream.getTracks().forEach(track=>track.stop());
      document.removeEventListener('visibilitychange',endIfHidden);
      unlock();
      if(canceled){
        note.textContent='Recording canceled. Start again with the current pictures.';
        return;
      }
      if(!parts.length) {
        note.textContent='Recording stopped. Keep the page visible throughout the export and try again.';
        return;
      }
      save(new Blob(parts,{type:'video/webm'}),'Family-preview.webm');
      note.textContent='Video download requested. Play the file to check the timing.';
    };
    recorder.onerror=()=>{canceled=true};
    try{
      recorder.start(1000);
      if(song)song.start();
    }catch{
      canceled=true;
      if(recorder.state!=='inactive')recorder.stop();
      else {unlock();document.removeEventListener('visibilitychange',endIfHidden)}
      note.textContent='Recording failed to start. Try again.';
      return;
    }
    const start=performance.now();
    function paint(now){
      const elapsed=Math.max(0,(now-start)/1000);
      const n=Math.floor(elapsed/seconds);
      if(canceled || n>=pages.length){
        if(recorder.state!=='inactive')recorder.stop();
        return;
      }
      const {image,caption}=pages[n];
      const factor=Math.min(1280/image.naturalWidth,720/image.naturalHeight);
      const w=image.naturalWidth*factor, h=image.naturalHeight*factor;
      const progress=Math.min(1,(elapsed%seconds)*2.5);
      ctx.fillStyle='#121212';
      ctx.fillRect(0,0,1280,720);
      ctx.globalAlpha=effect==='fade'?progress:1;
      ctx.drawImage(image,(1280-w)/2+(effect==='slide'?(1-progress)*120:0),(720-h)/2,w,h);
      ctx.globalAlpha=1;
      function line(value,top){
        if(!value)return;
        ctx.fillStyle='#121212cb';
        ctx.font='36px Georgia';
        const rows=[];
        let row='';
        for(const part of value.match(/\S+\s*|\s+/gu)||[]){
          if(row && ctx.measureText(row+part).width>1200){
            rows.push(row.trim());
            row='';
          }
          for(const letter of part){
            if(row && ctx.measureText(row+letter).width>1200){
              rows.push(row.trim());
              row='';
            }
            row+=letter;
          }
        }
        if(row.trim())rows.push(row.trim());
        const height=rows.length*44+20;
        const startY=top?0:720-height;
        ctx.fillRect(0,startY,1280,height);
        ctx.fillStyle='white';
        ctx.textAlign='center';
        rows.forEach((text,i)=>ctx.fillText(text,640,startY+44+i*44));
      }
      if(n===0)line(title,true);
      line(caption,false);
      note.textContent='Recording frame '+(n+1)+' of '+pages.length+' · '+Math.ceil(pages.length*seconds-elapsed)+' seconds remaining';
      requestAnimationFrame(paint);
    }
    requestAnimationFrame(paint);
  };
})();
