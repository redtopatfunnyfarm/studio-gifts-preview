// Apply edits to reduced copies in memory. The file picker always keeps its original.
(() => {
  if (document.body.dataset.page !== 'restore') return;
  const tool = document.getElementById('tool');
  const by = id => document.getElementById(id);
  const exports = document.querySelector('.exports');
  const save = exports.querySelector('button');
  const message = exports.querySelector('p');
  const output = document.createElement('canvas');
  const context = output.getContext('2d', {willReadFrequently:true});
  exports.insertAdjacentHTML('afterbegin', `<label>Version to save
    <select id="version"><option>Adjusted</option><option>Unedited photo</option></select></label>`);
  exports.insertAdjacentHTML('afterbegin','<label>Image size<select id="scanSize"><option>Full size</option><option>Sharing size</option></select></label>');
  save.textContent='Download PNG';
  save.disabled=true;
  message.setAttribute('role','status');
  message.textContent='Opening your scan…';
  exports.insertAdjacentHTML('beforeend','<a href="gifts.html">Go to Photo Gifts →</a>');

  let generation=0;
  document.addEventListener('scan-opening',()=>{
    generation++;
    save.disabled=true;
    message.textContent='Opening a new scan. Downloads paused.';
  });
  document.addEventListener('scan-resume',()=>{
    save.disabled=false;
    by('scanSize').disabled=by('version').disabled=false;
    message.textContent='The previous scan is ready again.';
  });
  function install(){
    const [original,adjusted] = tool.querySelectorAll('.compare-photo img');
    const photo=window.photos?.[0];
    const panel=tool.querySelector('.work-settings');
    const frame=tool.querySelector('.compare-photo');
    if (!photo || !original || panel.querySelector('#sharp')) return;
    panel.querySelector('p').textContent='Your edits stay in this tab. Download your copy before choosing another photo.';
    panel.querySelector('h2').after(Object.assign(document.createElement('button'),{
      type:'button', textContent:'Correct fading', id:'levels'
    }));
    by('resetPhoto').insertAdjacentHTML('beforebegin',
      '<label for="sharp">Sharpen <output for="sharp">0%</output><input type="range" min="0" max="100" value="0" id="sharp"></label>');
    by('divide').parentElement.insertAdjacentHTML('afterend',`<details class="fix-tools">
      <summary>Repair spots or add color by hand</summary>
      <p id="brushHelp">Tap a speck or drag over a fine scratch to blend nearby pixels. For keyboard editing, focus the picture, use arrow keys to aim and press Space to apply. Hold Shift to move farther.</p>
      <label>Brush<select id="brush"><option>Blend a spot</option><option>Tint a region</option></select></label>
      <label id="tintPick" hidden>Tint color<input id="tint" type="color" value="#b57355"></label>
      <label>Brush radius in preview pixels<input id="radius" type="range" min="1" max="38" value="7"></label>
      <p>Use short strokes. A stroke stops after 250 brush marks. Undo keeps up to 15 recent strokes, depending on their size.</p>
      <button id="undoSpot" type="button" disabled>Undo stroke</button>
      <p id="spotStatus" role="status">Open the image for a closer look with your browser zoom.</p>
    </details>`);
    const details=tool.querySelector('.fix-tools');
    const pointer=document.createElement('i');
    pointer.className='repair-target';
    pointer.hidden=true;
    frame.append(pointer);
    frame.setAttribute('aria-label','Photo repair surface');
    frame.setAttribute('aria-describedby','brushHelp');
    frame.setAttribute('role','group');
    const width=output.width=photo.naturalWidth, height=output.height=photo.naturalHeight;
    const base=document.createElement('canvas');
    base.width=width;
    base.height=height;
    const pixels=base.getContext('2d',{willReadFrequently:true});
    const sourceWidth=photo.scanWidth||width, sourceHeight=photo.scanHeight||height;
    const undo=[];
    let historyBytes=0;
    const maxHistory=16*1024*1024;
    const byteSize=stroke=>stroke.reduce((total,patch)=>total+patch.old.data.byteLength,0);
    // Keep the small stroke geometry after the undo snapshots expire.
    const marks=[];
    const size=by('scanSize');
    size.selectedIndex=sourceWidth*sourceHeight>16000000 && width*height<sourceWidth*sourceHeight ? 1 : 0;
    size.options[0].textContent='Full size · '+sourceWidth+' × '+sourceHeight+' px';
    size.options[1].textContent='Sharing size · '+width+' × '+height+' px';
    size.options[1].disabled=width===sourceWidth && height===sourceHeight;
    save.disabled=false;
    function describe(){
      const dimensions=size.selectedIndex?width+' × '+height:sourceWidth+' × '+sourceHeight;
      const guidance=size.options[1].disabled?'Choose the saved PNG in Photo Gifts.':
        'Use full size for prints. To make a gift, download the sharing copy and select it in Photo Gifts.';
      message.textContent=(size.selectedIndex?'Sharing copy':'Full size')+' · '+dimensions+' px. '+guidance+
        ' PNG copies omit embedded location data.';
    }
    size.onchange=by('version').onchange=describe;
    describe();
    let current=null, raf=0, x=Math.floor(width/2), y=Math.floor(height/2);
    const fresh=()=>{
      pixels.clearRect(0,0,width,height);
      pixels.drawImage(photo,0,0);
      undo.length=0;
      historyBytes=0;
      marks.length=0;
      current=null;
      by('undoSpot').disabled=true;
    };
    fresh();
    by('version').selectedIndex=0;
    function colorFilter(){
      const unchanged=['light','tones','vivid'].every(id=>by(id).value==='100') && by('warm').value==='0';
      return unchanged ? "none" : `brightness(${by('light').value}%) contrast(${by('tones').value}%) saturate(${by('vivid').value}%) sepia(${by('warm').value}%)`;
    }
    // Carry the last untouched source row across strips, including after a sharpened row was written.
    function sharpen(ctx,amount){
      const {width:w,height:h}=ctx.canvas;
      if(!amount||w<3||h<3)return;
      const stride=w*4;
      const rows=Math.max(1,Math.floor(262144/w));
      let last;
      for(let top=1;top<h-1;top+=rows){
        const count=Math.min(rows,h-top-1);
        const part=ctx.getImageData(0,top-1,w,count+2);
        const src=part.data.slice();
        if(last)src.set(last);
        last=src.slice(count*stride,(count+1)*stride);
        for(let row=1;row<=count;row++){
          for(let col=1;col<w-1;col++){
            const pixel=row*stride+col*4;
            for(let k=pixel;k<pixel+3;k++){
              const avg=(src[k-4]+src[k+4]+src[k-stride]+src[k+stride])/4;
              part.data[k]=src[k]+amount*(src[k]-avg);
            }
          }
        }
        ctx.putImageData(part,0,top-1,0,1,w,count);
      }
    }
    function paint(){
      raf=0;
      context.filter = colorFilter();
      context.clearRect(0,0,width,height);
      context.drawImage(!marks.length ? photo : base,0,0);
      sharpen(context,Number(by('sharp').value)/100);
      adjusted.style.filter='none';
      adjusted.src=output.toDataURL('image/webp',.94);
    }
    function refresh(){
      adjusted.style.filter='none';
      if (!raf) raf=requestAnimationFrame(paint);
    }
    function mark(){
      const box=frame.getBoundingClientRect();
      const scale=Math.min(box.width/width,box.height/height);
      const r=Number(by('radius').value);
      pointer.style.width=pointer.style.height=Math.max(7,2*r*scale)+'px';
      pointer.style.left=(box.width/2+(x+.5-width/2)*scale)+'px';
      pointer.style.top=(box.height/2+(y+.5-height/2)*scale)+'px';
    }
    function applyBrush(ctx,stroke,remember){
      const {width:w0,height:h0}=ctx.canvas;
      const x=Math.floor((stroke.x+.5)*w0/width), y=Math.floor((stroke.y+.5)*h0/height);
      const r=Math.max(1,Math.round(stroke.radius*Math.max(w0/width,h0/height)));
      const left=Math.max(0,x-r), top=Math.max(0,y-r);
      const w=Math.min(w0,x+r+1)-left,h=Math.min(h0,y+r+1)-top;
      const block=ctx.getImageData(left,top,w,h);
      const data=block.data;
      if(remember)current.push({left,top,old:new ImageData(data.slice(),w,h)});
      const {tint,color}=stroke;
      const mean=.299*color[0]+.587*color[1]+.114*color[2];
      const border=[0,0,0];
      let n=0;
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const k=4*(j*w+i);
        if (Math.hypot(left+i-x,top+j-y)>=r*.91) {
          n++;
          for(let c=0;c<3;c++)border[c]+=data[k+c];
        }
      }
      if(!n&&!tint)return;
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const k=4*(j*w+i);
        const factor=Math.min(1,Math.max(0,(1-Math.hypot(left+i-x,top+j-y)/r)*3));
        const light=.299*data[k]+.587*data[k+1]+.114*data[k+2];
        for(let c=0;c<3;c++){
          const value=tint?light+(color[c]-mean)*.65:border[c]/Math.max(1,n);
          data[k+c]+=(value-data[k+c])*factor;
        }
      }
      ctx.putImageData(block,left,top);
    }
    function stamp(){
      // Avoid keeping a partial drag in memory after the previous pointer went away.
      if(!current)return;
      const stroke={x,y,radius:Number(by('radius').value),tint:by('brush').selectedIndex===1,
        color:[1,3,5].map(i=>parseInt(by('tint').value.slice(i,i+2),16))};
      applyBrush(pixels,stroke,true);
      marks.push(stroke);
      document.dispatchEvent(new Event('scan-edit'));
      refresh();
    }
    function finish(){
      if(!current?.length){current=null;return}
      undo.push(current);
      historyBytes+=byteSize(current);
      while(undo.length>15 || historyBytes>maxHistory)historyBytes-=byteSize(undo.shift());
      const limited=current.length>=250;
      current=null;
      by('undoSpot').disabled=!undo.length;
      by('spotStatus').textContent=(limited?'Stroke limit reached. Lift and start another stroke. ':'Applied. ')+
        'Undo available for '+undo.length+(undo.length===1?' stroke.':' strokes.');
    }
    by('undoSpot').onclick=()=>{
      const stroke=undo.pop();
      if(!stroke)return;
      historyBytes-=byteSize(stroke);
      marks.length-=stroke.length;
      for(const patch of stroke.reverse())pixels.putImageData(patch.old,patch.left,patch.top);
      by('undoSpot').disabled=!undo.length;
      by('spotStatus').textContent='Stroke removed.';
      refresh();
    };
    details.ontoggle=()=>{
      frame.classList.toggle('painting',details.open);
      frame.tabIndex=details.open?0:-1;
      pointer.hidden=!details.open;
      if(details.open){
        by('divide').value=0;
        by('divide').dispatchEvent(new Event('input',{bubbles:true}));
        mark();
        frame.focus();
      } else finish();
    };
    frame.onkeydown=e=>{
      if(!details.open)return;
      if(e.key===' '||e.key==='Enter'){
        if(e.repeat||current){e.preventDefault();return}
        e.preventDefault();
        current=[];
        stamp();
        finish();
      } else if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)){
        e.preventDefault();
        const distance=e.shiftKey?10:1;
        x=Math.min(width-1,Math.max(0,x+distance*((e.key==='ArrowRight')-(e.key==='ArrowLeft'))));
        y=Math.min(height-1,Math.max(0,y+distance*((e.key==='ArrowDown')-(e.key==='ArrowUp'))));
        by('spotStatus').textContent='Brush at '+Math.round(100*x/width)+'% across and '+Math.round(100*y/height)+'% down.';
        mark();
      }
    };
    function aim(event){
      const box=frame.getBoundingClientRect();
      const scale=Math.min(box.width/width,box.height/height);
      const px=Math.floor((event.clientX-box.left-box.width/2)/scale+width/2);
      const py=Math.floor((event.clientY-box.top-box.height/2)/scale+height/2);
      if(px<0||px>=width||py<0||py>=height)return false;
      x=px;y=py;mark();
      return true;
    }
    frame.onpointerdown=e=>{
      if(!details.open||!e.isPrimary||!aim(e))return;
      finish();
      current=[];
      frame.setPointerCapture(e.pointerId);
      stamp();
    };
    frame.onpointermove=e=>{
      if(!details.open||!e.isPrimary)return;
      const startX=x,startY=y;
      if(!aim(e)||!current)return;
      if(current.length>=250){
        by('spotStatus').textContent='Stroke limit reached. Lift and start another stroke.';
        return;
      }
      const endX=x,endY=y;
      const steps=Math.max(1,Math.ceil(Math.hypot(endX-startX,endY-startY)/Number(by('radius').value)));
      for(let i=1;i<=steps&&current.length<250;i++){
        x=Math.round(startX+(endX-startX)*i/steps);
        y=Math.round(startY+(endY-startY)*i/steps);
        stamp();
      }
    };
    frame.onpointerup=frame.onpointercancel=frame.onlostpointercapture=finish;
    tool.oninput=e=>{
      adjusted.style.clipPath='inset(0 0 0 '+by('divide').value+'%)';
      tool.querySelectorAll('output[for]').forEach(o => o.value = by(o.htmlFor[0]).value + '%');
      if(!frame.isConnected)return;
      if(e.target===by('brush'))by('tintPick').hidden=by('brush').selectedIndex===0;
      if(details.open)mark();
      refresh();
    };
    by('levels').onclick=()=>{
      const histogram=new Uint32Array(256);
      const data=pixels.getImageData(0,0,width,height).data;
      for(let i=0;i<data.length;i+=4)histogram[Math.round(.299*data[i]+.587*data[i+1]+.114*data[i+2])]++;
      let lo=0,hi=255,tail=width*height*.01;
      while(tail>histogram[lo])tail-=histogram[lo++];
      tail=width*height*.01;
      while(tail>histogram[hi])tail-=histogram[hi--];
      const contrast=Math.min(1.65,Math.max(1,235/Math.max(1,hi-lo)));
      by('tones').value=Math.round(100*contrast);
      by('light').value=Math.round(100*255/Math.max(1,lo+hi));
      by('vivid').value=115;
      by('warm').value=0;
      by('tones').dispatchEvent(new Event('input',{bubbles:true}));
    };
    by('resetPhoto').addEventListener('click',()=>{
      fresh();
      by('sharp').value=0;
      by('spotStatus').textContent='All edits cleared.';
      by('sharp').dispatchEvent(new Event('input',{bubbles:true}));
      document.dispatchEvent(new Event('scan-reset'));
    });
    tool.inert=false;
    size.disabled=by('version').disabled=false;
    save.onclick=async()=>{
      if(save.disabled||window.photos?.[0]!==photo)return;
      finish();
      if(raf)cancelAnimationFrame(raf);
      paint();
      const unedited=by('version').selectedIndex===1;
      const full=size.selectedIndex===0;
      const copy=document.createElement('canvas');
      const raw=new Image();
      let url;
      const ticket=generation;
      const restoreFocus=document.activeElement===save;
      const active=()=>ticket===generation && frame.isConnected && window.photos?.[0]===photo;
      save.disabled=true;
      tool.inert=true;
      size.disabled=by('version').disabled=true;
      message.textContent='Preparing your '+(full?'full-size':'sharing')+' PNG…';
      try{
        if(full && photo.scanFile){
          url=URL.createObjectURL(photo.scanFile);
          raw.src=url;
          await raw.decode();
          if(!active())return;
          if(raw.naturalWidth!==sourceWidth||raw.naturalHeight!==sourceHeight)throw Error();
        }
        copy.width=full?sourceWidth:width;
        copy.height=full?sourceHeight:height;
        const ctx=copy.getContext('2d',{willReadFrequently:true});
        if(!ctx)throw Error();
        const source=url?raw:photo;
        if(!full && !unedited)ctx.drawImage(output,0,0);
        else{
          ctx.drawImage(source,0,0);
          if(url){
            raw.removeAttribute('src');
            URL.revokeObjectURL(url);
            url=null;
          }
          if(!unedited){
            for(let i=0;i<marks.length;i++){
              applyBrush(ctx,marks[i],false);
              if(i%32===31){
                await new Promise(done=>setTimeout(done,0));
                if(!active())return;
              }
            }
            const filter=colorFilter();
            if(filter!=='none'){
              // All filters here are pixel-local. Bound temporary surfaces even for large scans.
              const strip=document.createElement('canvas');
              strip.width=copy.width;
              strip.height=Math.min(256,copy.height);
              const band=strip.getContext('2d');
              if(!band || !('filter' in band))throw Error();
              band.filter=filter;
              for(let row=0;row<copy.height;row+=strip.height){
                const count=Math.min(strip.height,copy.height-row);
                band.clearRect(0,0,strip.width,strip.height);
                band.drawImage(copy,0,row,strip.width,count,0,0,strip.width,count);
                ctx.putImageData(band.getImageData(0,0,strip.width,count),0,row);
              }
              strip.width=0;
            }
            sharpen(ctx,Number(by('sharp').value)/100);
          }
        }
        const blob=await new Promise(resolve=>copy.toBlob(resolve,'image/png'));
        if(!active())return;
        if(!blob)throw Error();
        const link=document.createElement('a');
        const address=URL.createObjectURL(blob);
        link.href=address;
        link.download=(unedited?'Unedited':'Adjusted')+(full?'-scan':'-sharing')+'.png';
        link.click();
        message.textContent='Download requested · '+link.download+' · '+copy.width+' × '+copy.height+' pixels.';
        setTimeout(()=>URL.revokeObjectURL(address),60000);
      }catch{
        if(active())message.textContent='Could not save this size. Try a sharing copy or choose a smaller scan.';
      }finally{
        if(url)URL.revokeObjectURL(url);
        copy.width=0;
        if(active()){
          save.disabled=false;
          tool.inert=false;
          size.disabled=by('version').disabled=false;
          if(restoreFocus && document.activeElement===document.body)save.focus({preventScroll:true});
        }
      }
    };
    paint();
  }
  new MutationObserver(install).observe(tool,{childList:true});
  install();
})();
