import type { LeadScoreBreakdown } from "./intent-types";

export function calculateLeadScore(breakdown: LeadScoreBreakdown) {
  return Math.round(
    breakdown.intentStrength * 0.4 +
      breakdown.relevance * 0.25 +
      breakdown.recency * 0.15 +
      breakdown.threadActivity * 0.1 +
      breakdown.competitorSignal * 0.1,
  );
}

export function scoreLabel(score: number) {
  if (score >= 90) return "Hot";
  if (score >= 80) return "Warm";
  if (score >= 70) return "Review";
  return "Low";
}

export function estimatePipelineValue(score: number, planPrice: number) {
  const probability = score >= 90 ? 0.28 : score >= 80 ? 0.18 : score >= 70 ? 0.09 : 0.04;
  return Math.round(planPrice * probability * 12);
}
