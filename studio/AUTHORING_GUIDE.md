# Learning Experience Authoring Guide

Use this guide whenever a future chat or contributor creates a technology learning app in Dockyard Learning. The companion `learning-studio.js` is this guide rendered as an interactive course. This file is the full reusable authoring reference.

## 1. Define the learner and promise

Write down the learner's current familiarity, the job they want to do, their operating environment, their likely constraints, and the capability they should leave with. Phrase outcomes with observable verbs: explain, build, configure, trace, diagnose, compare, or choose. State the scope and version/platform assumptions. “Everything” means a connected field map with named specialist branches, not a claim that one small app replaces official manuals.

## 2. Map the whole technology

Before writing lesson copy, map:

- The problem the technology solves and its core objects.
- Architecture, actors, APIs, data flows, and boundaries.
- A first useful workflow and the daily developer workflow.
- State, configuration, network, permissions, and resource behavior.
- Build, test, release, deployment, operations, and troubleshooting.
- Security and supply-chain concerns.
- Alternatives at equivalent layers, constraints, failure modes, and when not to use it.
- A complete capstone and maintained primary-source references.

Draw dependencies between concepts. Separate core lessons from advanced branches so the learner can do one useful thing early without losing the larger map.

## 3. Research accurately

For current technical behavior, browse official documentation, specifications, release notes, or primary research. Verify each claim against the source that defines it. Check version and platform relevance, and include direct URLs in course references. Distinguish stable mental models from version-sensitive commands, pricing, support, compatibility, and licensing. Label an inference as an inference. Paraphrase; do not paste long source passages. Add or update an “as of” note where facts may age quickly.

## 4. Author mission-sized lessons

Each lesson in `course.schema.json` should have a unique ID, plain-language title, short objective or subtitle, one big idea, clear prose, and a useful next action. Add a `mission` with two or three small steps and a `quiz` whose wrong choices reflect realistic misunderstandings; explain why the correct choice fits. Use commands only when appropriate, label the shell/environment, explain expected results and risks, and include a safe rollback for destructive actions. Offer a conceptual alternative if the reader cannot run the tools.

Use analogies carefully: name the real mechanism and where the analogy stops. Introduce unfamiliar terms before relying on them. Keep paragraphs focused; use diagrams, code, comparisons, and callouts only when they aid comprehension. Add a glossary entry for recurring vocabulary. Put boundaries, limitations, alternatives, security, and operations in the main route, not only in a final footnote.

## 5. Use the shared app contract

Reuse `../shared/course-engine.js` and `../shared/course.css`. Create one folder per course under `../courses/`, for example `../courses/terraform/`, with an `index.html` that loads a course data script and then the shared engine. From that nested course folder, load shared files with `../../shared/` paths and set `homeHref:'../../index.html'`. Use a distinct `course.id` and globally unique lesson IDs. The runtime currently renders trusted local lesson `body` markup, `quiz`, `mission`, `code`, `glossary`, and `references`. Keep those fields consistent with `course.schema.json` and copy `starter-course.js` as the starting point.

The shared app provides click-to-follow chapter and lesson navigation, previous/next navigation, Quick Find, glossary and reference views, code copy controls, quizzes with explanatory feedback, interactive mission checklists, local per-course progress, XP, mobile navigation, progress reset, and scenario labs. A lab should name its scenario, setup/tasks, verification signal, failure modes, rollback, coverage tags, and a no-run alternative. The app renders lab checklists locally; it does not execute commands or grade results. Extend the shared engine only for interaction patterns that multiple paths can reuse. Do not claim a static example executes a command or simulates a real environment if it does not.

## 6. Make it welcoming and accessible

Use descriptive controls, keyboard-operable buttons, visible focus, readable contrast, responsive layouts, semantic headings, and live announcements for interaction feedback. Respect reduced-motion preferences. Do not gate essential lessons behind points or quiz scores. Do not use streak pressure, hidden timers, or public ranking by default. Explain progress storage and how to reset it; localStorage can be cleared by the browser and does not synchronize across devices.

## 7. Create and connect a course

1. Copy `starter-course.js` into a new course folder and fill the course metadata.
2. Write the course map and mission sequence before polishing prose.
3. Add short, specific lessons with sourced explanations, practice, and feedback.
4. Add official links and glossary terms.
5. Create an entry page that loads the shared stylesheet and shared engine.
6. Add or update the topic in `ATLAS_CATALOG.json`, run `BUILD-ATLAS.ps1`, and add it to a goal pathway when it fits. Update the root `README.md` when the collection changes materially.
7. Open the new path as a learner and inspect its content, navigation, narrow layout, references, and safe defaults. Do not run automated tests unless the user asks for testing or verification.

## Review checklist

- The promised learner and outcomes are clear.
- The map covers concepts, architecture, use, operations, security, alternatives, limitations, and sources.
- Prerequisite ideas appear before dependent explanations.
- Commands are current, scoped, and safe to adapt.
- Every factual claim that may change has an authoritative source.
- The course has a useful first win, a coherent capstone, and a visible next path.
- App content follows the schema and IDs are unique.
- Progress, checklists, search, navigation, glossary, and references are understandable.
- Limitations of the technology and learning app are explicit.
