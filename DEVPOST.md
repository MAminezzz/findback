# FindBack — Devpost & Hackathon Submission Pack

---

## 1. Devpost Description (English)

### Inspiration
On university campuses, lost items are usually posted in messy group chats where photos accidentally leak student IDs, faces, or bank cards, and anyone can falsely claim an item. We wanted to build a calm, trustworthy campus lost-and-found platform where privacy-sensitive checks stay **on your own device** while smart matching uses **hybrid AI** responsibly.

### What it does
**FindBack** ("Lost something? Find your way back to it.") lets students:
1. **Post lost or found items safely**: Photos stay in browser memory for an `ONLY_ON_DEVICE` Gemini Nano check that flags faces, personal info, and blocks ID documents or bank cards. Users manually blur sensitive areas on a canvas and export an EXIF-stripped JPEG thumbnail.
2. **Generate editable details & ownership questions**: `PREFER_ON_DEVICE` drafts an editable title, category, color, and description from the blurred thumbnail. For found items, `ONLY_ON_DEVICE` suggests ownership questions while keeping proof details private in owner-only `itemSecrets`.
3. **Search & match**: Students filter by type, category, color, campus area, and date, or use natural-language search (`PREFER_ON_DEVICE`, with explicit `ONLY_IN_CLOUD` opt-in for Arabic/Darija). Match ranking pre-filters up to 20 active opposite-type candidates in Firestore and ranks them (`PREFER_IN_CLOUD`) using public fields only.
4. **Verify & chat safely**: Claimants answer public verification questions. Once the finder accepts, a real-time 1:1 Firestore chat opens with an `ONLY_ON_DEVICE` scam warning shield, block/report controls, and one-click "Mark Returned".

### How we built it
- **Frontend**: React 19, TypeScript, Vite (`base: '/findback/'`, `HashRouter`), local `@fontsource/plus-jakarta-sans`, `lucide-react`, automatic light/dark mode, and a mobile bottom tab bar.
- **Firebase**: Google Auth, Cloud Firestore with strict Security Rules tested in the Emulator Suite, Firebase App Check (`ReCaptchaEnterpriseProvider`), and **Firebase AI Logic (`firebase/ai`, `GoogleAIBackend`)** with explicit `InferenceMode` routing and `response.inferenceSource` provenance badges.
- **CI/CD**: GitHub Actions lints, typechecks, runs unit tests, builds, and deploys to GitHub Pages.

### Challenges we ran into
- Ensuring `ONLY_ON_DEVICE` tasks never leak sensitive photos, ownership secrets, or chat messages to cloud AI when Gemini Nano is unavailable—we built strict manual/static fallbacks instead of cloud fallback.
- Discovering that `@firebase/ai`'s `ChromeAdapterImpl` accepts `image/jpeg` and `image/png` (not `image/webp`) and uses discriminated `InlineDataPart` (`type: 'inlineData'`), which we verified directly against the installed SDK declarations.
- Designing zero-overflow mobile layouts down to `360px` width and verifying all routes with headless Chrome CDP.

### Accomplishments that we're proud of
- Strict end-to-end Firestore Security Rules verified against third-user attack scenarios in the Firebase Emulator Suite (`6/6` tests passing).
- Honest provenance badges (`Processed on your device` / `Processed in the cloud`) driven exclusively by `response.inferenceSource`.
- An in-memory photo privacy pipeline that never uploads raw originals or EXIF metadata.

### What's next
- Campus `.edu` domain verification filter and push notifications for high-confidence matches.

---

## 2. Under-3-Minute Demo Video Script

- **0:00 – 0:20 | Problem & Intro**
  - Show Landing Page (`https://maminezzz.github.io/findback/`).
  - Narration: *"Every semester, students lose keys, earbuds, and backpacks. Posting photos in public chats risks leaking student IDs and invites fake claims. FindBack solves this using Firebase AI Logic hybrid inference."*
- **0:20 – 0:45 | AI Diagnostics (Proving On-Device Gemini Nano)**
  - Open **AI Diagnostics** (`#/diagnostics`).
  - Show `Text session` and `Multimodal session` availability, click **Initialize On-Device Model**, run a text and image test, and point to the **"Processed on your device"** badge (`response.inferenceSource`).
- **0:45 – 1:30 | In-Memory Photo Pipeline & Posting a Found Item**
  - Open **Post Item** (`#/post`), select a photo.
  - Run **Check Sensitive Data (On-Device Only)**, demonstrate dragging on the blur canvas, check manual review, click **Confirm & Flatten Blurred Photo**.
  - Click **AI Fill Editable Details**, show the `inferenceSource` badge, edit the title/description, click **Suggest Questions (On-Device Only)**, add a private `itemSecrets` note, and publish.
- **1:30 – 2:10 | Natural-Language Search & Hybrid Match Ranking**
  - Open **Browse** (`#/browse`), run an English natural-language query (`AI Search`) and show the `Processed on your device` / `Processed in the cloud` badge.
  - Open **Matches** (`#/matches`), click **Find Matches** to rank up to 20 public opposite-type candidates into `strong` / `possible` / `weak` tiers with reasons and differences.
- **2:10 – 2:50 | Verified Claims, Real-Time Chat & Scam Shield**
  - Sign in with a second student account, open the found item, answer the public verification questions, and submit a claim.
  - Switch back to the finder account on **Claims** (`#/claims`), compare answers against private `itemSecrets`, and click **Accept & Open Chat**.
  - Send messages in **Chats** (`#/chats`), click **Scan for Scam Signals** (`ONLY_ON_DEVICE`), and show **Block**, **Report**, and **Mark Returned**.
- **2:50 – 3:00 | Wrap-Up**
  - Show **Privacy & Safety** (`#/privacy`) and GitHub repo (`Apache-2.0`).

---

## 3. Judge Testing Instructions (No Secrets)

1. Open [https://maminezzz.github.io/findback/](https://maminezzz.github.io/findback/) in **Google Chrome Desktop 139+** (with built-in Gemini Nano enabled for on-device tests) or any mobile/desktop browser (to test cloud fallback and manual alternatives).
2. Visit the hidden **Developer Tools / AI Diagnostics** route directly at [`https://maminezzz.github.io/findback/#/diagnostics`](https://maminezzz.github.io/findback/#/diagnostics) to check on-device availability, trigger `initializeDeviceModel()`, and test text and image inference.
3. Click **Sign in with Google** in the top bar (two separate Google accounts are needed to test posting -> claiming -> 1:1 chat end-to-end).
4. On Account A, go to **Post item** (`#/post`), select **Found**, upload a test image, run **Check photo for sensitive info**, blur a region if needed, confirm the blurred photo, optionally use **Suggest title & description** / **Suggest proof questions**, add private proof notes, and publish.
5. On Account B, go to **Browse** (`#/browse`) or open **Find matches** on your posted item (`#/my-posts` -> item -> `#/matches?itemId=...`), open the found item, answer the verification questions to submit a claim, and verify Account B cannot see Account A's private proof notes (`itemSecrets`).
6. On Account A, open **Claims** (`#/claims`), accept the claim, open **Chats** (`#/chats`), exchange real-time messages, run **Check messages for scams**, and test **Mark Returned** (or **Block Chat** / **Report Chat**).
7. To verify security rules locally without touching production:
   ```bash
   git clone https://github.com/MAminezzz/findback.git
   cd findback
   npm install
   npm run test:rules
   ```
   *(Requires JDK 21+ and `firebase-tools`.)*
