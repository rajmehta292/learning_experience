(function(){
  const atlas=window.ATLAS;
  if(!atlas)return;
  const domains=atlas.domains||[];
  const topics=domains.flatMap(d=>d.topics.map(t=>({...t,domain:d})));
  const coursesByPath=new Map((atlas.courses||[]).map(course=>[course.path,course]));
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uniqueReady=[...new Set(topics.filter(t=>t.status==='ready').map(t=>t.coursePath))];
  document.getElementById('atlas-stats').innerHTML=`<div class="atlas-stat"><strong>${domains.length}</strong><span>learning domains</span></div><div class="atlas-stat"><strong>${topics.length}+</strong><span>topic folders</span></div><div class="atlas-stat"><strong>${uniqueReady.length}</strong><span>full interactive paths</span></div><div class="atlas-stat"><strong>${(atlas.paths||[]).length}</strong><span>goal-based routes</span></div>`;
  const progress=path=>{const course=coursesByPath.get(path);if(!course)return null;try{const saved=JSON.parse(localStorage.getItem('learning-hub:'+course.id)||'{}');const s=window.LearningProgress.normalize(saved);const total=course.lessonCount,done=Math.min(s.completed.length,total);return {done,total,pct:total?Math.min(100,Math.round(done/total*100)):0}}catch(_){return null}};
  const entry=t=>t.coursePath||`topics/${t.domain.slug}/${t.slug}/index.html`;
  const capture=a=>a.addEventListener('click',()=>{try{localStorage.setItem('learning-atlas:last-entry',a.getAttribute('href'))}catch(_){}});
  const paths=document.getElementById('pathways');
  paths.innerHTML=(atlas.paths||[]).map((p,i)=>`<article class="pathway-card"><span class="pathway-icon">${['⌘','◉','✳','∑','▤'][i%5]}</span><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p><div class="pathway-steps">${p.steps.map((href,idx)=>{const label=topics.find(t=>entry(t)===href)?.title||href.split('/').filter(Boolean).slice(-2,-1)[0]?.replaceAll('-',' ')||'Next step';return `<a class="path-step" href="${esc(href)}" aria-label="Step ${idx+1}: ${esc(label)}">${String(idx+1).padStart(2,'0')} · ${esc(label)}</a>`}).join('')}</div><a class="path-launch" href="${esc(p.steps[0])}">START THIS ROUTE →</a></article>`).join('');
  paths.querySelectorAll('a').forEach(capture);
  const method=[
    ['01 · BREADTH','GeeksforGeeks','Topic-wise tutorials and progressive problem practice give learners many entry points. We make the dependencies and cross-topic routes visible.'],
    ['02 · MASTERY','Khan Academy','Short lessons, practice, and feedback support pacing and skill growth. We reuse the loop while leaving the map open for exploration.'],
    ['03 · DIAGNOSTICS','IXL','Diagnostic signals can point learners toward next skills. This local atlas has course progress and topic maps, but no adaptive placement engine yet.'],
    ['04 · EXAM PLAN','Kaplan','Exam-aligned practice and study plans help focus preparation. The GATE route is a curriculum map; current exam details must come from the official portal.'],
    ['05 · TRANSFER','This learning atlas','Connect a mental model to a project, a real-world case, alternatives, limitations, and reflective practice.'],
    ['06 · WHAT IS MISSING','Honest boundaries','No teacher dashboard, licensed question bank, automated grading, cross-device learner account, credential, or full lesson coverage across every mapped subject.'],
    ['07 · YOUR CONTROL','Open, local paths','No sign-in or paid course gates in this local app. Progress stays in this browser profile and can be cleared by the browser.'],
    ['08 · NEXT ITERATION','Build progressively','The studio prompt and schema let future chats turn each mapped brief into a fully sourced interactive course without changing the atlas.']
  ];
  document.getElementById('method-grid').innerHTML=method.map(([n,t,p])=>`<article class="method-card"><span>${n}</span><h3>${t}</h3><p>${p}</p></article>`).join('');
  let filter='all';const input=document.getElementById('catalog-search'),grid=document.getElementById('catalog-grid'),count=document.getElementById('result-count');
  function renderCatalog(){const query=input.value.trim().toLowerCase();let visible=0;grid.innerHTML=domains.map(d=>{const matches=d.topics.filter(t=>{const matchText=(t.title+' '+(t.description||'')+' '+d.title+' '+d.description).toLowerCase().includes(query);const matchStatus=filter==='all'||t.status===filter;return matchText&&matchStatus});visible+=matches.length;if(!matches.length)return '';return `<details class="domain-card" ${query?'open':''}><summary><span class="domain-icon">${esc(d.icon||'·')}</span><span class="domain-heading"><strong>${esc(d.title)}</strong><small>${esc(d.description)}</small></span><span class="domain-count">${matches.length}/${d.topics.length} ▾</span></summary><div class="domain-topics">${matches.map(t=>{const href=entry({...t,domain:d}),p=t.coursePath?progress(t.coursePath):null;return `<a class="topic-card" href="${esc(href)}" data-entry=""><span class="topic-title">${esc(t.title)}</span><span class="topic-meta"><span class="topic-status ${t.status==='ready'?'ready':'mapped'}">${t.status==='ready'?'● READY':'◌ MAPPED'}</span>${p?`<span class="topic-progress">${p.pct}%</span>`:''}</span></a>`}).join('')}</div></details>`}).join('');if(!visible)grid.innerHTML='<div class="atlas-empty">No topics match that search. Try a broader term or switch the filter.</div>';count.textContent=`${visible} topic${visible===1?'':'s'} shown`;grid.querySelectorAll('[data-entry]').forEach(capture)}
  function updateFilterButtons(){document.querySelectorAll('[data-filter]').forEach(b=>{const selected=b.dataset.filter===filter;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected))})}
  input.addEventListener('input',renderCatalog);document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.filter;updateFilterButtons();renderCatalog()}));
  document.getElementById('clear-catalog').addEventListener('click',()=>{input.value='';filter='all';updateFilterButtons();renderCatalog();input.focus()});
  updateFilterButtons();renderCatalog();
  try{const last=localStorage.getItem('learning-atlas:last-entry');if(last&&last!=='index.html'){const target=document.querySelector(`.topic-card[href="${CSS.escape(last)}"]`);if(target){target.classList.add('last-visited');target.scrollIntoView({block:'nearest'})}}}catch(_){ }
})();
