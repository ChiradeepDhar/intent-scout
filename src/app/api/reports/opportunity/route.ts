import { NextResponse } from "next/server";
import { initialLeads, initialMonitors, plans } from "@/lib/mock-data";
import { estimatePipelineValue, scoreLabel } from "@/lib/scoring";

export async function GET() {
  const activeLeads = initialLeads.filter((lead) => lead.status !== "dismissed");
  const hotLeads = activeLeads.filter((lead) => lead.score >= 85);
  const pipelineValue = activeLeads.reduce((total, lead) => {
    const planPrice = lead.value.includes("199") ? 199 : lead.value.includes("149") ? 149 : lead.value.includes("79") ? 79 : 49;
    return total + estimatePipelineValue(lead.score, planPrice);
  }, 0);

  return NextResponse.json({
    report: {
      title: "IntentScout Opportunity Report",
      summary: `${hotLeads.length} high-intent Reddit opportunities are ready for human-approved replies.`,
      generatedAt: new Date().toISOString(),
      metrics: {
        activeMonitors: initialMonitors.filter((monitor) => monitor.active).length,
        activeLeads: activeLeads.length,
        hotLeads: hotLeads.length,
        weightedPipeline: pipelineValue,
      },
      topOpportunities: hotLeads.slice(0, 3).map((lead) => ({
        title: lead.title,
        subreddit: lead.subreddit,
        score: lead.score,
        label: scoreLabel(lead.score),
        replyAngle: lead.followUp,
      })),
      suggestedPlan: plans[1],
      nextActions: [
        "Approve replies for the top three low-risk leads.",
        "Add a competitor complaint monitor for every direct alternative.",
        "Export the lead list weekly and track reply-to-conversation rate.",
      ],
    },
  });
}
