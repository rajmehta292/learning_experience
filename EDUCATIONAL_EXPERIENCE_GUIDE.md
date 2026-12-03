# Reusable Learning Experience Framework

This project root contains a local-first interactive atlas, technology courses, a reusable authoring studio, and a generator for future topic briefs. Open index.html to enter the atlas.

## What to reuse

- Atlas: index.html, ATLAS_CATALOG.json, and atlas-app.js provide subject search, status filters, goal pathways, and honest readiness labels.
- Runtime: shared/course-engine.js renders chapters, missions, navigation, search, quizzes, checklists, local progress, glossary, and references.
- Visual system: shared/course.css provides the responsive course UI; shared/atlas.css and shared/topic.css support the atlas and generated briefs.
- Contract and starter: studio/course.schema.json defines course data, and studio/starter-course.js demonstrates it.
- Authoring support: studio/index.html, studio/AUTHORING_GUIDE.md, and studio/FUTURE_CHAT_PROMPT.md transfer the process to future chats.
- Research: research/LEARNING_PLATFORM_DESIGN.md records reference patterns, design inferences, and product boundaries.

## Core experience rules

1. Start with the learner, prior knowledge, goal, available time, and environment.
2. Map the field and prerequisites before writing lessons. Include architecture, workflows, operations, security, alternatives, constraints, failure cases, and project transfer where relevant.
3. Give an early safe win and keep the full path visible. Let learners revisit lessons and follow cross-topic links.
4. Keep missions focused: objective, plain-language explanation, example, useful practice, feedback that explains why, and next step. For coding paths, add scenario labs that exercise normal, boundary, failure, recovery, security, operations, and no-tool cases. A lab is a guided checklist and evidence record; it is not a claim that the static app executes commands.
5. Use official documentation, specifications, and primary sources for changing behavior. State assumptions, product/version scope, and review date where useful.
6. Design for keyboard use, screen readers, readable contrast, responsive layouts, and reduced motion.
7. Explain tradeoffs, access requirements, security, costs or licensing where relevant, limitations, and when a tool is not a fit.
8. Store local progress by unique course ID and say where it lives. Do not claim adaptive placement, instructor reports, credentialing, or sync unless built.

## Add a course

Create courses/<slug>/index.html and a course content script. The shared CSS and engine are two levels up from that nested course folder. Set homeHref:'../../index.html' so course navigation returns to the atlas. Use a unique course ID because browser progress is stored with that key; keep mission IDs unique within the course. Add a ready topic entry in ATLAS_CATALOG.json, then run BUILD-ATLAS.ps1 to generate its topic page and refresh the atlas data. Review the generated course brief and link it into a goal pathway if useful.

Docker and Git are the main worked examples. The starter courses demonstrate the framework across programming, math, web, data, and operations. Course lesson body fields contain trusted local HTML; never pass untrusted external content into them.
