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
    <label><input id="proofConfirm" type="checkbox"> I reviewed the cover, photos, captions and cropping on every page.</label>
    <button type="button" id="proofSign">Approve this layout</button>
    <p role="status" id="proofState"></p>
    <a href="services.html?from=books" target="_blank" rel="noopener">Ask Dan to design my book (opens a new tab)</a>
    <p>Approval stays on this page until you make a change or leave. Save a PDF for your records. Ask Dan about page limits, spine width and bleed before placing a print order.</p>`;
  panel.before(check);
  const preview = get('proof');
  let revision = 0;
  let approved = false;
  let previous = '';
  let preparing = false;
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
  function status(invalidated = false) {
    const ready = !!previous && !!get('workTitle').value.trim() && !preparing;
    get('proofSign').disabled = !ready || approved || !get('proofConfirm').checked;
    get('proofConfirm').disabled = !ready || approved;
    get('proofState').textContent = !previous ? 'Waiting for photos…' :
      !get('workTitle').value.trim() ? 'Enter a title before approving your layout.' :
      approved ? 'Revision '+revision+' approved on this device. Save a copy below.' :
      (invalidated?'Changes cleared your approval. ':'')+'Revision '+revision+' · Draft for review';
  }
  function refresh() {
    const {pages,key} = snapshot();
    if (!pages.length) return;
    const shape = Number(get('bookShape').value);
    preview.style.aspectRatio=String(shape);
    preview.classList.toggle('guides',get('marginGuide').checked);
    const pageIndex=Array.from(get('sequence').children).findIndex(button=>button.getAttribute('aria-pressed')==='true');
    preview.classList.toggle('left-page',pageIndex%2===1);
    if (key===previous) return;
    const invalidated = approved;
    previous=key;
    revision++;
    approved=false;
    get('proofConfirm').checked=false;
    const width = shape>1 ? 10 : 8;
    const height = shape<1 ? 10 : 8;
    const cropping = get('layout').value==='cover';
    const issues = get('pageChecks');
    issues.replaceChildren();
    let flagged = 0;
    pages.forEach(({image},index)=>{
      const w=image.naturalWidth,h=image.naturalHeight;
      const ppi=Math.floor((cropping?Math.min:Math.max)(w/(width-1),h/(height-1.5)));
      const notes=[];
      if(ppi<200) notes.push('Try a larger original for a sharper print.');
      if(cropping && Math.abs((w/h)/((width-1)/(height-1.5))-1)>.02) notes.push('Check cropped edges and faces.');
      if(notes.length) flagged++;
      const li=document.createElement('li');
      li.textContent='Page '+(index+1)+' · '+w+' × '+h+' pixels · about '+ppi+' ppi. '+notes.join(' ');
      issues.append(li);
    });
    get('checks').textContent=flagged ? 'Review '+flagged+' of '+pages.length+' pages' : 'All '+pages.length+' pages checked';
    get('bookSpecs').textContent='Allow ¼ inch around the outer edges and ½ inch at the binding. Estimates use a '+(width-1)+' × '+(height-1.5)+' inch photo box and the preview copies. Aim for 200 pixels per inch or higher.';
    status(invalidated);
  }
  check.addEventListener('change',event=>{
    if(event.target.id==='proofConfirm') status();
    else refresh();
  });
  get('proofSign').onclick=()=>{
    refresh();
    if(get('proofSign').disabled) return;
    approved=true;
    status();
  };
  tools.addEventListener('input',refresh);
  tools.addEventListener('click',refresh);
  new MutationObserver(refresh).observe(get('sequence'),{childList:true});
  refresh();
  status();
  // Render the same cover, order, captions and crops, even if another edit starts during decode.
  print.onclick=async()=>{
    if(preparing) return;
    refresh();
    const {pages,key}=snapshot();
    if(!pages.length){message.textContent='Choose photos first.';return}
    preparing=true;
    print.disabled=true;
    const paper=document.createElement('div');
    paper.id='paperProof';
    paper.className='review-copy';
    const stamp='Revision '+revision+' · '+(approved?'Approved layout':'Draft')+' · '+get('binding').value+' · '+get('bookShape').selectedOptions[0].textContent;
    const addSheet=(image,caption,index)=>{
      const sheet=document.createElement(index?'figure':'section');
      sheet.className='proof-sheet';
      sheet.style.aspectRatio=get('bookShape').value;
      const line=document.createElement(index?'figcaption':'h2');
      line.textContent=caption;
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
      if(snapshot().key!==key){message.textContent='Your album changed. Please review the latest version and print again.';return}
      window.print();
      message.textContent='Choose Save as PDF in the print window for your own copy.';
    }catch{
      message.textContent='Could not prepare all photos. Try selecting the files again.';
    }finally{
      paper.remove();
      preparing=false;
      print.disabled=false;
      status();
    }
  };
})();
