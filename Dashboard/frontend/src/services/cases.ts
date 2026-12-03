import type { CaseDetail, CaseSummary } from "../types/case";
import { ApiError, apiGet, USE_MOCK_DATA } from "./api";
import mockCases from "../mocks/cases.json";
import { parseDateTime } from "../utils/format";

export type CaseStatusFilter = "open" | "closed" | "all";

export function getQueue(): Promise<CaseSummary[]> {
  if (USE_MOCK_DATA) return mock.queue();
  return apiGet<CaseSummary[]>("/api/cases/queue");
}

export function listCases(status: CaseStatusFilter = "all", search?: string): Promise<CaseSummary[]> {
  if (USE_MOCK_DATA) return mock.list(status, search);
  return apiGet<CaseSummary[]>("/api/cases", { status, search });
}

export function getCase(ticketId: number): Promise<CaseDetail> {
  if (USE_MOCK_DATA) return mock.get(ticketId);
  return apiGet<CaseDetail>(`/api/cases/${ticketId}`);
}


const PRIORITY_RANK: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
const CLOSED = new Set(["closed", "resolved", "complete", "completed"]);
const allCases = mockCases as CaseDetail[];

const delay = <T,>(value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), 250));
const isOpen = (c: CaseDetail) => !CLOSED.has((c.ticket_status ?? "open").toLowerCase());
const risk = (c: CaseDetail) => c.ai_analysis?.risk_score ?? 0;

function toSummary(c: CaseDetail): CaseSummary {
  return {
    ticket_id: c.ticket_id,
    date_time: c.date_time,
    review_process: c.review_process,
    ticket_status: c.ticket_status,
    ticket_priority: c.ticket_priority,
    subject: c.email.subject,
    sender: c.email.sender,
    classification: c.ai_analysis?.classification ?? null,
    risk_score: c.ai_analysis?.risk_score ?? null,
  };
}

const mock = {
  queue() {
    const rows = allCases.filter(isOpen).sort(
      (a, b) =>
        (PRIORITY_RANK[a.ticket_priority.toLowerCase()] ?? 99) -
          (PRIORITY_RANK[b.ticket_priority.toLowerCase()] ?? 99) ||
        risk(b) - risk(a) ||
        parseDateTime(a.date_time) - parseDateTime(b.date_time),
    );
    return delay(rows.map(toSummary));
  },

  list(status: CaseStatusFilter, search?: string) {
    let rows = allCases;
    if (status === "open") rows = rows.filter(isOpen);
    if (status === "closed") rows = rows.filter((c) => !isOpen(c));
    const term = search?.trim().toLowerCase();
    if (term) {
      rows = rows.filter(
        (c) =>
          String(c.ticket_id).includes(term) ||
          c.email.subject.toLowerCase().includes(term) ||
          c.email.sender.toLowerCase().includes(term) ||
          (c.ai_analysis?.classification ?? "").toLowerCase().includes(term),
      );
    }
    rows = [...rows].sort((a, b) => parseDateTime(b.date_time) - parseDateTime(a.date_time));
    return delay(rows.map(toSummary));
  },

  get(ticketId: number) {
    const found = allCases.find((c) => c.ticket_id === ticketId);
    if (!found) return Promise.reject(new ApiError(404, `Case ${ticketId} was not found`));
    return delay(found);
  },
};
