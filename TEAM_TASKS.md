# FindBack — Team Task Plan & Honest Attribution

> Note: This file tracks both the planned split of work and what was actually implemented under each GitHub account.
> All Git commits strictly reflect work done by the named author on their own account.

## Teammates
- **MAminezzz** (Owner)
  - Planned: repository setup, auth, posts, AI features, deployment.
  - Actually implemented so far (under `MAminezzz`):
    - Repository setup, Apache-2.0 license, CI & GitHub Pages workflow
    - Firebase project (`findback-campus-2026`), Google Auth integration, App Check wiring
    - Posts CRUD (`items` + `itemSecrets`), Firestore security rules, Emulator Suite rules tests
    - Hybrid AI features (`firebase/ai`: AI Diagnostics, in-memory photo blur & `ONLY_ON_DEVICE` privacy check, `PREFER_ON_DEVICE` description & search, `ONLY_ON_DEVICE` ownership questions & chat scam warning, `PREFER_IN_CLOUD` match ranking)
    - Baseline working MVP for Claims, Real-time Chat, Block/Report/Return, Design System, and Docs so the hackathon deadline is protected if teammate availability is tight.

- **MouadWork** (Collaborator — invited; review & follow-up tasks assigned via GitHub Issues)
  - Planned: claims, chat, security rule tests, UI review, documentation.
  - Assigned GitHub Issues & starter branches (`mouad/*`):
    - Claims flow review, edge-case hardening & tests (`mouad/claims-review`)
    - Real-time chat UX, scam warning & block/return testing (`mouad/chat-review`)
    - Firestore security rules audit & extra attack test cases (`mouad/rules-tests-review`)
    - UI, dark mode, keyboard accessibility & mobile width review (`mouad/ui-a11y-review`)
    - Documentation & Devpost submission review (`mouad/docs-review`)
  - Status: Pending Mouad's acceptance, real commits on his branches, and PR review. No fake commits or reviews have been created.
