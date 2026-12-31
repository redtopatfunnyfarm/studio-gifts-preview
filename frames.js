(() => {
  const root = document.getElementById('tool');
  const picks = [
    // Name, diagonal, connection, price at research, stars, review count, reason to consider, optional model details
    ['Sonicgrace', 7, 'USB', 39.99, 4.5, 2, 'Budget pick for playing a small USB drive on a desk.', 'remote control plug and play'],
    ['Aluratek ADPF08SF', 8, 'USB', 49.95, null, null, 'A 4:3 screen suits many classic snapshots. USB or SD autoplay, 800 × 600. Leave your drive inserted and keep a backup.'],
    ['eco4life', 7, 'Wi-Fi', 49.99, 4.4, 5, 'A compact app-controlled choice for a crowded shelf.'],
    ['URAO', 10.1, 'Wi-Fi', 66.49, 5, 1, 'Touch control with 32 GB of storage for a first family frame.'],
    ['Aluratek LCD', 8, 'Wi-Fi', 69.99, 4.1, 63, 'Small screen for a bedside table where space matters.'],
    ['eco4life', 10.1, 'Wi-Fi', 69.99, 5, 1, 'Consider for a desktop display with 16 GB of storage.', '16GB'],
    ['Aluratek IPS', 10, 'Wi-Fi', 79.99, 4.4, 847, 'Value pick for touch controls with a substantial review history.'],
    ['Aluratek Touchscreen', 10, 'Wi-Fi', 99, 4.3, 259, 'A second 10-inch option. Compare its app and storage with the IPS model.'],
    ['Amazon Alexa Photo Frame', 10, 'Wi-Fi', 134.99, 5, 4, 'Consider for a household already using Alexa. Check account requirements.'],
    ['Aluratek Touchscreen', 15, 'Wi-Fi', 129.99, 4.2, 468, 'A larger display for group shots on a mantel.'],
    ['Aluratek ADMPF315F', 15, 'USB', 130.92, 3.5, 16, 'Large offline option. Read the mixed feedback before buying.'],
    ['Aura Carver Mat', 10.1, 'Wi-Fi', 139.99, 4.9, 497, 'Our family pick for sharing new photos with grandparents.'],
    ['Aura Carver', 10.1, 'Wi-Fi', 149.99, 4.7, 11, 'Landscape display with a narrow border for wide photos.', 'charcoal'],
    ['Pexar Lexar 2K', 11, 'Wi-Fi', 149.99, null, null, 'Anti-glare display for bright rooms and detailed scans.'],
    ['Aura Carver Stone', 10.1, 'Wi-Fi', 169.99, 4.7, 12, 'Check availability of this older color variant before buying.'],
    ['Aura Aspen', 12, 'Wi-Fi', 209.99, 4.8, 127, 'A mid-size gift when a 15-inch screen feels too big.'],
    ['Pexar Starlight', 15.6, 'Wi-Fi', 229.99, 5, 1, 'Anti-glare touch display with 64 GB for a larger collection.'],
    ['Dragon Touch', 21.5, 'Wi-Fi', 249.99, null, null, 'Largest screen here. Measure wall space and check the outlet location.'],
    ['Aura Walden', 15, 'Wi-Fi', 269.99, 4.8, 204, 'Premium Wi-Fi pick for a wall or a tabletop.'],
    ['Aluratek ePaper', 13.3, 'Wi-Fi', 349.99, null, null, 'Battery-powered display for a favorite still image. Check refresh intervals.']
  ];
  const guide = document.createElement('section');
  guide.className = 'frame-guide';
  guide.innerHTML = `
    <h2>Four places to start</h2>
    <div class="frame-choices">
      <button type="button" data-preset="0">Lowest USB price <strong>7″ · $39.99</strong></button>
      <button type="button" data-preset="1">Simple USB setup <strong>8″ · $49.95</strong></button>
      <button type="button" data-preset="2">Premium sharing <strong>Aura Walden · 15″</strong></button>
      <button type="button" data-preset="3">Largest Wi-Fi screen <strong>21.5″ · $249.99</strong></button>
    </div>
    <p>These picks reflect the comparison below. Select a choice to see its details. You can keep up to three side by side.</p>
    <h2>How will you add photos?</h2>
    <div class="frame-notes">
      <div><h3>From a USB drive</h3><p>Good for a home without internet. Check supported file types and drive size. Some frames play directly from the drive, so it stays plugged in.</p></div>
      <div><h3>From a phone over Wi-Fi</h3><p>Good for relatives sending pictures from afar. Check the app, privacy settings, subscription fees and who can send photos before buying.</p></div>
    </div>
    <div class="frame-filters">
      <label>Connection<select id="frame-mode"><option value="">All frames</option><option>USB</option><option>Wi-Fi</option></select></label>
      <label>Budget<select id="frame-budget"><option value="9999">Any price</option><option value="50">Under $50</option><option value="100">Under $100</option><option value="150">Under $150</option><option value="250">Under $250</option></select></label>
      <label>Screen<select id="frame-size"><option value="0">Any size</option><option value="10">10″ or larger</option><option value="15">15″ or larger</option><option value="20">20″ or larger</option></select></label>
      <label>Sort by<select id="frame-sort"><option>Lowest price</option><option>Highest price</option><option>Largest screen</option><option>Most reviews</option></select></label>
    </div>
    <h2 id="frame-count" role="status"></h2>
    <p class="frame-foot">Preliminary comparison. Retail links open store searches or product pages. These guide links are untracked. Prices and customer ratings can change. Stars reflect <a href="https://www.bestbuy.com/site/searchpage.jsp?id=pcat17071&st=digital+picture+frame">Best Buy listings</a>, including syndicated feedback. Give more weight to larger review counts. Prices also include B&amp;H and Dragon Touch listings. Check the exact model and current price at the retailer.</p>
    <div id="frame-results"></div>
    <section class="frame-help"><h2>Want Dan to load your photos?</h2><p>Bring your own frame or ask Dan to source one. Choose your favorite scans and we’ll prepare the slideshow and test playback. Ask about local delivery and help connecting to your home Wi-Fi. Hardware, setup and travel are quoted separately.</p>
    <a href="services.html?from=frames">Plan frame setup</a> · <a href="mailto:photoscanningstudio@gmail.com?subject=Digital%20frame%20setup%20quote">Email Dan for a quote</a> · <a href="tel:+17167136537">716-713-6537</a></section>`;
  root.append(guide);
  const notes=guide.querySelector('.frame-notes');
  guide.querySelector('.frame-notes').before(guide.querySelector('.frame-filters'));
  const compareBox=document.createElement('section');
  compareBox.className='frame-selection';
  compareBox.innerHTML='<h2>Compare your choices</h2><p id="selection-count" role="status">Select up to three frames from the list.</p><div id="comparison"></div><button type="button" hidden>Clear choices</button>';
  guide.querySelector('#frame-count').before(compareBox);
  const selected=new Set();
  function compare(){
    const rows=Array.from(selected);
    const limit=rows.length===3;
    compareBox.querySelector('button').hidden=!rows.length;
    guide.querySelectorAll('input[data-pick]').forEach(box=>{
      box.checked=selected.has(picks[Number(box.dataset.pick)]);
      box.disabled=!box.checked && limit;
    });
    const board=compareBox.querySelector('#comparison');
    board.replaceChildren();
    compareBox.querySelector('#selection-count').textContent=rows.length?rows.length+' of 3 chosen. Remove a choice to replace it.':'Select up to three frames from the list.';
    setup.hidden=!rows.length;
    setup.href='services.html?from=frames&models='+encodeURIComponent(rows.map(row=>row[0]+' '+row[1]+' inch '+row[2]).join(', '));
    if(!rows.length)return;
    const cheapest=Math.min(...rows.map(item=>item[3]));
    for (const [name,inches,type,price,stars,reviews,why] of rows){
      const card=document.createElement('article');
      card.innerHTML='<h3></h3><strong></strong><p></p><p></p><p></p><button type="button">Remove</button>';
      card.querySelector('h3').textContent=name+' · '+inches+'″';
      card.querySelector('strong').textContent='$'+price.toFixed(2)+(price===cheapest?'':' · $'+(price-cheapest).toFixed(2)+' more');
      const lines=card.querySelectorAll('p');
      lines[0].textContent=type==='USB'?'Offline playback · Check drive compatibility.':'Wi-Fi sharing · Check accounts, app fees and privacy.';
      lines[1].textContent=stars ? stars+' out of 5 · '+reviews+(reviews===1?' review':' reviews'):'No confirmed rating';
      lines[2].textContent=why;
      lines[2].insertAdjacentHTML('beforeend',specs(name));
      const remove=card.querySelector('button');
      remove.setAttribute('aria-label','Remove '+name+' '+inches+' inch '+type);
      remove.onclick=()=>{
        selected.delete(rows.find(item=>item[0]===name&&item[1]===inches&&item[2]===type));
        compare();
        (board.querySelector('button')||guide.querySelector('input[data-pick]')||mode).focus();
      };
      board.append(card);
    }
  }
  compareBox.querySelector('button').onclick=()=>{selected.clear();compare();mode.focus()};

  const setup=document.createElement('a');
  setup.href='services.html?from=frames';
  setup.textContent='Ask Dan to load and set up these frames';
  setup.hidden=true;
  compareBox.append(setup);
  const verifiedModels=[
    ['Aluratek ADPF08SF','800 × 600 · USB and SD · no Wi-Fi or app required','https://aluratek.com/products/digital-photo-frame-with-automatic-slideshow-8-inch'],
    ['Aura Carver','1280 × 800 · landscape · internet and app required for setup · no subscription required','https://help.auraframes.com/hc/en-us/articles/360049410694'],
    ['Aura Aspen','1600 × 1200 · tabletop · app and internet · no subscription required','https://help.auraframes.com/hc/en-us/articles/360049410694'],
    ['Aura Walden','1600 × 1200 · tabletop or wall · app and internet · no subscription required','https://help.auraframes.com/hc/en-us/articles/360049410694']
  ];
  function specs(name){
    const match=verifiedModels.find(([model])=>name===model||name===model+' Mat');
    return match ? '<br><span>'+match[1]+'</span> · <a href="'+match[2]+'">Manufacturer specifications</a>' : '<br><span>Confirm resolution, storage, app costs and playback with the seller.</span>';
  }
  guide.querySelectorAll('[data-preset]').forEach((control,n)=>{
    control.onclick=()=>{
      const option=[picks[0],picks[1],picks.find(v=>v[0]==='Aura Walden'),picks.find(v=>v[1]===21.5)][n];
      if(!option)return;
      if(!selected.has(option) && selected.size>=3){
        const reset=compareBox.querySelector('button');
        reset.focus();
        compareBox.querySelector('[role=status]').textContent='Your comparison is full. Remove one frame to add another.';
        return;
      }
      selected.add(option);
      compare();
      const heading=compareBox.querySelector('h2');
      heading.tabIndex=-1;
      heading.focus();
      heading.scrollIntoView({block:'start'});
    };
  });
  const [mode, budget, size, sort] = guide.querySelectorAll('select');
  function draw() {
    const list = picks.filter(f => (!mode.value || f[2] === mode.value) && f[3] < Number(budget.value) && f[1] >= Number(size.value));
    list.sort([(a,b)=>a[3]-b[3], (a,b)=>b[3]-a[3], (a,b)=>b[1]-a[1], (a,b)=>b[5]-a[5]][sort.selectedIndex]);
    guide.querySelector('#frame-count').textContent = list.length ? `${list.length} of ${picks.length} frames` : 'No matches. Try a larger budget or a smaller screen.';
    guide.querySelector('#frame-results').innerHTML = list.map(([name, inches, type, price, rating, reviews, note, detail='']) => {
      let source = 'https://www.bestbuy.com/site/searchpage.jsp?id=pcat17071&st=' + encodeURIComponent(name+' '+inches+' inch digital photo frame '+detail);
      if (name.includes('ADPF08SF')) source='https://www.bhphotovideo.com/c/product/734352-REG/Aluratek_ADPF08SF_ADPF08SF_8_Inch_Digital_Photo.html';
      if (name === 'Dragon Touch') source='https://dragontouch.com/collections/digital-frame';
      return `<article><div><h3>${name} · ${inches}″</h3><strong>${type}</strong> · ${rating ? rating.toFixed(1)+' ★ / 5 ('+reviews+(reviews===1?' review':' reviews')+')' : 'Rating unverified'}</div><div><p>${note}${specs(name)}</p><label><input type="checkbox" data-pick="${picks.findIndex(row=>row[0]===name && row[1]===inches && row[2]===type)}" aria-label="Compare ${name} ${inches} inch ${type}"> Compare</label></div><div><strong>$${price.toFixed(2)}</strong><a href="${source}" aria-label="${source.includes('searchpage')?'Search retailer':source.includes('/collections/')?'Browse brand':'View model'} for ${name} ${inches} inch ${type}">${source.includes("searchpage")?"Search retailer":source.includes("/collections/")?"Browse brand":"View model"} ↗</a></div></article>`;
    }).join('');
  }
  guide.addEventListener('change',event=>{
    const target=event.target;
    if (target.matches('input[data-pick]')){
      const item=picks[Number(target.dataset.pick)];
      if(target.checked) selected.add(item);
      else selected.delete(item);
      compare();
    } else {
      draw();
      compare();
    }
  });
  draw();
})();

