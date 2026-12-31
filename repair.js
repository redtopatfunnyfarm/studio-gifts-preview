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
    <select id="version"><option>Adjusted</option><option>Original preview</option></select></label>`);
  save.textContent = 'Download preview';
  message.textContent = 'Save a local PNG copy, up to 2,000 pixels on its longest edge. Choose the downloaded file in Photo Gifts.';
  exports.insertAdjacentHTML('beforeend','<a href="gifts.html">Go to Photo Gifts →</a>');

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
      <label>Brush radius in pixels<input id="radius" type="range" min="1" max="38" value="7"></label>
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
    const undo=[];
    let current=null, raf=0, x=Math.floor(width/2), y=Math.floor(height/2);
    const fresh=()=>{
      pixels.clearRect(0,0,width,height);
      pixels.drawImage(photo,0,0);
      undo.length=0;
      by('undoSpot').disabled=true;
    };
    fresh();
    by('version').selectedIndex=0;
    function paint(){
      raf=0;
      const neutral = ["light","tones","vivid"].every(id=>by(id).value==="100") && by("warm").value==="0";
      context.filter = neutral ? "none" : `brightness(${by('light').value}%) contrast(${by('tones').value}%) saturate(${by('vivid').value}%) sepia(${by('warm').value}%)`;
      context.clearRect(0,0,width,height);
      context.drawImage(neutral && !undo.length && !current ? photo : base,0,0);
      const amount=Number(by('sharp').value)/100;
      if (amount) {
        const data=context.getImageData(0,0,width,height);
        const src=data.data.slice(), dest=data.data;
        for(let row=1;row<height-1;row++) {
          for(let col=1;col<width-1;col++) {
            const start=(row*width+col)*4;
            for(let k=start;k<start+3;k++){
              const average=(src[k-4]+src[k+4]+src[k-width*4]+src[k+width*4])/4;
              dest[k]=src[k]+amount*(src[k]-average);
            }
          }
        }
        context.putImageData(data,0,0);
      }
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
    function stamp(){
      const r=Number(by('radius').value);
      const left=Math.max(0,x-r), top=Math.max(0,y-r);
      const w=Math.min(width,x+r+1)-left,h=Math.min(height,y+r+1)-top;
      const block=pixels.getImageData(left,top,w,h);
      const data=block.data;
      current.push({left,top,old:new ImageData(data.slice(),w,h)});
      const tint=by('brush').selectedIndex===1;

      const color=[1,3,5].map(i=>parseInt(by('tint').value.slice(i,i+2),16));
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
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const k=4*(j*w+i);
        const factor=Math.min(1,Math.max(0,(1-Math.hypot(left+i-x,top+j-y)/r)*3));
        const light=.299*data[k]+.587*data[k+1]+.114*data[k+2];
        for(let c=0;c<3;c++){
          const value=tint?light+(color[c]-mean)*.65:border[c]/Math.max(1,n);
          data[k+c]+=(value-data[k+c])*factor;
        }
      }
      pixels.putImageData(block,left,top);
      refresh();
    }
    function finish(){
      if(!current?.length)return;
      undo.push(current);
      if(undo.length>15)undo.shift();
      current=null;
      by('undoSpot').disabled=false;
      by('spotStatus').textContent='Applied. You can undo the last '+undo.length+' strokes.';
    }
    by('undoSpot').onclick=()=>{
      const stroke=undo.pop();
      if(!stroke)return;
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
      current=[];
      frame.setPointerCapture(e.pointerId);
      stamp();
    };
    frame.onpointermove=e=>{
      if(!details.open||!e.isPrimary)return;
      const startX=x,startY=y;
      if(!aim(e)||!current||current.length>=250)return;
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
    });
    save.onclick=()=>{
      if(raf)cancelAnimationFrame(raf); paint();
      const useOriginal=by('version').selectedIndex===1;
      const resetCopy = !undo.length && !current && ['light','tones','vivid'].every(id=>by(id).value==='100') && by('warm').value==='0' && by('sharp').value==='0';
      const copy=useOriginal||resetCopy?document.createElement('canvas'):output;
      if(useOriginal||resetCopy){
        copy.width=width;
        copy.height=height;
        copy.getContext('2d').drawImage(photo,0,0);
      }
      copy.toBlob(blob=>{
        if(!blob){message.textContent='Save failed. Try a smaller image.';return}
        const a=document.createElement('a');
        a.href=URL.createObjectURL(blob);
        a.download=useOriginal?'Original-preview.png':'Adjusted-scan.png';
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),6000);
      });
    };
    paint();
  }
  new MutationObserver(install).observe(tool,{childList:true});
  install();
})();
