import type { AnalysisCase, Verdict } from '../types/case';

// Fictional results for the dashboard preview.
type SampleRow = [day: string, time: string, subject: string, verdict: Verdict, risk: number, reason: string];

const sampleRows: SampleRow[] = [
  ['12-03', '16:18', 'Mailbox storage limit reached', 'phishing', 97, 'Link leads to a lookalike sign-in page'],
  ['12-03', '15:02', 'Updated supplier payment instructions', 'suspicious', 74, 'Reply-to domain differs from the sender domain'],
  ['12-03', '13:35', 'December staff meeting agenda', 'safe', 8, 'Sender domain passed authentication checks'],
  ['12-02', '19:21', 'Action needed to release your package', 'phishing', 92, 'Display name impersonates a delivery service'],
  ['12-02', '16:46', 'Shared project timeline', 'safe', 12, 'Link matches the authenticated sender domain'],
  ['12-02', '15:05', 'Payroll direct deposit verification', 'phishing', 95, 'Message requests credentials through an external link'],
  ['12-02', '14:10', 'Weekly operations digest', 'safe', 5, 'Sender domain passed authentication checks'],
  ['12-01', '22:15', 'Document awaiting your signature', 'suspicious', 68, 'Sender is unfamiliar and the link is shortened'],
  ['12-01', '17:20', 'December office hours', 'safe', 7, 'Sender domain passed authentication checks'],
  ['11-30', '18:02', 'Unusual activity on your account', 'phishing', 89, 'Sender domain mimics the named service'],
  ['11-30', '15:42', 'Expense report approved', 'safe', 10, 'Link matches the authenticated sender domain'],
  ['11-29', '18:37', 'Vendor invoice available', 'suspicious', 62, 'Attachment type is unusual for this sender'],
  ['11-28', '16:03', 'Building access schedule', 'safe', 6, 'Sender domain passed authentication checks'],
  ['11-27', '21:41', 'Password expiration reminder', 'phishing', 94, 'Sign-in link uses an unrelated domain'],
  ['11-27', '14:25', 'Calendar invitation for team check-in', 'safe', 9, 'Sender domain passed authentication checks'],
  ['11-25', '15:42', 'Purchase order confirmation', 'safe', 11, 'Link matches the authenticated sender domain'],
  ['11-24', '20:03', 'Urgent invoice correction', 'suspicious', 71, 'Reply-to domain differs from the sender domain'],
  ['11-23', '16:14', 'Review your security settings', 'phishing', 93, 'Sign-in link uses an unrelated domain'],
  ['11-22', '17:31', 'Team newsletter', 'safe', 6, 'Sender domain passed authentication checks'],
  ['11-20', '14:20', 'Project meeting notes', 'safe', 8, 'Sender domain passed authentication checks'],
];

export const sampleCases: AnalysisCase[] = sampleRows.map(([day, time, subject, verdict, risk, reason], index) => ({
  id: `CASE-${120 - index}`,
  day: `2026-${day}`,
  timestamp: new Date(`2026-${day}T${time}:00Z`),
  subject,
  verdict,
  risk,
  reason,
}));
