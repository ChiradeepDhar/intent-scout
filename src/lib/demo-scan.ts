import type { Lead, Monitor } from "./intent-types";
import { productNameFromUrl, splitList } from "./text-utils";

export type ClientProfileInput = {
  productUrl?: string;
  customer?: string;
  problem?: string;
  competitors?: string | string[];
  subreddits?: string | string[];
};

export type DemoScanResult = {
  productName: string;
  monitor: Monitor;
  lead: Lead;
  report: {
    headline: string;
    recommendedOffer: string;
    searchAngles: string[];
    qualificationQuestions: string[];
    nextActions: string[];
  };
};

const defaultProfile = {
  customer: "B2B SaaS founders",
  problem: "find high-intent Reddit posts before competitors do",
  competitors: ["GummySearch", "Syften"],
  subreddits: ["r/SaaS", "r/startups", "r/marketing"],
};

export function createDemoScan(input: ClientProfileInput): DemoScanResult {
  const productName = productNameFromUrl(input.productUrl);
  const customer = input.customer?.trim() || defaultProfile.customer;
  const problem = input.problem?.trim() || defaultProfile.problem;
  const competitors = splitList(input.competitors).length ? splitList(input.competitors) : defaultProfile.competitors;
  const subreddits = splitList(input.subreddits).length ? splitList(input.subreddits) : defaultProfile.subreddits;
  const primaryCompetitor = competitors[0] || "current tools";
  const id = Date.now();
  const coreProblem = problem.split(" ").slice(0, 5).join(" ");
  const matchedTerms = [
    `${primaryCompetitor} alternative`,
    `${productName} use case`,
    customer,
    coreProblem,
    ...competitors.slice(0, 2),
  ].filter(Boolean);

  const monitor: Monitor = {
    id,
    name: `${productName} buyer-intent scan`,
    keywords: matchedTerms.slice(0, 5),
    subreddits,
    competitors,
    excludedTerms: ["hiring", "course", "meme", "affiliate"],
    frequency: "instant",
    active: true,
    lastRun: "just now",
    matchCount: 1,
  };

  const lead: Lead = {
    id: id + 1,
    title: `Anyone found a better way to ${problem}?`,
    subreddit: subreddits[0] || "r/SaaS",
    url: "https://reddit.com/r/example/comments/client_demo",
    author: "u/demo_buyer",
    intent: competitors.length ? "Alternative search" : "Workflow problem",
    score: 89,
    status: "reply-ready",
    age: "just now",
    comments: 11,
    upvotes: 24,
    matched: matchedTerms.slice(0, 4),
    summary: `${customer} is describing a workflow pain that maps directly to ${productName}'s positioning.`,
    reply: `I would map the workflow first: where the signal appears, how quickly someone needs to act, and what a good lead looks like. If ${productName} is built for that exact use case, this is a good moment to share a practical checklist before mentioning the product.`,
    followUp: `Ask which ${primaryCompetitor} limitation matters most: signal quality, speed, noise, or reply workflow.`,
    value: "$79/mo fit",
    risk: "low",
  };

  return {
    productName,
    monitor,
    lead,
    report: {
      headline: `${productName} has a clear Reddit intent angle around ${coreProblem}.`,
      recommendedOffer: `Offer a low-friction audit: 10 qualified Reddit opportunities for ${customer}.`,
      searchAngles: [
        `${primaryCompetitor} alternative`,
        `${problem} tools`,
        `${customer} recommendations`,
        `how to ${problem}`,
      ],
      qualificationQuestions: [
        "What tool or manual workflow are they replacing?",
        "How soon do they need a solution?",
        "Is the thread asking for recommendations or just venting?",
      ],
      nextActions: [
        "Create one instant monitor for competitor alternatives.",
        "Send one helpful checklist reply before mentioning the product.",
        "Track replied and converted statuses for the first 20 opportunities.",
      ],
    },
  };
}
