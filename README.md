# Learning Experience Atlas

This project is the atlas and course collection. Open index.html in a browser or run OPEN-LEARNING-HUB.ps1 in PowerShell. It is local-first: no package installation, account, backend, or build step is required. Mission progress stays in the current browser profile.

## Start learning

- [Learning atlas](index.html) — search topics, choose a goal-based route, and see which paths have full courses.
- [Docker](docker/index.html) — end-to-end architecture, practical workflows, operations, security, alternatives, constraints, and a capstone.
- [Git](git/index.html) — snapshots, branches, collaboration, recovery, and practical workflows.
- [Learning Experience Studio](studio/index.html) — reusable authoring experience, schema, prompt, and guidance for future projects.

Eight more interactive paths cover Python, JavaScript, DSA, Web, Data Science and ML, Linux and DevOps, SQL and Databases, and Math Foundations. The atlas maps 216 topic folders across 15 domains and includes seven goal-based routes. A mapped topic has a brief and learning sequence; it is not represented as a finished interactive course.

## Create the next course

Read AGENTS.md, EDUCATIONAL_EXPERIENCE_GUIDE.md, and studio/AUTHORING_GUIDE.md. Reuse shared/course-engine.js and shared/course.css, add the course to ATLAS_CATALOG.json, then run BUILD-ATLAS.ps1 to refresh generated atlas data and topic briefs. Run BUILD-ATLAS.ps1 -Check to verify every generated output without writing files.

## Project map

- index.html — interactive atlas and learning portal
- ATLAS_CATALOG.json — topic inventory and goal-based paths
- topics/ — one course brief and page per mapped topic
- docker/ and git/ — full technology courses
- studio/ — reusable authoring experience, schema, starter, and guide
- courses/ — eight additional starter paths
- shared/ — course engine and visual styles
- research/ — learning-platform comparison and design notes

The courses are educational guides, not Docker, shell, database, or cloud sandboxes. Adapt examples to an environment you control and follow current official guidance for versions, permissions, security, licensing, and deployment.
