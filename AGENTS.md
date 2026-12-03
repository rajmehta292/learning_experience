# Project guidance for future chats

When teaching a new technology or subject in this workspace, read EDUCATIONAL_EXPERIENCE_GUIDE.md and studio/AUTHORING_GUIDE.md. This project root is the learning atlas and course collection.

Create each new learning experience in its own folder. For subject courses, prefer courses/<slug>/; use studio/ for the authoring application. Reuse shared/course-engine.js, shared/course.css, and studio/course.schema.json. Give each course and lesson unique IDs. Add ready course links and topic mappings to ATLAS_CATALOG.json, then run BUILD-ATLAS.ps1 to regenerate topic briefs and atlas data.

Map the full subject before authoring: prerequisites, mental model, components and architecture, end-to-end workflows, use cases, operations, security, alternatives, tradeoffs, limitations, failure modes, and a capstone. Cite primary and official sources for claims that may change. Mark assumptions and distinguish sourced facts from design inference. A mapped topic brief is not a complete interactive course.

Design short, accessible missions with a clear objective, practical task or paper alternative, explanatory checkpoint, glossary, and next step. Use safe defaults, explain command consequences, and do not present a static example as a live simulator. Progress stays in local browser storage; do not imply cross-device sync, adaptive diagnostics, automated grading, or credentialing unless those features are actually implemented. Do not add or run automated tests unless the user asks for testing or verification.
