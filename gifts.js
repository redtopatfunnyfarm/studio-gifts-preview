/* Local product study. All layout measurements below are illustration coordinates. */
(() => {
  'use strict';
  const root = document.getElementById('tool');
  const items = ['Coffee mug', 'Classic T-shirt', 'Jigsaw puzzle', 'Framed print', 'Personalized frame', 'Fleece blanket', 'Sweatshirt', 'Beach towel', 'Holiday photo card', 'Photo print', 'Digital frame'];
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
        <details id="arrange">
          <summary>Arrange and caption the collage</summary>
          <label>Background <select id="mat"><option value="#fffaf0">Ivory</option><option value="#203e39">Forest</option><option value="#222">Charcoal</option><option value="#ead8c9">Blush</option></select></label>
          <label>Outer border <input type="range" id="outer" min="0" max="14" value="3"></label>
          <label>Column split <input type="range" id="split" min="28" max="72" value="50"></label>
          <label>Row split <input type="range" id="rows" min="28" max="72" value="50"></label>
          <label>Caption and date <input id="caption" type="text" maxlength="56" placeholder="Lake Erie · Summer 1979"></label>
          <p>Each position has its own adjustments. Clockwise from the top left, choose a photo to edit. The product crop controls set the starting position.</p>
          <label>Position <select id="slot"><option value="0">Top left</option><option value="1">Top right</option><option value="3">Bottom right</option><option value="2">Bottom left</option></select></label>
          <label>Turn <select id="turn"><option value="0">Original</option><option value="90">90° right</option><option value="180">180°</option><option value="270">90° left</option></select></label>
          <label>Zoom <input type="range" id="zoom" min="100" max="300" value="100"></label>
          <label>Move horizontally <input type="range" id="panX" min="-50" max="50" value="0"></label>
          <label>Move vertically <input type="range" id="panY" min="-50" max="50" value="0"></label>
          <button type="button" id="reset-slot">Reset position</button>
        </details>
        <p id="extra-status"  role="status">Choose extra photos to replace the repeated example.</p>
      </div>
      <label>Frame or card message <input type="text" id="dedication" placeholder="Our family · 1982" maxlength="42"></label>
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
  const listings=["https://www.zazzle.com/sage_botanical_home_portrait_coffee_mug-256808123774210344","https://www.zazzle.com/sage_botanical_home_portrait_t_shirt-256221307467714222","https://www.zazzle.com/sage_botanical_home_portrait_jigsaw_puzzle-256957157283004228",null,null,"https://www.zazzle.com/sage_botanical_home_portrait_fleece_blanket-256520403527268742","https://www.zazzle.com/sage_botanical_home_portrait_sweatshirt-256879399842817134","https://www.zazzle.com/sage_botanical_home_portrait_beach_towel-256801028807899767","https://www.zazzle.com/holiday_photo_card_your_home-256687534454098690","https://www.zazzle.com/photo_print_your_home-256197133820491656",null];
  const cards = Array.from(root.querySelectorAll('article'));
  const dialog = root.querySelector('dialog');
  const find = id => root.querySelector('#'+id);
  let source, others=[], offset=0, version=0;
  const defaults=()=>({turn:0,zoom:100,panX:0,panY:0});
  const edits=Array.from({length:4},defaults);
  const current=()=>edits[Number(find('slot').value)];
  function syncSlot(){
    for (const [name,value] of Object.entries(current())) find(name).value=value;
  }
  find('slot').onchange=syncSlot;
  for (const name of Object.keys(defaults())) find(name).oninput=e=>{current()[name]=Number(e.target.value)};
  find('reset-slot').onclick=()=>{Object.assign(current(),defaults());syncSlot();update()};
  function draw(card, index) {
    if (!source) return;
    let ctx=card.querySelector('canvas').getContext('2d');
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
      const edit=collage ? edits[photos.length===3 && n===2 ? 3 : n] : defaults();
      const sideways=edit.turn%180!==0;
      const iw=image.naturalWidth, ih=image.naturalHeight;
      const fit=fill.checked?Math.max:Math.min;
      const scale=fit(w/(sideways?ih:iw),h/(sideways?iw:ih))*edit.zoom/100;
      soft ||= scale>1;
      const width=(sideways?ih:iw)*scale, height=(sideways?iw:ih)*scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(left,top,w,h);
      ctx.clip();
      const clamp=n=>Math.max(0,Math.min(100,n))/100;
      const dx=clamp((width>w?Number(x.value):50)+edit.panX);
      const dy=clamp((height>h?Number(y.value):50)+edit.panY);
      ctx.translate(left+(w-width)*dx+width/2,top+(h-height)*dy+height/2);
      ctx.rotate(edit.turn*Math.PI/180);
      ctx.drawImage(image,-iw*scale/2,-ih*scale/2,iw*scale,ih*scale);
      ctx.restore();
    }
    function compose(left,top,w,h){
      if(!collage) return photo(left,top,w,h,0);
      ctx.save();
      const color=find('mat').value;
      const text=find('caption').value.trim();
      ctx.fillStyle=color;
      ctx.fillRect(left,top,w,h);
      const border=Number(find('outer').value);
      const gap=Number(find('spacing').value);
      const reserve=text?Math.min(26,h*.16):0;
      const W=w-2*border-gap, H=h-2*border-reserve-gap;
      const col=W*find('split').value/100, row=H*find('rows').value/100;
      const l=left+border,t=top+border;
      const three=photos.length===3;
      photo(l,t,col,three?H+gap:row,0);
      photo(l+col+gap,t,W-col,row,1);
      if(!three) photo(l,t+row+gap,col,H-row,2);
      photo(l+col+gap,t+row+gap,W-col,H-row,three?2:3);
      if(text){
        ctx.fillStyle=['#222','#203e39'].includes(color)?'#ffffff':'#182f29';
        ctx.font='bold '+Math.round(reserve*.68)+'px Georgia';
        ctx.textAlign='center';
        ctx.textBaseline='middle';
        ctx.fillText(text,left+w/2,top+h-border-reserve/2,w-2*border);
      }
      ctx.restore();
    }
    // Both the illustration and standalone artwork use exactly the same crop and layout.
    function artwork(left,top,w,h){
      compose(left,top,w,h);
      card.saveArtwork=()=>{
        const output=document.createElement('canvas');
        const ratio=Math.min(2000/Math.max(w,h),12);
        output.width=Math.round(w*ratio);
        output.height=Math.round(h*ratio);
        const target=output.getContext('2d');
        const original=ctx;
        try{
          ctx=target;
          ctx.setTransform(output.width/w,0,0,output.height/h,0,0);
          ctx.fillStyle='#ffffff';
          ctx.fillRect(0,0,w,h);
          compose(0,0,w,h);
        }finally{ctx=original}
        output.toBlob(blob=>{
          if(!blob){card.querySelector('small').textContent='Could not export. Try a smaller photo.';return}
          const a=document.createElement('a');
          a.href=URL.createObjectURL(blob);
          a.download=items[index]+' - artwork.png';
          a.click();
          card.querySelector('small').textContent='Artwork download requested. Check the crop and resolution with the printer.';
          setTimeout(()=>URL.revokeObjectURL(a.href),5000);
        });
      };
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
    } else if(index===5 || index===7){
      const blanket=index===5;
      ctx.save();
      ctx.translate(240,180);
      ctx.rotate(blanket?-.045:.052);
      const w=blanket?358:172,h=blanket?274:306;
      const rectangle=new Path2D();
      rectangle.roundRect(-w/2,-h/2,w,h,blanket?14:3);
      shape(rectangle,'#faf8ef');
      ctx.clip(rectangle);
      const hem=blanket?10:7;
      artwork(-w/2+hem,-h/2+hem,w-2*hem,h-2*hem);
      ctx.setLineDash([2,3]);
      ctx.strokeStyle='#6e594e';
      ctx.lineWidth=.9;
      ctx.strokeRect(-w/2+4,-h/2+4,w-8,h-8);
      ctx.restore();
    } else if(index===6){
      shape(new Path2D('M196 24 Q239 50 284 24 L345 44 L438 280 L390 295 L335 150 L340 312 L140 312 L145 150 L90 295 L42 280 L135 44Z'),
        gradient(45,430,['#b0afac','#f7f6f0','#eae8e3','#fff','#dad7d0']));
      ctx.strokeStyle='#bab6ad';
      ctx.lineWidth=3;
      ctx.stroke(new Path2D('M191 27 Q239 83 289 27 M141 295 H339 M82 270 L123 141 M398 270 L357 141'));
      artwork(165,94,150,162);
    } else if(index===8){
      shape(new Path2D('M40 217L159 52L443 215L324 338Z'),'#ddd3c2');
      shape(new Path2D('M81 34H394V311H81Z'),'#fffdf6');
      artwork(98,52,279,194);
      ctx.fillStyle='#3f4336';
      ctx.textAlign='center';
      ctx.font='italic 21px Georgia';
      ctx.fillText(find('dedication').value.trim()||'With love',238,284,272);
    } else if(index===9){
      shape(new Path2D('M46 31H434V329H46Z'),'#fffef9');
      artwork(60,45,360,270);
    } else if(index===10){
      const bezel=new Path2D();
      bezel.roundRect(35,39,410,282,8);
      shape(bezel,'#252524');
      ctx.fillStyle='#000';
      ctx.fillRect(56,61,368,238);
      artwork(60,65,360,230);
      ctx.fillStyle='#dfa957';
      ctx.beginPath();
      ctx.arc(240,310,2,0,Math.PI*2);
      ctx.fill();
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
    const three = others.length===2;
    find('slot').querySelector('option[value="2"]').disabled=three;
    if(three && find('slot').value==='2'){find('slot').value='0';syncSlot()}
    find('slot').querySelector('option[value="0"]').textContent=three?'Left column':'Top left';

    cards.forEach(draw);
  }
  cards.forEach((card,i)=>{
    const ready=document.createElement('details');
    ready.className='gift-order';
    const heading=document.createElement('summary');
    heading.textContent=i===10?'Choose your digital frame':listings[i]?'Download & personalize on Zazzle':'Ask about custom framing';
    const instructions=document.createElement('p');
    instructions.textContent='Save the flat artwork below. The preview uses a reduced copy, up to 2,000 pixels. The PNG contains just your photo layout. Product borders, frame inscriptions and the card message are separate. Re-enter your message on the final design. Check resolution and crop before printing.';
    if(i===4||i===8){
      const reminder=document.createElement('p');
      reminder.textContent='Keep your inscription separately. The card greeting or frame inscription is outside the downloaded photo area.';
      ready.append(heading,reminder);
    }
    const save=document.createElement('button');
    save.type='button';
    save.textContent='Download artwork';
    save.setAttribute('aria-label','Download artwork for '+items[i]);
    save.onclick=()=>{if(card.saveArtwork)card.saveArtwork()};
    if(!ready.contains(heading)) ready.append(heading);
    ready.append(instructions,save);
    if(i===10)instructions.textContent='Save this image to load on a frame, or ask Dan about setup. Check the display size and file formats for your model.';
    const vendor=document.createElement('a');
    if(listings[i]){
      const details=document.createElement('p');
      details.textContent='Zazzle opens a separate sample design originally created for houses. Replace its image with your saved artwork using Personalize. Some templates add a botanical border or text. Clear any sample words. Review borders, wording, size and the cart before paying. Zazzle handles prices, payment and shipping. Only photos you personally select there go to Zazzle. Template availability may change.';
      ready.append(details);
      vendor.href=listings[i];
      vendor.target='_blank';
      vendor.rel='noopener noreferrer';
      vendor.referrerPolicy='no-referrer';
      vendor.textContent='Open '+items[i]+' template at Zazzle ↗';
    }else{
      vendor.href=i===10?'frames.html':'services.html?from=gifts&style='+String(i);
      vendor.textContent=i===10?'Compare digital frames':'Request a framing estimate';
    }
    ready.append(vendor);
    if(listings[i]){
      const quote=document.createElement('a');
      quote.href='services.html?from=gifts&style='+String(i);
      quote.textContent='Ask Dan about this '+items[i].toLowerCase();
      ready.append(quote);
    }
    card.append(ready);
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
    if(event.target.files.length>3){
      find('extra-status').textContent='Choose up to three extra pictures.';
      event.target.value='';
      return;
    }
    const picks=Array.from(event.target.files);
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
    find('caption').value='';
    find('slot').selectedIndex=0;
    find('mat').selectedIndex=0;
    ['outer','rows','split','spacing'].forEach(id=>find(id).value=find(id).defaultValue);
    edits.forEach(edit=>Object.assign(edit,defaults()));
    syncSlot();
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
