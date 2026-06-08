import { NextResponse } from "next/server";
import { initialLeads } from "@/lib/mock-data";
import { csvEscape } from "@/lib/text-utils";

export async function GET() {
  const headers = ["Title", "Subreddit", "Intent", "Score", "Status", "Risk", "Value", "Summary", "URL"];
  const rows = initialLeads.map((lead) => [
    lead.title,
    lead.subreddit,
    lead.intent,
    lead.score,
    lead.status,
    lead.risk,
    lead.value,
    lead.summary,
    lead.url,
  ]);
  const csv = [headers, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="intentscout-leads.csv"',
    },
  });
}
