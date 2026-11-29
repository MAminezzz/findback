# FindBack — Campus Lost & Found

> **Lost something? Find your way back to it.**
> Built for the **Google #BuildHybridAI Hackathon** (`firebasehybridaihackathon.devpost.com`).
> Live URL: [https://maminezzz.github.io/findback/](https://maminezzz.github.io/findback/)

FindBack is a privacy-first lost-and-found web platform for university students. Students can report lost or found items, protect sensitive photos **on-device** before publishing, search with natural language or classic filters, discover AI-ranked match candidates, verify true ownership through finder questions, and coordinate safe campus handoffs in real-time chat.

---

## Problem & Value

Campus lost-and-found groups are usually scattered across noisy chat threads where:
- Photos accidentally expose student IDs, faces, bank cards, or phone numbers.
- Anyone can claim an item without proving ownership.
- Scammers ask for reward deposits or SMS verification codes.

FindBack solves this with **hybrid AI privacy boundaries**: sensitive checks run **strictly on-device** via Chrome's built-in Gemini Nano (`firebase/ai`), public search/matching leverages cloud fallback when needed, and every AI output displays an honest provenance badge from `response.inferenceSource`.

---

## Features

- **Google Sign-In & Sign-Out** via Firebase Authentication.
- **Create, Edit, List & Delete Posts** (`lost` or `found`, title, category, color, description, approximate campus area, date, status, optional blurred thumbnail).
- **In-Memory Photo Privacy Pipeline**:
  1. Selected photo stays in browser memory only.
  2. Local sensitive-data check (`ONLY_ON_DEVICE`) flags faces, IDs, or bank cards and blocks ID/bank-card photos from publishing.
  3. Interactive manual blur canvas lets the user blur sensitive areas.
  4. Mandatory manual confirmation before exporting a flattened, EXIF-free compressed JPEG thumbnail (`<= 220 KB`).
- **AI-Assisted Editable Descriptions** (`PREFER_ON_DEVICE`) generated only from the user-approved blurred thumbnail.
- **Natural-Language Search & Classic Filters** (`type`, `category`, `color`, `campusArea`, `date`, `status`), with explicit user opt-in (`ONLY_IN_CLOUD`) for Arabic or Darija queries.
- **AI Match Ranking**: pre-filters up to 20 active opposite-type candidates in Firestore, then ranks using **public fields only** (`PREFER_IN_CLOUD`) into `strong`, `possible`, and `weak` tiers with reasons and differences.
- **Ownership Verification Claims (Found Items Only)**: finders set public questions and private `itemSecrets` (owner-only). Claimants submit answers; finders accept or reject.
- **Real-Time 1:1 Chat** (`onSnapshot`), opened only after a claim is accepted, with an **on-device scam shield** (`ONLY_ON_DEVICE`), **Block**, **Report**, and **Mark Returned** (closes chat).
- **Honest AI Provenance Badge**: displays **Processed on your device** or **Processed in the cloud** directly from `response.inferenceSource`.

---

## Architecture

```mermaid
flowchart TD
    U[Student Browser - React + TypeScript + Vite] --> Auth[Firebase Auth - Google]
    U --> AppCheck[Firebase App Check - ReCaptchaEnterpriseProvider]
    U --> Img[In-Memory Canvas Blur & EXIF-Free JPEG Export]
    U --> AI[Firebase AI Logic SDK - firebase/ai]
    AI -->|ONLY_ON_DEVICE / PREFER_ON_DEVICE| Nano[Chrome Gemini Nano Prompt API]
    AI -->|PREFER_IN_CLOUD / ONLY_IN_CLOUD / Fallback| Cloud[Gemini Developer API - gemini-3.5-flash-lite]
    U --> FS[Cloud Firestore + Strict Security Rules]
    FS --> Items[items - Public fields & questions]
    FS --> Secrets[itemSecrets - Owner-only proof notes]
    FS --> Claims[claims - Found items only]
    FS --> Chats[chats & messages - Participants only]
    FS --> Reports[reports - Create-only]
```

---

## Hybrid AI Policy & Exact File Paths

| Task | `InferenceMode` | On-Device Unavailable Behavior | Source File |
| --- | --- | --- | --- |
| Sensitive-data check on photo | `ONLY_ON_DEVICE` | Never sent to cloud; user inspects & blurs manually | `src/lib/aiTasks.ts`, `src/components/PhotoBlurEditor.tsx` |
| Suggest ownership questions | `ONLY_ON_DEVICE` | Never sent to cloud; offers static campus question templates | `src/lib/aiTasks.ts`, `src/pages/PostItemPage.tsx` |
| Chat scam warning (money, SMS codes, bank data) | `ONLY_ON_DEVICE` | Never sent to cloud; shows static safety tips | `src/lib/aiTasks.ts`, `src/pages/ChatsPage.tsx` |
| Description of user-approved blurred photo | `PREFER_ON_DEVICE` | Falls back to cloud Gemini (`gemini-3.5-flash-lite`) | `src/lib/aiTasks.ts`, `src/pages/PostItemPage.tsx` |
| Search text in locally supported language (`en`) | `PREFER_ON_DEVICE` | Falls back to cloud Gemini | `src/lib/aiTasks.ts`, `src/pages/BrowsePage.tsx` |
| Match ranking (max 20 public active candidates) | `PREFER_IN_CLOUD` | Falls back to on-device if configured | `src/lib/aiTasks.ts`, `src/pages/MatchesPage.tsx` |
| Arabic or Darija search query | `ONLY_IN_CLOUD` | Blocked until user checks explicit consent box | `src/lib/aiTasks.ts`, `src/pages/BrowsePage.tsx` |
| AI Diagnostics (Text & Image probe) | `ONLY_ON_DEVICE` / `PREFER_ON_DEVICE` | Calls `initializeDeviceModel()` on click and inspects `inferenceSource` | `src/lib/ai.ts`, `src/pages/DiagnosticsPage.tsx` |

Badge rendering: `src/components/InferenceBadge.tsx` reads `response.inferenceSource` (`InferenceSource.ON_DEVICE` / `InferenceSource.IN_CLOUD`).
Firebase & App Check initialization: `src/lib/firebase.ts`.

---

## Screenshots

| Desktop Landing (`1280px`) | Mobile Landing (`360px`) |
| --- | --- |
| ![Landing desktop](docs/screenshots/01-landing-1280.png) | ![Landing mobile](docs/screenshots/02-landing-mobile-360.png) |

| Browse & Search (`1280px`) | Browse Tablet (`768px`) |
| --- | --- |
| ![Browse desktop](docs/screenshots/03-browse-1280.png) | ![Browse tablet](docs/screenshots/03-browse-tablet-768.png) |

| Developer AI Diagnostics (`1280px`) | Privacy & Safety (`1280px`) |
| --- | --- |
| ![AI Diagnostics](docs/screenshots/05-diagnostics-1280.png) | ![Privacy and Safety](docs/screenshots/06-privacy-1280.png) |

> **Developer & Judge AI Diagnostics URL:** Hidden from the main student navigation bar to keep the interface clean, the live diagnostics workbench is directly accessible at [`https://maminezzz.github.io/findback/#/diagnostics`](https://maminezzz.github.io/findback/#/diagnostics) (or `http://localhost:5173/findback/#/diagnostics` locally).

---

## Local Setup

### Prerequisites
- Node.js `22.12+` (tested with `v22.15.0`)
- Java `21+` (for running the Firestore Emulator Suite locally)
- Google Chrome Desktop `139+` (for on-device Gemini Nano Prompt API)

### Steps
1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/MAminezzz/findback.git
   cd findback
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your Firebase web config values:
   ```bash
   cp .env.example .env.local
   ```
   > **Security note on Firebase web config:** `VITE_FIREBASE_*` values are public client identifiers bundled into the GitHub Pages static build. Always restrict your Firebase Web API key by HTTP referrer (`https://maminezzz.github.io/*` and `http://localhost:*`) in Google Cloud Console and enforce **Firebase App Check** + **Firestore Security Rules**. **Never** put a Gemini API key or service account key in client code or GitHub variables.
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:5173/findback/#/diagnostics` in Chrome to verify on-device model availability and call `initializeDeviceModel()`.

---

## Testing

- **Lint**: `npm run lint` (`eslint .`)
- **Type check**: `npm run typecheck` (`tsc --noEmit`)
- **Unit tests**: `npm test` (`vitest run` — tests in `src/lib/*.test.ts`)
- **Firestore Security Rules tests (Emulator Suite)**:
  ```bash
  npm run test:rules
  ```
  Runs `tests/firestore.rules.test.ts` against the local Cloud Firestore Emulator, verifying default deny, owner-only `itemSecrets`, found-only claims, non-forged `finderUid`, third-user denial, blocked/closed chat write prevention, returned-status immutability, and create-only `reports`.
- **Production build**: `npm run build`

---

## Privacy, Security & Limitations

- All public posts, claims, and chat messages are stored in **Cloud Firestore**.
- **Chat is not end-to-end encrypted**; access is enforced server-side by Firestore Security Rules restricting reads/writes to the two chat participants (`finderUid` and `claimantUid`).
- Public documents never store user email addresses or phone numbers.
- On mobile devices or browsers without Chrome Gemini Nano, cloud features work via Firebase AI Logic + App Check, while `ONLY_ON_DEVICE` tasks safely fall back to manual controls and static safety guidance rather than sending sensitive data to cloud AI.
- See `PROGRESS.md` for live Firebase Console configuration and on-device testing verification status.

---

## Hackathon Disclosure

- **Built during submission period**: Created from scratch between November 28 and November 30, 2026 for `#BuildHybridAI`.
- **Pre-existing code**: None; only standard open-source npm packages (`react`, `firebase`, `lucide-react`, `@fontsource/plus-jakarta-sans`, `vite`, `vitest`, `eslint`, `typescript`).
- **License**: [Apache-2.0](LICENSE).
