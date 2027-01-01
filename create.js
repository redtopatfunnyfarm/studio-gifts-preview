(() => {
  'use strict';
  const host = document.getElementById('tool');
  const mode = document.body.dataset.page;
  const get = id => host.querySelector('#' + id);
  const recipe = {
    books: {
      title: 'Our family album',
      description: 'Choose a cover and turn the pages. Each photo gets its own page and caption.',
      settings: `<label>Binding<select id="binding"><option>Hardcover</option><option>Softcover</option><option>Premium lay-flat</option></select></label>
        <label>Cover color<select id="cover"><option value="#213e36">Forest green</option><option value="#783b30">Chestnut</option><option value="#333b58">Midnight blue</option></select></label>
        <label>Page layout<select id="layout"><option value="contain">Show whole photo</option><option value="cover">Fill page and crop</option></select></label>`
    },
    slideshows: {
      title: 'Through the years',
      description: 'Arrange your photos and play a silent preview. Choose a custom song separately for your finished slideshow.',
      settings: `<label>Time per photo<select id="timing"><option value="2">2 seconds</option><option value="4" selected>4 seconds</option><option value="7">7 seconds</option><option value="10">10 seconds</option></select></label>
        <label>Transition<select id="motion"><option value="fade">Fade</option><option value="slide">Slide</option><option value="none">Instant</option></select></label>`
    }
  };
  const range = (id, title, min, max, value) =>
    `<label for="${id}">${title} <output for="${id}">${value}%</output><input type="range" id="${id}" min="${min}" max="${max}" value="${value}"></label>`;
  function restore(image) {
    host.innerHTML = `<div class="workbench"><div>
      <div class="compare-photo"><img alt="Original" /><img alt="Adjusted" /><span>Original</span><span>Adjusted</span></div>
      ${range('divide','Comparison divider',0,100,50)}
      </div><div class="work-settings"><h2>Adjust your photo</h2>
      ${range('light','Brightness',50,150,100)}
      ${range('tones','Contrast',50,180,110)}
      ${range('vivid','Color intensity',0,200,120)}
      ${range('warm','Sepia',0,100,0)}
      <button type="button" id="resetPhoto">Reset to original</button>
      <p>These sliders change the preview on this device. Scratch repair, sharpening and colorization require separate processing.</p></div></div>`;
    const [original, adjusted] = host.querySelectorAll('.compare-photo img');
    original.src = adjusted.src = image.src;
    function update() {
      adjusted.style.clipPath = 'inset(0 0 0 ' + get('divide').value + '%)';
      adjusted.style.filter = `brightness(${get('light').value}%) contrast(${get('tones').value}%) saturate(${get('vivid').value}%) sepia(${get('warm').value}%)`;
      host.querySelectorAll('output[for]').forEach(o => o.value = get(o.htmlFor[0]).value + '%');
    }
    host.oninput = update;
    get('resetPhoto').onclick = () => {
      for (const id of ['light','tones','vivid','warm']) get(id).value = id === 'warm' ? 0 : 100;
      update();
    };
    update();
  }
  if (mode === 'restore') {
    window.photoReady(restore);
    return;
  }
  const book = mode === 'books';
  const spec = recipe[mode];
  host.innerHTML = `<div class="workbench"><div>
    <div id="proof" class="${book ? 'album-page' : 'slide-view'}">
      <strong id="proofTitle"></strong><img id="proofImage" alt=""><span id="proofCaption"></span>
    </div>
    <div class="work-controls"><button type="button" id="prior">Previous</button>
    <span id="position" aria-live="polite"></span><button type="button" id="after">Next</button></div>
    <div id="sequence" aria-label="Select a photo"></div>
    </div>
    <div class="work-settings"><h2>${book ? 'Design your book' : 'Edit your show'}</h2>
    <p>${spec.description}</p>
    <label>${book ? 'Book' : 'Slideshow'} title<input id="workTitle" maxlength="64" value="${spec.title}"></label>
    <label>Selected photo caption<input id="workCaption" maxlength="100" placeholder="Names, place or date"></label>
    ${spec.settings}
    <div class="work-controls"><button type="button" id="earlier">Move earlier</button><button type="button" id="later">Move later</button></div>
    ${book ? '<button id="showCover" type="button">View cover</button>' : '<button id="watch" type="button">Play preview</button>'}
    <small id="workNote"></small></div></div>`;
  let index = 0;
  let timer;
  let covering = book;
  let order = [];
  get('position').parentElement.append(get(book?'showCover':'watch'));
  const captions = new Map();
  window.proofPages = () => {
    stop();
    return order.map(image => ({image,caption:captions.get(image)||''}));
  };
  const proof = get('proof');
  const photo = get('proofImage');
  get('workCaption').addEventListener('focus',stop);
  function stop() {
    clearInterval(timer);
    timer = null;
    if (!book) get('watch').textContent = 'Play preview';
  }
  function draw(animate = false) {
    const focusBefore = document.activeElement;
    const current = order[index];
    if (!current) return;
    const count = order.length;
    get('position').textContent = covering ? 'Cover' : (book ? 'Page ' : 'Slide ') + (index + 1) + ' of ' + count;
    photo.src = current.src;
    photo.alt = 'Photo ' + (index + 1);
    get('proofTitle').textContent = covering || !book && index === 0 ? get('workTitle').value : '';
    get('workCaption').value = captions.get(current) || '';
    get('proofCaption').textContent = covering ? '' : get('workCaption').value;
    get('workCaption').disabled = covering;
    Array.from(get('sequence').children).forEach((button,i)=>{
      const caption=captions.get(order[i]);
      button.setAttribute('aria-label','Show photo '+(i+1)+(caption?' · '+caption:''));
    });
    get('prior').disabled = covering || (!book && index === 0);
    get('after').disabled = !covering && index === count - 1;
    get('earlier').disabled = covering || index === 0;
    get('later').disabled = covering || index === count - 1;
    if (book) {
      proof.classList.toggle('show-cover', covering);
      proof.classList.toggle('softcover', get('binding').selectedIndex === 1);
      proof.classList.toggle('layflat', get('binding').selectedIndex === 2);
      proof.style.backgroundColor = covering ? get('cover').value : '#fffdf5';
      photo.style.objectFit = get('layout').value;
      get('showCover').textContent = covering ? 'Open book' : 'View cover';
      get('workNote').textContent = get('binding').value + ' · ' + count + (count === 1 ? ' sample page' : ' pages') + '. The final print proof requires your approval.';
    } else {
      const length = count * Number(get('timing').value);
      get('workNote').textContent = length + ' seconds total. Playback loops until paused.';
    }
    if (focusBefore.disabled) {
      const opposite = {prior:'after', after:'prior', earlier:'later', later:'earlier'};
      const target = get(opposite[focusBefore.id]);
      if (target && !target.disabled) target.focus();
      else get(book ? 'showCover' : 'watch').focus();
    }
    if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const effect = book ? 'page' : get('motion').value;
      const start = {page:'perspective(900px) rotateY(-22deg)',slide:'translateX(8%)',fade:'scale(1)'};
      if (start[effect]) proof.animate([{opacity:.2, transform:start[effect]}, {opacity:1,transform:'none'}], {duration:420});
    }
    Array.from(get('sequence').children).forEach((b,i) => b.setAttribute('aria-pressed', String(i === index && !covering)));
  }
  function moveTo(next) {
    covering = book && next < 0;
    index = Math.max(0, Math.min(next, order.length - 1));
    draw(true);
  }
  function arrange() {
    const strip = get('sequence');
    strip.replaceChildren();
    order.forEach((image,i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', 'Show photo ' + (i + 1));
      const thumb = new Image();
      thumb.src = image.src;
      thumb.alt = '';
      button.append(thumb);
      button.onclick = () => moveTo(i);
      strip.append(button);
    });
    draw();
  }
  function shift(delta) {
    const next = index + delta;
    if (next < 0 || next >= order.length) return;
    [order[index],order[next]] = [order[next],order[index]];
    index = next;
    arrange();
    get('position').setAttribute('role','status');
    get('position').textContent='Moved to '+get('position').textContent;
  }
  get('prior').onclick = () => moveTo(index - 1);
  get('after').onclick = () => moveTo(covering ? 0 : index + 1);
  get('earlier').onclick = () => shift(-1);
  get('later').onclick = () => shift(1);
  if (book) get('showCover').onclick = () => moveTo(covering ? 0 : -1);
  else get('watch').onclick = () => {
    if (timer) return stop();
    get('watch').textContent = 'Pause preview';
    timer = setInterval(() => moveTo((index + 1) % order.length), Number(get('timing').value) * 1000);
  };
  host.addEventListener('click', e => {
    if (e.target.id !== 'watch') stop();
  }, true);
  host.oninput = e => {
    stop();
    if (e.target.id === 'workCaption') captions.set(order[index],e.target.value);
    draw();
  };
  window.addEventListener('pagehide', stop);
  if(!book){
    document.addEventListener('movie-changing',stop);
    document.addEventListener('movie-replaced',()=>{
      get('workTitle').value=get('workTitle').defaultValue;
      for(const id of ['timing','motion']){
        const field=get(id);
        field.selectedIndex=Math.max(0,[...field.options].findIndex(item=>item.defaultSelected));
      }
    });
  }
  window.photoReady(image => {
    stop();
    captions.clear();
    if(book) covering=true;
    const incoming = window.photos?.length ? window.photos : [image];
    order = order.filter(item => incoming.includes(item));
    for (const item of incoming) if (!order.includes(item)) order.push(item);
    index = Math.max(0, order.indexOf(image));
    arrange();
  });
})();
