'use strict';
const byId = id => document.getElementById(id);
const page = document.body.dataset.page;
const query = new URLSearchParams(location.search);
if (byId('upload')) {
  const picker = byId('upload');
  const clear=document.createElement('button');
  clear.type='button';
  clear.id='clearLocal';
  clear.textContent=page==='slideshows'?'Clear photos and audio':'Clear photos';
  clear.onclick=()=>{
    if(!confirm('Clear this tab and reopen the sample? Unsaved edits will be lost. Downloads and saved projects stay on your device or in your gallery.'))return;
    document.querySelectorAll('input,textarea').forEach(field=>field.value='');
    document.dispatchEvent(new Event('scan-opening'));
    document.dispatchEvent(new Event('movie-changing'));
    document.dispatchEvent(new Event('gift-opening'));
    location.replace(location.pathname);
  };
  byId('sample').after(clear);
  const statusLine = byId('status');
  let onReady;
  let request = 0;
  const samples = ['sample.webp','tree.webp','zoo.webp','water.webp'];
  let hasEdits=false;
  const book=page==='books';
  const scan=page==='restore';
  const movie=page==='slideshows';
  if (book||scan||movie){
    const mark=()=>{if(window.photos?.length)hasEdits=true};
    document.addEventListener('input',e=>{
      if(scan && ['brush','tint','radius','divide'].includes(e.target.id))return;
      if(e.target.closest('#tool,.book-review') && e.target.id!=='marginGuide')mark();
    });
    document.addEventListener('click',e=>{if(['earlier','later'].includes(e.target.id))mark()});
  }
  document.addEventListener('change',e=>{
    if(book && e.target.id==='bookShape')hasEdits=true;
    if(movie && e.target.closest('.exports fieldset'))hasEdits=true;
  });
  document.addEventListener('scan-edit',()=>{hasEdits=true});
  document.addEventListener('scan-reset',()=>{hasEdits=false});
  async function show(files) {
    if(page==='gifts'){
      if(!document.dispatchEvent(new Event('gift-confirm',{cancelable:true})))return;
      document.dispatchEvent(new Event('gift-opening'));
      byId('tool').inert=true;
    }
    if(page==='frames')document.dispatchEvent(new Event('frame-opening'));
    if(movie && hasEdits && !confirm('Replace this slideshow? The current title, captions, audio, permission and recording will be cleared.'))return;
    if(movie){
      document.dispatchEvent(new Event('movie-changing'));
      byId('tool').inert=true;
    }
    if(scan && hasEdits && !confirm('Replace this scan and clear your edits? Download a copy first if you want to keep them.'))return;
    if(scan){
      document.dispatchEvent(new Event('scan-opening'));
      byId('tool').inert=true;
    }
    if (book && hasEdits && !confirm('Replace all album photos and start over? Your title, captions, design and approval will be cleared.'))return;
    if (book){
      byId('tool').inert=true;
      byId('tool').hidden=true;
      document.dispatchEvent(new Event('album-loading'));
    }
    const token = ++request;
    statusLine.textContent = 'Opening photos…';
    const images = [];
    let skipped = 0;
    for (const file of files) {
      if (token !== request) return;
      const sample = typeof file === 'string';
      if (!sample && (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 20000000)) {
        skipped++;
        continue;
      }
      const img = new Image();
      let localURL;
      try {
        if(!sample && page==='gifts'){
          // Retain a decodable local source for full-resolution review without a second lossy encode.
          img.src=await new Promise((resolve,reject)=>{
            const reader=new FileReader();
            reader.onload=()=>resolve(reader.result);
            reader.onerror=reader.onabort=()=>reject(Error('Photo unavailable'));
            reader.readAsDataURL(file);
          });
        }else{
          localURL=sample ? file : URL.createObjectURL(file);
          img.src=localURL;
        }
        await img.decode();
        if(scan && Math.max(img.naturalWidth,img.naturalHeight)>16384){
          skipped++;
          continue;
        }
        if (img.width * img.height > 32000000) {skipped++; continue}
        if (!sample && page!=='gifts') {
          const canvas = document.createElement('canvas');
          if(scan){
            img.scanFile=file;
            img.scanWidth=img.naturalWidth;
            img.scanHeight=img.naturalHeight;
          }
          const ratio = Math.min(1,2000 / Math.max(img.width,img.height));
          canvas.width = Math.max(1,Math.round(img.width*ratio));
          canvas.height = Math.max(1,Math.round(img.height*ratio));
          canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
          img.src = img.scanFile ? canvas.toDataURL('image/png') : canvas.toDataURL('image/webp',0.94);
          await img.decode();
        }
        images.push(img);
      } catch {skipped++} finally {if (!sample && localURL) URL.revokeObjectURL(localURL)}
    }
    if (token !== request) return;
    statusLine.textContent = skipped ? 'Skipped '+skipped+' files. Choose JPEG, PNG or WebP under 20 MB and 32 megapixels.' : (typeof files[0]==='string'?'Sample':'Your selection')+' · '+images.length+' on this device';
    if(movie){
      byId('tool').inert=false;
      if(!images.length){
        statusLine.textContent='Choose 1 to 30 JPEG, PNG or WebP photos. The previous slideshow is still open.';
        return;
      }
      document.dispatchEvent(new Event('movie-replaced'));
    }
    if(page==='gifts'){
      byId('tool').inert=false;
      if(!images.length){
        statusLine.textContent='That photo could not open. Use JPEG, PNG or WebP up to 20 MB and 32 megapixels. Choose the previous picture to continue or open the sample.';
        if(window.photos?.length){
          const resume=document.createElement('button');
          resume.type='button';
          resume.textContent='Keep previous design';
          byId('tool').inert=true;
          resume.onclick=()=>{
            byId('tool').inert=false;
            statusLine.textContent='Previous design restored.';
            picker.focus();
          };
          statusLine.append(' ',resume);
        }
        return;
      }
    }
    if (book && !images.length){
      statusLine.textContent=files.length?'No new photos opened. Choose JPEG, PNG or WebP.':'Choose one to 30 photos.';
      if(window.photos?.length){
        const resume=document.createElement('button');
        resume.type='button';
        resume.textContent='Reopen previous album';
        resume.onclick=()=>{
          byId('tool').hidden=false;
          byId('tool').inert=false;
          document.dispatchEvent(new Event('album-loaded'));
          statusLine.textContent='Previous album reopened. Review before approving again.';
          picker.focus();
        };
        statusLine.append(' ',resume);
      }
      return;
    }
    if(scan && !images.length){
      statusLine.textContent='Could not open that scan. Choose JPEG, PNG or WebP up to 20 MB, 32 megapixels and 16,384 pixels per side.';
      if(window.photos?.length){
        const recover=document.createElement('button');
        recover.type='button';
        recover.textContent='Keep editing previous scan';
        recover.onclick=()=>{
          byId('tool').inert=false;
          document.dispatchEvent(new Event('scan-resume'));
          statusLine.textContent='Previous scan reopened.';
          picker.focus();
        };
        statusLine.append(' ',recover);
      }
      return;
    }
    if(page==='frames'&&!images.length){
      byId('status').textContent='Photo unavailable. Try JPEG, PNG or WebP up to 20 MB and 32 megapixels, or choose the sample.';
      return;
    }
    if (!images.length) {
      statusLine.textContent+=' Your last preview is still visible. Use the sample to clear it.';
    }
    if (images.length) {
      if (book) {
        hasEdits=false;
        byId('tool').hidden=false;
        byId('tool').inert=false;
        for(const id of ['workTitle','workCaption','binding','cover','layout','bookShape']){
          const el=byId(id);
          if(el.tagName==='SELECT') el.selectedIndex=0;
          else el.value=el.defaultValue;
        }
        if(byId('marginGuide'))byId('marginGuide').checked=false;
      }
      hasEdits=false;
      window.photos = images;
      onReady(images[0]);
      if(book)document.dispatchEvent(new Event('album-loaded'));
    }
  }
  const selection=[...new Set((query.get('selection')||'').slice(0,127).split(',').filter(v=>/^[0-3]$/.test(v)))].map(v=>samples[Number(v)]);
  const sample = () => show(picker.multiple ? samples : [samples[Number(query.get('sample'))] || samples[0]]);
  window.photoReady = callback => { onReady = callback; if(selection.length && picker.multiple) show(selection); else sample() };
  picker.onchange = () => {
    const files = Array.from(picker.files);
    picker.value = '';
    if (files.length > 30 && (book||movie))show([]);
    else if (files.length > 30) statusLine.textContent='Choose up to 30 photos per preview.';
    else if (files.length) show(files);
  };
  byId('sample').onclick = sample;
}
if(page==='songs'){
  const fields=Array.from(document.querySelectorAll('details textarea'));
  const originals=fields.map(f=>f.parentElement.firstChild.textContent);
  const neutral={
    3:'What names or nicknames should appear in the song?',
    5:'Which place and time should the first verse take us to?',
    6:'How did this person become part of your life?',
    7:'Which everyday routine brings them to mind?',
    8:'Who else belongs in this story?',
    9:'What three words describe them best?',
    19:'What music reminds you of this occasion?',
    27:'What small gesture did you notice first?',
    28:'Which turning point should the song mention?',
    29:'What was an early home like?',
    30:'Which town or neighborhood felt like home?',
    42:'What habit always makes you smile?',
    43:'What detail would a close friend recognize?'
  };
  function adapt(){
    fields.forEach((field,index)=>{
      field.parentElement.firstChild.textContent=byId('occasion').selectedIndex>=2&&neutral[index+1]?(index+1)+'. '+neutral[index+1]:originals[index];
    });
  }
  let previous=byId('occasion').selectedIndex;
  byId('occasion').onchange=event=>{
    const occasion=event.target;
    if(event.isTrusted && (previous>=2)!==(occasion.selectedIndex>=2) && fields.some(f=>f.value.trim()) &&
       !confirm('Some questions will change. Keep your current answers and review them for this occasion?')){
      occasion.selectedIndex=previous;
      return;
    }
    previous=occasion.selectedIndex;
    adapt();
  };
  adapt();
  byId('clear').onclick=()=>{
    if(fields.some(f=>f.value)&&confirm('Clear all answers from this page?')) {
      fields.forEach(f=>f.value='');
      update();
    }
  };
  const update=()=>byId('count').textContent=fields.filter(f=>f.value.trim()).length+' of '+fields.length+' answered';
  document.addEventListener('input',update);
  update();
  byId('save').onclick=()=>{
    const answers=fields.map(f=>f.parentElement.firstChild.textContent+'\n'+f.value).join('\n\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([byId('tier').value+' · '+byId('occasion').value+'\n'+answers],{type:'text/plain'}));
    a.download='My-song-answers.txt';
    a.click();
    byId('count').textContent='Download requested. Keep the answer file private.';
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
}
if(page==='gallery'){
  let only=false;
  const cards=Array.from(document.querySelectorAll('article'));
  function draw(){
    const selected=cards.filter(card=>card.querySelector('input').checked);
    byId('total').textContent=selected.length+' favorites';
    if (only && !selected.length) byId('total').textContent='No favorites selected. Show all photos to choose one.';
    const choice=selected.map(card=>cards.indexOf(card)).join(',');
    byId('group').hidden=selected.length===0;
    byId('toBook').href='books.html?selection='+choice;
    byId('toShow').href='slideshows.html?selection='+choice;
    const focus=document.activeElement;
    cards.forEach(card=>card.hidden=only&&!selected.includes(card));
    if (focus.closest('article[hidden]')) byId('fav').focus();
    byId('fav').setAttribute('aria-pressed',String(only));
    byId('fav').textContent=only?'Show all photos':'Show favorites';
  }
  byId('fav').onclick=()=>{only=!only;draw()};
  document.addEventListener('change',draw);
  window.addEventListener('pageshow',event=>{
    if(!event.persisted)cards.forEach(card=>card.querySelector('input').checked=false);
    requestAnimationFrame(draw);
  });
  draw();
}
if(page==='services'){
  if (Date.now()>=Date.parse('2027-01-18T00:00:00-05:00')) byId('opening').hidden=true;
  const service=byId('service');
  const i=['index','frames','home','gift','books','slideshows','songs','restore','gifts','gallery','studio'].indexOf(query.get('from'));
  service.selectedIndex=Math.max(i,0);
  if(service.selectedIndex===1){
    const tasks=['Load photos and test playback','Local home delivery','In-home setup'];
    const models=query.get('models')||'';
    const source=query.get('hardware');
    const ownership=source==='own'?'I have a frame.':source==='source'?'Please source a frame for me.':
      source==='both'?'Please compare supplying my own frame and having the Studio source one.':'';
    const requested=(query.get('setup')||'').split(',').filter(key=>/^[0-2]$/.test(key));
    const pickup=models && /^[a-z0-9 .,&-]{1,175}$/i.test(models)?' for '+models:'';
    const items=[...new Set(requested)].map(key=>tasks[Number(key)]);
    if(pickup){
      if(query.get('fit')==='fill')items.push('Fill the screen and crop edges');
      if(query.get('fit')==='fit')items.push('Show the entire photo');
      if(query.get('display')==='upright')items.push('Use the frame upright');
      if(query.get('display')==='wide')items.push('Use the frame horizontally');
    }
    if(pickup || items.length || ownership){
      document.querySelector('textarea').value='Please quote setup'+pickup+'.'+(ownership?'\n\n'+ownership:'')+
        (items.length?'\n\n'+items.join('\n'):'')+'\n\nPlease list hardware, labor, travel and extras separately.';
    }
  }
  const giftTypes=['coffee mug','classic T-shirt','jigsaw puzzle','framed photograph','personalized frame with an inscription','fleece blanket','sweatshirt','beach towel','holiday photo card','photo print'];
  if(service.selectedIndex===8 && /^[0-9]$/.test(query.get('style')||'')){
    document.querySelector('textarea').value='I would like an estimate for a '+giftTypes[Number(query.get('style'))]+'.';
    const box=document.querySelector('textarea');
    box.value+='\nPrinted photo area (width × height in inches): \nQuantity: ';
    if(query.get('style')==='4'||query.get('style')==='8'){
      box.value+='\nI will confirm the exact wording and placement separately before printing.';
    }
  }
  const note=document.querySelector('textarea');
  const savedNotes=new Map();
  let previous=service.selectedIndex;
  service.addEventListener('change',()=>{
    savedNotes.set(previous,note.value);
    previous=service.selectedIndex;
    note.value=savedNotes.get(previous)||'';
    if([...savedNotes.values()].some(t=>t.trim())){
      document.getElementById('serviceNote').textContent=note.value?
        'Your draft for this service is back. The email includes only the text above.':
        'Your previous draft is held in this tab. Choose its service again to reopen it.';
    }
  });
  function draft(){
    byId('amount').hidden=service.selectedIndex!==3;
    const subject=service.value+(byId('amount').hidden?'':' '+byId('amount').querySelector('select').value);
    byId('ask').href='mailto:photoscanningstudio@gmail.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(document.querySelector('textarea').value);
  }
  document.addEventListener('input',draft);
  document.addEventListener('change',draft);
  draft();
}
