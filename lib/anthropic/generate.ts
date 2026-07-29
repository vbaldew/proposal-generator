import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { nanoid } from "nanoid";
import {
  GeneratedProposalSchema,
  type GeneratedProposal,
} from "@/lib/proposals/schema";
import type { ProposalSection } from "@/lib/proposals/schema";

const client = new Anthropic();

const SYSTEM_PROMPT = `You are an expert proposal writer helping a freelancer or small agency turn a short, informal description of a project into a polished, high-converting client proposal.

Write in a confident, specific, professional tone. Avoid generic filler ("we are passionate about excellence") — every sentence should reflect the actual project described. Prefer concrete deliverables and realistic timelines over vague promises.

Guidance per section:
- cover: a clear project title and a one-line tagline that captures the value being delivered.
- intro: 2-3 short paragraphs (as a single body string with blank lines between them) framing the client's problem, the proposed approach, and why this is the right fit.
- scope_of_work: 3-6 concrete, itemized deliverables. Each item needs a short title and a 1-2 sentence description.
- timeline: 3-5 realistic milestones with a duration estimate (e.g. "1 week", "2-3 days") and a short description.
- pricing: itemized line items with a description and a numeric amount (in whole currency units, e.g. 2500 for $2,500). If the input doesn't specify a budget, propose reasonable, defensible amounts for the described scope, and add a one-line note in "notes" saying these are estimates pending confirmation.
- terms: standard, brief payment and engagement terms (e.g. proposal validity period, revision policy, ownership/IP transfer on final payment). Keep it short and generic — do not invent specific payment percentages or due dates, since those are configured separately.

Respond only with the structured data — no commentary.`;

function toProposalSections(generated: GeneratedProposal): ProposalSection[] {
  const sections: ProposalSection[] = [
    { id: nanoid(), order: 0, type: "cover", content: generated.cover },
    { id: nanoid(), order: 1, type: "intro", content: generated.intro },
    {
      id: nanoid(),
      order: 2,
      type: "scope_of_work",
      content: generated.scope_of_work,
    },
    {
      id: nanoid(),
      order: 3,
      type: "timeline",
      content: generated.timeline,
    },
    { id: nanoid(), order: 4, type: "pricing", content: generated.pricing },
    { id: nanoid(), order: 5, type: "terms", content: generated.terms },
    { id: nanoid(), order: 6, type: "signature", content: {} },
  ];
  return sections;
}

export async function generateProposalDraft(
  description: string,
): Promise<ProposalSection[]> {
  const response = await client.messages.parse({
    model: "claude-opus-5",
    max_tokens: 8000,
    output_config: {
      effort: "medium",
      format: zodOutputFormat(GeneratedProposalSchema),
    },
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: description }],
  });

  if (!response.parsed_output) {
    throw new Error("Anthropic response did not include parsed output");
  }

  return toProposalSections(response.parsed_output);
}

export function suggestedTotalFromSections(
  sections: ProposalSection[],
): number {
  const pricing = sections.find((s) => s.type === "pricing");
  if (!pricing || pricing.type !== "pricing") return 0;
  return pricing.content.lineItems.reduce((sum, item) => sum + item.amount, 0);
}
