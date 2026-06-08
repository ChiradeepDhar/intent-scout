import { NextResponse } from "next/server";
import { initialMonitors } from "@/lib/mock-data";
import type { Monitor } from "@/lib/intent-types";

export async function GET() {
  return NextResponse.json({ monitors: initialMonitors });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Partial<Monitor> | null;
  const name = body?.name?.trim() || "New intent monitor";

  return NextResponse.json({
    monitor: {
      id: Date.now(),
      name,
      keywords: body?.keywords?.length ? body.keywords : ["alternative", "recommendation"],
      subreddits: body?.subreddits?.length ? body.subreddits : ["r/SaaS"],
      competitors: body?.competitors ?? [],
      excludedTerms: body?.excludedTerms ?? [],
      frequency: body?.frequency ?? "daily",
      active: true,
      lastRun: "not run yet",
      matchCount: 0,
    },
  });
}
