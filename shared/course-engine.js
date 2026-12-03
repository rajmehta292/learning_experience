(function(){
  'use strict';
  const course=window.COURSE;
  const app=document.getElementById('course-app');
  if(!course||!app){return}
  const homeHref=course.homeHref||'../index.html';
  const allLessons=course.modules.flatMap((m,mi)=>m.lessons.map((l,li)=>({...l,module:m,moduleIndex:mi,lessonIndex:li})))
  const courseLabs=Array.isArray(course.labs)?course.labs:[];
  const total=allLessons.length;
  const key='learning-hub:'+course.id;
  const lastLessonKey='learning-hub:last-lesson:'+course.id;
  const validLessonIds=new Set(allLessons.map(l=>l.id));
  const validCheckIds=new Set([
    ...allLessons.flatMap(l=>(l.mission?.steps||[]).map((_,i)=>l.id+':'+i)),
    ...courseLabs.flatMap(l=>(l.steps||[]).map((_,i)=>'lab:'+l.id+':'+i))
  ]);
  let savedState=null,canWriteState=true;
  try{savedState=JSON.parse(localStorage.getItem(key)||'{}');canWriteState=window.LearningProgress.isSupported(savedState)}catch(_){ }
  let state=window.LearningProgress.normalize(savedState,validLessonIds,validCheckIds);
  let savedLessonId=null;
  try{savedLessonId=localStorage.getItem(lastLessonKey)}catch(_){ }
  const initialLessonId=window.LearningProgress.selectInitialLesson(location.hash.slice(1),savedLessonId,validLessonIds,allLessons[0]?.id||null);
  let current=allLessons.find(x=>x.id===initialLessonId)||allLessons[0];
  let toastTimer,activeUtilityView=null,lessonButtons=new Map(),activeLessonButton=null;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safe=(s)=>String(s||'').replace(/[^\w\-]/g,'');
  function persist(){return window.LearningProgress.saveProgress(key,state,canWriteState)}
  function persistenceMessage(status,successMessage){return window.LearningProgress.saveMessage(status,successMessage)}
  function exportProgress(){if(!canWriteState){showToast('This progress was saved by a newer version and cannot be exported here.');return}try{const contents=window.LearningProgressTransfer.createExport(course.id,state);const url=URL.createObjectURL(new Blob([contents],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='learning-experience-'+safe(course.id)+'-progress.json';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);showToast('Progress backup downloaded')}catch(_){showToast('Could not create the progress download.')}}
  async function importProgressFile(file){
    if(!file)return;
    if(file.size>window.LearningProgressTransfer.MAX_IMPORT_BYTES){showToast('Progress files must be under 1 MB.');return}
    try{
      const imported=window.LearningProgressTransfer.parseImport(await file.text(),course.id,validLessonIds,validCheckIds);
      if(!canWriteState){showToast('Reset this newer saved format before importing.');return}
      const previousCount=state.completed.length;
      state=window.LearningProgressTransfer.merge(state,imported.progress,validLessonIds,validCheckIds);
      const saveStatus=persist();
      buildNav();renderLesson(current);updateProgress();
      showToast(persistenceMessage(saveStatus,'Progress merged · '+Math.max(0,state.completed.length-previousCount)+' new missions'))
    }catch(error){showToast(error?.message||'Could not read this progress file.')}
  }
  function pct(){return total?Math.round(state.completed.length/total*100):0}
  function showToast(msg){const el=document.querySelector('.toast');if(!el)return;el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1900)}
  function render(){
    app.innerHTML=`<div class="app-shell"><header class="app-top"><div class="app-top-left"><a class="brand" href="${esc(homeHref)}" aria-label="Dockyard Learning home"><span class="brand-mark">D</span><span>DOCKYARD <b>LEARNING</b></span></a><span class="top-divider"></span><span class="course-name">${esc(course.shortTitle||course.title)}</span></div><div class="app-top-right"><button type="button" class="mobile-menu" id="mobile-menu" aria-label="Toggle course map" aria-controls="sidebar" aria-expanded="false">☰</button><div class="top-progress"><span id="top-progress-label">${pct()}% COMPLETE</span><span class="top-progress-track"><span class="top-progress-fill" id="top-progress-fill" style="width:${pct()}%"></span></span></div><span class="xp-chip" id="xp-chip">✦ ${state.completed.length*30} XP</span><a class="back-link" href="${esc(homeHref)}">← ALL PATHS</a></div></header><div class="app-layout"><aside class="sidebar" id="sidebar"><div class="side-head"><div class="course-kicker">${esc(course.kicker||'LEARNING PATH')}</div><div class="side-title">${esc(course.shortTitle||course.title)}</div><div class="side-meta">${course.modules.length} CHAPTERS · ${total} MISSIONS</div></div><nav class="side-nav" id="side-nav" aria-label="Course lessons"></nav><div class="side-tools"><button type="button" class="side-tool" data-view="glossary">✳ Glossary</button><button type="button" class="side-tool" data-view="references">↗ Field notes</button><button type="button" class="side-tool" data-progress-action="export">↓ Export progress</button><button type="button" class="side-tool" data-progress-action="import">↑ Import progress</button></div><p class="progress-portability-note">Export saves a JSON backup. Import merges it into this course on this device.</p><input id="progress-import-file" type="file" accept="application/json,.json" hidden aria-label="Choose a course progress backup"></aside><main class="lesson-main" id="lesson-main"></main><aside class="right-rail"><div class="rail-card rail-center"><div class="rail-label">YOUR EXPLORER LOG</div><div class="progress-ring" id="progress-ring" style="--pct:${pct()}"><strong id="progress-label">${pct()}%</strong></div><p><span id="done-label">${state.completed.length}</span> of ${total} missions cleared</p><div class="rail-stat-row"><span>EXPERIENCE</span><strong id="rail-xp">${state.completed.length*30} XP</strong></div></div><div class="rail-card"><div class="rail-label">QUICK FIND</div><div class="search-wrap"><input class="search-input" id="search-input" type="search" placeholder="Search lessons…" aria-label="Search lessons" aria-controls="search-results" aria-expanded="false"><div class="search-results" id="search-results" role="group" aria-label="Lesson search results"></div><div class="sr-only" id="search-announcement" role="status" aria-live="polite" aria-atomic="true"></div></div></div><div class="rail-card"><div class="rail-label">A FRIENDLY REMINDER</div><p class="rail-tip">${esc(course.tip||'Learn the idea, then try a small example. You can revisit any mission at any time.')}</p></div><div class="rail-card"><div class="rail-label">ABOUT THIS PATH</div><p class="rail-tip">${esc(course.level||'Beginner to confident practitioner')}<br>${esc(course.estimate||'Self-paced')}</p><button class="restart-btn" id="reset-progress">Reset this course</button></div></aside></div></div><div class="toast" role="status" aria-live="polite"></div>`;
    const toolList=document.querySelector('.side-tools');
    if(toolList&&courseLabs.length){
      const labsButton=document.createElement('button');
      labsButton.type='button';labsButton.className='side-tool';labsButton.dataset.view='labs';
      labsButton.textContent='⚙ Labs';toolList.insertBefore(labsButton,toolList.children[1]||null);
    }
    buildNav();renderLesson(current);bindGlobal();
    document.querySelectorAll('[data-view="labs"]').forEach(button=>button.addEventListener('click',event=>{event.stopImmediatePropagation();openLabs()},true));
    if(window.LearningCompanion)window.LearningCompanion.mount({course,labs:courseLabs,onOpenLabs:openLabs});
    updateProgress();
  }
  function buildNav(){
    const nav=document.getElementById('side-nav');
    nav.innerHTML=course.modules.map((m,mi)=>{
      const title=esc(m.title),first=esc(m.lessons[0]?.id||'');
      const lessons=m.lessons.map(l=>{
        const done=state.completed.includes(l.id),active=l.id===current.id;
        return '<button type="button" class="lesson-link '+(done?'done ':'')+(active?'active':'')+'" data-lesson="'+esc(l.id)+'" aria-current="'+(active?'step':'false')+'"><span class="lesson-dot">'+(done?'✓':'')+'</span><span>'+esc(l.title)+'</span></button>';
      }).join('');
      return '<section class="module-nav"><button type="button" class="module-heading" data-first-lesson="'+first+'" aria-label="Open first mission in '+title+'"><span class="module-num">'+String(mi+1).padStart(2,'0')+'</span>'+title+'</button>'+lessons+'</section>';
    }).join('');
    lessonButtons=new Map([...nav.querySelectorAll('[data-lesson]')].map(button=>[button.dataset.lesson,button]));
    activeLessonButton=lessonButtons.get(current.id)||null;
    lessonButtons.forEach(b=>b.addEventListener('click',()=>go(b.dataset.lesson)));
    nav.querySelectorAll('[data-first-lesson]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.firstLesson)));
  }
  function renderLesson(item){current=item;activeUtilityView=null;const main=document.getElementById('lesson-main');if(!main)return;const index=allLessons.findIndex(x=>x.id===item.id);const prev=allLessons[index-1],next=allLessons[index+1],done=state.completed.includes(item.id);main.innerHTML=`<div class="crumb">${esc(course.shortTitle||course.title)}<span>/</span>CHAPTER ${String(item.moduleIndex+1).padStart(2,'0')}<span>/</span>${esc(item.module.title)}</div><div class="kicker">MISSION ${String(index+1).padStart(2,'0')} OF ${String(total).padStart(2,'0')}</div><h1 class="lesson-title">${esc(item.title)}</h1><p class="lesson-subtitle">${esc(item.subtitle||item.objective||'')}</p><div class="lesson-meta-row"><span>${esc(item.duration||'5 MIN')}</span><span class="meta-sep"></span><span>${done?'CLEARED':'READY TO EXPLORE'}</span><span class="meta-sep"></span><span>+30 XP</span></div>${item.takeaway?`<div class="concept-banner"><span class="concept-icon">✳</span><div><strong>THE BIG IDEA</strong><p>${esc(item.takeaway)}</p></div></div>`:''}<div class="lesson-body">${item.body||''}</div>${item.code?`<div class="code-wrap"><div class="code-top"><span>${esc(item.codeLabel||'COMMAND DECK')}</span><button class="copy-btn" data-copy>▢ COPY</button></div><pre><code>${esc(item.code)}</code></pre></div>`:''}${item.mission?missionMarkup(item):''}${item.quiz?quizMarkup(item):''}<div class="lesson-actions"><button class="btn btn-complete ${done?'is-done':''}" id="complete-btn">${done?'✓ MISSION CLEARED':'✓ MARK MISSION CLEARED'}</button><div class="nav-right">${prev?`<button class="btn" id="prev-btn">← BACK</button>`:''}${next?`<button class="btn btn-primary" id="next-btn">NEXT MISSION →</button>`:`<button class="btn btn-primary" id="finish-btn">VIEW FIELD NOTES ↗</button>`}</div></div>`;
    document.getElementById('complete-btn').addEventListener('click',()=>toggleDone(item.id));
    if(prev)document.getElementById('prev-btn').addEventListener('click',()=>go(prev.id));
    if(next)document.getElementById('next-btn').addEventListener('click',()=>{if(!state.completed.includes(item.id))toggleDone(item.id,true);go(next.id)});
    const finish=document.getElementById('finish-btn');if(finish)finish.addEventListener('click',()=>showView('references'));
    const copy=main.querySelector('[data-copy]');if(copy)copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(item.code);copy.textContent='✓ COPIED';showToast('Copied to clipboard')}catch(_){copy.textContent='Select the text to copy';setTimeout(()=>copy.textContent='▢ COPY',1500)}});
    main.querySelectorAll('.mission-check input').forEach(input=>input.addEventListener('change',()=>{const id=input.dataset.check;state.checks[id]=input.checked;const saveStatus=persist();input.closest('label').classList.toggle('checked',input.checked);if(saveStatus!=='saved')showToast(persistenceMessage(saveStatus))}));
    if(item.mission)main.querySelectorAll('.mission-check input').forEach(input=>{input.checked=!!state.checks[input.dataset.check];if(input.checked)input.closest('label').classList.add('checked')});
    if(item.quiz)main.querySelectorAll('.quiz-choice').forEach(btn=>btn.addEventListener('click',()=>{const q=item.quiz;const chosen=Number(btn.dataset.choice);main.querySelectorAll('.quiz-choice').forEach(b=>{b.disabled=true;if(Number(b.dataset.choice)===q.answer)b.classList.add('correct')});if(chosen!==q.answer)btn.classList.add('incorrect');document.getElementById('quiz-feedback').textContent=(chosen===q.answer?'Nice read. ':'Good try. ')+q.explanation}));
    document.getElementById('sidebar').classList.remove('open');document.getElementById('mobile-menu').setAttribute('aria-expanded','false');
    if(courseLabs.length)main.insertAdjacentHTML('beforeend',lessonLabMarkup(item));
    if(window.LearningCompanion)window.LearningCompanion.update({course,lesson:{id:item.id,title:item.title,subtitle:item.subtitle,takeaway:item.takeaway,moduleTitle:item.module?.title,codeLabel:item.codeLabel,mission:item.mission},labs:courseLabs});
    window.scrollTo({top:0,behavior:'smooth'});
  }
  function missionMarkup(item){const m=item.mission;return `<section class="mission-box"><div class="mission-top"><span>◉</span> YOUR FIELD MISSION</div><h3>${esc(m.title||'Put it into practice')}</h3><p>${esc(m.text||'Use these steps to connect the idea to your own workflow.')}</p><ul class="mission-steps">${(m.steps||[]).map((s,i)=>{const id=`${item.id}:${i}`;return `<li><label class="mission-check"><input type="checkbox" data-check="${esc(id)}"><span>${esc(s)}</span></label></li>`}).join('')}</ul></section>`}
  function quizMarkup(item){const q=item.quiz;return `<section class="quiz-box"><div class="quiz-label">CHECKPOINT · QUICK READ</div><h3>${esc(q.question)}</h3><div class="quiz-choices">${q.choices.map((c,i)=>`<button class="quiz-choice" data-choice="${i}">${esc(c)}</button>`).join('')}</div><div class="quiz-feedback" id="quiz-feedback" aria-live="polite"></div></section>`}
  function go(id){const found=allLessons.find(x=>x.id===id);if(!found)return;current=found;if(activeLessonButton){activeLessonButton.classList.remove('active');activeLessonButton.setAttribute('aria-current','false')}activeLessonButton=lessonButtons.get(found.id)||null;if(activeLessonButton){activeLessonButton.classList.add('active');activeLessonButton.setAttribute('aria-current','step')}try{localStorage.setItem(lastLessonKey,found.id)}catch(_){}history.replaceState(null,'','#'+encodeURIComponent(id));renderLesson(found);updateProgress();const heading=document.querySelector('.lesson-title');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}}
  function toggleDone(id,quiet){
    const had=state.completed.includes(id);
    state.completed=had?state.completed.filter(x=>x!==id):[...state.completed,id];
    const saveStatus=persist();
    buildNav();renderLesson(current);updateProgress();
    if(!quiet||saveStatus!=='saved'){
      const successMessage=had?'Mission returned to your map':state.completed.length===total?'Course badge earned!':'Mission cleared · +30 XP';
      showToast(persistenceMessage(saveStatus,successMessage))
    }
  }
  function updateProgress(){const p=pct();const set=(id,value)=>{const e=document.getElementById(id);if(e)e.textContent=value};set('top-progress-label',p+'% COMPLETE');set('done-label',state.completed.length);set('rail-xp',state.completed.length*30+' XP');set('xp-chip','✦ '+state.completed.length*30+' XP');set('progress-label',p+'%');const fill=document.getElementById('top-progress-fill');if(fill)fill.style.width=p+'%';const ring=document.getElementById('progress-ring');if(ring)ring.style.setProperty('--pct',p);if(state.completed.length===total&&total)set('done-label','All')}
  function showView(view){const main=document.getElementById('lesson-main');if(!main)return;activeUtilityView=view;document.querySelectorAll('.side-tool').forEach(b=>b.classList.toggle('active',b.dataset.view===view));if(view==='glossary'){const terms=course.glossary||[];main.innerHTML=`<div class="utility-view"><div class="kicker">FIELD NOTES · VOCABULARY</div><h1>Words worth knowing.</h1><p class="intro">Short definitions for the concepts you’ll meet across this path. Click a term in Quick Find to jump back to a lesson where it appears.</p><div class="glossary-list">${terms.map(t=>`<div class="glossary-item"><strong>${esc(t.term)}</strong><p>${esc(t.definition)}</p></div>`).join('')}</div></div>`}else{const refs=course.references||[];const allDone=state.completed.length===total;main.innerHTML=`<div class="utility-view"><div class="kicker">FIELD NOTES · NEXT STEPS</div><h1>${allDone?'Path complete. Nice work.':'Keep exploring.'}</h1>${allDone?`<div class="course-complete"><div class="badge">${esc(course.badge||'🏅')}</div><h2>${esc(course.badgeTitle||'Field guide earned')}</h2><p>You cleared all ${total} missions and earned ${total*30} experience points. Your progress stays on this device.</p></div>`:''}<p class="intro">${esc(course.nextSteps||'Use the official references below to go deeper. Documentation changes; check the current release notes when a version-specific detail matters.')}</p><div class="reference-list">${refs.map(r=>`<a class="reference-item" href="${esc(r.url)}" target="_blank" rel="noreferrer"><strong>${esc(r.title)}</strong><span>${esc(r.note||'Official documentation')}</span><small>${esc(r.url)}</small></a>`).join('')}</div><button class="btn" style="margin-top:20px" id="return-course">← BACK TO YOUR LAST MISSION</button></div>`;const back=document.getElementById('return-course');if(back)back.addEventListener('click',()=>{buildNav();renderLesson(current)})}window.scrollTo({top:0,behavior:'smooth'})}
  function updateLessonSearch(input,results,announcement){
    const query=input.value.trim();
    if(!query){results.classList.remove('show');results.innerHTML='';input.setAttribute('aria-expanded','false');announcement.textContent='';return}
    const matches=window.LearningCourseSearch.searchLessons(allLessons,query,8);
    results.innerHTML=matches.items.length?matches.items.map(lesson=>'<button type="button" class="search-result" data-result="'+esc(lesson.id)+'">'+esc(lesson.title)+'<small>'+esc(lesson.module.title)+'</small></button>').join(''):'<div class="search-result empty">No matching lessons. Try another keyword.</div>';
    results.classList.add('show');
    input.setAttribute('aria-expanded','true');
    announcement.textContent=matches.total?matches.total+' matching lesson'+(matches.total===1?'':'s')+(matches.total>matches.items.length?'. Showing the first '+matches.items.length+'.':'.'):'No matching lessons. Try another keyword.';
    results.querySelectorAll('[data-result]').forEach(button=>button.addEventListener('click',()=>{go(button.dataset.result);input.value='';updateLessonSearch(input,results,announcement)}));
  }
  function syncProgressFromStorage(event){
    if(!window.LearningProgress.isRelevantStorageEvent(event.key,key))return;
    try{
      if(event.newValue===null){state=window.LearningProgress.normalize(null,validLessonIds,validCheckIds);canWriteState=true}
      else{const updated=JSON.parse(event.newValue);canWriteState=window.LearningProgress.isSupported(updated);state=window.LearningProgress.normalize(updated,validLessonIds,validCheckIds)}
    }catch(_){state=window.LearningProgress.normalize(null,validLessonIds,validCheckIds);canWriteState=true}
    buildNav();
    if(activeUtilityView==='labs')openLabs();else if(activeUtilityView)showView(activeUtilityView);else renderLesson(current);
    updateProgress();
    showToast(!canWriteState?'Progress uses a newer course format. Reset to save here.':event.newValue===null?'Course progress cleared in another tab':'Course progress updated in another tab');
  }
  function bindGlobal(){document.querySelectorAll('.side-tool').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));const menuButton=document.getElementById('mobile-menu'),sidebar=document.getElementById('sidebar');menuButton.addEventListener('click',()=>{const expanded=sidebar.classList.toggle('open');menuButton.setAttribute('aria-expanded',String(expanded))});document.getElementById('reset-progress').addEventListener('click',()=>{if(confirm('Clear saved progress for this course on this device?')){canWriteState=true;state=window.LearningProgress.normalize({},validLessonIds,validCheckIds);const saveStatus=persist();buildNav();renderLesson(current);updateProgress();showToast(persistenceMessage(saveStatus,'Course progress reset'))}});document.querySelectorAll('[data-progress-action]').forEach(button=>button.addEventListener('click',()=>{if(button.dataset.progressAction==='export'){exportProgress();return}document.getElementById('progress-import-file').click()}));const upload=document.getElementById('progress-import-file');upload.addEventListener('change',()=>{const file=upload.files?.[0];importProgressFile(file).finally(()=>{upload.value=''})});const input=document.getElementById('search-input'),results=document.getElementById('search-results'),announcement=document.getElementById('search-announcement');input.addEventListener('input',()=>updateLessonSearch(input,results,announcement));input.addEventListener('keydown',event=>{if(event.key==='Escape'&&input.value){event.preventDefault();input.value='';updateLessonSearch(input,results,announcement)}});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sidebar.classList.contains('open')){sidebar.classList.remove('open');menuButton.setAttribute('aria-expanded','false');menuButton.focus();return}if(e.altKey&&e.key==='ArrowRight'){const i=allLessons.findIndex(x=>x.id===current.id);if(allLessons[i+1])go(allLessons[i+1].id)}if(e.altKey&&e.key==='ArrowLeft'){const i=allLessons.findIndex(x=>x.id===current.id);if(allLessons[i-1])go(allLessons[i-1].id)}})}
  function lessonLabMarkup(item){const m=item.mission||{title:'Practice the concept',text:item.subtitle||'Use the lesson idea in a small controlled example.',steps:['Create the smallest safe example.','Change one input or constraint.','Explain the result and one limitation.']};return `<section class="lab-box"><div class="lab-top"><span>⚙</span> PRACTICE LAB · ${esc(item.id)}</div><h3>${esc(m.title||'Practice lab')}</h3><p class="lab-scenario">${esc(m.text||'Turn the lesson into a small, repeatable experiment.')}</p><ol class="lab-steps">${(m.steps||[]).map((step,i)=>`<li><strong>STEP ${i+1}</strong><span>${esc(step)}</span></li>`).join('')}</ol><div class="lab-grid"><div><strong>VERIFY</strong><p>Record the expected result, the actual result, and what changed when you tested a boundary.</p></div><div><strong>EDGE CASE</strong><p>Try empty, invalid, repeated, slow, or unavailable input as appropriate to this lesson.</p></div><div><strong>ROLLBACK</strong><p>Keep the original fixture or file and undo only the disposable change if the experiment fails.</p></div></div></section>`}
  function labCardMarkup(lab){const checkIds=(lab.steps||[]).map((_,i)=>'lab:'+lab.id+':'+i);return `<article class="lab-card"><div class="lab-card-head"><div><div class="lab-label">LAB · ${esc((lab.coverage||[]).join(' · '))}</div><h2>${esc(lab.title)}</h2></div><span class="lab-id">${esc(lab.id)}</span></div><p class="lab-scenario">${esc(lab.scenario)}</p><ol class="lab-checklist">${(lab.steps||[]).map((step,i)=>`<li><label class="mission-check"><input type="checkbox" data-lab-check="${esc(checkIds[i])}"><span>${esc(step)}</span></label></li>`).join('')}</ol><div class="lab-grid"><div><strong>VERIFY</strong><p>${esc(lab.verify)}</p></div><div><strong>FAILURE MODES</strong><p>${esc((lab.failureModes||[]).join(' · '))}</p></div><div><strong>ROLLBACK</strong><p>${esc(lab.rollback)}</p></div><div><strong>NO-RUN ALTERNATIVE</strong><p>${esc(lab.offlineAlternative)}</p></div></div></article>`}
  function renderLabs(main){const labs=courseLabs;if(!labs.length){main.innerHTML='<div class="utility-view"><div class="kicker">PRACTICE LABS</div><h1>No labs published yet.</h1><p class="intro">This path has missions and checkpoints, but no separate scenario lab catalog.</p></div>';return}main.innerHTML=`<div class="utility-view labs-view"><div class="kicker">PRACTICE LABS · SCENARIO MATRIX</div><h1>Run the edge cases.</h1><p class="intro">Each lab is a bounded experiment. It names the setup, task, verification signal, likely failure modes, rollback, and a no-run alternative. These labs are local exercises; the app does not execute commands or grade the result.</p><div class="lab-summary"><strong>${labs.length} labs</strong><span>covering ${[...new Set(labs.flatMap(l=>l.coverage||[]))].length} scenario categories</span></div><div class="lab-list">${labs.map(labCardMarkup).join('')}</div></div>`;main.querySelectorAll('[data-lab-check]').forEach(input=>{input.checked=!!state.checks[input.dataset.labCheck];if(input.checked)input.closest('label').classList.add('checked');input.addEventListener('change',()=>{state.checks[input.dataset.labCheck]=input.checked;const saveStatus=persist();input.closest('label').classList.toggle('checked',input.checked);if(saveStatus!=='saved')showToast(persistenceMessage(saveStatus))})})}
  function openLabs(){activeUtilityView='labs';document.querySelectorAll('.side-tool').forEach(button=>button.classList.toggle('active',button.dataset.view==='labs'));renderLabs(document.getElementById('lesson-main'));window.scrollTo({top:0,behavior:'smooth'})}
  window.addEventListener('storage',syncProgressFromStorage);
  render();
})();
