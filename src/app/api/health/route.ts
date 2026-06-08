import { NextResponse } from "next/server";

function configured(value: string | undefined) {
  return Boolean(value && value.trim());
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: "IntentScout",
    timestamp: new Date().toISOString(),
    integrations: {
      ai: configured(process.env.OPENAI_API_KEY),
      database: configured(process.env.DATABASE_URL) || configured(process.env.NEXT_PUBLIC_SUPABASE_URL),
      reddit: configured(process.env.REDDIT_CLIENT_ID) && configured(process.env.REDDIT_CLIENT_SECRET),
      billing: configured(process.env.STRIPE_SECRET_KEY),
      email: configured(process.env.RESEND_API_KEY),
      slack: configured(process.env.SLACK_CLIENT_ID) && configured(process.env.SLACK_CLIENT_SECRET),
    },
  });
}
