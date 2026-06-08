"use client";

import { FormEvent, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Bell,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Copy,
  Filter,
  Globe2,
  MessageSquareText,
  PauseCircle,
  PlayCircle,
  Plus,
  Radar,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import type { DemoScanResult } from "@/lib/demo-scan";
import { initialLeads, initialMonitors, launchTasks, plans } from "@/lib/mock-data";
import { estimatePipelineValue, scoreLabel } from "@/lib/scoring";
import type { LeadAiAnalysis } from "@/lib/ai-analysis";
import type { LeadRisk, LeadStatus, Monitor, MonitorFrequency } from "@/lib/intent-types";

const filters = ["All", "Hot", "Reply-ready", "Low risk", "Converted"] as const;
const statuses: LeadStatus[] = ["new", "reply-ready", "replied", "watching", "converted", "dismissed"];

type FilterValue = (typeof filters)[number];

type MonitorDraft = {
  name: string;
  keywords: string;
  subreddits: string;
  competitors: string;
  frequency: MonitorFrequency;
};

type ClientProfileDraft = {
  productUrl: string;
  customer: string;
  problem: string;
  competitors: string;
};

const emptyDraft: MonitorDraft = {
  name: "",
  keywords: "",
  subreddits: "r/SaaS",
  competitors: "",
  frequency: "daily",
};

const defaultClientProfile: ClientProfileDraft = {
  productUrl: "",
  customer: "B2B SaaS founders",
  problem: "find high-intent Reddit posts before competitors do",
  competitors: "GummySearch, Syften",
};

function scoreTone(score: number) {
  if (score >= 90) return "bg-emerald-100 text-emerald-800 ring-emerald-200";
  if (score >= 80) return "bg-sky-100 text-sky-800 ring-sky-200";
  return "bg-amber-100 text-amber-800 ring-amber-200";
}

function riskTone(risk: LeadRisk) {
  if (risk === "low") return "text-emerald-700 bg-emerald-50 ring-emerald-200";
  if (risk === "medium") return "text-amber-700 bg-amber-50 ring-amber-200";
  return "text-rose-700 bg-rose-50 ring-rose-200";
}

function statusTone(status: LeadStatus) {
  if (status === "converted") return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  if (status === "dismissed") return "bg-slate-100 text-slate-500 ring-slate-200";
  if (status === "reply-ready") return "bg-violet-50 text-violet-700 ring-violet-200";
  if (status === "replied") return "bg-sky-50 text-sky-700 ring-sky-200";
  return "bg-white text-slate-700 ring-slate-200";
}

function splitList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function isDemoScanResult(value: DemoScanResult | { error?: string }): value is DemoScanResult {
  return "monitor" in value && "lead" in value && "report" in value;
}

export function LeadWorkspace() {
  const [activeFilter, setActiveFilter] = useState<FilterValue>("All");
  const [leads, setLeads] = useState(initialLeads);
  const [monitors, setMonitors] = useState(initialMonitors);
  const [selectedLeadId, setSelectedLeadId] = useState(initialLeads[0]?.id ?? 0);
  const [draft, setDraft] = useState<MonitorDraft>(emptyDraft);
  const [clientProfile, setClientProfile] = useState<ClientProfileDraft>(defaultClientProfile);
  const [scanNotice, setScanNotice] = useState("Demo scan ready");
  const [copied, setCopied] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState("Ready for AI scoring");

  const visibleLeads = useMemo(() => {
    return leads.filter((lead) => {
      if (activeFilter === "Hot") return lead.score >= 90;
      if (activeFilter === "Reply-ready") return lead.status === "reply-ready";
      if (activeFilter === "Low risk") return lead.risk === "low";
      if (activeFilter === "Converted") return lead.status === "converted";
      return lead.status !== "dismissed";
    });
  }, [activeFilter, leads]);

  const selectedLead = visibleLeads.find((lead) => lead.id === selectedLeadId) ?? visibleLeads[0] ?? leads[0];
  const activeMonitors = monitors.filter((monitor) => monitor.active).length;
  const hotLeads = leads.filter((lead) => lead.score >= 85 && lead.status !== "dismissed").length;
  const replyDrafts = leads.filter((lead) => lead.status === "reply-ready").length;
  const convertedLeads = leads.filter((lead) => lead.status === "converted").length;
  const pipelineValue = leads.reduce((total, lead) => {
    if (lead.status === "dismissed") return total;
    const planPrice = lead.value.includes("199") ? 199 : lead.value.includes("149") ? 149 : lead.value.includes("79") ? 79 : 49;
    return total + estimatePipelineValue(lead.score, planPrice);
  }, 0);

  function updateLeadStatus(id: number, status: LeadStatus) {
    setLeads((current) => current.map((lead) => (lead.id === id ? { ...lead, status } : lead)));
  }

  function toggleMonitor(id: number) {
    setMonitors((current) => current.map((monitor) => (monitor.id === id ? { ...monitor, active: !monitor.active } : monitor)));
  }

  function addMonitor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.name.trim()) return;

    const nextMonitor: Monitor = {
      id: Date.now(),
      name: draft.name.trim(),
      keywords: splitList(draft.keywords).length ? splitList(draft.keywords) : [draft.name.trim()],
      subreddits: splitList(draft.subreddits).length ? splitList(draft.subreddits) : ["r/SaaS"],
      competitors: splitList(draft.competitors),
      excludedTerms: [],
      frequency: draft.frequency,
      active: true,
      lastRun: "not run yet",
      matchCount: 0,
    };

    setMonitors((current) => [nextMonitor, ...current]);
    setDraft(emptyDraft);
  }

  async function runClientDemoScan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setScanNotice("Generating scan...");

    try {
      const response = await fetch("/api/demo-scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clientProfile),
      });
      const scan = (await response.json()) as DemoScanResult | { error?: string };

      if (!response.ok || !isDemoScanResult(scan)) {
        throw new Error("error" in scan ? scan.error : "Demo scan failed.");
      }

      setMonitors((current) => [scan.monitor, ...current]);
      setLeads((current) => [scan.lead, ...current]);
      setSelectedLeadId(scan.lead.id);
      setScanNotice(`${scan.productName} scan added: ${scan.report.recommendedOffer}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Demo scan failed.";
      setScanNotice(message);
    }
  }

  async function copyReply() {
    if (!selectedLead) return;
    await navigator.clipboard.writeText(selectedLead.reply);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  async function enhanceSelectedLead() {
    if (!selectedLead || aiLoading) return;

    setAiLoading(true);
    setAiNotice("Analyzing lead...");

    try {
      const response = await fetch("/api/ai/analyze-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead: selectedLead }),
      });
      const payload = (await response.json()) as { analysis?: LeadAiAnalysis; error?: string };

      if (!response.ok || !payload.analysis) {
        throw new Error(payload.error || "AI analysis failed.");
      }

      const analysis = payload.analysis;
      setLeads((current) =>
        current.map((lead) =>
          lead.id === selectedLead.id
            ? {
                ...lead,
                intent: analysis.intent,
                score: analysis.score,
                status: "reply-ready",
                summary: analysis.summary,
                reply: analysis.reply,
                followUp: analysis.followUp,
                risk: analysis.risk,
              }
            : lead,
        ),
      );
      setAiNotice(analysis.source === "openai" ? "OpenAI analysis applied" : "Demo AI fallback applied");
    } catch (error) {
      const message = error instanceof Error ? error.message : "AI analysis failed.";
      setAiNotice(message);
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8fb] text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-lg bg-slate-950 text-white">
              <Radar size={22} aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">IntentScout MVP</p>
              <h1 className="text-2xl font-semibold tracking-normal text-slate-950">Reddit buyer-intent workspace</h1>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <a className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-400" href="/api/alerts/daily-digest" title="Preview daily digest">
              <Bell size={16} aria-hidden="true" />
              Daily digest
            </a>
            <a className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-400" href="/api/exports/leads" title="Export lead CSV">
              <ArrowUpRight size={16} aria-hidden="true" />
              Export CSV
            </a>
            <a className="inline-flex h-10 items-center gap-2 rounded-md bg-slate-950 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800" href="/api/leads" title="View mock leads API">
              <ArrowUpRight size={16} aria-hidden="true" />
              API preview
            </a>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-5 px-4 py-6 sm:px-6 lg:grid-cols-[320px_minmax(0,1fr)_370px] lg:px-8">
        <aside className="space-y-5">
          <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Create monitor</h2>
              <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">{activeMonitors} active</span>
            </div>
            <form className="mt-4 space-y-3" onSubmit={addMonitor}>
              <Field label="Monitor name" value={draft.name} placeholder="AI CRM alternatives" onChange={(value) => setDraft((current) => ({ ...current, name: value }))} />
              <Field label="Keywords" value={draft.keywords} placeholder="HubSpot alternative, sales CRM" onChange={(value) => setDraft((current) => ({ ...current, keywords: value }))} />
              <Field label="Subreddits" value={draft.subreddits} placeholder="r/SaaS, r/sales" onChange={(value) => setDraft((current) => ({ ...current, subreddits: value }))} />
              <Field label="Competitors" value={draft.competitors} placeholder="HubSpot, Pipedrive" onChange={(value) => setDraft((current) => ({ ...current, competitors: value }))} />
              <label className="block text-xs font-medium text-slate-500" htmlFor="frequency">Alert frequency</label>
              <select
                id="frequency"
                value={draft.frequency}
                onChange={(event) => setDraft((current) => ({ ...current, frequency: event.target.value as MonitorFrequency }))}
                className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-slate-500"
              >
                <option value="instant">Instant</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
              <button className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-slate-950 px-3 text-sm font-semibold text-white hover:bg-slate-800" type="submit">
                <Plus size={15} aria-hidden="true" />
                Add monitor
              </button>
            </form>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Active monitors</h2>
            <div className="mt-4 space-y-3">
              {monitors.map((monitor) => (
                <article key={monitor.id} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{monitor.name}</p>
                      <p className="mt-1 text-xs text-slate-500">{monitor.subreddits.join(", ")} · {monitor.matchCount} matches</p>
                    </div>
                    <button onClick={() => toggleMonitor(monitor.id)} className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900" title={monitor.active ? "Pause monitor" : "Resume monitor"}>
                      {monitor.active ? <PauseCircle size={18} /> : <PlayCircle size={18} />}
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {monitor.keywords.slice(0, 3).map((keyword) => (
                      <span key={keyword} className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">{keyword}</span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </aside>

        <section className="space-y-5">
          <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-950">Client demo scan</h2>
                <p className="mt-1 text-sm text-slate-500">{scanNotice}</p>
              </div>
              <span className="inline-flex h-9 items-center gap-2 rounded-md bg-slate-100 px-3 text-xs font-semibold text-slate-700">
                <Globe2 size={14} aria-hidden="true" />
                Concierge-ready
              </span>
            </div>
            <form className="mt-4 grid gap-3 lg:grid-cols-2" onSubmit={runClientDemoScan}>
              <Field
                label="Product URL"
                value={clientProfile.productUrl}
                placeholder="acmecrm.com"
                onChange={(value) => setClientProfile((current) => ({ ...current, productUrl: value }))}
              />
              <Field
                label="Target customer"
                value={clientProfile.customer}
                placeholder="B2B SaaS founders"
                onChange={(value) => setClientProfile((current) => ({ ...current, customer: value }))}
              />
              <Field
                label="Competitors"
                value={clientProfile.competitors}
                placeholder="GummySearch, Syften"
                onChange={(value) => setClientProfile((current) => ({ ...current, competitors: value }))}
              />
              <div className="lg:col-span-2">
                <TextArea
                  label="Core problem"
                  value={clientProfile.problem}
                  placeholder="find high-intent Reddit posts before competitors do"
                  onChange={(value) => setClientProfile((current) => ({ ...current, problem: value }))}
                />
              </div>
              <button className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-slate-950 px-3 text-sm font-semibold text-white hover:bg-slate-800 lg:col-span-2" type="submit">
                <Sparkles size={15} aria-hidden="true" />
                Generate demo scan
              </button>
            </form>
            <div className="mt-3 flex flex-wrap gap-2">
              <a className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-slate-400" href="/api/reports/opportunity">
                <BarChart3 size={14} aria-hidden="true" />
                Opportunity report
              </a>
              <a className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-slate-400" href="/api/health">
                <ShieldCheck size={14} aria-hidden="true" />
                Health check
              </a>
            </div>
          </section>

          <div className="grid gap-3 sm:grid-cols-4">
            <Metric icon={<Target size={17} />} label="Hot leads" value={String(hotLeads)} detail="score 85+" />
            <Metric icon={<MessageSquareText size={17} />} label="Ready drafts" value={String(replyDrafts)} detail="awaiting approval" />
            <Metric icon={<CircleDollarSign size={17} />} label="Pipeline" value={`$${pipelineValue.toLocaleString()}`} detail="weighted ARR" />
            <Metric icon={<Users size={17} />} label="Converted" value={String(convertedLeads)} detail="this workspace" />
          </div>

          <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-200 p-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-950">Buyer-intent feed</h2>
                <p className="mt-1 text-sm text-slate-500">Ranked Reddit opportunities with status updates and reply guidance.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {filters.map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setActiveFilter(filter)}
                    className={`inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium transition ${
                      activeFilter === filter
                        ? "bg-slate-950 text-white"
                        : "border border-slate-300 bg-white text-slate-700 hover:border-slate-400"
                    }`}
                    title={`Filter feed by ${filter}`}
                  >
                    <Filter size={14} aria-hidden="true" />
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-200">
              {visibleLeads.map((lead) => (
                <button
                  key={lead.id}
                  onClick={() => setSelectedLeadId(lead.id)}
                  className={`block w-full p-4 text-left transition hover:bg-slate-50 ${selectedLead?.id === lead.id ? "bg-slate-50" : "bg-white"}`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-md px-2 py-1 text-xs font-bold ring-1 ${scoreTone(lead.score)}`}>{lead.score} {scoreLabel(lead.score)}</span>
                        <span className="text-xs font-medium text-slate-500">{lead.subreddit}</span>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500"><Clock3 size={13} />{lead.age}</span>
                        <span className="text-xs text-slate-400">{lead.comments} comments</span>
                      </div>
                      <h3 className="mt-2 text-base font-semibold leading-6 text-slate-950">{lead.title}</h3>
                      <p className="mt-1 text-sm leading-6 text-slate-600">{lead.summary}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {lead.matched.map((term) => (
                          <span key={term} className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">{term}</span>
                        ))}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-row gap-2 sm:flex-col sm:items-end">
                      <span className={`rounded-md px-2 py-1 text-xs font-semibold ring-1 ${statusTone(lead.status)}`}>{lead.status}</span>
                      <span className={`rounded-md px-2 py-1 text-xs font-semibold ring-1 ${riskTone(lead.risk)}`}>{lead.risk} risk</span>
                      <span className="rounded-md bg-violet-50 px-2 py-1 text-xs font-semibold text-violet-700 ring-1 ring-violet-200">{lead.value}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </section>

        <aside className="space-y-5">
          <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-950">Reply copilot</h2>
                <p className="mt-1 text-xs text-slate-500">Human-approved, subreddit-safe response draft.</p>
              </div>
              <button
                onClick={enhanceSelectedLead}
                disabled={aiLoading}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md bg-violet-600 px-3 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:bg-violet-300"
                title="Analyze selected lead with AI"
              >
                <Sparkles size={15} aria-hidden="true" />
                {aiLoading ? "Scoring" : "AI draft"}
              </button>
            </div>
            <p className="mt-3 rounded-md bg-violet-50 px-3 py-2 text-xs font-medium text-violet-700 ring-1 ring-violet-100">{aiNotice}</p>
            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-sm leading-6 text-slate-700">{selectedLead.reply}</p>
            </div>
            <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-xs font-semibold uppercase text-slate-400">Follow-up angle</p>
              <p className="mt-1 text-sm leading-6 text-slate-600">{selectedLead.followUp}</p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button onClick={() => updateLeadStatus(selectedLead.id, "replied")} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-slate-950 px-3 text-sm font-semibold text-white hover:bg-slate-800" title="Mark draft as replied">
                <Send size={15} aria-hidden="true" />
                Replied
              </button>
              <button onClick={copyReply} className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:border-slate-400" title="Copy reply draft">
                <Copy size={15} aria-hidden="true" />
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {statuses.map((status) => (
                <button key={status} onClick={() => updateLeadStatus(selectedLead.id, status)} className={`h-8 rounded-md px-2 text-xs font-semibold ring-1 transition ${selectedLead.status === status ? "bg-slate-950 text-white ring-slate-950" : statusTone(status)}`}>
                  {status}
                </button>
              ))}
            </div>
            <a href={selectedLead.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:border-slate-400">
              <ArrowUpRight size={15} aria-hidden="true" />
              Open Reddit thread
            </a>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-950">Plans to monetize</h2>
            <div className="mt-4 space-y-3">
              {plans.map((plan) => (
                <article key={plan.name} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{plan.name}</p>
                      <p className="text-xs text-slate-500">{plan.target}</p>
                    </div>
                    <span className="rounded-md bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">{plan.price}</span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-slate-500">{plan.limits.join(" · ")}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-950">Launch checklist</h2>
            <div className="mt-4 space-y-3">
              {launchTasks.map((task, index) => (
                <div key={task} className="flex gap-3">
                  {index < 2 ? <CheckCircle2 className="mt-0.5 text-emerald-600" size={17} /> : <ShieldCheck className="mt-0.5 text-sky-600" size={17} />}
                  <p className="text-sm leading-5 text-slate-600">{task}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-amber-200 bg-amber-50 p-4">
            <div className="flex gap-3">
              <AlertTriangle className="mt-0.5 shrink-0 text-amber-700" size={18} aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-amber-950">Compliance note</h2>
                <p className="mt-1 text-sm leading-6 text-amber-900">Before full automation, verify Reddit commercial data access and keep all replies human-approved.</p>
              </div>
            </div>
          </section>
        </aside>
      </section>
    </main>
  );
}

function Field({ label, value, placeholder, onChange }: { label: string; value: string; placeholder: string; onChange: (value: string) => void }) {
  const id = label.toLowerCase().replaceAll(" ", "-");

  return (
    <div>
      <label className="block text-xs font-medium text-slate-500" htmlFor={id}>{label}</label>
      <input
        id={id}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-slate-500"
      />
    </div>
  );
}

function TextArea({ label, value, placeholder, onChange }: { label: string; value: string; placeholder: string; onChange: (value: string) => void }) {
  const id = label.toLowerCase().replaceAll(" ", "-");

  return (
    <div>
      <label className="block text-xs font-medium text-slate-500" htmlFor={id}>{label}</label>
      <textarea
        id={id}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 min-h-20 w-full resize-y rounded-md border border-slate-300 bg-white px-3 py-2 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-slate-500"
      />
    </div>
  );
}

function Metric({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="flex size-8 items-center justify-center rounded-md bg-slate-100 text-slate-700">{icon}</span>
        <BarChart3 size={16} className="text-slate-400" aria-hidden="true" />
      </div>
      <p className="mt-4 text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-normal text-slate-950">{value}</p>
      <p className="mt-1 text-sm text-slate-500">{detail}</p>
    </div>
  );
}


