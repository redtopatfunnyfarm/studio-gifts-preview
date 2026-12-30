/* Local product study. All layout measurements below are illustration coordinates. */
(() => {
  'use strict';
  const root = document.getElementById('tool');
  const items = ['Coffee mug', 'Classic T-shirt', 'Jigsaw puzzle', 'Framed print', 'Personalized frame'];
  root.innerHTML = `
    <div class="gift-panel">
      <fieldset><legend>Photo layout</legend>
        <label><input type="radio" name="layout" value="single" checked> Single photo</label>
        <label><input type="radio" name="layout" value="collage"> Collage</label>
      </fieldset>
      <div id="collage-tools" hidden>
        <label>Add up to three more photos <input id="more-photos" type="file" accept="image/png,image/jpeg,image/webp" multiple></label>
        <button type="button" id="swap">Rotate photo order</button>
        <label>Spacing <input type="range" id="spacing" min="0" max="20" value="8"></label>
        <p id="extra-status" role="status">Choose extra photos to replace the repeated example.</p>
      </div>
      <label>Frame inscription <input type="text" id="dedication" placeholder="Our family · 1982" maxlength="42"></label>
      <p>These previews illustrate placement. Check the printer’s proof before ordering.</p>
    </div>
    <div class="gift-grid">${items.map((name,i)=>`
      <article>
        <button type="button" aria-label="Enlarge ${name}" class="gift-open">
          <canvas width="960" height="720" aria-hidden="true"></canvas>
          <span>Enlarge</span>
        </button>
        <h2>${name}</h2>
        <div class="gift-adjust">
          <label><input type="checkbox"> Fill &amp; crop</label>
          <button type="button">Reset crop</button>
        </div>
        <div hidden>
          <label>Horizontal <input type="range" min="0" max="100" value="50"></label>
          <label>Vertical <input type="range" min="0" max="100" value="50"></label>
        </div>
        <small role="status"></small>
      </article>`).join('')}
    </div>
    <dialog class="gift-dialog" aria-label="Enlarged product preview">
      <form method="dialog"><button>Close preview</button></form>
      <img alt="">
    </dialog>`;
  const cards = Array.from(root.querySelectorAll('article'));
  const dialog = root.querySelector('dialog');
  const find = id => root.querySelector('#'+id);
  let source, others=[], offset=0, version=0;
  function draw(card, index) {
    if (!source) return;
    const ctx=card.querySelector('canvas').getContext('2d');
    const [fill,x,y]=card.querySelectorAll('input');
    const collage = root.querySelector('input[value=collage]').checked;
    const photos=[source,...others];
    ctx.setTransform(2,0,0,2,0,0);
    const background = ctx.createLinearGradient(0,0,480,360);
    background.addColorStop(0,'#f7f3ea');
    background.addColorStop(1,'#dfd7c7');
    ctx.fillStyle=background;
    ctx.fillRect(0,0,480,360);
    function shape(path,color,shadow=true){
      ctx.save();
      if(shadow){
        ctx.shadowColor='rgba(53,37,23,.27)';
        ctx.shadowOffsetY=14;
        ctx.shadowBlur=28;
      }
      ctx.fillStyle=color;
      ctx.fill(path);
      ctx.restore();
    }
    function gradient(left,right,colors){
      const shade=ctx.createLinearGradient(left,0,right,0);
      colors.forEach((c,i)=>shade.addColorStop(i/(colors.length-1),c));
      return shade;
    }
    let soft=false;
    function photo(left,top,w,h,n){
      const image=photos[(n+offset)%photos.length];
      const scale=(fill.checked? Math.max:Math.min)(w/image.naturalWidth,h/image.naturalHeight);
      soft ||= scale>1;
      const width=image.naturalWidth*scale, height=image.naturalHeight*scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(left,top,w,h);
      ctx.clip();
      const dx=width>w ? x.value/100 : .5, dy=height>h ? y.value/100 : .5;
      ctx.drawImage(image,left+(w-width)*dx,top+(h-height)*dy,width,height);
      ctx.restore();
    }
    function artwork(left,top,w,h){
      if(!collage) return photo(left,top,w,h,0);
      const gap=Number(find('spacing').value);
      const cols=photos.length===3 ? 1 : 2;
      const half=(w-gap)/2, row=(h-gap)/2;
      photo(left,top,half,cols===1?h:row,0);
      photo(left+half+gap,top,half,row,1);
      if(cols===2) photo(left,top+row+gap,half,row,2);
      photo(left+half+gap,top+row+gap,half,row,cols===1?2:3);
    }
    if(index===0){
      shape(new Path2D('M305 100 C446 58 407 261 302 262 L303 233 C381 231 392 105 308 130Z'),'#fffefa');
      const body=new Path2D('M97 66 Q208 46 323 66 L313 286 Q311 316 210 315 Q111 316 108 286Z');
      shape(body,'#fff');
      artwork(110,100,200,174);
      shape(body,gradient(98,324,['#43331a55','#fff1','#ffffff2c','#0000','#49392955']),false);
      ctx.beginPath();
      ctx.ellipse(210,66,112,12,0,0,Math.PI*2);
      ctx.fillStyle='#ded7cd';
      ctx.fill();
      ctx.strokeStyle='#fff';
      ctx.lineWidth=5;
      ctx.stroke();
    } else if(index===1){
      shape(new Path2D('M187 28 Q240 57 293 28 L349 47 419 118 364 173 330 147 336 319 Q240 332 144 319 L150 147 116 173 61 118 131 47Z'),
        gradient(60,420,['#e2ded5','#fff','#e9e5dd','#fff','#f9f9f8','#e0dbd4','#fff']));
      ctx.strokeStyle='#d0c9bf';
      ctx.lineWidth=3;
      ctx.stroke(new Path2D('M179 33 Q240 99 301 33 M150 310 Q240 321 330 310 M150 145 L142 100 M330 145 L338 100'));
      artwork(165,94,150,170);
    } else if(index===2){
      ctx.save();
      ctx.translate(240,180);
      ctx.rotate(-.055);
      ctx.translate(-240,-180);
      shape(new Path2D('M57 49H423V311H57Z'),'#fffef9');
      artwork(57,49,366,262);
      const cuts = new Path2D();
      for (const axis of [0,1]){
        const rows=axis?7:5, columns=axis?5:7;
        const dx=(axis?262:366)/columns, dy=(axis?366:262)/rows;
        const point=(a,b)=>axis?[57+b,49+a]:[57+a,49+b];
        for(let r=1;r<rows;r++){
          const v=r*dy;
          cuts.moveTo(...point(0,v));
          for(let c=0;c<columns;c++){
            const u=(c+.5)*dx, b=(c+r)%2?13:-13;
            cuts.lineTo(...point(u-4,v));
            cuts.bezierCurveTo(...point(u-17,v+b),...point(u+17,v+b),...point(u+4,v));
            cuts.lineTo(...point((c+1)*dx,v));
          }
        }
      }
      ctx.strokeStyle='#fff8';
      ctx.lineWidth=2;
      ctx.stroke(cuts);
      ctx.strokeStyle='#352f2999';
      ctx.lineWidth=1;
      ctx.stroke(cuts);
      ctx.restore();
    } else {
      const wood=index===4;
      shape(new Path2D('M55 31H425V329H55Z'),wood?'#9a603a':'#28231f');
      for(let inset=2; inset<20; inset+=3){
        ctx.strokeStyle=inset%2?'#ffffff23':'#00000024';
        ctx.strokeRect(55+inset,31+inset,370-2*inset,298-2*inset);
      }
      ctx.fillStyle='#fffdf5';
      ctx.fillRect(77,53,326,wood?210:254);
      artwork(92,68,296,wood?180:224);
      if(wood){
        ctx.textAlign='center';
        ctx.font='italic 24px Georgia, serif';
        ctx.fillStyle='#fff9ec';
        ctx.fillText(find('dedication').value.trim() || 'Our family',240,299,318);
      }
    }
    card.querySelector('small').textContent=soft?'Small image. A higher resolution photo may print more clearly.':'';
    fill.parentElement.parentElement.nextElementSibling.hidden=!fill.checked;
  }
  function update(){
    find('collage-tools').hidden=!root.querySelector('input[value=collage]').checked;
    cards.forEach(draw);
  }
  cards.forEach((card,i)=>{
    const [fill,x,y]=card.querySelectorAll('input');
    card.querySelector('.gift-adjust button').setAttribute('aria-label','Reset crop for '+items[i]);
    for(const control of [fill,x,y]) control.setAttribute('aria-label',control.parentElement.textContent.trim()+' for '+items[i]);
    card.querySelector('.gift-adjust button').onclick=()=>{
      fill.checked=false;
      x.value=y.value=50;
      draw(card,i);
      fill.focus();
    };
    card.querySelector('.gift-open').onclick=()=>{
      const image=dialog.querySelector('img');
      image.src=card.querySelector('canvas').toDataURL();
      image.alt=items[i]+' preview';
      dialog.showModal();
    };
    card.oninput=()=>draw(card,i);
  });
  root.querySelector('.gift-panel').oninput=update;
  find('swap').onclick=()=>{offset=(offset+1)%(others.length+1);update()};
  find('more-photos').onchange=async event=>{
    const batch=++version;
    const picks=Array.from(event.target.files).slice(0,3);
    const loaded=await Promise.allSettled(picks.map(async file=>{
      if (!['image/png','image/webp','image/jpeg'].includes(file.type) || file.size>20000000) throw Error('Unsupported photo');
      const url=URL.createObjectURL(file);
      const image=new Image();
      image.src=url;
      try {await image.decode(); if(image.width*image.height>32000000) throw Error("Too large"); return image} finally {URL.revokeObjectURL(url)}
    }));
    if(batch!==version) return;
    offset=0;
    others=loaded.filter(r=>r.status==='fulfilled').map(r=>r.value);
    find('extra-status').textContent=others.length<picks.length?'Some files could not open. Use JPEG, PNG or WebP up to 20 MB and 32 megapixels.':others.length+' extra photos loaded. Empty positions repeat.';
    update();
  };
  window.photoReady(image=>{
    version++;
    others=[];
    offset=0;
    find('dedication').value='';
    find('more-photos').value='';
    find('extra-status').textContent='Choose extra photos to replace the repeated example.';
    root.querySelector('input[value=single]').checked=true;
    source=image;
    cards.forEach(card=>{
      const [fill,x,y]=card.querySelectorAll('input');
      fill.checked=false;
      x.value=y.value=50;
    });
    update();
  });
})();
