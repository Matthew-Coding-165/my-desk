import { ProviderAuthError, refreshMicrosoftToken } from "./provider-auth";
import { readStore, updateStore } from "./store";
import type { StoredDeskMicrosoft } from "./types";

/** Server-only data layer for the Desk app: one Microsoft 365 account via Graph. */
export const DESK_REDIRECT_PATH = "/api/desk/callback";
export const DESK_TIMEZONE = "America/Toronto";

const GRAPH_BASE = (process.env.MICROSOFT_GRAPH_BASE_URL?.trim() || "https://graph.microsoft.com/v1.0").replace(/\/+$/, "");

export interface DeskMail {
  id: string;
  from: string;
  subject: string;
  preview: string;
  receivedAt: string;
  isRead: boolean;
  webLink?: string;
}

export interface DeskEvent {
  id: string;
  subject: string;
  start: string;
  end: string;
  location?: string;
  organizer?: string;
  webLink?: string;
}

export interface DeskFile {
  id: string;
  name: string;
  kind: string;
  modifiedAt: string;
  webUrl?: string;
}

export interface DeskTask {
  id: string;
  title: string;
  due?: string;
}

export interface DeskData {
  connected: boolean;
  configured: boolean;
  name?: string;
  email?: string;
  mail: DeskMail[];
  unreadCount: number;
  todayEvents: DeskEvent[];
  upcomingEvents: DeskEvent[];
  files: DeskFile[];
  tasks: DeskTask[];
  errors: Partial<Record<"mail" | "calendar" | "files" | "tasks", string>>;
  syncedAt: string;
}

export function getDeskAccount(): StoredDeskMicrosoft | undefined {
  try {
    return readStore().settings?.deskMicrosoft;
  } catch {
    return undefined;
  }
}

/** Returns a valid access token, refreshing (and persisting) when it is about to expire. */
export async function getDeskAccessToken(): Promise<string | null> {
  const account = getDeskAccount();
  if (!account) return null;
  if (account.tokens.expiresAt > Date.now() + 5 * 60 * 1000) return account.tokens.accessToken;
  const refreshToken = account.tokens.refreshToken;
  if (!refreshToken) return null;
  const tokens = await refreshMicrosoftToken(refreshToken);
  updateStore((store) => {
    const current = store.settings?.deskMicrosoft;
    if (!current) return;
    current.tokens = {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token ?? refreshToken,
      expiresAt: Date.now() + (tokens.expires_in ?? 3600) * 1000,
      scope: tokens.scope,
    };
  });
  return tokens.access_token;
}

async function graph<T>(token: string, path: string, headers?: Record<string, string>): Promise<T> {
  const res = await fetch(`${GRAPH_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json", ...headers },
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new ProviderAuthError(`graph_${res.status}`, `Microsoft Graph failed (${res.status})`);
  return (await res.json()) as T;
}

interface GraphList<T> {
  value: T[];
}

function torontoDayRange(now = new Date()): { start: string; end: string; tomorrowStart: string } {
  // Midnight-to-midnight in America/Toronto, expressed in UTC for the Graph query.
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: DESK_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "01";
  const day = `${get("year")}-${get("month")}-${get("day")}`;
  const next = new Date(`${day}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  const tomorrow = next.toISOString().slice(0, 10);
  const week = new Date(`${day}T12:00:00Z`);
  week.setUTCDate(week.getUTCDate() + 7);
  return {
    start: `${day}T00:00:00`,
    end: `${tomorrow}T00:00:00`,
    tomorrowStart: week.toISOString().slice(0, 10),
  };
}

export async function fetchDeskData(): Promise<DeskData> {
  const { getMicrosoftCredentials } = await import("./provider-auth");
  const base: DeskData = {
    connected: false,
    configured: getMicrosoftCredentials().configured,
    mail: [],
    unreadCount: 0,
    todayEvents: [],
    upcomingEvents: [],
    files: [],
    tasks: [],
    errors: {},
    syncedAt: new Date().toISOString(),
  };
  const account = getDeskAccount();
  if (!account || !base.configured) return base;

  let token: string | null = null;
  try {
    token = await getDeskAccessToken();
  } catch {
    base.errors.mail = "Sign-in expired. Please press Connect again.";
    return { ...base, name: account.name, email: account.email };
  }
  if (!token) return base;
  base.connected = true;
  base.name = account.name;
  base.email = account.email;

  const range = torontoDayRange();

  const [mail, today, upcoming, files, tasks] = await Promise.allSettled([
    graph<GraphList<Record<string, unknown>>>(
      token,
      "/me/mailFolders/inbox/messages?$top=8&$orderby=receivedDateTime%20desc&$select=id,subject,from,bodyPreview,receivedDateTime,isRead,webLink",
    ),
    graph<GraphList<Record<string, unknown>>>(
      token,
      `/me/calendarview?startDateTime=${encodeURIComponent(range.start)}&endDateTime=${encodeURIComponent(range.end)}&$top=20&$select=id,subject,start,end,location,organizer,onlineMeetingUrl,webLink&$orderby=start/dateTime`,
      { Prefer: `outlook.timezone="${DESK_TIMEZONE}"` },
    ),
    graph<GraphList<Record<string, unknown>>>(
      token,
      `/me/calendarview?startDateTime=${encodeURIComponent(range.end)}&endDateTime=${encodeURIComponent(`${range.tomorrowStart}T00:00:00`)}&$top=8&$select=id,subject,start,end,location,organizer,webLink&$orderby=start/dateTime`,
      { Prefer: `outlook.timezone="${DESK_TIMEZONE}"` },
    ),
    graph<GraphList<Record<string, unknown>>>(
      token,
      "/me/drive/recent?$top=8&$select=id,name,file,folder,lastModifiedDateTime,webUrl",
    ),
    graph<GraphList<Record<string, unknown>>>(
      token,
      "/me/todo/lists?$top=1",
    ).then(async (lists) => {
      const listId = (lists.value[0]?.id as string | undefined) ?? "";
      if (!listId) return { value: [] as Record<string, unknown>[] };
      return graph<GraphList<Record<string, unknown>>>(
        token as string,
        `/me/todo/lists/${encodeURIComponent(listId)}/tasks?$top=10&$filter=status%20ne%20'completed'&$select=id,title,dueDateTime`,
      );
    }),
  ]);

  if (mail.status === "fulfilled") {
    base.mail = mail.value.value.map((m) => ({
      id: String(m.id ?? ""),
      from: ((m.from as { emailAddress?: { name?: string; address?: string } })?.emailAddress?.name) || "Unknown sender",
      subject: String(m.subject ?? "(no subject)"),
      preview: String(m.bodyPreview ?? "").slice(0, 160),
      receivedAt: String(m.receivedDateTime ?? ""),
      isRead: Boolean(m.isRead),
      webLink: typeof m.webLink === "string" ? m.webLink : undefined,
    }));
    base.unreadCount = base.mail.filter((m) => !m.isRead).length;
  } else base.errors.mail = "Could not load email right now.";

  const mapEvent = (e: Record<string, unknown>): DeskEvent => ({
    id: String(e.id ?? ""),
    subject: String(e.subject ?? "(no title)"),
    start: String((e.start as { dateTime?: string })?.dateTime ?? ""),
    end: String((e.end as { dateTime?: string })?.dateTime ?? ""),
    location: ((e.location as { displayName?: string })?.displayName) || undefined,
    organizer: ((e.organizer as { emailAddress?: { name?: string } })?.emailAddress?.name) || undefined,
    webLink: typeof e.webLink === "string" ? e.webLink : undefined,
  });
  if (today.status === "fulfilled") base.todayEvents = today.value.value.map(mapEvent);
  else base.errors.calendar = "Could not load today's meetings right now.";
  if (upcoming.status === "fulfilled") base.upcomingEvents = upcoming.value.value.map(mapEvent);
  if (files.status === "fulfilled") {
    base.files = files.value.value.map((f) => ({
      id: String(f.id ?? ""),
      name: String(f.name ?? ""),
      kind: f.file ? "File" : "Folder",
      modifiedAt: String(f.lastModifiedDateTime ?? ""),
      webUrl: typeof f.webUrl === "string" ? f.webUrl : undefined,
    }));
  } else base.errors.files = "Could not load recent files right now.";
  if (tasks.status === "fulfilled") {
    base.tasks = tasks.value.value.map((t) => ({
      id: String(t.id ?? ""),
      title: String(t.title ?? ""),
      due: (t.dueDateTime as { dateTime?: string })?.dateTime || undefined,
    }));
  }

  return base;
}
