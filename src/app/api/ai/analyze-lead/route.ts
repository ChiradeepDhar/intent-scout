import { NextResponse } from "next/server";
import { createDemoAnalysis, normalizeAiAnalysis } from "@/lib/ai-analysis";
import type { Lead } from "@/lib/intent-types";

export const runtime = "nodejs";

const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";

type AnalyzeLeadBody = {
  lead?: Lead;
  productContext?: string;
};

function extractOutputText(response: unknown) {
  const record = response as { output_text?: unknown; output?: unknown };
  if (typeof record.output_text === "string") return record.output_text;
  if (!Array.isArray(record.output)) return "";

  return record.output
    .flatMap((item) => {
      const content = (item as { content?: unknown }).content;
      return Array.isArray(content) ? content : [];
    })
    .map((part) => {
      const text = (part as { text?: unknown; type?: unknown }).text;
      return typeof text === "string" ? text : "";
    })
    .join("\n")
    .trim();
}

function parseJsonObject(text: string) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("OpenAI response did not contain a JSON object.");
  }

  return JSON.parse(text.slice(start, end + 1)) as unknown;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as AnalyzeLeadBody | null;
  const lead = body?.lead;

  if (!lead?.title || !lead?.summary || !lead?.reply) {
    return NextResponse.json({ error: "A complete lead is required for AI analysis." }, { status: 400 });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ analysis: createDemoAnalysis(lead) });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(OPENAI_RESPONSES_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-5.5",
        store: false,
        reasoning: { effort: "low" },
        text: { verbosity: "low" },
        max_output_tokens: 700,
        instructions:
          "You are the lead intelligence engine for IntentScout, a B2B SaaS Reddit intent-monitoring app. Score whether a Reddit post is a real sales opportunity and draft a helpful, human-approved reply. Avoid hype, spam, claims you cannot verify, and automated-posting language. Return only valid JSON.",
        input: JSON.stringify({
          productContext:
            body?.productContext ||
            "IntentScout helps B2B SaaS founders find buyer-intent Reddit posts, score opportunities, and draft helpful replies for human approval.",
          lead,
          expectedJsonShape: {
            intent:
              "One of: Alternative search, Competitor complaint, Recommendation request, Workflow problem, Buying question, Tool comparison",
            scoreBreakdown: {
              intentStrength: "0-100",
              relevance: "0-100",
              recency: "0-100",
              threadActivity: "0-100",
              competitorSignal: "0-100",
            },
            risk: "low | medium | high",
            summary: "One sentence explaining the opportunity.",
            reply: "A helpful Reddit-safe response draft in 2-4 sentences.",
            followUp: "One practical follow-up angle.",
            rationale: "One sentence explaining the score.",
          },
        }),
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      return NextResponse.json({
        analysis: createDemoAnalysis(lead, `OpenAI returned ${response.status}${errorText ? `: ${errorText.slice(0, 160)}` : ""}.`),
      });
    }

    const result = await response.json();
    const rawText = extractOutputText(result);
    const analysis = normalizeAiAnalysis(parseJsonObject(rawText), lead, "openai");

    return NextResponse.json({ analysis });
  } catch (error) {
    const message = error instanceof Error ? error.message : "OpenAI request failed.";
    return NextResponse.json({ analysis: createDemoAnalysis(lead, message) });
  } finally {
    clearTimeout(timeout);
  }
}
