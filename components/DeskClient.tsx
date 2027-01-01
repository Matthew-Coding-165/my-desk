"use client";

import { useCallback, useEffect, useState } from "react";
import type { DeskData, DeskEvent, DeskFile, DeskMail } from "@/lib/desk";
import { usePwaInstall } from "./usePwaInstall";

type TextSize = "normal" | "large" | "xlarge";
const SIZE_KEY = "desk_text_size_v1";
const SIZES: Record<TextSize, string> = { normal: "20px", large: "24px", xlarge: "28px" };

const APPS = [
  { name: "Outlook", desc: "Email", letter: "O", color: "#185abd", url: "https://outlook.office.com/mail/" },
  { name: "Calendar", desc: "Meetings & appointments", letter: "31", color: "#0f6cbd", url: "https://outlook.office.com/calendar/" },
  { name: "Excel", desc: "Spreadsheets & budgets", letter: "X", color: "#107c41", url: "https://www.microsoft365.com/launcher/excel" },
  { name: "Word", desc: "Letters & documents", letter: "W", color: "#185abd", url: "https://www.microsoft365.com/launcher/word" },
  { name: "PowerPoint", desc: "Presentations", letter: "P", color: "#d24726", url: "https://www.microsoft365.com/launcher/powerpoint" },
  { name: "OneDrive", desc: "My files", letter: "☁", color: "#0364b8", url: "https://www.microsoft365.com/launch/onedrive" },
  { name: "Teams", desc: "Calls & chat", letter: "T", color: "#6264a7", url: "https://teams.microsoft.com/v2/" },
  { name: "To Do", desc: "My to-do list", letter: "✓", color: "#2564cf", url: "https://to-do.office.com/tasks/" },
] as const;

function fmtTime(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso.length <= 10 ? `${iso}T09:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString("en-CA", { hour: "numeric", minute: "2-digit", timeZone: "America/Toronto" });
}
function fmtDay(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-CA", { weekday: "short", month: "short", day: "numeric", timeZone: "America/Toronto" });
}
function fmtWhen(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Toronto" });
  const day = d.toLocaleDateString("en-CA", { timeZone: "America/Toronto" });
  return `${day === today ? "Today" : fmtDay(iso)} · ${fmtTime(iso)}`;
}

const EMPTY: DeskData = {
  connected: false, configured: false, mail: [], unreadCount: 0,
  todayEvents: [], upcomingEvents: [], files: [], tasks: [], errors: {}, syncedAt: "",
};

export default function DeskClient() {
  const [data, setData] = useState<DeskData>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [size, setSize] = useState<TextSize>("normal");
  const [notice, setNotice] = useState<string | null>(null);
  const [setup, setSetup] = useState({ clientId: "", clientSecret: "", tenantId: "" });
  const [setupMsg, setSetupMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { canPrompt, standalone, device, promptInstall } = usePwaInstall();
  const [installMsg, setInstallMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/desk", { cache: "no-store" });
      if (res.ok) setData({ ...EMPTY, ...(await res.json()) });
    } catch {
      setNotice("Could not reach the app. Check your internet, then press Refresh.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    try {
      const saved = localStorage.getItem(SIZE_KEY) as TextSize | null;
      if (saved && saved in SIZES) setSize(saved);
    } catch { /* default size */ }
    const params = new URLSearchParams(window.location.search);
    if (params.get("connected")) setNotice("You're connected. Your email, meetings and files are below.");
    if (params.get("error") === "not_configured") setNotice("Microsoft 365 is not set up yet. Follow the setup steps below (a family member does this once).");
    if (params.get("error") === "denied") setNotice("Sign-in was cancelled. Press the green Connect button when you're ready.");
    if (params.get("error") === "failed") setNotice("Microsoft sign-in didn't finish. Please try the green Connect button again.");
  }, [load]);

  const chooseSize = (s: TextSize) => {
    setSize(s);
    try { localStorage.setItem(SIZE_KEY, s); } catch { /* ignore */ }
  };

  const disconnect = async () => {
    setBusy(true);
    try {
      await fetch("/api/desk/disconnect", { method: "POST" });
      setData(EMPTY);
      setNotice("Disconnected. Press Connect any time to sign in again.");
    } finally {
      setBusy(false);
    }
  };

  const saveSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setSetupMsg(null);
    try {
      const res = await fetch("/api/desk/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(setup),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSetupMsg(body.error || "Could not save. Check the codes and try again.");
        return;
      }
      setSetupMsg("Saved. Now press the green Connect button above.");
      await load();
    } catch {
      setSetupMsg("Could not save. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  };

  const todayStr = new Date().toLocaleDateString("en-CA", {
    weekday: "long", month: "long", day: "numeric", timeZone: "America/Toronto",
  });
  const firstName = data.name?.split(" ")[0];

  return (
    <div className="desk" style={{ ["--desk-size" as string]: SIZES[size] }}>
      <header className="desk-top">
        <div className="desk-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="desk-logo-img" src="/icons/desk-192.png" alt="" width="56" height="56" />
          <div>
            <div className="desk-title">My Desk</div>
            <div className="desk-sub">{todayStr} · Toronto{data.connected && data.email ? ` · ${data.email}` : ""}</div>
          </div>
        </div>
        <div className="desk-textsize" role="group" aria-label="Text size">
          <span>Text size:</span>
          {(["normal", "large", "xlarge"] as TextSize[]).map((s) => (
            <button key={s} type="button" aria-pressed={size === s} onClick={() => chooseSize(s)}>
              {s === "normal" ? "A" : s === "large" ? "A+" : "A++"}
            </button>
          ))}
        </div>
      </header>

      <main className="desk-wrap">
        {notice && <div className="desk-alert" role="status">{notice}</div>}

        {!data.connected && (
          <section className="desk-hero" aria-labelledby="connect-h">
            <h1 id="connect-h">Welcome{firstName ? `, ${firstName}` : ""}. Connect your Microsoft 365 in one tap.</h1>
            <p>
              This connects your QuadReal <strong>Outlook email</strong>, your <strong>calendar</strong>,
              your <strong>Excel spreadsheets and Word files</strong>, and your to-do list.
            </p>
            <ol className="desk-steps">
              <li>Press the green button below.</li>
              <li>Sign in with your Microsoft 365 email and password (Microsoft's own sign-in page).</li>
              <li>Press <strong>Accept</strong> if Microsoft asks. That's it — you only do this once.</li>
            </ol>
            {data.configured ? (
              <a className="desk-btn desk-btn-primary" href="/api/desk/connect">Connect my Microsoft 365</a>
            ) : (
              <p className="desk-note">Microsoft 365 is not turned on for this app yet. A family member does the one-time setup below, then the green button appears here.</p>
            )}
            <p className="desk-note">
              Nothing is ever sent or changed by this app — it only reads your email, meetings and files.
              You can disconnect any time at the bottom of this page.
            </p>
          </section>
        )}

        {loading ? (
          <section className="desk-hero"><p>Loading your desk…</p></section>
        ) : (
          <>
            <section aria-labelledby="apps-h">
              <h2 id="apps-h" style={{ fontSize: "1.4em", margin: "0 0 12px" }}>Open an app</h2>
              <div className="desk-tiles">
                {APPS.map((a) => (
                  <a key={a.name} className="desk-tile" href={a.url} target="_blank" rel="noreferrer">
                    <span className="desk-tile-icon" style={{ background: a.color }} aria-hidden="true">{a.letter}</span>
                    <span>
                      <span className="desk-tile-name">{a.name}</span>
                      <br /><span className="desk-tile-desc">{a.desc}</span>
                    </span>
                  </a>
                ))}
              </div>
            </section>

            <section className="desk-hero" aria-labelledby="search-h">
              <h2 id="search-h" style={{ fontSize: "1.4em", margin: 0 }}>Search my email</h2>
              <form
                className="desk-search"
                onSubmit={(e) => {
                  e.preventDefault();
                  const q = search.trim();
                  window.open(q ? `https://outlook.office.com/mail/search?q=${encodeURIComponent(q)}` : "https://outlook.office.com/mail/", "_blank", "noopener");
                }}
              >
                <label htmlFor="desk-search" style={{ position: "absolute", left: "-9999px" }}>Search email for a person or word</label>
                <input id="desk-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Type a name or word, like “budget”…" autoComplete="off" />
                <button className="desk-btn desk-btn-blue" type="submit">Search</button>
              </form>
            </section>

            <div className="desk-actions">
              <a className="desk-btn desk-btn-blue" href="https://outlook.office.com/mail/deeplink/compose" target="_blank" rel="noreferrer">✉️ New email</a>
              <a className="desk-btn desk-btn-blue" href="https://outlook.office.com/calendar/" target="_blank" rel="noreferrer">📅 New meeting</a>
              <button className="desk-btn desk-btn-plain" type="button" onClick={() => void load()}>↻ Refresh</button>
            </div>

            {data.connected ? (
              <>
                <section className="desk-panel" aria-labelledby="today-h">
                  <div className="desk-panel-head">
                    <h2 id="today-h">Today&rsquo;s meetings</h2>
                    <a href="https://outlook.office.com/calendar/" target="_blank" rel="noreferrer">Open calendar →</a>
                  </div>
                  {data.todayEvents.length === 0 && !data.errors.calendar ? (
                    <p className="desk-empty">Nothing on your calendar today. A clear day.</p>
                  ) : (
                    <ul className="desk-list">
                      {data.todayEvents.map((ev: DeskEvent) => (
                        <li key={ev.id}>
                          {ev.webLink ? (
                            <a className="row" href={ev.webLink} target="_blank" rel="noreferrer">
                              <span><span className="desk-when">{fmtTime(ev.start)}{ev.end ? `–${fmtTime(ev.end)}` : ""}</span> · <span className="desk-row-main">{ev.subject}</span></span>
                              <span className="desk-row-sub">{[ev.location, ev.organizer ? `with ${ev.organizer}` : ""].filter(Boolean).join(" · ")}</span>
                            </a>
                          ) : (
                            <span className="row"><span><span className="desk-when">{fmtTime(ev.start)}</span> · <span className="desk-row-main">{ev.subject}</span></span></span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  {data.errors.calendar && <p className="desk-error">{data.errors.calendar}</p>}
                  {data.upcomingEvents.length > 0 && (
                    <>
                      <h3 style={{ margin: "18px 0 0", fontSize: "1.1em" }}>Coming up next</h3>
                      <ul className="desk-list">
                        {data.upcomingEvents.map((ev: DeskEvent) => (
                          <li key={ev.id}><span className="row"><span><span className="desk-when">{fmtWhen(ev.start)}</span> · <span className="desk-row-main">{ev.subject}</span></span></span></li>
                        ))}
                      </ul>
                    </>
                  )}
                </section>

                <section className="desk-panel" aria-labelledby="mail-h">
                  <div className="desk-panel-head">
                    <h2 id="mail-h">New email{data.unreadCount ? ` (${data.unreadCount} unread)` : ""}</h2>
                    <a href="https://outlook.office.com/mail/" target="_blank" rel="noreferrer">Open Outlook →</a>
                  </div>
                  {data.mail.length === 0 && !data.errors.mail ? (
                    <p className="desk-empty">Your inbox is empty. Nice.</p>
                  ) : (
                    <ul className="desk-list">
                      {data.mail.map((m: DeskMail) => (
                        <li key={m.id}>
                          {m.webLink ? (
                            <a className="row" href={m.webLink} target="_blank" rel="noreferrer">
                              <span className={`desk-row-main${m.isRead ? "" : " unread"}`}>{m.subject}</span>
                              <span className="desk-row-sub">{m.from} · {fmtWhen(m.receivedAt)}</span>
                              {m.preview && <span className="desk-row-sub">{m.preview}</span>}
                            </a>
                          ) : (
                            <span className="row">
                              <span className={`desk-row-main${m.isRead ? "" : " unread"}`}>{m.subject}</span>
                              <span className="desk-row-sub">{m.from} · {fmtWhen(m.receivedAt)}</span>
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  {data.errors.mail && <p className="desk-error">{data.errors.mail}</p>}
                </section>

                <section className="desk-panel" aria-labelledby="files-h">
                  <div className="desk-panel-head">
                    <h2 id="files-h">Recent files</h2>
                    <a href="https://www.microsoft365.com/launch/onedrive" target="_blank" rel="noreferrer">Open OneDrive →</a>
                  </div>
                  {data.files.length === 0 && !data.errors.files ? (
                    <p className="desk-empty">No recent files shown.</p>
                  ) : (
                    <ul className="desk-list">
                      {data.files.map((f: DeskFile) => (
                        <li key={f.id}>
                          {f.webUrl ? (
                            <a className="row" href={f.webUrl} target="_blank" rel="noreferrer">
                              <span className="desk-row-main">{f.name}</span>
                              <span className="desk-row-sub">{f.kind} · edited {fmtWhen(f.modifiedAt)}</span>
                            </a>
                          ) : (
                            <span className="row"><span className="desk-row-main">{f.name}</span></span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  {data.errors.files && <p className="desk-error">{data.errors.files}</p>}
                </section>

                {data.tasks.length > 0 && (
                  <section className="desk-panel" aria-labelledby="tasks-h">
                    <div className="desk-panel-head">
                      <h2 id="tasks-h">My to-do list</h2>
                      <a href="https://to-do.office.com/tasks/" target="_blank" rel="noreferrer">Open To Do →</a>
                    </div>
                    <ul className="desk-list">
                      {data.tasks.map((t) => (
                        <li key={t.id}><span className="row"><span className="desk-row-main">☐ {t.title}</span>{t.due ? <span className="desk-row-sub">Due {fmtWhen(t.due)}</span> : null}</span></li>
                      ))}
                    </ul>
                  </section>
                )}
              </>
            ) : (
              <section className="desk-panel">
                <h2>Your email, meetings and files will appear here</h2>
                <p className="desk-empty">After you press the green Connect button and sign in, this page shows today&rsquo;s meetings, your newest email, recent files and to-do list — all in big, easy-to-read text.</p>
              </section>
            )}

            {!data.configured && (
              <section className="desk-panel" aria-labelledby="setup-h">
                <h2 id="setup-h">One-time setup (family member — about 5 minutes, once)</h2>
                <p>Microsoft needs to know this app is allowed to connect. Do this once; Dad never sees it.</p>
                <ol className="desk-steps">
                  <li>Go to <a href="https://entra.microsoft.com" target="_blank" rel="noreferrer">entra.microsoft.com</a> and sign in with a QuadReal admin account. If QuadReal IT controls sign-ins, they may need to approve this — see <code>SETUP.md</code>.</li>
                  <li><strong>App registrations → New registration</strong>: name it <em>My Desk</em>, account type <em>Accounts in any organizational directory and personal Microsoft accounts</em> (or just this organization).</li>
                  <li>Under <strong>Redirect URI</strong>: choose <em>Web</em> and paste <code>{typeof window !== "undefined" ? `${window.location.origin}/api/desk/callback` : "/api/desk/callback"}</code></li>
                  <li><strong>API permissions → Add → Microsoft Graph → Delegated</strong>: <code>User.Read</code>, <code>Mail.Read</code>, <code>Calendars.Read</code>, <code>Files.Read.All</code>, <code>Tasks.Read</code>. Grant admin consent if offered.</li>
                  <li><strong>Certificates &amp; secrets → New client secret</strong> (12 months). Copy the <em>Value</em> right away — it is shown once.</li>
                  <li>Paste the Application (client) ID, the secret Value, and your tenant (directory) ID below. Or set <code>MICROSOFT_CLIENT_ID</code>, <code>MICROSOFT_CLIENT_SECRET</code>, <code>MICROSOFT_TENANT_ID</code> in the server&rsquo;s environment instead.</li>
                </ol>
                <form className="desk-setup" onSubmit={saveSetup}>
                  <label>Application (client) ID
                    <input value={setup.clientId} onChange={(e) => setSetup({ ...setup, clientId: e.target.value })} required autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" />
                  </label>
                  <label>Client secret Value
                    <input value={setup.clientSecret} onChange={(e) => setSetup({ ...setup, clientSecret: e.target.value })} required autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="Paste the secret Value (shown once in Entra)" />
                  </label>
                  <label>Tenant / directory ID <span style={{ fontWeight: 400 }}>(optional — or your QuadReal domain)</span>
                    <input value={setup.tenantId} onChange={(e) => setSetup({ ...setup, tenantId: e.target.value })} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="common" />
                  </label>
                  <button className="desk-btn desk-btn-blue" type="submit" disabled={busy}>Save setup</button>
                  {setupMsg && <p className="desk-note" role="status">{setupMsg}</p>}
                  <p className="desk-note">These codes are saved only on this app&rsquo;s server, never in the browser. Keep this app&rsquo;s address private.</p>
                </form>
              </section>
            )}

            <section className="desk-panel" aria-labelledby="install-h">
              <h2 id="install-h">Put the “My Desk” icon on your {device?.os === "windows" ? "taskbar" : "Dock"}</h2>
              {standalone ? (
                <p className="desk-empty">✓ <strong>You&rsquo;re installed.</strong> “My Desk” now opens like a normal app from your {device?.os === "windows" ? "taskbar / Start menu" : "Dock / Launchpad"} — no browser bar, one click to open. On Windows you can right-click its taskbar icon → “Pin to taskbar” to keep it there permanently.</p>
              ) : (
                <>
                  <p className="desk-empty">
                    Installing puts a <strong>“My Desk”</strong> icon on this computer, like any other app.
                    {device?.os === "windows"
                      ? " Press the green button, then “Install”. After that, find My Desk in Start, right-click it → “Pin to taskbar”."
                      : device?.os === "mac"
                        ? " Press the green button (in Chrome/Edge). After that, open it once from Launchpad, right-click its Dock icon → “Options” → “Keep in Dock”."
                        : " Press the green button below, or use your browser's Install / Add to Dock option."}
                  </p>
                  <button
                    type="button"
                    className="desk-btn desk-btn-primary"
                    style={{ marginTop: 12 }}
                    onClick={async () => {
                      if (canPrompt) {
                        const outcome = await promptInstall();
                        setInstallMsg(outcome === "accepted" ? "Installed — look for “My Desk” on your computer now." : outcome === "dismissed" ? "No problem — press this button any time you're ready." : null);
                      } else {
                        setInstallMsg(device?.os === "windows"
                          ? "In Chrome or Edge: click the install icon at the right end of the address bar (or ⋮ menu → “Install app”), then Install."
                          : device?.os === "mac"
                            ? "In Chrome/Edge: ⋮ menu → “Save and share” → “Install page as app”. In Safari: File → “Add to Dock”."
                            : "Use your browser menu's “Install app” or “Add to Dock” option.");
                      }
                    }}
                  >
                    📥 Put “My Desk” on my {device?.os === "windows" ? "taskbar" : "computer"}
                  </button>
                  {installMsg && <p className="desk-empty" role="status">{installMsg}</p>}
                  <p className="desk-empty">
                    <strong>Windows:</strong> Chrome/Edge address bar install icon (right side) or ⋮ → “Install app”.
                    <strong> Mac:</strong> Chrome ⋮ → “Save and share” → “Install page as app”; Safari File → “Add to Dock”.
                    The big app buttons above (Outlook, Excel, Word…) open Microsoft&rsquo;s own websites, so they work the same either way.
                  </p>
                </>
              )}
            </section>

            {data.connected && (
              <div className="desk-foot">
                <span className="desk-note">Connected as {data.email || data.name}. Last updated {data.syncedAt ? fmtWhen(data.syncedAt) : ""}.</span>
                <button className="desk-btn desk-btn-plain" type="button" disabled={busy} onClick={() => void disconnect()}>Disconnect Microsoft 365</button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
