import { NextResponse } from "next/server";
import { initialLeads } from "@/lib/mock-data";
import { calculateLeadScore } from "@/lib/scoring";

export async function GET() {
  return NextResponse.json({ leads: initialLeads });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { keyword?: string; subreddit?: string } | null;
  const keyword = body?.keyword?.trim() || "competitor alternative";
  const subreddit = body?.subreddit?.trim() || "r/SaaS";
  const score = calculateLeadScore({
    intentStrength: 86,
    relevance: 84,
    recency: 96,
    threadActivity: 68,
    competitorSignal: 78,
  });

  return NextResponse.json({
    lead: {
      id: Date.now(),
      title: `Anyone using a better tool for ${keyword}?`,
      subreddit,
      url: "https://reddit.com/r/example/comments/generated",
      author: "u/generated_founder",
      intent: "Recommendation request",
      score,
      status: "new",
      age: "just now",
      comments: 0,
      upvotes: 1,
      matched: [keyword],
      summary: "Generated mock lead from the API scaffold. Replace this with Reddit ingestion in production.",
      reply: "Start by sharing a useful comparison framework, then mention your product only if it genuinely fits their constraints.",
      followUp: "Ask about company size, budget, and current workflow before pitching.",
      value: "$79/mo fit",
      risk: "low",
    },
  });
}
