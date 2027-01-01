(() => {
  'use strict';
  const by=id=>document.getElementById(id);
  const list=by('frame-results');
  const products=Array.from(list.children);
  const choices=new Set();
  const cards=new Map();
  const compare=by('comparison');
  const options=by('frame-photo');
  const status=by('selection-count');
  const quote=by('setupFrames');
  const clear=by('clearFrames');
  const [mode,budget,screen,sort]=document.querySelectorAll('.frame-filters select');
  const defaults=[...document.querySelectorAll('[data-preset]')];
  const feature=new Map(defaults.map(button=>[button.dataset.target,button]));
  const dollars=cents=>'$'+(cents/100).toFixed(2);
  const nameOf=row=>row.querySelector('h3').textContent.split(' · ')[0];
  const jump=document.querySelector('.back-to-compare');
  const returnLink=jump.querySelector('a');
  let image;
  let generation=0;
  const heading=compare.parentElement.querySelector('h2');
  document.addEventListener('click',event=>{
    if(!event.target.closest('.compare-here,.back-to-compare a'))return;
    event.preventDefault();
    heading.focus();
    heading.scrollIntoView({block:'start'});
  });
  const targetLinks=[quote,by('configure'),by('draftFrameRequest'),by('alsoFrames')];
  const supply=by('supplyFrame');
  const identity=row=>{
    const model=row.dataset.model;
    return nameOf(row).includes(model)?nameOf(row):nameOf(row)+' '+model;
  };

  function drawPhoto(row){
    const card=cards.get(row);
    if(!card || !image)return;
    const canvas=card.querySelector('canvas');
    const pixels=row.dataset.pixels.split('x').map(Number);
    const short=Math.min(...pixels),long=Math.max(...pixels);
    const [width,height]=by('rotateFrame').checked ? [short,long]:[long,short];
    canvas.hidden=false;
    canvas.width=width;
    canvas.height=height;
    const srcW=image.naturalWidth,srcH=image.naturalHeight;
    const fill=by('cropFrame').checked;
    const scale=(fill?Math.max:Math.min)(width/srcW,height/srcH);
    const w=srcW*scale,h=srcH*scale;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#131615';
    ctx.fillRect(0,0,width,height);
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,(width-w)/2,(height-h)/2,w,h);
    const clipped=fill && (w>width+.01||h>height+.01);
    const crop=clipped?Math.max(1,Math.round(100*(1-Math.min(1,width/w)*Math.min(1,height/h)))):0;
    const text=width+' × '+height+' px · '+(crop?'About '+crop+'% of the photo cropped':'Whole photo visible')+
      (scale>1.01?' · Enlarged from a smaller image. Check for softness.':'');
    card.querySelector('output').textContent=text;
    canvas.setAttribute('aria-label',nameOf(row)+' · '+text);
  }
  function refresh(){
    for(const row of choices)drawPhoto(row);
  }
  by('cropFrame').onchange=by('rotateFrame').onchange=()=>{
    refresh();
    estimateLinks();
  };

  function makeCard(row){
    const card=document.createElement('article');
    const name=nameOf(row);
    card.innerHTML='<h3></h3><strong></strong><canvas role="img"></canvas><output></output><button type="button">Save JPEG</button><p role="status"></p><button type="button">Remove</button>';
    card.querySelector('h3').textContent=row.querySelector('h3').textContent;
    const [save,remove]=card.querySelectorAll('button');
    const feedback=card.querySelector('[role=status]');
    save.setAttribute('aria-label','Save JPEG for '+name);
    remove.setAttribute('aria-label','Remove '+name+' from comparison');
    save.disabled=!image;
    if(!image)card.querySelector('canvas').hidden=true;
    save.onclick=()=>{
      if(save.disabled || save.getAttribute('aria-disabled')==='true')return;
      const source=image;
      const started=generation;
      const canvas=card.querySelector('canvas');
      const shape=by('rotateFrame').checked?'upright':'wide';
      const fit=by('cropFrame').checked?'crop':'fit';
      feedback.textContent='Preparing JPEG…';
      save.setAttribute('aria-disabled','true');
      canvas.toBlob(blob=>{
        save.removeAttribute('aria-disabled');
        save.disabled=!image;
        if(started!==generation||!card.isConnected || source!==image || shape!==(by('rotateFrame').checked?'upright':'wide') ||
           fit!==(by('cropFrame').checked?'crop':'fit')){
          feedback.textContent='Selection changed. Save the new version when ready.';
          return;
        }
        if(!blob){feedback.textContent='Could not prepare this picture. Try again.';return}
        const link=document.createElement('a');
        const url=URL.createObjectURL(blob);
        link.href=url;
        link.download=row.dataset.model+'-'+shape+'-'+fit+'.jpg';
        link.click();
        feedback.textContent='Download requested · '+link.download;
        setTimeout(()=>URL.revokeObjectURL(url),30000);
      },'image/jpeg',.95);
    };
    remove.onclick=()=>{
      const next=card.nextElementSibling||card.previousElementSibling;
      choices.delete(row);
      sync();
      const input=row.querySelector('[data-pick]');
      (next?.querySelector('button:last-of-type')||(!row.hidden?input:mode)).focus();
    };
    const facts=row.children[1].cloneNode(true);
    facts.prepend(row.children[0].querySelector('small').cloneNode(true));
    const store=row.children[2];
    const stock=store.querySelector('small');
    if(stock)facts.prepend(stock.cloneNode(true));
    card.append(facts,store.querySelector('a').cloneNode(true));
    compare.append(card);
    cards.set(row,card);
    return card;
  }

  function sync(){
    for(const row of products){
      const field=row.querySelector('[data-pick]');
      field.checked=choices.has(row);
      row.querySelector('.compare-here').hidden=!field.checked;
      field.disabled=!field.checked && choices.size===3;
      feature.get(row.dataset.no)?.setAttribute('aria-pressed',String(field.checked));
      field.closest('label').title=field.disabled?'Remove a frame from your comparison first.':'';
    }
    for(const [row,card] of cards){
      if(choices.has(row))continue;
      const canvas=card.querySelector('canvas');
      canvas.width=canvas.height=0;
      card.remove();
      cards.delete(row);
    }
    const selected=[...choices];
    const total=selected.length;
    quote.hidden=jump.hidden=!total;
    options.hidden=clear.hidden=!(total || image?.src.startsWith('data:'));
    by('addAnother').hidden=total===0||total===3;
    returnLink.textContent=total===3?'Compare 3 frames or remove one ↑':'Compare '+total+' selected ↑';
    status.textContent=total?total+' of 3 selected. '+(total===3?'Remove a frame to switch choices.':'Choose another frame to compare.'):'Choose up to three frames below.';
    if(!total){estimateLinks();return}
    const lowest=Math.min(...selected.map(row=>Number(row.dataset.cost)));
    for(const row of selected){
      const card=cards.get(row)||makeCard(row);
      const amount=Number(row.dataset.cost);
      card.querySelector('strong').textContent=dollars(amount)+(amount===lowest?'':' · '+dollars(amount-lowest)+' more');
      drawPhoto(row);
    }
    const models=selected.map(row=>identity(row)+' '+row.dataset.screen+' inch '+row.dataset.mode).join(', ');
    quote.href='services.html?from=frames&models='+encodeURIComponent(models);
    estimateLinks();
  }

  const tasks=[by('loadScans'),by('localDrop'),by('homeVisit')];
  function estimateLinks(){
    const url=new URL(choices.size?quote.href:'services.html?from=frames',location.href);
    const work=tasks.flatMap((field,index)=>field.checked?[index]:[]);
    if(work.length)url.searchParams.set('setup',work.join(','));
    else url.searchParams.delete('setup');
    url.searchParams.set('hardware',supply.value);
    if(choices.size){
      url.searchParams.set('fit',by('cropFrame').checked?'fill':'fit');
      url.searchParams.set('display',by('rotateFrame').checked?'upright':'wide');
    }
    for(const dest of targetLinks)dest.href='services.html'+url.search;
  }
  for(const field of [...tasks,supply])field.onchange=estimateLinks;

  function filter(){
    const show=products.filter(row=>{
      const f=row.dataset;
      const matches=!mode.value||(mode.value==='offline'?f.mode!=='Wi-Fi':mode.value===f.mode);
      return matches && Number(f.cost)<Number(budget.value)*100 && Number(f.screen)>=Number(screen.value);
    });
    const metric=['cost','cost','screen','reviews'][sort.selectedIndex];
    if(metric){
      const sign=sort.selectedIndex===0?1:-1;
      show.sort((a,b)=>sign*(a.dataset[metric]-b.dataset[metric]));
    }else{
      show.sort((a,b)=>a.dataset.rank-b.dataset.rank);
    }
    for(const row of products)row.hidden=!show.includes(row);
    list.append(...show);
    by('frame-count').textContent=show.length?show.length+' of '+products.length+' frames':'No frames match. Widen the budget or lower the screen size.';
  }
  for(const select of [mode,budget,screen,sort])select.onchange=filter;
  list.addEventListener('change',e=>{
    if(!e.target.matches('[data-pick]'))return;
    const row=e.target.closest('article');
    if(e.target.checked)choices.add(row);
    else choices.delete(row);
    sync();
  });
  for(const control of defaults){
    control.onclick=()=>{
      const row=products.find(r=>r.dataset.no===control.dataset.target);
      if(!choices.has(row)&&choices.size===3){
        status.textContent='Your comparison is full. Remove one frame before picking another.';
        return;
      }
      choices.add(row);
      sync();
      heading.focus();
      heading.scrollIntoView({block:'start'});
    };
  }
  clear.onclick=()=>{
    choices.clear();
    by('cropFrame').checked=by('rotateFrame').checked=false;
    if(!window.albumProject)by('sample').click();
    else refresh();
    sync();
    heading.focus();
  };
  document.addEventListener('frame-opening',()=>{
    generation++;
    image=null;
    by('frame-photo').hidden=clear.hidden=!choices.size;
    window.photos=[];
    for(const card of cards.values()){
      card.querySelector('button').disabled=true;
      const surface=card.querySelector('canvas');
      surface.width=surface.height=0;
      surface.hidden=true;
      card.querySelector('canvas').setAttribute('aria-label','Preview waiting for a valid image');
      card.querySelector('output').textContent='Waiting for a photo.';
      card.querySelector('[role=status]').textContent='';
    }
  });
  window.photoReady(photo=>{
    image=photo;
    by('frame-photo').hidden=clear.hidden=!choices.size&&!photo.src.startsWith('data:');
    for(const card of cards.values()){
      card.querySelector('button').disabled=false;
      card.querySelector('[role=status]').textContent='';
    }
    refresh();
  });
  window.addEventListener('pageshow',()=>{
    filter();
    sync();
  });
  filter();
  sync();
  estimateLinks();
})();
