import { NextResponse } from "next/server";
import { createDemoScan, type ClientProfileInput } from "@/lib/demo-scan";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as ClientProfileInput | null;

  if (!body) {
    return NextResponse.json({ error: "Client profile is required." }, { status: 400 });
  }

  return NextResponse.json(createDemoScan(body));
}
