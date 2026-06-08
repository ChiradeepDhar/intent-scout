export type IntegrationStatus = {
  ai: boolean;
  database: boolean;
  reddit: boolean;
  billing: boolean;
  email: boolean;
  slack: boolean;
};

function configured(value: string | undefined) {
  return Boolean(value && value.trim());
}

export function getIntegrationStatus(): IntegrationStatus {
  return {
    ai: configured(process.env.OPENAI_API_KEY),
    database: configured(process.env.DATABASE_URL) || configured(process.env.NEXT_PUBLIC_SUPABASE_URL),
    reddit: configured(process.env.REDDIT_CLIENT_ID) && configured(process.env.REDDIT_CLIENT_SECRET),
    billing: configured(process.env.STRIPE_SECRET_KEY),
    email: configured(process.env.RESEND_API_KEY),
    slack: configured(process.env.SLACK_CLIENT_ID) && configured(process.env.SLACK_CLIENT_SECRET),
  };
}

export function getAppUrl() {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}
