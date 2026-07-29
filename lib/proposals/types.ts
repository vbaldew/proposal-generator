import type { ProposalSection } from "./schema";

export type ProposalStatus = "draft" | "published" | "signed" | "paid";

export interface ProposalRow {
  id: string;
  user_id: string;
  slug: string | null;
  title: string;
  client_name: string | null;
  client_email: string | null;
  status: ProposalStatus;
  content: ProposalSection[];
  total_amount: number | null;
  currency: string;
  deposit_percent: number | null;
  ai_generation_prompt: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}
