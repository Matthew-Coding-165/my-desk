# My Desk — Microsoft 365 for Dad (QuadReal)

A simple, big-text home page at **`/desk`** for a non-technical Microsoft 365 user
(President, QuadReal Property Group, Toronto). Works in any browser on **Windows or Mac**.

**On his taskbar/Dock:** Desk is an installable web app with its own icon ("My Desk",
blue D — `public/icons/desk-*.png`, manifest `public/desk.webmanifest`). On the page,
a big green button — *“Put My Desk on my taskbar/computer”* — triggers the browser's
one-tap install (Chrome/Edge). Windows: installed apps pin via Start → right-click →
“Pin to taskbar”. Mac: Chrome “Install page as app” (then Dock → Keep in Dock) or
Safari File → “Add to Dock”. Once installed it opens standalone, no browser bar.

## What he sees

- One big green **“Connect my Microsoft 365”** button (signs in on Microsoft's own page).
- Big tiles that open the real Microsoft 365 web apps — **Outlook, Calendar, Excel, Word,
  PowerPoint, OneDrive, Teams, To Do** — so nothing extra needs installing on his computer.
- After connecting: **today's meetings** (Toronto time), **newest email**, **recent files**
  and **to-do list**, read live from Microsoft Graph.
- Big **email search**, **New email / New meeting** buttons, **Refresh**, and a
  **text-size toggle (A / A+ / A++)** saved on the device.
- The app only **reads** (Mail.Read, Calendars.Read, Files.Read.All, Tasks.Read, User.Read).
  It never sends mail or edits files. Disconnect button at the bottom.

## One-time setup (family member, ~5 minutes — Dad never does this)

Microsoft 365 must be “turned on” for the app once, by an admin:

1. Go to <https://entra.microsoft.com>, sign in with a QuadReal admin account.
   **QuadReal IT note:** the delegated permissions below may need admin consent in the
   QuadReal tenant. If sign-ins are restricted to the organization, register the app in
   the QuadReal tenant and use its tenant ID.
2. **App registrations → New registration** — name `My Desk`; account type
   “Accounts in any organizational directory…” (or this organization only).
3. **Redirect URI:** platform **Web**, value `https://YOUR-APP-ADDRESS/api/desk/callback`
   (for local testing: `http://localhost:3000/api/desk/callback`).
4. **API permissions → Microsoft Graph → Delegated:** `User.Read`, `Mail.Read`,
   `Calendars.Read`, `Files.Read.All`, `Tasks.Read` (plus `offline_access`, included
   automatically). Grant admin consent if offered.
5. **Certificates & secrets → New client secret** (12 months). Copy the **Value** — shown once.
6. Give the app the credentials, either:
   - paste them into `/desk` → “One-time setup” (saved server-side only), **or**
   - set env vars `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_TENANT_ID`
     (tenant = directory ID, your QuadReal domain, `organizations`, or `common`).
7. Dad opens `/desk`, presses the green button, signs in with his QuadReal Microsoft 365
   account, and presses **Accept** once. Done — the connection refreshes itself.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000/desk
# or: npm run build && npm run start
```

Keep this deployment's address private: it is a single-person app. The connection tokens
live in the server's `data/store.json` (`settings.deskMicrosoft`) next to the credentials —
back up that file with the rest of the server data, and treat it as secret.

## Files

- `app/desk/page.tsx`, `app/desk/desk.css`, `components/DeskClient.tsx` — the page.
- `lib/desk.ts` — Graph data (mail, calendarview in America/Toronto, recent drive files, To Do) + token refresh.
- `app/api/desk/` — `GET /api/desk` data, `connect`/`callback` Microsoft sign-in (no other account needed), `disconnect`, `setup` (one-time credentials, only while unconfigured).
- Microsoft OAuth helpers live in `lib/provider-auth.ts` .
