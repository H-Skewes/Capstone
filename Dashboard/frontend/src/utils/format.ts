/** Date_Time is stored as VARCHAR, usually "MM/DD/YYYY hh:mm AM". Returns epoch ms (0 if unknown). */
export function parseDateTime(value: string | null | undefined): number {
  if (!value) return 0;
  const us = value.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (us) {
    const [, mm, dd, yyyy, hh, min, ss, ampm] = us;
    let hour = Number(hh) % 12;
    if (ampm?.toUpperCase() === "PM") hour += 12;
    if (!ampm) hour = Number(hh);
    return new Date(Number(yyyy), Number(mm) - 1, Number(dd), hour, Number(min), Number(ss ?? 0)).getTime();
  }
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

const shortFmt = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const longFmt = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function formatShortDate(value: string | null | undefined): string {
  const ms = parseDateTime(value);
  return ms ? shortFmt.format(ms) : (value ?? "—");
}

export function formatLongDate(value: string | null | undefined): string {
  const ms = parseDateTime(value);
  return ms ? longFmt.format(ms) : (value ?? "—");
}

export function timeAgo(value: string | null | undefined, now = Date.now()): string {
  const ms = parseDateTime(value);
  if (!ms) return "";
  const minutes = Math.round((now - ms) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

 export function defangUrl(url: string): string {
  const match = url.match(/^([a-z]+:\/\/)([^/?#]+)(.*)$/i);
  if (!match) return url.replace(/\./g, "[.]");
  const [, scheme, host, rest] = match;
  return scheme.replace(/^http/i, "hxxp") + host.replace(/\./g, "[.]") + rest;
}

export type RiskLevel = "critical" | "high" | "medium" | "low" | "unknown";

export function riskLevel(score: number | null | undefined): RiskLevel {
  if (score === null || score === undefined) return "unknown";
  if (score >= 85) return "critical";
  if (score >= 65) return "high";
  if (score >= 35) return "medium";
  return "low";
}
