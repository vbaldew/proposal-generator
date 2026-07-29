import { z } from "zod";

const CoverContentSchema = z.object({
  clientName: z.string(),
  projectTitle: z.string(),
  preparedBy: z.string(),
  tagline: z.string().optional(),
  date: z.string(),
});

const IntroContentSchema = z.object({
  heading: z.string(),
  body: z.string(),
});

const ScopeContentSchema = z.object({
  heading: z.string(),
  items: z.array(z.object({ title: z.string(), description: z.string() })),
});

const TimelineContentSchema = z.object({
  heading: z.string(),
  milestones: z.array(
    z.object({
      label: z.string(),
      duration: z.string(),
      description: z.string(),
    }),
  ),
});

const PricingContentSchema = z.object({
  heading: z.string(),
  lineItems: z.array(
    z.object({ description: z.string(), amount: z.number() }),
  ),
  notes: z.string().optional(),
});

const TermsContentSchema = z.object({
  heading: z.string(),
  body: z.string(),
});

// What we ask the model to produce: one fixed field per section type, no
// ids/ordering/signature placeholder. Fixed shape (vs. an array) guarantees
// every section type appears exactly once and removes any chance of the
// model reordering, duplicating, or dropping a section.
export const GeneratedProposalSchema = z.object({
  cover: CoverContentSchema,
  intro: IntroContentSchema,
  scope_of_work: ScopeContentSchema,
  timeline: TimelineContentSchema,
  pricing: PricingContentSchema,
  terms: TermsContentSchema,
});

export type GeneratedProposal = z.infer<typeof GeneratedProposalSchema>;

// The canonical stored/editable shape: an ordered array of typed sections,
// including the signature placeholder (its real state lives in the
// proposal_signatures table, not here). This is what `proposals.content`
// holds and what the editor and public page both render from.
export const ProposalSectionSchema = z.discriminatedUnion("type", [
  z.object({
    id: z.string(),
    order: z.number(),
    type: z.literal("cover"),
    content: CoverContentSchema,
  }),
  z.object({
    id: z.string(),
    order: z.number(),
    type: z.literal("intro"),
    content: IntroContentSchema,
  }),
  z.object({
    id: z.string(),
    order: z.number(),
    type: z.literal("scope_of_work"),
    content: ScopeContentSchema,
  }),
  z.object({
    id: z.string(),
    order: z.number(),
    type: z.literal("timeline"),
    content: TimelineContentSchema,
  }),
  z.object({
    id: z.string(),
    order: z.number(),
    type: z.literal("pricing"),
    content: PricingContentSchema,
  }),
  z.object({
    id: z.string(),
    order: z.number(),
    type: z.literal("terms"),
    content: TermsContentSchema,
  }),
  z.object({
    id: z.string(),
    order: z.number(),
    type: z.literal("signature"),
    content: z.object({}),
  }),
]);

export const ProposalSectionsSchema = z.array(ProposalSectionSchema);

export type ProposalSection = z.infer<typeof ProposalSectionSchema>;
export type ProposalSectionType = ProposalSection["type"];
