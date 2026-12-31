// Local design signoff. The printer must supply final trim and binding specifications.
(() => {
  if (document.body.dataset.page !== 'books') return;
  const get = id => document.getElementById(id);
  const tools = get('tool');
  const panel = document.querySelector('.exports');
  const print = panel.querySelector('button');
  const message = panel.querySelector('p');
  const check = document.createElement('section');
  check.className = 'book-review';
  check.innerHTML = `
    <h2>Review your album</h2>
    <p>The first photo is also your cover. Move another picture to the first position to change it.</p>
    <label>Page shape <select id="bookShape"><option value="1">Square · 8 × 8 inches</option><option value="1.25">Landscape · 10 × 8 inches</option><option value="0.8">Portrait · 8 × 10 inches</option></select></label>
    <label><input id="marginGuide" type="checkbox"> Show a ¼-inch safe area and inside binding allowance</label>
    <p id="bookSpecs"></p>
    <details><summary id="checks">Check photo quality</summary><ol id="pageChecks"></ol></details>
    <p id="seen" role="status"></p>
    <button type="button" id="reviewNext">Visit next unchecked page</button>
    <label id="qualityConsent" hidden><input id="acceptWarnings" type="checkbox"> I checked the photos flagged for detail or cropping and want to keep this layout.</label>
    <label><input id="proofConfirm"  type="checkbox"> I reviewed the cover, photos, captions and cropping on every page.</label>
    <button type="button" id="proofSign">Approve this layout</button>
    <p role="status" id="proofState"></p>
    <a href="services.html?from=books" target="_blank" rel="noopener">Ask Dan to design my book (opens a new tab)</a>
    <p>Approval stays on this page until you make a change or leave. Save a PDF for your records. Ask Dan about page limits, spine width and bleed before placing a print order.</p>`;
  panel.before(check);
  const preview = get('proof');

  let approved = false;
  let previous = '';
  let preparing = false;
  let photoChange=true;
  let seen=new Set();
  let currentSheets=0;
  let overflow=[];
  let versionTag='';
  let generation=0;
  // Layout signoff belongs to this exact on-screen copy. It cannot authorize merchant checkout.
  window.approvedBookLayout=()=>{
    if(photoChange || !approved || !versionTag || preparing || snapshot().key!==previous)return '';
    return versionTag;
  };
  const ids = new WeakMap();
  let serial = 0;
  function snapshot() {
    const pages = window.proofPages();
    for (const {image} of pages) if (!ids.has(image)) ids.set(image, ++serial);
    return {
      pages,
      key:JSON.stringify([
        ...['workTitle','binding','cover','layout','bookShape'].map(id=>get(id).value),
        pages.map(item=>[ids.get(item.image),item.caption])
      ])
    };
  }
  // Derive a repeatable layout reference from decoded source pixels and actual page settings.
  // The digest identifies the artwork and wording, not the local sequence of button clicks.
  const contentHashes=new WeakMap();
  async function identify(pages,key){
    const number=++generation;
    versionTag='';
    if(!window.crypto?.subtle)return;
    const encoder=new TextEncoder();
    const hash=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('');
    const inputs=JSON.parse(key);
    for(let n=0;n<pages.length;n++){
      const {image}=pages[n];
      if(!contentHashes.has(image)){
        const canvas=document.createElement('canvas');
        canvas.width=image.naturalWidth;
        canvas.height=image.naturalHeight;
        const ctx=canvas.getContext('2d');
        ctx.drawImage(image,0,0);
        const sum=await hash(ctx.getImageData(0,0,canvas.width,canvas.height).data);
        canvas.width=0;
        contentHashes.set(image,[image.naturalWidth,image.naturalHeight,sum]);
      }
      if(number!==generation)return;
      inputs[inputs.length-1][n][0]=contentHashes.get(image);
    }
    const answer=await hash(encoder.encode(JSON.stringify(['studio-proof-layout-v2',inputs])));
    if(number===generation&&key===previous){
      versionTag=answer.slice(0,20);
      status();
    }
  }
  const warning=()=>!get('qualityConsent').hidden && !get('acceptWarnings').checked;
  const resetCheck=()=>{
    approved=false;
    get('proofConfirm').checked=false;
    get('acceptWarnings').checked=false;
  };
  document.addEventListener('album-loading',()=>{
    photoChange=true;
    resetCheck();
    seen.clear();
    generation++;
    previous='';
    check.hidden=true;
    panel.hidden=true;
    status();
  });
  document.addEventListener('album-loaded',()=>{
    photoChange=false;
    check.hidden=false;
    panel.hidden=false;
    refresh();
  });
  function status(invalidated = false) {
    const outstanding=currentSheets-seen.size;
    const ready=!!previous && !photoChange && !!get('workTitle').value.trim() && !preparing &&
      !outstanding && !warning() && !overflow.length && !!versionTag;
    get('proofSign').disabled=!ready || approved || !get('proofConfirm').checked;
    get('proofConfirm').disabled=!ready || approved;
    get('seen').textContent='Viewed '+seen.size+' of '+currentSheets+' sheets including the cover.';
    get('reviewNext').hidden=outstanding<=0;
    get('proofState').textContent=photoChange || !previous ? 'Waiting for photos…' :
      !get('workTitle').value.trim()?'Enter a cover title before approval.':
      overflow.length?'Shorten the text on '+overflow.join(', ')+'.':
      approved?'Approved design '+versionTag+' · Save a PDF for your records.':
      (invalidated?'Approval cleared. ':'')+'Draft '+(versionTag||'being checked')+' · '+
      (outstanding?'Open each page to review it.':warning()?'Review the quality warnings.':'Confirm the layout to approve it.');
  }
  get('reviewNext').onclick=()=>{
    for(let i=0;i<currentSheets;i++){
      if(seen.has(i))continue;
      if(i===0)get('showCover').click();
      else get('sequence').children[i-1].click();
      preview.scrollIntoView({block:'center'});
      get('position').tabIndex=-1;
      get('position').focus({preventScroll:true});
      break;
    }
  };
  const measure=document.createElement('section');
  measure.setAttribute('aria-hidden','true');
  measure.className='print-fit';
  measure.innerHTML='<div></div>';
  check.append(measure);
  function sizeLine(line,value,width,cover){
    line.textContent=value;
    if(!value)return {size:0,fits:true};
    const font=cover?2.8:1.86;
    const probe=measure.firstElementChild;
    probe.style.width=(width-1)*96+'px';
    probe.style.height=(cover ? .84 : .65)*96+'px';
    probe.textContent=value;
    let pct=font;
    for(;;){
      probe.style.fontSize=width*96*pct/100+'px';
      if(probe.scrollHeight<=probe.clientHeight&&probe.scrollWidth<=probe.clientWidth)break;
      if(pct<1.4)return {size:pct,fits:false};
      pct-=.1;
    }
    return {size:pct,fits:true};
  }
  // One inch-based template feeds the screen, quality check and print copy.
  function geometry(aspect) {
    return {width:aspect>1?10:8,height:aspect<1?10:8};
  }
  function place(sheet,pageNumber,shape) {
    const {width,height}=geometry(shape);
    const percent=(inches,side)=>String(100*inches/side)+'%';
    const css=sheet.style;
    const reverse=pageNumber!==0 && pageNumber%2===0;
    css.aspectRatio=String(shape);
    css.setProperty('--sheet-width',width+'in');
    css.setProperty('--sheet-height',height+'in');
    css.setProperty('--image-top',percent(pageNumber ? 0.5 : 1,height));
    css.setProperty('--image-height',percent(height-1.5,height));
    css.setProperty('--image-width',percent(width-1,width));
    css.setProperty('--image-left',percent(.5,width));
    css.setProperty('--safe-top',percent(.25,height));
    css.setProperty('--safe-edge',percent(.25,width));
    css.setProperty('--safe-inside',percent(.5,width));
    css.setProperty('--caption-height',percent(.65,height));
    css.setProperty('--caption-start',percent(height-.985,height));
    css.setProperty('--label-start',percent(height-.29,height));
    css.setProperty('--heading-height',percent(.84,height));
    css.setProperty('--heading-start',percent(.09,height));
    sheet.classList.toggle('verso',reverse);
  }
  function refresh() {
    if(photoChange)return;
    const {pages,key} = snapshot();
    if (!pages.length) return;
    const shape = Number(get('bookShape').value);

    preview.classList.toggle('guides',get('marginGuide').checked);
    const pageIndex=Array.from(get('sequence').children).findIndex(button=>button.getAttribute('aria-pressed')==='true');
    place(preview,pageIndex+1,shape);
    currentSheets=pages.length+1;
    if (key===previous){
      const sheet=pageIndex+1;
      const savedLine=sheet===0?get('proofTitle'):get('proofCaption');
      const content=sheet===0?get('workTitle').value:pages[sheet-1]?.caption;
      savedLine.style.fontSize=sizeLine(measure.firstElementChild,content,geometry(shape).width,sheet===0).size+'cqw';
      seen.add(pageIndex+1);
      status();
      return;
    }
    const invalidated = approved;
    previous=key;

    seen=new Set([pageIndex+1]);
    overflow=[];
    resetCheck();
    identify(pages,key).catch(()=>{get('proofState').textContent='Could not identify this design. Try again before approving.'});
    approved=false;
    get('proofConfirm').checked=false;
    const {width,height}=geometry(shape);
    const cropping = get('layout').value==='cover';
    const issues = get('pageChecks');
    issues.replaceChildren();
    const data=pages.map(({image,caption},i)=>({image,caption,index:i+1}));
    data.unshift({image:pages[0].image,caption:get('workTitle').value,index:0});
    let flagged = 0;
    data.forEach(({image,index})=>{
      const w=image.naturalWidth,h=image.naturalHeight;
      const ppi=Math.floor((cropping?Math.min:Math.max)(w/(width-1),h/(height-1.5)));
      const notes=[];
      const line=sizeLine(measure.firstElementChild,data[index].caption,width,index===0);
      if(!line.fits){overflow.push(index?'page '+index:'cover');notes.push('Shorten this text before printing.')}
      const savedLine=index===0?get('proofTitle'):get('proofCaption');
      if(pageIndex+1===index)savedLine.style.fontSize=line.size+'cqw';
      if(ppi<200) notes.push('Try a larger original for a sharper print.');
      if(cropping && Math.abs((w/h)/((width-1)/(height-1.5))-1)>.02) notes.push('Check cropped edges and faces.');
      if(notes.length) flagged++;
      const li=document.createElement('li');
      li.textContent=(index?'Page '+index:'Cover')+' · '+w+' × '+h+' pixels · about '+ppi+' ppi. '+notes.join(' ');
      issues.append(li);
    });
    get('qualityConsent').hidden=!flagged;
    if(cropping){
      const warning=document.createElement('li');
      warning.textContent='Crop mode centers each picture. Check the first and last faces on every group photo.';
      issues.prepend(warning);
    }
    get('checks').textContent=flagged ? 'Review '+flagged+' of '+data.length+' sheets' : 'All '+data.length+' sheets checked';
    get('bookSpecs').textContent='Allow ¼ inch around the outer edges and ½ inch at the binding. Estimates use a '+(width-1)+' × '+(height-1.5)+' inch photo box and the preview copies. Aim for 200 pixels per inch or higher.';
    status(invalidated);
  }
  check.addEventListener('change',event=>{
    if(event.target.id==='proofConfirm'||event.target.id==='acceptWarnings') {
      if(event.target.id==='acceptWarnings' && !event.target.checked) get('proofConfirm').checked=false;
      status();
    }
    else refresh();
  });
  get('proofSign').onclick=()=>{
    refresh();
    if(get('proofSign').disabled) return;
    approved=true;
    status();
    print.focus();
  };
  tools.addEventListener('input',refresh);
  tools.addEventListener('click',refresh);
  new MutationObserver(refresh).observe(get('sequence'),{childList:true});
  if(window.photos?.length)photoChange=false;
  refresh();
  status();
  // Render the same cover, order, captions and crops, even if another edit starts during decode.
  print.onclick=async()=>{
    if(preparing||photoChange) return;
    refresh();
    const {pages,key}=snapshot();
    if(overflow.length){message.textContent='Shorten the text on '+overflow.join(', ')+' before printing.';return}
    if(!pages.length){message.textContent='Choose photos first.';return}
    preparing=true;
    print.setAttribute('aria-disabled','true');
    print.setAttribute('aria-busy','true');
    status();
    const paper=document.createElement('div');
    paper.id='paperProof';
    paper.className='review-copy';
    const shape=Number(get('bookShape').value);
    const {width,height}=geometry(shape);
    const style=document.createElement('style');
    style.textContent='@page { size: '+width+'in '+height+'in; margin:0 }';
    paper.append(style);
    const stamp='Design '+(versionTag||'draft')+' · '+(approved?'Approved layout':'Draft')+' · '+get('binding').value+' · '+get('bookShape').selectedOptions[0].textContent;
    const addSheet=(image,caption,index)=>{
      const sheet=document.createElement(index?'figure':'section');
      sheet.className='proof-sheet';
      place(sheet,index,shape);
      const line=document.createElement(index?'figcaption':'h2');
      const fitted=sizeLine(line,caption,width,index===0);
      line.style.fontSize=fitted.size+'cqw';
      const picture=new Image();
      picture.src=image.src;
      picture.alt=index?'Page '+index:'Cover';
      picture.style.objectFit=get('layout').value;
      if(!index) {
        sheet.classList.add('print-cover');
        sheet.style.backgroundColor=get('cover').value;
        sheet.append(line,picture);
      }else sheet.append(picture,line);
      const label=document.createElement('small');
      label.textContent=stamp+' · '+(index?'Page '+index:'Cover');
      sheet.append(label);
      paper.append(sheet);
    };
    addSheet(pages[0].image,get('workTitle').value,0);
    pages.forEach(({image,caption},i)=>addSheet(image,caption,i+1));
    document.body.append(paper);
    try {
      await Promise.all(Array.from(paper.querySelectorAll('img'),img=>img.decode()));
      if(photoChange || snapshot().key!==key){message.textContent='Your album changed. Please review the latest version and print again.';return}
      window.print();
      message.textContent='Choose Save as PDF in the print window for your own copy.';
    }catch{
      message.textContent='Could not prepare all photos. Try selecting the files again.';
    }finally{
      paper.remove();
      preparing=false;
      print.removeAttribute('aria-disabled');
      print.removeAttribute('aria-busy');
      status();
    }
  };
})();
