# Future-chat prompt: build a new technology path

Copy the prompt below into a future Codex chat. Replace the bracketed details.

---

Create a new interactive Dockyard Learning course about **[technology]** for **[learner and goal]** in this workspace.

Before authoring, read the workspace-root `AGENTS.md` and `EDUCATIONAL_EXPERIENCE_GUIDE.md`, plus `studio/AUTHORING_GUIDE.md`. Then inspect `studio/course.schema.json`, `studio/starter-course.js`, the shared runtime, and the atlas. Reuse `shared/course-engine.js` and `shared/course.css`; do not fork their core navigation, progress, search, or accessibility behavior unless a concrete need requires a reusable improvement.

Map the subject broadly before writing lessons: purpose and mental model; core objects and architecture; end-to-end flows; practical setup and daily use; data, configuration, networking, permissions, security, and troubleshooting; deployment and operations; alternatives at the same layers; constraints and “when not to use it”; a capstone; glossary; and direct primary-source references. State the course scope and version/platform assumptions. For claims that could change or be wrong from memory, browse official documentation/specifications/release notes and cite them in the app. Distinguish evidence from inference and do not present a static example as a live simulator.

Create `courses/[slug]/` with a unique course ID and unique lesson IDs. Set `homeHref:'../../index.html'` so course navigation returns to the atlas. Aim for a connected, comprehensive learning path with a useful early win and short mission-sized lessons. Each mission should have one clear learning objective, plain-language explanation, the correct level of technical depth, an actionable practice or paper alternative, a realistic checkpoint with explanatory feedback, and a next step. Include copyable commands/config where useful, with prerequisites and safe defaults. Make product/version-specific behavior clear. Add or update a topic in `ATLAS_CATALOG.json`, add it to a goal pathway where useful, run `BUILD-ATLAS.ps1`, and update the README. Keep progress local and use the shared app’s per-course storage. Ask no questions that can be answered by inspecting this project; make reasonable choices and clearly record assumptions.

Do not include credentials, insecure public bindings, destructive cleanup as a casual default, or broad privileges without context and a rollback. Be honest about licensing, isolation, compatibility, support, cost, and operational requirements. Keep the page easy to follow, keyboard-accessible, responsive, and respectful of reduced-motion settings. Do not add/run automated tests unless the user asks to test or verify the implementation.

Deliver a concise summary with the created course folder, launch link, module count, key assumptions, and any areas that need later specialist depth.

---

## Fill-in card

- Technology: 
- Learner and goal: 
- Intended platform/version: 
- Priority workflow: 
- Optional specialist branches: 
