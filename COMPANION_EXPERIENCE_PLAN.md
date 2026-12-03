# Learning Companion Experience Plan

## Product promise

Every lesson should have a useful next action when the learner is confident, curious, or stuck. The companion keeps the current course, lesson, lab, project, environment, and resource context together so help arrives at the point of need.

The first implementation is local-first and dependency-free. It provides contextual background, progressive hints, mentor prompts, project and idea seeds, lab/environment guidance, and official-resource search links. An AI adapter can be supplied by a future host without putting credentials in this repository.

## Information architecture

The course remains the primary surface. A persistent COMPANION action opens a right-side drawer with these modes:

| Mode | Learner question | First implementation |
|---|---|---|
| Learn | “What background am I missing?” | Lesson mental model, vocabulary, prerequisite bridge, and a short context boost. |
| Hints | “I am stuck; what should I try next?” | Progressive hint ladder from nudge to concept to worked direction to answer boundary. |
| Ideas | “What could I build or investigate?” | Course-aware idea seeds with scope and transfer questions. |
| Projects | “How do I turn this into a portfolio artifact?” | Small, medium, and capstone project briefs with acceptance criteria. |
| Labs | “What should I experiment with?” | Links to the course lab matrix and the current lesson practice lab. |
| Environment | “What do I need to run this?” | Tool, access, safe setup, offline fallback, and cleanup notes. |
| Mentor | “How should I think about this?” | Socratic prompts, stuck-state capture, next-question prompts, and review checklist. |
| AI guide | “Can a model help me reason about my work?” | Local deterministic fallback plus an optional host-injected adapter. |
| Search | “Where can I verify or go deeper?” | Official course references, targeted query links, and a copyable context brief. |

## Context contract

The runtime passes a bounded context object containing course identity and references, the current lesson summary and module, related lab identifiers and tags, and only the learner’s explicit local hint level and notes.

The companion must not send hidden progress, secrets, local files, or raw credentials to an external provider. The optional AI adapter receives only the visible context and the learner’s explicit question.

## Implementation architecture

1. shared/course-companion.js owns the catalog, local state, drawer UI, deterministic hint/mentor helpers, official-resource links, and the optional AI adapter boundary.
2. shared/course-engine.js supplies current lesson/course context and calls mount/update; it remains the owner of lesson navigation and progress.
3. shared/course.css owns the responsive drawer and cards.
4. Course entry pages load the companion before the engine.
5. Companion state is stored under a separate per-course key so course progress migration and export semantics remain unchanged.
6. No network request is made by default. Search links are user-initiated; AI is disabled unless a host supplies an adapter.

## Delivery sequence

### Design pass

- Keep the companion optional and dismissible.
- Put hints behind an explicit reveal action.
- Keep the answer boundary visible: the local app is guidance, not a live runtime or grader.
- Preserve keyboard focus, Escape close, reduced motion, and narrow-screen usability.

### Implementation pass

- Add the context adapter and catalog.
- Add the drawer and tabs.
- Connect lesson updates and lab links.
- Add project/environment/mentor/search content.
- Add the AI adapter interface with a deterministic fallback.

### Audit pass one

- Check that no companion action mutates course progress accidentally.
- Check that all external links are explicit, user-triggered, and marked as external.
- Check that the AI adapter cannot receive secrets implicitly.
- Check that all coding course pages load the companion before the engine.

### Refinement pass

- Reduce drawer density by grouping repeated actions.
- Make hint reveal progressive and reversible.
- Use course references before generic web search.
- Preserve the learner’s current lesson when the drawer closes.

### Audit pass two

- Verify lesson context refreshes after previous/next, Quick Find, and mobile navigation.
- Verify local notes and hint state are bounded and recoverable.
- Verify no provider is assumed and no API key is embedded.
- Verify the feature degrades to the existing course when the companion script is unavailable.

## Later infrastructure

- Browser JavaScript execution can be added through a sandboxed iframe with a worker timeout.
- Python and SQL can use a separately versioned WASM runtime.
- Docker, Git, and Linux labs require a controlled remote runner or user-owned local bridge; they must never execute arbitrary commands from a public page.
- A hosted mentor can implement the adapter contract behind authenticated, rate-limited endpoints.
- Search can later use a server-side retrieval adapter with source allowlists, citations, cache controls, and explicit query logs.
- Project artifacts can later add a downloadable workspace manifest without changing the local course contract.

## Success criteria

- A learner can open the companion from any course lesson and see context-specific help.
- Hints, background, ideas, projects, mentor prompts, labs, environment guidance, and search resources work without credentials.
- Local companion state survives reload and does not change lesson completion semantics.
- The optional AI adapter is clearly unavailable until configured.
- All existing course navigation and progress behavior remains intact.
