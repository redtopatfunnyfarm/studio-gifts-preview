/* Private song drafts are kept in the tab until the customer explicitly downloads a copy. */
(() => {
  'use strict';
  const paper = document.querySelector('#tool .paper');
  const questions = Array.from(paper.querySelectorAll('textarea'));
  const tier = document.getElementById('tier');
  const occasion = document.getElementById('occasion');
  const count = document.getElementById('count');
  const section = document.createElement('section');
  section.className = 'brief-actions';
  section.innerHTML = `
    <h2>Continue another day</h2>
    <p>Save a private draft on your own device, then open that file here to continue. On shared devices, clear this project before leaving. Anyone with the file can read it.</p>
    <button type="button" id="saveDraft">Save draft file</button>
    <label>Open a saved draft<input type="file" id="readDraft" accept=".json,application/json"></label>
    <p id="draftFeedback" role="status"></p>
    <a href="#reviewWords">Skip to lyric review</a>`;
  count.before(section);
  const review = document.createElement('section');
  review.id = 'reviewWords';
  review.className = 'brief-actions';
  review.innerHTML = `
    <h2>Review the lyrics</h2>
    <p>Already have a lyric draft? Paste it here and make corrections. Check the names, pronunciations, dates and any details you wanted left out.</p>
    <label>Your lyric draft<textarea id="lyricsInput" maxlength="18000" rows="9"></textarea></label>
    <label>Changes for the next version<textarea id="lyricNotes" maxlength="2000" rows="3" placeholder="For example, use Grandma’s nickname in the chorus"></textarea></label>
    <button id="markRevision" type="button">Keep this version</button>
    <details><summary id="reviewHistory">Previous versions (0)</summary><div id="versions"></div></details>
    <label><input type="checkbox" id="signoff"> I’ve reviewed and approve this exact wording for my song.</label>
    <button type="button" id="saveWording" disabled>Download approved wording</button>
    <p role="status" id="lyricStatus"></p>
    <p>This is a personal record. To request production, contact Dan separately. No answers or lyrics are sent when you approve.</p>
    <button id="clearSongProject" type="button">Clear this entire project</button>`;
  paper.append(review);
  const get = id => document.getElementById(id);
  const lyrics = get('lyricsInput');
  const notes = get('lyricNotes');
  const approve = get('signoff');
  const saveWording = get('saveWording');
  const status = get('lyricStatus');
  const feedback = get('draftFeedback');
  let revisions = [];
  function download(name, type, contents) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([contents],{type}));
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }
  function refresh() {
    approve.disabled = !lyrics.value.trim() || Boolean(notes.value.trim());
    saveWording.disabled = !approve.checked || approve.disabled;
    status.textContent = !lyrics.value.trim() ? 'Enter lyrics to review.' :
      notes.value.trim() ? 'Keep this version, then address and clear your notes before approval.' :
      approve.checked ? 'Approved on this device. Any edit requires another review.' : 'Review this version before approving.';
  }
  function invalidate() {
    approve.checked = false;
    feedback.textContent = '';
    refresh();
  }
  function showHistory() {
    get('reviewHistory').textContent = 'Saved versions ('+revisions.length+')';
    const container = get('versions');
    container.replaceChildren();
    revisions.forEach((entry,index) => {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = 'Version '+(index+1);
      const content = document.createElement('p');
      content.textContent = entry.lyrics + (entry.notes ? '\n\nChanges requested\n'+entry.notes : '');
      const restore = document.createElement('button');
      restore.type = 'button';
      restore.textContent = 'Restore version '+(index+1);
      restore.onclick = () => {
        if ((lyrics.value || notes.value) && !confirm('Replace the current lyrics and notes with this version?')) return;
        lyrics.value = entry.lyrics;
        notes.value = entry.notes;
        invalidate();
        lyrics.focus();
      };
      details.append(summary,content,restore);
      container.append(details);
    });
  }
  get('markRevision').onclick = () => {
    if (!lyrics.value.trim()) {lyrics.focus();return}
    if (revisions.length >= 20) { status.textContent='20 versions saved. Download the draft before starting a new one.';return }
    revisions.push({lyrics:lyrics.value,notes:notes.value});
    showHistory();
    status.textContent = 'Version '+revisions.length+' kept in this tab. Save a draft file to keep it after closing.';
  };
  paper.addEventListener('input', event => {
    if (event.target !== approve && event.target !== get('readDraft')) invalidate();
  });
  approve.onchange = refresh;
  saveWording.onclick = () => {
    if (approve.disabled || !approve.checked || !lyrics.value.trim() || notes.value.trim()) return;
    download('Approved-lyrics.txt','text/plain;charset=utf-8',
      ['Personal lyric approval',new Date().toISOString(),tier.value,occasion.value,'',lyrics.value].join('\n'));
    status.textContent='Download requested. Store your copy privately.';
  };
  get('saveDraft').onclick = () => {
    const data = JSON.stringify({type:'StudioSongDraft-v1',tier:tier.value,occasion:occasion.value,
      answers:questions.map(field=>field.value),lyrics:lyrics.value,notes:notes.value,revisions});
    if (new Blob([data]).size>5000000) {
      feedback.textContent = 'This draft exceeds the 5 MB limit. Shorten the answers before saving a draft, or use the text download.';
      return;
    }
    download('My-song-draft.json','application/json',data);
    feedback.textContent='Download requested. Choose this JSON file to resume later. Recheck the lyrics after opening.';
  };
  function apply(data) {
    tier.value=data.tier;
    occasion.value=data.occasion;
    occasion.dispatchEvent(new Event('change'));
    questions.forEach((field,i)=>field.value=data.answers[i]);
    lyrics.value=data.lyrics;
    notes.value=data.notes;
    revisions=data.revisions;
    showHistory();
    invalidate();
    questions[0].dispatchEvent(new Event('input',{bubbles:true}));
  }
  const choice = (select,value)=>Array.from(select.options).some(item=>item.value===value);
  const words = (value,size)=>typeof value==='string' && value.length<=size;
  const validVersion = item=>item && words(item.lyrics,18000) && words(item.notes,2000);
  let draftRead=0;
  get('readDraft').onchange = async event => {
    const file=event.target.files[0];
    event.target.value='';
    const read=++draftRead;
    if(!file) return;
    try {
      if(file.size>5000000) throw new Error();
      const text=await file.text();
      if(read!==draftRead)return;
      const data=JSON.parse(text);
      if(data?.type!=='StudioSongDraft-v1'||!choice(tier,data.tier)||!choice(occasion,data.occasion)||
        !Array.isArray(data.answers)||data.answers.length!==questions.length||
        !data.answers.every(a=>typeof a==='string')||!validVersion(data)||
        !Array.isArray(data.revisions)||data.revisions.length>20||!data.revisions.every(validVersion)) throw new Error();
      if((questions.some(q=>q.value)||lyrics.value||notes.value||revisions.length) &&
        !confirm('Replace your current answers, lyrics and history? Save your current draft first if needed.')) return;
      apply(data);
      feedback.textContent='Draft opened. Check the restored answers and review the lyrics again.';
    } catch {
      if(read!==draftRead)return;
      feedback.textContent='Choose a Studio song draft JSON file up to 5 MB. Your current answers have been kept.';
    }
  };
  get('clear').addEventListener('click',()=>{draftRead++;if(questions.every(f=>!f.value))invalidate()});
  get('clearSongProject').onclick=()=>{
    if(!confirm('Remove all answers, lyrics and versions from this tab? Your downloaded files will stay on your device.')) return;
    draftRead++;
    apply({tier:tier.options[0].value,occasion:occasion.options[0].value,answers:questions.map(()=>''),lyrics:'',notes:'',revisions:[]});
    feedback.textContent='Project cleared from this tab.';
    get('saveDraft').focus();
  };
  refresh();
})();
