import { NextResponse } from "next/server";
import { getIntegrationStatus } from "@/lib/env";
import { initialLeads } from "@/lib/mock-data";

export async function GET() {
  const digestLeads = initialLeads
    .filter((lead) => lead.score >= 80 && lead.status !== "dismissed")
    .slice(0, 5);

  return NextResponse.json({
    digest: {
      subject: `${digestLeads.length} Reddit opportunities ready for review`,
      previewMode: !getIntegrationStatus().email,
      leads: digestLeads.map((lead) => ({
        title: lead.title,
        subreddit: lead.subreddit,
        score: lead.score,
        summary: lead.summary,
        reply: lead.reply,
      })),
      footer: "Replies should stay human-approved and subreddit-safe.",
    },
  });
}

export async function POST() {
  const integrations = getIntegrationStatus();

  return NextResponse.json({
    queued: integrations.email,
    mode: integrations.email ? "email-provider" : "preview-only",
    message: integrations.email
      ? "Daily digest would be queued through the configured email provider."
      : "RESEND_API_KEY is not configured, so the digest is available as a preview only.",
  });
}
