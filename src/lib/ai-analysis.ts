import type { IntentType, Lead, LeadRisk, LeadScoreBreakdown } from "./intent-types";
import { calculateLeadScore } from "./scoring";

export type LeadAiAnalysis = {
  source: "openai" | "demo-fallback";
  intent: IntentType;
  score: number;
  scoreBreakdown: LeadScoreBreakdown;
  risk: LeadRisk;
  summary: string;
  reply: string;
  followUp: string;
  rationale: string;
};

const intentTypes: IntentType[] = [
  "Alternative search",
  "Competitor complaint",
  "Recommendation request",
  "Workflow problem",
  "Buying question",
  "Tool comparison",
];

const risks: LeadRisk[] = ["low", "medium", "high"];

function clampScore(value: unknown, fallback: number) {
  if (typeof value !== "number" || Number.isNaN(value)) return fallback;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function pickIntent(value: unknown, fallback: IntentType): IntentType {
  return intentTypes.includes(value as IntentType) ? (value as IntentType) : fallback;
}

function pickRisk(value: unknown, fallback: LeadRisk): LeadRisk {
  return risks.includes(value as LeadRisk) ? (value as LeadRisk) : fallback;
}

function textValue(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

export function normalizeAiAnalysis(value: unknown, lead: Lead, source: LeadAiAnalysis["source"]): LeadAiAnalysis {
  const record = typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  const rawBreakdown =
    typeof record.scoreBreakdown === "object" && record.scoreBreakdown !== null
      ? (record.scoreBreakdown as Record<string, unknown>)
      : {};

  const scoreBreakdown: LeadScoreBreakdown = {
    intentStrength: clampScore(rawBreakdown.intentStrength, lead.score),
    relevance: clampScore(rawBreakdown.relevance, Math.max(70, lead.score - 4)),
    recency: clampScore(rawBreakdown.recency, 82),
    threadActivity: clampScore(rawBreakdown.threadActivity, 64),
    competitorSignal: clampScore(rawBreakdown.competitorSignal, lead.matched.length ? 72 : 45),
  };

  return {
    source,
    intent: pickIntent(record.intent, lead.intent),
    score: calculateLeadScore(scoreBreakdown),
    scoreBreakdown,
    risk: pickRisk(record.risk, lead.risk),
    summary: textValue(record.summary, lead.summary),
    reply: textValue(record.reply, lead.reply),
    followUp: textValue(record.followUp, lead.followUp),
    rationale: textValue(record.rationale, "Scored from the lead title, subreddit, matched terms, and buyer-intent wording."),
  };
}

export function createDemoAnalysis(lead: Lead, reason = "OPENAI_API_KEY is not configured yet."): LeadAiAnalysis {
  const competitorSignal = lead.matched.some((term) => /alternative|competitor|apollo|intercom|hubspot|zendesk/i.test(term))
    ? 82
    : 58;
  const intentStrength = /best|alternative|recommend|need|using|tool|cheap|tracking/i.test(lead.title) ? 88 : 74;
  const relevance = lead.score >= 85 ? 86 : 78;
  const recency = /min|just now/i.test(lead.age) ? 94 : /hr/i.test(lead.age) ? 80 : 64;
  const threadActivity = Math.min(96, 50 + lead.comments + Math.round(lead.upvotes / 3));

  return normalizeAiAnalysis(
    {
      intent: lead.intent,
      scoreBreakdown: {
        intentStrength,
        relevance,
        recency,
        threadActivity,
        competitorSignal,
      },
      risk: lead.risk === "high" ? "medium" : lead.risk,
      summary: `${lead.summary} This looks worth a human review because the post includes direct workflow or purchase language.`,
      reply:
        "I would start with a useful checklist rather than a pitch: define the must-have workflow, compare 2-3 options on pricing and setup time, then only mention your product if it clearly fits their constraints.",
      followUp: "Ask what they are replacing, their budget range, and whether speed or accuracy matters more.",
      rationale: `Demo analysis used local scoring because ${reason}`,
    },
    lead,
    "demo-fallback",
  );
}
