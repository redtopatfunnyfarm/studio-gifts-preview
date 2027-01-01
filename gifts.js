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
        <p role="status" id="layout-summary"></p>
        <div id="gift-sequence" role="group" aria-label="Collage photo order"></div>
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
      <button type="button" class="inspect-from-preview">Check print detail</button>
      <img alt="">
    </dialog>`;
  const listings=["https://www.zazzle.com/sage_botanical_home_portrait_coffee_mug-256808123774210344","https://www.zazzle.com/sage_botanical_home_portrait_t_shirt-256221307467714222","https://www.zazzle.com/sage_botanical_home_portrait_jigsaw_puzzle-256957157283004228",null,null,"https://www.zazzle.com/sage_botanical_home_portrait_fleece_blanket-256520403527268742","https://www.zazzle.com/sage_botanical_home_portrait_sweatshirt-256879399842817134","https://www.zazzle.com/sage_botanical_home_portrait_beach_towel-256801028807899767","https://www.zazzle.com/holiday_photo_card_your_home-256687534454098690","https://www.zazzle.com/photo_print_your_home-256197133820491656",null];
  let giftChanged=false;
  root.addEventListener('input',event=>{
    if(!event.target.closest('dialog') && event.target.type!=='file')giftChanged=true;
  });
  root.addEventListener('click',event=>{
    if(event.target.closest('.gift-adjust button,#swap,#reset-slot'))giftChanged=true;
  });
  document.addEventListener('gift-confirm',event=>{
    if(giftChanged && !confirm('Replace the main photo and clear this design, including captions, crops and collage photos?'))event.preventDefault();
  });
  const jump=document.createElement('nav');
  jump.className='jump-products';
  jump.setAttribute('aria-label','Jump to a gift');
  for(const [index,name] of items.entries()){
    const link=document.createElement('a');
    link.href='#design-'+index;
    link.textContent=name;
    jump.append(link);
  }
  const prompt=document.createElement('p');
  prompt.className='gift-hint';
  prompt.textContent='Jump to a design. Choose Check print detail to inspect faces and save the flat photo for printing. Links marked ↗ open a new tab.';
  root.querySelector('.gift-grid').before(prompt,jump);
  const cards = Array.from(root.querySelectorAll('article'));
  const dialog = root.querySelector('dialog');
  const find = id => root.querySelector('#'+id);
  dialog.addEventListener('close',()=>dialog.querySelector('img').removeAttribute('src'));
  const proof=document.createElement('dialog');
  proof.id='gift-proof';
  proof.setAttribute('aria-labelledby','proof-title');
  proof.innerHTML=`
    <form method="dialog"><button autofocus>Back to edits</button></form>
    <h2 id="proof-title"></h2>
    <div class="proof-controls">
      <label>Longest side of PNG
        <select id="proof-size">
          <option value="2000">Standard · 2,000 px</option>
          <option value="4000">Large · 4,000 px</option>
        </select>
      </label>
      <label>Long edge of printed area (inches)
        <input id="proof-inches" type="number" value="8" min="0.5" max="120" step="any" required>
      </label>
    </div>
    <p id="proof-density" role="status"></p>
    <button id="proof-zoom" aria-pressed="false">Inspect actual pixels</button>
    <div id="proof-view" tabindex="0" role="region" aria-label="Artwork detail. Use the arrow keys to pan when enlarged."></div>
    <p id="proof-note"></p>
    <p id="proof-info">Density estimates use the least detailed photo. Compare faces and edges with the printer’s proof before ordering.</p>
    <button id="proof-save">Save reviewed PNG</button><p id="proof-result" role="status"></p>`;
  root.append(proof);
  let activeCard=null;
  let revision=0;
  function releaseProof(){
    find('proof-result').textContent='';
    const canvas=find('proof-view').querySelector('canvas');
    if(canvas)canvas.width=canvas.height=0;
    find('proof-view').replaceChildren();
    find('proof-zoom').setAttribute('aria-pressed','false');
    find('proof-zoom').textContent='Inspect actual pixels';
    find('proof-save').disabled=true;
  }
  function clearProof(){
    releaseProof();
    activeCard=null;
    find('proof-title').textContent=find('proof-note').textContent=find('proof-density').textContent='';
    find('proof-size').selectedIndex=0;
    find('proof-inches').value='8';
  }
  proof.onclose=()=>{if(!proof.open)clearProof()};
  function density(){
    const area=find('proof-view').querySelector('canvas');
    const inches=find('proof-inches');
    if(!area)return;
    const pixels=Math.max(area.width,area.height);
    const usable=Math.min(pixels,activeCard.sourceLimit);
    const prefix=area.width+' × '+area.height+' px · ';
    if(!inches.validity.valid){
      find('proof-density').textContent=prefix+'Enter a length from 0.5 to 120 inches to check detail.';
      return;
    }
    const ppi=Math.floor(usable/inches.valueAsNumber);
    find('proof-density').textContent=prefix+'About '+ppi+' pixels per inch. '+
      (ppi<200?'May look soft. Try a smaller print. ': '')+
      (usable<pixels?'Source detail limits sharpness.':'');
  }
  function renderProof(){
    releaseProof();
    try{
      const output=activeCard.renderPhoto(Number(find('proof-size').value));
      output.setAttribute('aria-label',activeCard.querySelector('h2').textContent+' flat artwork');
      output.setAttribute('role','img');
      find('proof-view').append(output);
      density();
      find('proof-save').disabled=false;
    }catch{
      find('proof-density').textContent='Could not build this size. Try Standard or use a smaller picture.';
    }
  }
  find('proof-size').onchange=renderProof;
  find('proof-inches').oninput=density;
  find('proof-zoom').onclick=()=>{
    const zoom=find('proof-zoom');
    const view=find('proof-view');
    const actual=zoom.getAttribute('aria-pressed')!=='true';
    zoom.setAttribute('aria-pressed',String(actual));
    zoom.textContent=actual?'Fit whole artwork':'Inspect actual pixels';
    view.scrollTo((view.scrollWidth-view.clientWidth)/2,(view.scrollHeight-view.clientHeight)/2);
    if(actual)view.focus();
  };
  function download(canvas,card){
    const reviewed=proof.open && card===activeCard;
    const snapshot=revision;
    const detail=card.querySelector('small').textContent.split(' · PNG ')[0];
    const report=message=>{
      card.querySelector('small').textContent=detail+' · PNG '+message;
      if(proof.open && canvas===find('proof-view').querySelector('canvas'))find('proof-result').textContent=message;
    };
    report('preparing…');
    const title=card.querySelector('h2').textContent;
    canvas.toBlob(blob=>{
      if(snapshot!==revision || !document.body.contains(card))return;
      if(reviewed && (!proof.open || canvas!==find('proof-view').querySelector('canvas')))return;
      if(!blob){report('Could not save. Try a smaller size.');return}
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);
      link.download=title+' - '+canvas.width+'x'+canvas.height+'.png';
      link.click();
      report('requested · '+canvas.width+' × '+canvas.height+'. Check your downloads.');
      setTimeout(()=>URL.revokeObjectURL(link.href),5000);
    });
  }
  find('proof-save').onclick=()=>download(find('proof-view').querySelector('canvas'),activeCard);
  function invalidate(){
    revision++;
    if(proof.open)proof.close();
    clearProof();
    if(dialog.open)dialog.close();
    dialog.querySelector('img').removeAttribute('src');
  }
  document.addEventListener('gift-opening',()=>{
    invalidate();
    version++;
    if(cards.some(card=>card.inert)){
      cards.forEach(card=>card.inert=false);
      find('extra-status').textContent='Opening canceled. Check the previous collage before saving.';
    }
  });
  let source, others=[], order=[0], version=0;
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
    card.narrowCaption=false;
    let largestScale=0;
    function photo(left,top,w,h,n){
      const image=photos[order[n%photos.length]];
      const edit=collage ? edits[photos.length===3 && n===2 ? 3 : n] : defaults();
      const sideways=edit.turn%180!==0;
      const iw=image.naturalWidth, ih=image.naturalHeight;
      const fit=fill.checked?Math.max:Math.min;
      const scale=fit(w/(sideways?ih:iw),h/(sideways?iw:ih))*edit.zoom/100;
      largestScale=Math.max(largestScale,scale);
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
      if(photos.length===2){
        photo(l,t,col,H+gap,0);
        photo(l+col+gap,t,W-col,H+gap,1);
      }else{
        const three=photos.length===3;
        photo(l,t,col,three?H+gap:row,0);
        photo(l+col+gap,t,W-col,row,1);
        if(!three)photo(l,t+row+gap,col,H-row,2);
        photo(l+col+gap,t+row+gap,W-col,H-row,three?2:3);
      }
      if(text){
        ctx.fillStyle=['#222','#203e39'].includes(color)?'#ffffff':'#182f29';
        ctx.font='bold '+Math.round(reserve*.68)+'px Georgia';
        ctx.textAlign='center';
        ctx.textBaseline='middle';
        if(ctx.measureText(text).width>w-2*border)card.narrowCaption=true;
        ctx.fillText(text,left+w/2,top+h-border-reserve/2,w-2*border);
      }
      ctx.restore();
    }
    // Both the illustration and standalone artwork use exactly the same crop and layout.
    function artwork(left,top,w,h){
      compose(left,top,w,h);
      card.sourceLimit=Math.floor(Math.max(w,h)/largestScale);
      card.renderPhoto=longEdge=>{
        const output=document.createElement('canvas');
        const ratio=longEdge/Math.max(w,h);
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
        return output;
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
    const detail=Math.floor(Math.min(2000,card.sourceLimit)/8);
    card.querySelector('small').textContent=(card.narrowCaption?'Your caption is squeezed. Shorten it before printing. ':'')+
      (index===10?'Check your frame’s screen resolution before saving.':
        'At 8 inches · about '+detail+' pixels per inch.'+(detail<200?' May print soft. Try a smaller print.':''));
    fill.parentElement.parentElement.nextElementSibling.hidden=!fill.checked;
  }
  const sequence=find('gift-sequence');
  function buildOrder(){
    const scans=[source,...others];
    order=scans.map((photo,i)=>i);
    sequence.replaceChildren();
    if(scans.length===1)return;
    for(const [i,image] of scans.entries()){
      const slot=document.createElement('div');
      const thumb=document.createElement('img');
      const preview=document.createElement('canvas');
      const scale=152/Math.max(image.naturalWidth,image.naturalHeight);
      preview.width=Math.max(1,Math.round(image.naturalWidth*scale));
      preview.height=Math.max(1,Math.round(image.naturalHeight*scale));
      preview.getContext('2d').drawImage(image,0,0,preview.width,preview.height);
      thumb.src=preview.toDataURL();
      thumb.alt='Photo '+(i+1);
      const where=document.createElement('span');
      slot.append(thumb,where);
      for(const [step,label] of [[-1,'Move earlier'],[1,'Move later']]){
        const move=document.createElement('button');
        move.type='button';
        move.textContent=step<0?'←':'→';
        move.setAttribute('aria-label',label+' · Photo '+(i+1));
        move.onclick=()=>{
          const at=order.indexOf(i),dest=at+step;
          if(dest<0||dest>=order.length)return;
          [order[at],order[dest]]=[order[dest],order[at]];
          giftChanged=true;
          update();
          const actions=slot.querySelectorAll('button');
          (move.disabled?actions[step<0?1:0]:move).focus();
        };
        slot.append(move);
      }
      slot.dataset.photo=String(i);
      sequence.append(slot);
    }
  }
  function orderLabels(positions){
    const labels=[];
    for(const [place,original] of order.entries()){
      const slot=sequence.querySelector('[data-photo="'+original+'"]');
      if(!slot)continue;
      const description=positions[order.length===3 && place===2?3:place]+' · Photo '+(original+1);
      slot.querySelector('span').textContent=description;
      const [back,next]=slot.querySelectorAll('button');
      back.disabled=place===0;
      next.disabled=place===order.length-1;
      if(slot!==sequence.children[place])sequence.insertBefore(slot,sequence.children[place]||null);
      labels.push(description);
    }
    return labels.join(', ');
  }
  function update(){
    revision++;
    find('collage-tools').hidden=!root.querySelector('input[value=collage]').checked;
    const count=others.length+1;
    const pair=count===2;
    const three=count===3;
    const selector=find('slot');
    const names=pair?['Left','Right',null,null]:three?['Left column','Top right',null,'Bottom right']:
      ['Top left','Top right','Bottom left','Bottom right'];
    for(const option of selector.options){
      option.disabled=!names[option.value];
      option.hidden=option.disabled;
      if(!option.disabled)option.textContent=names[option.value];
    }
    if(!names[selector.value]){selector.value='0';syncSlot()}
    find('rows').parentElement.hidden=pair;
    find('swap').disabled=count===1;
    const labels=orderLabels(names);
    find('layout-summary').textContent=count===1?'One photo repeats in four positions. Add another for a two-photo layout.':
      count+' photos · '+(pair?'Side by side':three?'One large and two small':'Four positions')+' · '+labels+'.';
    cards.forEach(draw);
  }
  cards.forEach((card,i)=>{
    card.id='design-'+i;
    card.tabIndex=-1;
    const ready=document.createElement('details');
    ready.className='gift-order';
    const heading=document.createElement('summary');
    heading.textContent=i===10?'Choose your digital frame':listings[i]?'Save artwork and customize at the store':'Ask about custom framing';
    const instructions=document.createElement('p');
    instructions.textContent='Download the flat 2,000-pixel PNG here, or choose Check print detail for a larger file. Review the printer’s crop, size and wording before you pay.';
    if(i===4||i===8){
      const reminder=document.createElement('p');
      reminder.textContent='Keep your inscription separately. The card greeting or frame inscription is outside the downloaded photo area.';
      ready.append(heading,reminder);
    }
    const save=document.createElement('button');
    save.type='button';
    save.textContent='Download 2,000 px PNG';
    save.setAttribute('aria-label','Download 2,000 px PNG for '+items[i]);
    save.onclick=()=>{if(card.renderPhoto)download(card.renderPhoto(2000),card)};
    if(!ready.contains(heading)) ready.append(heading);
    ready.append(instructions,save);
    if(i===10)instructions.textContent='Check the model’s supported file types. Use the digital frame guide to save a JPEG matched to your screen.';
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
    const review=document.createElement('button');
    review.type='button';
    review.className='review-art';
    review.textContent='Check print detail';
    review.setAttribute('aria-label','Check print detail for '+items[i]);
    review.onclick=()=>{
      if(!card.renderPhoto)return;
      activeCard=card;
      find('proof-title').textContent=items[i]+' · artwork';
      find('proof-note').textContent=(i===4 || i===8)
        ?'Enter this separately on the '+(i===4?'frame':'card')+' — “'+(find('dedication').value.trim() || (i===4?'Our family':'With love'))+'”. The PNG contains the photo area only.'
        :'This is the flat image to save. White space inside the image will be part of the file.';
      if(card.narrowCaption)find('proof-note').textContent+=' Shorten the collage caption to make it easier to read.';
      renderProof();
      proof.showModal();
      proof.scrollTop=0;
    };
    for(const link of ready.querySelectorAll('a')){
      link.target='_blank';
      link.rel='noopener noreferrer';
      link.setAttribute('aria-label',link.textContent+' (opens a new tab)');
      if(!link.textContent.includes('↗'))link.textContent+=' ↗';
    }
    card.append(review,ready);
    const [fill,x,y]=card.querySelectorAll('input');
    card.querySelector('.gift-adjust button').setAttribute('aria-label','Reset crop for '+items[i]);
    for(const control of [fill,x,y]) control.setAttribute('aria-label',control.parentElement.textContent.trim()+' for '+items[i]);
    card.querySelector('.gift-adjust button').onclick=()=>{
      fill.checked=false;
      x.value=y.value=50;
      revision++;
      draw(card,i);
      fill.focus();
    };
    card.querySelector('.gift-open').onclick=()=>{
      const image=dialog.querySelector('img');
      image.src=card.querySelector('canvas').toDataURL();
      image.alt=items[i]+' preview';
      dialog.querySelector('.inspect-from-preview').onclick=()=>{
        dialog.close();
        review.click();
      };
      dialog.showModal();
    };
    card.oninput=()=>{revision++;draw(card,i)};
  });
  root.querySelector('.gift-panel').oninput=update;
  find('swap').onclick=()=>{order.push(order.shift());update()};
  find('more-photos').onchange=async event=>{
    invalidate();
    document.dispatchEvent(new Event('collage-opening'));
    const batch=++version;
    const picks=Array.from(event.target.files);
    if(!picks.length){cards.forEach(card=>card.inert=false);return}
    find('extra-status').textContent='Opening collage photos…';
    cards.forEach(card=>card.inert=true);
    event.target.value='';
    const loaded=await Promise.allSettled((picks.length>3?[]:picks).map(async file=>{
      if (!['image/png','image/webp','image/jpeg'].includes(file.type) || file.size>20000000) throw Error('Unsupported photo');
      const url=URL.createObjectURL(file);
      const image=new Image();
      image.src=url;
      try {await image.decode(); if(image.width*image.height>32000000) throw Error("Too large"); return image} finally {URL.revokeObjectURL(url)}
    }));
    if(batch!==version) return;
    if(picks.length>3 || loaded.some(result=>result.status!=='fulfilled')){
      const alert=find('extra-status');
      alert.textContent=picks.length>3?'Choose up to three additional pictures.':'One of the files could not open. Select JPEG, PNG or WebP up to 20 MB and 32 megapixels.';
      const retain=document.createElement('button');
      retain.type='button';
      retain.textContent='Keep previous collage';
      retain.onclick=()=>{
        cards.forEach(card=>card.inert=false);
        alert.textContent='Previous collage restored. Review all pictures before saving.';
        find('more-photos').focus();
      };
      alert.append(' ',retain);
      retain.focus();
      return;
    }
    if(others.length && !confirm('Replace the previous collage pictures? Captions and crop settings stay with their positions.')){
      cards.forEach(card=>card.inert=false);
      find('extra-status').textContent='Previous collage retained.';
      return;
    }
    cards.forEach(card=>card.inert=false);
    giftChanged=true;
    others=loaded.map(result=>result.value);
    buildOrder();
    find('extra-status').textContent=others.length+' extra photos loaded. Check crops before downloading.';
    update();
  };
  if(window.albumProject && window.attachGiftDraft){
    const fields=['outer','rows','split','spacing'];
    const layout=mode=>root.querySelector('input[value='+mode+']');
    const productFields=card=>card.querySelectorAll('input');
    const read=()=>({
      collage:layout('collage').checked,order:[...order],
      mat:find('mat').selectedIndex,slot:Number(find('slot').value),
      caption:find('caption').value,dedication:find('dedication').value,
      ...Object.fromEntries(fields.map(id=>[id,Number(find(id).value)])),
      positions:edits.map(edit=>({...edit})),
      products:cards.map(card=>{
        const [fill,x,y]=productFields(card);
        return {fill:fill.checked,x:Number(x.value),y:Number(y.value)};
      })
    });
    function restore(settings){
      invalidate();
      order=[...settings.order];
      layout(settings.collage?'collage':'single').checked=true;
      find('mat').selectedIndex=settings.mat;
      find('slot').value=settings.slot;
      for(const id of ['caption','dedication',...fields])find(id).value=settings[id];
      edits.forEach((edit,index)=>Object.assign(edit,settings.positions[index]));
      cards.forEach((card,index)=>{
        const [fill,x,y]=productFields(card);
        const crop=settings.products[index];
        fill.checked=crop.fill;
        x.value=crop.x;
        y.value=crop.y;
      });
      syncSlot();
      update();
      giftChanged=true;
    }
    window.attachGiftDraft({
      read,restore,
      open(selected){
        if(selected[0]!==source || selected.length>4 || selected.length<1)throw Error();
        others=selected.slice(1);
        buildOrder();
        layout(others.length?'collage':'single').checked=true;
        find('extra-status').textContent='These are your selected gallery scans. Start a new design from your gallery to change the photos.';
        update();
      }
    });
  }
  window.photoReady(image=>{
    giftChanged=false;
    invalidate();
    version++;
    others=[];
    find('dedication').value='';
    find('caption').value='';
    find('arrange').open=false;
    find('slot').selectedIndex=0;
    find('mat').selectedIndex=0;
    ['outer','rows','split','spacing'].forEach(id=>find(id).value=find(id).defaultValue);
    edits.forEach(edit=>Object.assign(edit,defaults()));
    syncSlot();
    find('more-photos').value='';
    find('extra-status').textContent='Choose extra photos to replace the repeated example.';
    root.querySelector('input[value=single]').checked=true;
    source=image;
    buildOrder();
    cards.forEach(card=>{
      card.inert=false;
      const [fill,x,y]=card.querySelectorAll('input');
      fill.checked=false;
      x.value=y.value=50;
    });
    update();
  });
})();
