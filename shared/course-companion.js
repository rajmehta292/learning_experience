(function(){
  'use strict';

  const profiles={
    'python-foundations':{
      focus:'Turn a small script into a tested, reusable tool.',
      environment:'Python 3, a text editor, a terminal, and a disposable project folder.',
      setup:'Check the interpreter version, create a virtual environment when dependencies are needed, and keep input fixtures separate from source.',
      offline:'Trace the input, transformation, output, and failure cases on paper.',
      ideas:['A command-line report summarizer','A file organizer with a dry-run mode','A small test-driven data validator'],
      projects:['Beginner: build a validated calculator with tests.','Intermediate: create a CLI that reads records and writes a safe report.','Capstone: package a repeatable utility with fixtures, tests, and a recovery guide.'],
      mentor:['What is the smallest input that proves the function works?','Which behavior belongs at the file or CLI boundary?','What should happen when the input is empty or malformed?']
    },
    'javascript-web':{
      focus:'Make browser behavior predictable, accessible, and resilient.',
      environment:'A modern browser, DevTools, a text editor, and a local static server when modules or fetch need one.',
      setup:'Keep pure logic separate from DOM code and test the empty, loading, success, and error states.',
      offline:'Write the UI state machine and expected DOM for each event.',
      ideas:['A keyboard-first command palette','A resilient search panel with cached results','A form that explains every validation failure'],
      projects:['Beginner: build a stateful counter with keyboard support.','Intermediate: build a searchable catalog with empty and error states.','Capstone: ship an accessible feature with async cancellation and fixtures.'],
      mentor:['What is the single source of truth for this UI?','Which response is stale if the user changes the query?','How will a keyboard or screen-reader user discover the feedback?']
    },
    'dsa-foundations':{
      focus:'Choose data structures from workload, invariants, and complexity.',
      environment:'Any language runtime, a small deterministic fixture, and a way to compare a reference implementation.',
      setup:'Write the invariant and complexity assumption before optimizing.',
      offline:'Trace every operation on a small table or graph.',
      ideas:['An operation-count visualizer','A route planner with unreachable-node reporting','A property-based data-structure checker'],
      projects:['Beginner: compare linear and hash lookup on fixtures.','Intermediate: implement a graph traversal with diagnostics.','Capstone: select and justify an index for a real workload.'],
      mentor:['What must remain true after this operation?','What input makes the current approach grow fastest?','Which simple implementation can serve as a correctness oracle?']
    },
    'web-foundations':{
      focus:'Trace the request path from browser intent to a reliable deployed page.',
      environment:'A browser with DevTools, a local static server, HTML/CSS/JS files, and an accessibility check workflow.',
      setup:'Keep semantic structure, styles, behavior, network, and deployment assumptions visible.',
      offline:'Draw the request/response path and the document outline.',
      ideas:['A network failure explainer','An accessible form pattern library','A static deployment preflight checker'],
      projects:['Beginner: build a semantic personal page.','Intermediate: build an accessible API-backed catalog.','Capstone: deploy a responsive site with a rollback checklist.'],
      mentor:['Which layer owns this failure?','Does the content still make sense without CSS or JavaScript?','What should a user see while the network is slow?']
    },
    'data-science-ml':{
      focus:'Move from measurable question to reproducible, honest decision support.',
      environment:'A reproducible Python/data environment, versioned input fixtures, and a report or notebook with explicit assumptions.',
      setup:'Record input provenance, schema, split strategy, metric, and random seed before modeling.',
      offline:'Build the data-quality table, feature lineage, and evaluation plan by hand.',
      ideas:['A data-quality dashboard','A baseline-versus-model report','A model risk and monitoring brief'],
      projects:['Beginner: clean and summarize a small dataset.','Intermediate: compare a baseline with one model honestly.','Capstone: deliver an audited analysis with monitoring and limits.'],
      mentor:['What decision will this result change?','Which features are available at decision time?','What would make you withdraw or narrow the claim?']
    },
    'linux-devops':{
      focus:'Operate systems through explicit state, evidence, and reversible changes.',
      environment:'A disposable Linux VM, WSL environment, or documented shell simulator; never use production for experiments.',
      setup:'Record identity, path, process, port, configuration, and rollback before changing anything.',
      offline:'Draw the process, network, or service state machine.',
      ideas:['A shell safety wrapper with dry-run','A service health runbook','A bounded incident evidence collector'],
      projects:['Beginner: write an idempotent file maintenance script.','Intermediate: operate a small service with logs and health checks.','Capstone: produce an incident and recovery runbook.'],
      mentor:['What evidence tells you which layer owns the failure?','What is the least-privilege change that could fix it?','How will you undo this change if the metric worsens?']
    },
    'sql-databases':{
      focus:'Make data state, query grain, concurrency, and recovery explicit.',
      environment:'A disposable SQLite/PostgreSQL database, seed data, and a way to inspect query plans.',
      setup:'Keep migrations and seed data separate from queries; parameterize all user values.',
      offline:'Draw the relationship model, result grain, and transaction timeline.',
      ideas:['A query-grain visualizer','A migration verification checklist','A safe report builder with parameterized filters'],
      projects:['Beginner: model and query a small catalog.','Intermediate: build a transaction-safe reservation flow.','Capstone: deliver schema, query pack, indexes, migration, and restore notes.'],
      mentor:['What is the grain of one output row?','Which invariant must survive a rollback?','What does the query plan say about the measured bottleneck?']
    },
    'docker-complete':{
      focus:'Trace source to image to process while keeping state, security, and recovery explicit.',
      environment:'Docker Desktop or Docker Engine in a disposable project; Compose is optional for multi-service labs.',
      setup:'Use non-production images, loopback ports, disposable volumes, and no real credentials.',
      offline:'Draw the image, runtime, network, volume, registry, and platform boundaries.',
      ideas:['A Dockerfile cache experiment','A Compose readiness diagnostic','An image and runtime security review'],
      projects:['Beginner: containerize a small static service.','Intermediate: run a web/database Compose stack with backup.','Capstone: write an operator runbook with release and recovery paths.'],
      mentor:['Which layer owns this failure: build, runtime, network, storage, or platform?','What data must survive recreation?','Which privilege or host exposure can you remove first?']
    },
    'git-field-guide':{
      focus:'Use history as a safe, inspectable collaboration and recovery system.',
      environment:'Git in a disposable local repository; use a remote only when its policy and credentials are understood.',
      setup:'Start from a clean tree, inspect before rewriting, and never practice recovery on irreplaceable work.',
      offline:'Draw refs, commits, working tree, index, and remote state.',
      ideas:['A commit-graph explorer','A merge-conflict practice repository','A release and rollback checklist generator'],
      projects:['Beginner: create a clean repository with deliberate commits.','Intermediate: run a feature through conflict and review.','Capstone: publish a tagged release with recovery and secret-response notes.'],
      mentor:['Which state are you comparing: working tree, index, commit, or remote?','Is this history private enough to rewrite?','What safety ref or backup exists before recovery?']
    }
  };

  let context={course:null,lesson:null,labs:[]};
  let activePanel='learn';
  let drawer=null;
  let overlay=null;
  let mounted=false;
  let state={hintLevel:0,note:''};
  let storageKey='';
  let openLabs=null;

  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const profile=()=>profiles[context.course?.id]||{
    focus:'Connect the current lesson to a small, testable change.',
    environment:'Use the course’s documented toolchain in a disposable workspace.',
    setup:'Record assumptions, inputs, expected output, and cleanup before you begin.',
    offline:'Write the state transitions and expected evidence without running the tool.',
    ideas:['A small diagnostic that explains one concept','A safe boundary-case experiment','A runbook for a common failure'],
    projects:['Beginner: reproduce the lesson’s smallest example.','Intermediate: add validation and failure handling.','Capstone: document operation, recovery, and limitations.'],
    mentor:['What is the smallest example that could disprove your assumption?','Which boundary or failure mode matters most here?','What evidence would convince another person?']
  };
  function loadState(){try{const raw=JSON.parse(localStorage.getItem(storageKey)||'{}');if(raw&&typeof raw==='object'){state={hintLevel:Number.isInteger(raw.hintLevel)?Math.min(4,Math.max(0,raw.hintLevel)):0,note:typeof raw.note==='string'?raw.note.slice(0,2000):''}}}catch(_){}}
  function saveState(){try{localStorage.setItem(storageKey,JSON.stringify(state))}catch(_){}}
  function currentLesson(){return context.lesson||{}}
  function contextBrief(){const l=currentLesson();return [context.course?.title,l.moduleTitle,l.title,l.takeaway].filter(Boolean).join(' — ')}
  function renderTabs(){return ['learn','hints','ideas','projects','labs','environment','mentor','ai','search'].map(panel=>'<button type="button" class="companion-tab '+(activePanel===panel?'active':'')+'" data-companion-panel="'+panel+'">'+({learn:'Learn',hints:'Hints',ideas:'Ideas',projects:'Projects',labs:'Labs',environment:'Environment',mentor:'Mentor','ai':'AI guide',search:'Search'}[panel])+'</button>').join('')}
  function card(title,body,meta){return '<article class="companion-card">'+(meta?'<div class="companion-card-meta">'+esc(meta)+'</div>':'')+'<h3>'+esc(title)+'</h3>'+body+'</article>'}
  function renderLearn(){const l=currentLesson(),p=profile();const background=[l.subtitle,l.takeaway].filter(Boolean).join(' ');return '<div class="companion-kicker">CONTEXT BOOST</div><h2>'+esc(l.title||'Choose a lesson')+'</h2>'+card('Why this matters','<p>'+esc(p.focus)+'</p><p>'+esc(background||'Start by naming the input, transformation, output, and boundary you are working with.')+'</p>','CURRENT LESSON')+card('Background to keep nearby','<ul><li>Chapter: '+esc(l.moduleTitle||'Course map')+'</li><li>Level: '+esc(context.course?.level||'Self-paced')+'</li><li>Next action: make one small change and record what you observe.</li></ul>','LEARN')+'<button type="button" class="companion-primary" data-companion-panel="hints">I am stuck → show hints</button>'}
  function renderHints(){const l=currentLesson(),m=l.mission||{};const hints=['Restate the task in one sentence, then write the expected input and output.','Connect the task to the lesson idea: '+(l.takeaway||'identify the mechanism before changing code.')+'.','Try the smallest mission step first: '+((m.steps||[])[0]||'make a tiny controlled example.')+'.','Test one boundary such as empty, invalid, repeated, slow, or unavailable input; compare expected with actual.'];const visible=state.hintLevel;return '<div class="companion-kicker">PROGRESSIVE HELP</div><h2>Unlock one clue at a time.</h2><p class="companion-intro">Hints are scaffolding. Stop when you can continue, or reveal the next clue when you need it.</p><div class="hint-list">'+hints.map((hint,i)=>'<div class="hint-row '+(i<visible?'revealed':'')+'"><span>'+String(i+1).padStart(2,'0')+'</span><p>'+(i<visible?esc(hint):'Clue locked — reveal the next level when ready.')+'</p></div>').join('')+'</div><div class="companion-actions">'+(visible<4?'<button type="button" class="companion-primary" data-reveal-hint>Reveal next hint</button>':'<span class="companion-status">Hint ladder complete. Re-read the task before asking for the answer.</span>')+'<button type="button" class="companion-secondary" data-reset-hints>Reset hints</button></div>'}
  function renderList(title,items,label){return '<div class="companion-kicker">'+esc(label)+'</div><h2>'+esc(title)+'</h2><div class="companion-stack">'+items.map((item,i)=>card(typeof item==='string'?'Option '+(i+1):item.title,typeof item==='string'?'<p>'+esc(item)+'</p>':'<p>'+esc(item.body)+'</p><p class="companion-small">'+esc(item.acceptance||'Make the scope and next proof explicit.')+'</p>',typeof item==='string'?'IDEA':'PROJECT')).join('')+'</div>'}
  function renderLabs(){const labs=context.labs||[];const l=currentLesson();return '<div class="companion-kicker">EXPERIMENTS</div><h2>Choose a lab-sized next step.</h2>'+card('Current lesson lab','<p>'+esc(l.title||'The current lesson')+' gets a practice panel below the lesson content.</p><button type="button" class="companion-primary" data-open-labs>Open the full lab matrix</button>','LABS')+'<div class="companion-stack">'+labs.slice(0,4).map(lab=>card(lab.title,'<p>'+esc(lab.scenario)+'</p><p class="companion-small">'+esc((lab.coverage||[]).join(' · '))+'</p>','SCENARIO LAB')).join('')+'</div>'}
  function renderEnvironment(){const p=profile();return '<div class="companion-kicker">READY CHECK</div><h2>Prepare a safe workspace.</h2>'+card('Tools and access','<p>'+esc(p.environment)+'</p>','ENVIRONMENT')+card('Setup','<p>'+esc(p.setup)+'</p><ul><li>Use disposable inputs and avoid real secrets.</li><li>Record the version and expected result.</li><li>Keep a cleanup or rollback step beside the command.</li></ul>','SAFE DEFAULTS')+card('No-tool path','<p>'+esc(p.offline)+'</p>','ALTERNATIVE') }
  function mentorResponse(question){const q=question.trim();if(!q)return 'Write what you expected, what happened, and the smallest input that reproduces it.';return 'Mentor prompt: '+profile().mentor[state.hintLevel%profile().mentor.length]+' Your note says: “'+q.slice(0,240)+'”. Compare the expected and actual states, then choose one reversible experiment.'}
  function renderMentor(){return '<div class="companion-kicker">SOCRATIC COACH</div><h2>Think out loud.</h2><p class="companion-intro">A mentor helps you form the next useful question before reaching for a fix.</p><div class="mentor-prompts">'+profile().mentor.map(prompt=>'<button type="button" class="mentor-prompt" data-mentor-prompt="'+esc(prompt)+'">'+esc(prompt)+'</button>').join('')+'</div><label class="companion-label" for="mentor-note">What are you stuck on?</label><textarea id="mentor-note" class="companion-textarea" maxlength="2000" placeholder="Expected result, actual result, and what you tried…">'+esc(state.note)+'</textarea><button type="button" class="companion-primary" data-coach>Coach me</button><div id="mentor-response" class="companion-response" aria-live="polite"></div>'}
  function renderAi(){const configured=window.LEARNING_AI_ADAPTER&&typeof window.LEARNING_AI_ADAPTER.ask==='function';return '<div class="companion-kicker">OPTIONAL ADAPTER</div><h2>AI guidance with boundaries.</h2><p class="companion-intro">'+(configured?'A host-provided adapter is available. Only your explicit question and visible lesson context will be sent.':'No AI provider is configured. The local mentor, hints, and context boost remain available.')+'</p><label class="companion-label" for="ai-question">Ask about this lesson</label><textarea id="ai-question" class="companion-textarea" maxlength="2000" placeholder="Explain the concept, help me debug my reasoning, or suggest a next experiment…"></textarea><button type="button" class="companion-primary" data-ask-ai '+(configured?'':'disabled')+'>Ask AI guide</button><div id="ai-response" class="companion-response" aria-live="polite">'+(configured?'':'Configure an adapter in the host application to enable model guidance.')+'</div>'}
  function renderSearch(){const l=currentLesson(),course=context.course||{},query=encodeURIComponent([course.shortTitle||course.title,l.title].filter(Boolean).join(' '));const refs=(course.references||[]).slice(0,8);return '<div class="companion-kicker">RESOURCE COMPASS</div><h2>Verify and go deeper.</h2>'+card('Context to copy','<p class="companion-context">'+esc(contextBrief())+'</p><button type="button" class="companion-secondary" data-copy-context>Copy context brief</button>','SEARCH')+'<div class="companion-links"><a class="companion-primary link-button" href="https://duckduckgo.com/?q='+query+'" target="_blank" rel="noreferrer">Search the web ↗</a>'+refs.map(ref=>'<a class="companion-resource" href="'+esc(ref.url)+'" target="_blank" rel="noreferrer"><strong>'+esc(ref.title)+'</strong><span>'+esc(ref.note||'Official reference')+'</span></a>').join('')+'</div>'}
  function renderPanel(){if(!drawer)return;const p=profile();let html;if(activePanel==='learn')html=renderLearn();else if(activePanel==='hints')html=renderHints();else if(activePanel==='ideas')html=renderList('Idea sparks',p.ideas,'BRAINSTORM');else if(activePanel==='projects')html=renderList('Project ladder',p.projects.map((body,i)=>({title:['Start small','Stretch the workflow','Make it a capstone'][i]||'Project',body,acceptance:'Define inputs, proof, failure behavior, and a next upgrade.'})),'BUILD');else if(activePanel==='labs')html=renderLabs();else if(activePanel==='environment')html=renderEnvironment();else if(activePanel==='mentor')html=renderMentor();else if(activePanel==='ai')html=renderAi();else html=renderSearch();drawer.querySelector('.companion-tabs').innerHTML=renderTabs();drawer.querySelector('.companion-content').innerHTML=html;bindPanel()}
  function bindPanel(){drawer.querySelectorAll('[data-companion-panel]').forEach(button=>button.addEventListener('click',()=>{activePanel=button.dataset.companionPanel;renderPanel()}));const reveal=drawer.querySelector('[data-reveal-hint]');if(reveal)reveal.addEventListener('click',()=>{state.hintLevel=Math.min(4,state.hintLevel+1);saveState();renderPanel()});const reset=drawer.querySelector('[data-reset-hints]');if(reset)reset.addEventListener('click',()=>{state.hintLevel=0;saveState();renderPanel()});const open=drawer.querySelector('[data-open-labs]');if(open)open.addEventListener('click',()=>{close();if(openLabs)openLabs()});const note=drawer.querySelector('#mentor-note');if(note)note.addEventListener('input',()=>{state.note=note.value.slice(0,2000);saveState()});drawer.querySelectorAll('[data-mentor-prompt]').forEach(button=>button.addEventListener('click',()=>{const field=drawer.querySelector('#mentor-note');if(field){field.value=button.dataset.mentorPrompt;field.focus();state.note=field.value;saveState()}}));const coach=drawer.querySelector('[data-coach]');if(coach)coach.addEventListener('click',()=>{const response=drawer.querySelector('#mentor-response');if(response)response.textContent=mentorResponse(drawer.querySelector('#mentor-note')?.value||'')});const ask=drawer.querySelector('[data-ask-ai]');if(ask)ask.addEventListener('click',async()=>{const response=drawer.querySelector('#ai-response');const question=drawer.querySelector('#ai-question')?.value.trim();if(!response||!question)return;response.textContent='Thinking…';try{const result=await window.LEARNING_AI_ADAPTER.ask({question,context:{courseId:context.course?.id,courseTitle:context.course?.title,lesson:currentLesson().title,takeaway:currentLesson().takeaway}});response.textContent=String(result||'The adapter returned no guidance.')}catch(error){response.textContent='The AI adapter failed safely: '+String(error?.message||'try again later')}});const copy=drawer.querySelector('[data-copy-context]');if(copy)copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(contextBrief());copy.textContent='Copied context'}catch(_){copy.textContent='Select the context text'}})}
  function close(){if(!overlay)return;overlay.classList.remove('open');document.body.classList.remove('companion-open');const trigger=document.querySelector('[data-companion-open]');if(trigger)trigger.focus()}
  function open(){if(!overlay)return;overlay.classList.add('open');document.body.classList.add('companion-open');renderPanel();drawer.querySelector('.companion-close').focus()}
  function mount(options){if(mounted)return;mounted=true;openLabs=options?.onOpenLabs||null;context.course=options?.course||null;context.labs=options?.labs||[];storageKey='learning-hub:companion:'+(context.course?.id||'course');loadState();const tools=document.querySelector('.side-tools');if(tools){const button=document.createElement('button');button.type='button';button.className='side-tool companion-open';button.dataset.companionOpen='true';button.textContent='✦ Companion';button.addEventListener('click',open);tools.appendChild(button)}overlay=document.createElement('div');overlay.className='companion-overlay';overlay.innerHTML='<div class="companion-scrim" data-companion-close></div><aside class="companion-drawer" aria-label="Learning companion" role="dialog" aria-modal="true"><div class="companion-head"><div><div class="companion-kicker">LEARNING COMPANION</div><strong>Helpful context, one step at a time.</strong></div><button type="button" class="companion-close" aria-label="Close companion">×</button></div><div class="companion-tabs" role="tablist"></div><div class="companion-content"></div></aside>';document.body.appendChild(overlay);drawer=overlay.querySelector('.companion-drawer');overlay.querySelector('[data-companion-close]').addEventListener('click',close);overlay.querySelector('.companion-close').addEventListener('click',close);document.addEventListener('keydown',event=>{if(event.key==='Escape'&&overlay.classList.contains('open')){event.preventDefault();close()}});renderPanel()}
  function update(next){context=Object.assign({},context,next||{});if(context.course?.id&&storageKey!==('learning-hub:companion:'+context.course.id)){storageKey='learning-hub:companion:'+context.course.id;loadState()}if(overlay&&overlay.classList.contains('open'))renderPanel()}
  window.LearningCompanion=Object.freeze({mount,update});
})();
