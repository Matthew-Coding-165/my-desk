# My Desk — Microsoft 365, made simple

A big-button home page for a non-technical Microsoft 365 user (built for Dad —
President, QuadReal Property Group, Toronto). One green button connects his
Microsoft 365 account; after that the page shows today's meetings, newest email,
recent files and his to-do list, with huge tappable tiles for the real Microsoft
apps. Works on **Windows and Mac**, and installs onto the taskbar/Dock as its own
app ("My Desk") — no browser bar, one click to open.

## What he sees

- **“Connect my Microsoft 365”** — one sign-in on Microsoft's own page, once.
- Big tiles: **Outlook** (email), **Calendar**, **Excel** (spreadsheets), **Word**,
  **PowerPoint**, **OneDrive**, **Teams**, **To Do** — Microsoft's own web apps,
  so nothing extra needs installing.
- **Today's meetings** (Toronto time), **newest email** (unread marked), **recent
  files**, **to-do list** — read live from Microsoft Graph.
- Big **email search**, **New email / New meeting**, **Refresh**, and a saved
  **text-size toggle (A / A+ / A++)**.
- Read-only scopes (`Mail.Read`, `Calendars.Read`, `Files.Read.All`, `Tasks.Read`,
  `User.Read`): the app never sends mail or edits files. Disconnect anytime.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000/desk  (the root address redirects there)
npm run build && npm run start
```

Node.js 22+ required. Keep the deployment address private — this is a
single-person app; the connection lives in `data/store.json` on the server
(back it up with the server data; treat it as secret).

## One-time setup (family member — Dad never does this)

Full click-by-click guide: [`SETUP.md`](./SETUP.md). Short version:

1. In [Microsoft Entra](https://entra.microsoft.com) (QuadReal admin account;
   the tenant's IT may need to approve the permissions), create an app
   registration named **My Desk**.
2. Redirect URI (Web): `https://YOUR-APP-ADDRESS/api/desk/callback`
   (local: `http://localhost:3000/api/desk/callback`).
3. API permissions → Microsoft Graph → Delegated: `User.Read`, `Mail.Read`,
   `Calendars.Read`, `Files.Read.All`, `Tasks.Read`. Grant admin consent if offered.
4. Create a client secret and copy its **Value** (shown once).
5. Put the Application (client) ID + secret + tenant ID either in `/desk` →
   “One-time setup”, or in env vars (`MICROSOFT_CLIENT_ID`,
   `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_TENANT_ID` — see `.env.example`).
6. Dad opens the app, presses the green Connect button, signs in, presses Accept.

## Put it on his taskbar / Dock

The `/desk` page has a big green **“Put My Desk on my taskbar/computer”** button
(one-tap install in Chrome/Edge). Windows: afterwards, Start → right-click
“My Desk” → *Pin to taskbar*. Mac: Chrome “Install page as app” then Dock →
*Keep in Dock*, or Safari → File → *Add to Dock*.

## Project map

```text
app/
  page.tsx            /  → redirects to /desk
  desk/               the Desk page (page.tsx, desk.css)
  layout.tsx          metadata, icons, install-prompt capture, service worker
  api/desk/           GET data · connect/callback Microsoft sign-in ·
                      disconnect · setup (one-time credentials)
components/           DeskClient (the page), usePwaInstall, PwaRegister
lib/
  desk.ts             Graph data: mail, calendarview (America/Toronto),
                      recent OneDrive files, To Do; token refresh
  provider-auth.ts    Microsoft Entra OAuth (token exchange + refresh)
  store.ts, config.ts, http.ts, types.ts, install.ts
public/
  manifest.webmanifest, sw.js
  icons/desk-*.png    the skyline-D logo (192/512/maskable/Apple/favicon)
SETUP.md              one-time Microsoft Entra setup, step by step
```
