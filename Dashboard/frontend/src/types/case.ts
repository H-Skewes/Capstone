export type Verdict = 'phishing' | 'suspicious' | 'safe';

export interface AnalysisCase {
  id: string;
  day: string;
  timestamp: Date;
  subject: string;
  verdict: Verdict;
  risk: number;
  reason: string;
}
