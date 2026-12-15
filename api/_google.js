// Helpers Google Calendar — service account, sans dépendance googleapis.
import { createSign } from "node:crypto";
import { readFileSync } from "node:fs";

export const TZ = "Europe/Paris";
export const CALENDAR_ID = process.env.GOOGLE_CALENDAR_ID;

const SCOPE = "https://www.googleapis.com/auth/calendar";
const OPEN_WEEKDAYS = new Set([1, 2, 4, 5]); // lundi, mardi, jeudi, vendredi
const pad = (n) => String(n).padStart(2, "0");

let tokenCache = { token: null, expiresAt: 0 };

function credentials() {
  if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    return JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
  }
  const file = process.env.GSC_CREDENTIALS || "./gsc-service-account.json";
  return JSON.parse(readFileSync(file, "utf8"));
}

export async function getAccessToken() {
  if (tokenCache.token && Date.now() < tokenCache.expiresAt) return tokenCache.token;

  const creds = credentials();
  const now = Math.floor(Date.now() / 1000);
  const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: creds.client_email,
    scope: SCOPE,
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  const assertion = `${unsigned}.${signer.sign(creds.private_key, "base64url")}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Google token: ${data.error_description || data.error || res.status}`);
  }
  tokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  };
  return tokenCache.token;
}

async function googleFetch(path, options = {}) {
  if (!CALENDAR_ID) throw new Error("GOOGLE_CALENDAR_ID manquant");
  const token = await getAccessToken();
  const res = await fetch(`https://www.googleapis.com/calendar/v3${path}`, {
    ...options,
    headers: {
      authorization: `Bearer ${token}`,
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let data = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
  }
  if (!res.ok) {
    const msg = data?.error?.message || data?.raw || res.statusText;
    throw new Error(`Google Calendar ${res.status}: ${msg}`);
  }
  return data;
}

export function parisToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

export function parisMonth() {
  return parisToday().slice(0, 7);
}

export function formatParisDate(date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(date);
}

export function formatDateFr(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function parisOffsetMinutes(date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    timeZoneName: "longOffset",
  }).formatToParts(date);
  const tz = parts.find((p) => p.type === "timeZoneName")?.value || "GMT+00:00";
  const match = tz.match(/GMT([+-])(\d{2}):(\d{2})/);
  if (!match) return 0;
  return (match[1] === "-" ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3]));
}

// Date + heure de Paris → Date UTC (DST géré par l'offset au moment voulu).
export function parisTimeToUtc(dateStr, timeStr = "09:00") {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  const base = Date.UTC(y, m - 1, d, hh, mm);
  let ts = base;
  for (let i = 0; i < 2; i++) {
    ts = base - parisOffsetMinutes(new Date(ts)) * 60000;
  }
  return new Date(ts);
}

export function isOpenDay(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return OPEN_WEEKDAYS.has(new Date(Date.UTC(y, m - 1, d)).getUTCDay());
}

export function isAtLeast48h(dateStr) {
  return parisTimeToUtc(dateStr, "09:00").getTime() >= Date.now() + 48 * 3600 * 1000;
}

function monthDates(month) {
  const [y, m] = month.split("-").map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: days }, (_, i) => `${y}-${pad(m)}-${pad(i + 1)}`);
}

function nextMonth(month) {
  const [y, m] = month.split("-").map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`;
}

export async function listBusyDates(month) {
  const start = parisTimeToUtc(`${month}-01`, "00:00");
  const end = parisTimeToUtc(`${nextMonth(month)}-01`, "00:00");
  const query = new URLSearchParams({
    timeMin: start.toISOString(),
    timeMax: end.toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "2500",
  });
  const data = await googleFetch(
    `/calendars/${encodeURIComponent(CALENDAR_ID)}/events?${query}`
  );

  const busy = new Set();
  for (const event of data.items || []) {
    if (event.status === "cancelled") continue;
    const startDate =
      event.start?.date ||
      (event.start?.dateTime ? formatParisDate(new Date(event.start.dateTime)) : null);
    if (!startDate) continue;
    const endDate =
      event.end?.date ||
      (event.end?.dateTime ? formatParisDate(new Date(event.end.dateTime)) : startDate);

    if (event.start?.date && event.end?.date) {
      // Événement journée entière : end.date est exclusif.
      for (
        let d = new Date(`${startDate}T12:00:00Z`);
        d < new Date(`${endDate}T12:00:00Z`);
        d.setUTCDate(d.getUTCDate() + 1)
      ) {
        busy.add(d.toISOString().slice(0, 10));
      }
    } else {
      // Événement horaire : on bloque toutes les dates traversées.
      for (
        let d = new Date(`${startDate}T12:00:00Z`);
        d <= new Date(`${endDate}T12:00:00Z`);
        d.setUTCDate(d.getUTCDate() + 1)
      ) {
        busy.add(d.toISOString().slice(0, 10));
      }
    }
  }
  return busy;
}

export async function getAvailableDates(month) {
  const busy = await listBusyDates(month);
  return monthDates(month).filter(
    (date) => isOpenDay(date) && !busy.has(date) && isAtLeast48h(date)
  );
}

export async function isDateAvailable(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const dates = await getAvailableDates(date.slice(0, 7));
  return dates.includes(date);
}

function nextDateStr(dateStr) {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

// ID déterministe par date, avec suffixe si un événement supprimé occupe déjà l'ID.
// Deux réservations simultanées choisissent le même ID : une seule passe.
async function nextEventId(date) {
  const base = `hq${date.replaceAll("-", "")}`;
  const start = parisTimeToUtc(date, "00:00");
  const end = parisTimeToUtc(nextDateStr(date), "00:00");
  const query = new URLSearchParams({
    timeMin: start.toISOString(),
    timeMax: end.toISOString(),
    singleEvents: "true",
    showDeleted: "true",
    maxResults: "2500",
  });
  const data = await googleFetch(
    `/calendars/${encodeURIComponent(CALENDAR_ID)}/events?${query}`
  );
  const used = new Set((data.items || []).map((event) => event.id).filter(Boolean));
  if (!used.has(base)) return base;

  for (let i = 0; i < 22; i++) {
    const id = `${base}${String.fromCharCode(97 + i)}`; // a..v (base32hex)
    if (!used.has(id)) return id;
  }
  return `${base}${Date.now().toString(32)}`;
}

export async function createEvent({
  date,
  summary,
  description,
  status = "pending",
  sessionId = "",
}) {
  const body = {
    id: await nextEventId(date),
    summary,
    description,
    start: { dateTime: parisTimeToUtc(date, "09:00").toISOString(), timeZone: TZ },
    end: { dateTime: parisTimeToUtc(date, "18:00").toISOString(), timeZone: TZ },
    transparency: "opaque",
    extendedProperties: { private: { hqStatus: status, hqSessionId: sessionId } },
  };
  return googleFetch(
    `/calendars/${encodeURIComponent(CALENDAR_ID)}/events?sendUpdates=none`,
    { method: "POST", body: JSON.stringify(body) }
  );
}

export async function getEvent(eventId) {
  return googleFetch(
    `/calendars/${encodeURIComponent(CALENDAR_ID)}/events/${encodeURIComponent(eventId)}`
  );
}

export async function patchEvent(eventId, patch) {
  return googleFetch(
    `/calendars/${encodeURIComponent(CALENDAR_ID)}/events/${encodeURIComponent(eventId)}?conferenceDataVersion=1&sendUpdates=none`,
    { method: "PATCH", body: JSON.stringify(patch) }
  );
}

export async function deleteEvent(eventId) {
  return googleFetch(
    `/calendars/${encodeURIComponent(CALENDAR_ID)}/events/${encodeURIComponent(eventId)}`,
    { method: "DELETE" }
  );
}

export function meetLinkFromEvent(event) {
  return (
    event?.hangoutLink ||
    event?.conferenceData?.entryPoints?.find((e) => e.entryPointType === "video")?.uri ||
    ""
  );
}
