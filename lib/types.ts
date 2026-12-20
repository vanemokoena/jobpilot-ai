export type Match = "Excellent match" | "Strong match" | "Potential match" | "Stretch opportunity" | "Not eligible";

export interface RawJob {
  id: string; source: string; title: string; company: string; location: string; remote: boolean;
  url: string; postedAt: string; type?: string; salary?: string; category?: string; description: string;
}
export interface Job extends RawJob {
  score: number; match: Match; matched: string[]; missing: string[]; reasons: string[]; barriers: string[];
}
export interface SourceStatus { name: string; ok: boolean; count: number; error?: string }
export interface Row { label: string; value: number }
export interface Stats {
  total: number; newToday: number; highMatch: number; remote: number; eligible: number; avgScore: number;
  timeline: Row[]; byMatch: Row[]; byCategory: Row[]; bySource: Row[]; buckets: Row[];
}
export interface ApiResponse { jobs: Job[]; stats: Stats; sources: SourceStatus[]; fetchedAt: string }
