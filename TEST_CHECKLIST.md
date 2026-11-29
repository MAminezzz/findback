# FindBack — Live Manual Test Checklist (3 Accounts)

Test URL: [https://maminezzz.github.io/findback/](https://maminezzz.github.io/findback/)

Use **three separate Google accounts**:
- **Account A (Finder)** — e.g. Chrome Profile 1
- **Account B (Owner / Claimant)** — e.g. Incognito window or second device
- **Account C (Outsider / Third User)** — e.g. another browser profile or phone

---

## 1. Public Browsing & Refresh Check (Signed Out)

1. Open [https://maminezzz.github.io/findback/](https://maminezzz.github.io/findback/).
2. Verify the landing page shows simple student wording (`"Lost something? Find your way back to it."`), `Browse items`, `Post an item`, and no technical jargon.
3. Click **Browse** (`#/browse`) and press **F5 / Refresh**. Confirm the page reloads cleanly without a 404 error.
4. Click **Post item**, **My posts**, **Claims**, and **Chats** while signed out. Confirm each shows the friendly **Sign in to continue** screen.
5. Open **Privacy** (`#/privacy`) and confirm it states clearly that posts, claims, and chats are stored in **Firestore** and **chat is not end-to-end encrypted**.

---

## 2. Account A (Finder) — Create the Two Fictional "Found" Posts

1. Sign in with **Account A** (`Sign in with Google`).
2. Go to **Post item** (`#/post`) and enter both fictional posts from [DEMO_DATA.md](DEMO_DATA.md) (Earbuds Case + Key Ring).
3. Test the photo check & blur editor on at least one photo (confirm an ordinary object works; optionally test that a card/ID mock image is blocked or flagged).
4. Try **Suggest questions** on Step 3:
   - If Chrome Gemini Nano is active, confirm the badge **`Processed on your device`** appears.
   - If unavailable on that device, confirm a friendly message appears and clicking **Use sample templates** fills questions safely.
5. Publish both posts and verify they appear under **My posts** (`#/my-posts`).

---

## 3. Account B (Claimant) — Search, Match & Submit a Claim

1. Sign in with **Account B** on another browser profile/device.
2. Go to **Browse** (`#/browse`):
   - Test a classic filter (`Found`, `Science Library`, `black`) -> confirm **Matte Black Wireless Earbuds Case** appears.
   - Test natural-language search (`I lost a black earbuds case near the library`) -> click **Smart search** -> verify honest badge (`Processed on your device` or `Processed in the cloud`).
   - Test Arabic/Darija query only after checking **Allow cloud help for Arabic or Darija searches**.
3. Open **Matte Black Wireless Earbuds Case** (`#/items/<id>`):
   - Confirm Account B **cannot** see Account A's private proof notes anywhere on the page or in the page source.
   - Answer the verification questions (`Green star sticker inside the lid`, `Braided blue strap`) and click **Submit claim**.
4. *(Optional matching test)* Post a `Lost` item on Account B (`Lost black earbuds`), open **Matches** from that post, and click **Find matches** to verify ranked match cards (`strong` / `possible` / `weak`) and honest badge.

---

## 4. Account A ↔ Account B — Accept Claim, Chat & Mark Returned

1. On **Account A**, open **Claims** (`#/claims`).
2. Compare Account B's answers against **Your private proof notes**, then click **Accept & Open Chat**.
3. On both **Account A** and **Account B**, open **Chats** (`#/chats`):
   - Exchange messages (`Hi! Let's meet at the Science Library front desk at 2pm.`) and verify real-time updates on the other screen.
   - Test **Check messages for scams** (if local AI is active, test a normal message and a suspicious one asking for a deposit/OTP; otherwise confirm the friendly fallback + static safety tips).
4. On **Account A**, click **Mark Returned** inside the chat:
   - Confirm the chat status changes to **CLOSED** and sending new messages is disabled.
   - Confirm the item status is now **returned** in **Browse**.
5. On the second found item (`Silver Key Ring`), you can optionally test **Reject** claim or **Safety Menu -> Block Chat / Report Chat**.

---

## 5. Account C (Outsider) — Unauthorized Access Must Be Denied

1. Sign in with **Account C** in a third session.
2. Verify **Account C cannot**:
   - Edit or delete Account A's posts (Account A's `My posts` items belong only to A; no Edit/Delete controls appear for C).
   - Accept or reject Account B's claim on Account A's post (`Claims` lists zero claims for C).
   - See or open Account A ↔ Account B's chat (`Chats` shows no conversation for C; opening `#/chats?chatId=<claimId>` shows no messages / denies read in console).
   - Submit a forged claim on a **Lost** item (the claim form only appears on **Found** items).
   - Re-open Account A's `returned` item back to `active`.

---

## 6. Developer / Judge Diagnostics Verification

1. Open [https://maminezzz.github.io/findback/#/diagnostics](https://maminezzz.github.io/findback/#/diagnostics) in Chrome Desktop `139+`.
2. Confirm the **`Developer tools`** notice appears and the route is hidden from the main menu.
3. Click **Initialize On-Device Model**, run **Run Text Test** (`ONLY_ON_DEVICE`), and run **Run Image Test** (`Generate Safe Sample Image` -> `Run Image Test`), confirming **`Processed on your device`**.
