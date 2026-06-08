export type LeadStatus = "new" | "reply-ready" | "replied" | "watching" | "converted" | "dismissed";

export type LeadRisk = "low" | "medium" | "high";

export type IntentType =
  | "Alternative search"
  | "Competitor complaint"
  | "Recommendation request"
  | "Workflow problem"
  | "Buying question"
  | "Tool comparison";

export type Lead = {
  id: number;
  title: string;
  subreddit: string;
  url: string;
  author: string;
  intent: IntentType;
  score: number;
  status: LeadStatus;
  age: string;
  comments: number;
  upvotes: number;
  matched: string[];
  summary: string;
  reply: string;
  followUp: string;
  value: string;
  risk: LeadRisk;
};

export type MonitorFrequency = "instant" | "daily" | "weekly";

export type Monitor = {
  id: number;
  name: string;
  keywords: string[];
  subreddits: string[];
  competitors: string[];
  excludedTerms: string[];
  frequency: MonitorFrequency;
  active: boolean;
  lastRun: string;
  matchCount: number;
};

export type Plan = {
  name: string;
  price: string;
  target: string;
  limits: string[];
  features: string[];
};

export type LeadScoreBreakdown = {
  intentStrength: number;
  relevance: number;
  recency: number;
  threadActivity: number;
  competitorSignal: number;
};
