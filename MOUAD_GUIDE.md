# Guide for Mouad (`MouadWork`)

Welcome to FindBack! Follow these exact steps on your computer using your own GitHub account (`MouadWork`).
Never use anyone else's Git name or email, and always work on your own branch and open a pull request.

---

## 1. Accept the GitHub Collaborator Invitation
1. Open GitHub and sign in as **MouadWork**.
2. Visit [https://github.com/MAminezzz/findback/invitations](https://github.com/MAminezzz/findback/invitations) (or check your GitHub notifications).
3. Click **Accept invitation**.

---

## 2. Install Git and Node.js 22
1. Install **Git**: [https://git-scm.com/downloads](https://git-scm.com/downloads)
2. Install **Node.js 22 LTS** (or >= 22.12): [https://nodejs.org](https://nodejs.org)
3. Check your versions and set **your own** Git identity:
   ```bash
   node -v
   git --version
   git config --global user.name "MouadWork"
   git config --global user.email "YOUR_GITHUB_NOREPLY_EMAIL"
   ```
   *(You can find your GitHub noreply email under GitHub Settings -> Emails.)*

---

## 3. Clone the Repository & Install Dependencies
```bash
git clone https://github.com/MAminezzz/findback.git
cd findback
npm install
```

---

## 4. Configure Local Environment Variables
1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   *(On Windows PowerShell: `Copy-Item .env.example .env.local`)*
2. Ask Amine for the **public Firebase web config** values for `findback-campus-2026` (never commit `.env.local`).
3. Run the app locally:
   ```bash
   npm run dev
   ```
   Open the printed `http://localhost:5173/findback/` URL in Google Chrome.

---

## 5. Pick an Assigned Issue & Branch
Starter branches are already pushed for your tasks:
- `mouad/claims-review` — Claims UX, edge-case validation & tests
- `mouad/chat-review` — Real-time chat UX, block/report/return edge cases
- `mouad/rules-tests-review` — Firestore rules review & additional Emulator attack tests
- `mouad/ui-a11y-review` — Keyboard navigation, contrast, mobile responsiveness review
- `mouad/docs-review` — `README.md`, setup steps, and Devpost review

Switch to one of those branches (or create a new feature branch from `main`):
```bash
git fetch origin
git checkout -b mouad/claims-review origin/mouad/claims-review
```

---

## 6. Test Before Every Commit
Run all checks before committing:
```bash
npm run lint
npm run typecheck
npm test
npm run build
```
If you have JDK 21 installed, you can also run the Firestore Emulator security tests:
```bash
npm run test:rules
```

---

## 7. Commit, Push & Open a Pull Request
```bash
git add -A
git commit -m "fix(claims): clarify rejection feedback and edge-case validation"
git push -u origin mouad/claims-review
```
Then open a Pull Request on GitHub targeting `main`, link the issue (`Closes #...`), wait for CI checks to pass, and ask Amine to review.
