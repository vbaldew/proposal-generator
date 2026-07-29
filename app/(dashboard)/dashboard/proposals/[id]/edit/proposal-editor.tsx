"use client";

import { useState } from "react";
import type { ProposalRow } from "@/lib/proposals/types";
import type { ProposalSection } from "@/lib/proposals/schema";

type EditableProposal = Pick<
  ProposalRow,
  | "id"
  | "title"
  | "client_name"
  | "client_email"
  | "status"
  | "content"
  | "total_amount"
  | "currency"
  | "deposit_percent"
  | "slug"
>;

function fieldClass() {
  return "block w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-500 focus:outline-none";
}

export function ProposalEditor({
  initialProposal,
}: {
  initialProposal: EditableProposal;
}) {
  const [proposal, setProposal] = useState(initialProposal);
  const [saveState, setSaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [publishState, setPublishState] = useState<
    "idle" | "publishing" | "error"
  >("idle");
  const [publishError, setPublishError] = useState("");
  const [copied, setCopied] = useState(false);

  function updateSection(sectionId: string, content: unknown) {
    setProposal((prev) => ({
      ...prev,
      content: prev.content.map((section) =>
        section.id === sectionId
          ? ({ ...section, content } as ProposalSection)
          : section,
      ),
    }));
  }

  async function handleSave() {
    setSaveState("saving");
    setErrorMessage("");

    const response = await fetch(`/api/proposals/${proposal.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: proposal.title,
        client_name: proposal.client_name,
        client_email: proposal.client_email,
        content: proposal.content,
        total_amount: proposal.total_amount,
        currency: proposal.currency,
        deposit_percent: proposal.deposit_percent,
      }),
    });

    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setSaveState("error");
      setErrorMessage(body.error ?? "Failed to save changes.");
      return;
    }

    setSaveState("saved");
  }

  async function handlePublish() {
    setPublishState("publishing");
    setPublishError("");

    const response = await fetch(`/api/proposals/${proposal.id}/publish`, {
      method: "POST",
    });

    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setPublishState("error");
      setPublishError(body.error ?? "Failed to publish proposal.");
      return;
    }

    const { slug } = await response.json();
    setProposal((p) => ({ ...p, slug, status: "published" }));
    setPublishState("idle");
  }

  function handleCopyLink() {
    if (!proposal.slug) return;
    navigator.clipboard.writeText(
      `${window.location.origin}/p/${proposal.slug}`,
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const sortedSections = [...proposal.content].sort(
    (a, b) => a.order - b.order,
  );

  return (
    <div className="mx-auto max-w-3xl pb-24">
      <div className="mb-8 space-y-4 rounded-xl border border-neutral-200 bg-white p-6">
        <div>
          <label className="block text-sm font-medium text-neutral-700">
            Proposal title
          </label>
          <input
            className={`mt-1 ${fieldClass()}`}
            value={proposal.title}
            onChange={(e) =>
              setProposal((p) => ({ ...p, title: e.target.value }))
            }
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-neutral-700">
              Client name
            </label>
            <input
              className={`mt-1 ${fieldClass()}`}
              value={proposal.client_name ?? ""}
              onChange={(e) =>
                setProposal((p) => ({ ...p, client_name: e.target.value }))
              }
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700">
              Client email
            </label>
            <input
              type="email"
              className={`mt-1 ${fieldClass()}`}
              value={proposal.client_email ?? ""}
              onChange={(e) =>
                setProposal((p) => ({ ...p, client_email: e.target.value }))
              }
            />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-neutral-700">
              Total amount
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              className={`mt-1 ${fieldClass()}`}
              value={proposal.total_amount ?? ""}
              onChange={(e) =>
                setProposal((p) => ({
                  ...p,
                  total_amount: e.target.value
                    ? Number(e.target.value)
                    : null,
                }))
              }
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700">
              Currency
            </label>
            <input
              className={`mt-1 ${fieldClass()}`}
              value={proposal.currency}
              onChange={(e) =>
                setProposal((p) => ({ ...p, currency: e.target.value }))
              }
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700">
              Deposit %{" "}
              <span className="font-normal text-neutral-400">
                (optional)
              </span>
            </label>
            <input
              type="number"
              min={0}
              max={100}
              className={`mt-1 ${fieldClass()}`}
              value={proposal.deposit_percent ?? ""}
              onChange={(e) =>
                setProposal((p) => ({
                  ...p,
                  deposit_percent: e.target.value
                    ? Number(e.target.value)
                    : null,
                }))
              }
            />
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {sortedSections.map((section) => (
          <SectionEditor
            key={section.id}
            section={section}
            onChange={(content) => updateSection(section.id, content)}
          />
        ))}
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-neutral-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <span className="text-sm text-neutral-500">
            {saveState === "saved" && "Saved."}
            {saveState === "error" && (
              <span className="text-red-600">{errorMessage}</span>
            )}
            {publishState === "error" && (
              <span className="text-red-600">{publishError}</span>
            )}
          </span>
          <div className="flex items-center gap-3">
            {proposal.slug && (
              <button
                onClick={handleCopyLink}
                className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
              >
                {copied ? "Copied!" : "Copy client link"}
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={saveState === "saving"}
              className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
            >
              {saveState === "saving" ? "Saving..." : "Save changes"}
            </button>
            {proposal.status === "draft" && (
              <button
                onClick={handlePublish}
                disabled={publishState === "publishing"}
                className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
              >
                {publishState === "publishing" ? "Publishing..." : "Publish"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionCard({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-6">
      <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-neutral-400">
        {label}
      </p>
      {children}
    </div>
  );
}

function SectionEditor({
  section,
  onChange,
}: {
  section: ProposalSection;
  onChange: (content: unknown) => void;
}) {
  switch (section.type) {
    case "cover":
      return (
        <SectionCard label="Cover">
          <div className="space-y-3">
            <input
              className={fieldClass()}
              placeholder="Project title"
              value={section.content.projectTitle}
              onChange={(e) =>
                onChange({ ...section.content, projectTitle: e.target.value })
              }
            />
            <input
              className={fieldClass()}
              placeholder="Tagline"
              value={section.content.tagline ?? ""}
              onChange={(e) =>
                onChange({ ...section.content, tagline: e.target.value })
              }
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                className={fieldClass()}
                placeholder="Prepared for"
                value={section.content.clientName}
                onChange={(e) =>
                  onChange({ ...section.content, clientName: e.target.value })
                }
              />
              <input
                className={fieldClass()}
                placeholder="Prepared by"
                value={section.content.preparedBy}
                onChange={(e) =>
                  onChange({ ...section.content, preparedBy: e.target.value })
                }
              />
            </div>
          </div>
        </SectionCard>
      );

    case "intro":
    case "terms":
      return (
        <SectionCard label={section.type === "intro" ? "Introduction" : "Terms"}>
          <div className="space-y-3">
            <input
              className={fieldClass()}
              placeholder="Heading"
              value={section.content.heading}
              onChange={(e) =>
                onChange({ ...section.content, heading: e.target.value })
              }
            />
            <textarea
              className={fieldClass()}
              rows={6}
              value={section.content.body}
              onChange={(e) =>
                onChange({ ...section.content, body: e.target.value })
              }
            />
          </div>
        </SectionCard>
      );

    case "scope_of_work":
      return (
        <SectionCard label="Scope of work">
          <div className="space-y-3">
            <input
              className={fieldClass()}
              placeholder="Heading"
              value={section.content.heading}
              onChange={(e) =>
                onChange({ ...section.content, heading: e.target.value })
              }
            />
            {section.content.items.map((item, i) => (
              <div
                key={i}
                className="space-y-2 rounded-md border border-neutral-200 p-3"
              >
                <input
                  className={fieldClass()}
                  placeholder="Deliverable title"
                  value={item.title}
                  onChange={(e) => {
                    const items = [...section.content.items];
                    items[i] = { ...item, title: e.target.value };
                    onChange({ ...section.content, items });
                  }}
                />
                <textarea
                  className={fieldClass()}
                  rows={2}
                  placeholder="Description"
                  value={item.description}
                  onChange={(e) => {
                    const items = [...section.content.items];
                    items[i] = { ...item, description: e.target.value };
                    onChange({ ...section.content, items });
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    const items = section.content.items.filter(
                      (_, idx) => idx !== i,
                    );
                    onChange({ ...section.content, items });
                  }}
                  className="text-xs text-red-600"
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...section.content,
                  items: [
                    ...section.content.items,
                    { title: "", description: "" },
                  ],
                })
              }
              className="text-sm text-neutral-600 hover:text-neutral-900"
            >
              + Add deliverable
            </button>
          </div>
        </SectionCard>
      );

    case "timeline":
      return (
        <SectionCard label="Timeline">
          <div className="space-y-3">
            <input
              className={fieldClass()}
              placeholder="Heading"
              value={section.content.heading}
              onChange={(e) =>
                onChange({ ...section.content, heading: e.target.value })
              }
            />
            {section.content.milestones.map((milestone, i) => (
              <div
                key={i}
                className="grid grid-cols-[1fr_auto] gap-2 rounded-md border border-neutral-200 p-3"
              >
                <div className="space-y-2">
                  <input
                    className={fieldClass()}
                    placeholder="Milestone"
                    value={milestone.label}
                    onChange={(e) => {
                      const milestones = [...section.content.milestones];
                      milestones[i] = { ...milestone, label: e.target.value };
                      onChange({ ...section.content, milestones });
                    }}
                  />
                  <input
                    className={fieldClass()}
                    placeholder="Duration (e.g. 1 week)"
                    value={milestone.duration}
                    onChange={(e) => {
                      const milestones = [...section.content.milestones];
                      milestones[i] = {
                        ...milestone,
                        duration: e.target.value,
                      };
                      onChange({ ...section.content, milestones });
                    }}
                  />
                  <textarea
                    className={fieldClass()}
                    rows={2}
                    placeholder="Description"
                    value={milestone.description}
                    onChange={(e) => {
                      const milestones = [...section.content.milestones];
                      milestones[i] = {
                        ...milestone,
                        description: e.target.value,
                      };
                      onChange({ ...section.content, milestones });
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const milestones = section.content.milestones.filter(
                      (_, idx) => idx !== i,
                    );
                    onChange({ ...section.content, milestones });
                  }}
                  className="text-xs text-red-600"
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...section.content,
                  milestones: [
                    ...section.content.milestones,
                    { label: "", duration: "", description: "" },
                  ],
                })
              }
              className="text-sm text-neutral-600 hover:text-neutral-900"
            >
              + Add milestone
            </button>
          </div>
        </SectionCard>
      );

    case "pricing": {
      const sum = section.content.lineItems.reduce(
        (acc, item) => acc + (item.amount || 0),
        0,
      );
      return (
        <SectionCard label="Pricing (display only — see Total amount above for what's actually charged)">
          <div className="space-y-3">
            <input
              className={fieldClass()}
              placeholder="Heading"
              value={section.content.heading}
              onChange={(e) =>
                onChange({ ...section.content, heading: e.target.value })
              }
            />
            {section.content.lineItems.map((item, i) => (
              <div key={i} className="flex gap-2">
                <input
                  className={fieldClass()}
                  placeholder="Description"
                  value={item.description}
                  onChange={(e) => {
                    const lineItems = [...section.content.lineItems];
                    lineItems[i] = { ...item, description: e.target.value };
                    onChange({ ...section.content, lineItems });
                  }}
                />
                <input
                  type="number"
                  className={`${fieldClass()} w-32`}
                  placeholder="Amount"
                  value={item.amount}
                  onChange={(e) => {
                    const lineItems = [...section.content.lineItems];
                    lineItems[i] = {
                      ...item,
                      amount: Number(e.target.value) || 0,
                    };
                    onChange({ ...section.content, lineItems });
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    const lineItems = section.content.lineItems.filter(
                      (_, idx) => idx !== i,
                    );
                    onChange({ ...section.content, lineItems });
                  }}
                  className="text-xs text-red-600"
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...section.content,
                  lineItems: [
                    ...section.content.lineItems,
                    { description: "", amount: 0 },
                  ],
                })
              }
              className="text-sm text-neutral-600 hover:text-neutral-900"
            >
              + Add line item
            </button>
            <p className="text-sm text-neutral-500">
              Line items total: {sum.toLocaleString()}
            </p>
            <textarea
              className={fieldClass()}
              rows={2}
              placeholder="Notes (optional)"
              value={section.content.notes ?? ""}
              onChange={(e) =>
                onChange({ ...section.content, notes: e.target.value })
              }
            />
          </div>
        </SectionCard>
      );
    }

    case "signature":
      return null;

    default:
      return null;
  }
}
