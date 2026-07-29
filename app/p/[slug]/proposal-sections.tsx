import type { ProposalSection } from "@/lib/proposals/schema";

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(amount);
  } catch {
    return `${amount} ${currency.toUpperCase()}`;
  }
}

function Prose({ text }: { text: string }) {
  return (
    <div className="space-y-4">
      {text
        .split(/\n{2,}/)
        .filter(Boolean)
        .map((paragraph, i) => (
          <p key={i} className="leading-relaxed text-neutral-700">
            {paragraph}
          </p>
        ))}
    </div>
  );
}

export function ProposalSectionView({
  section,
  currency,
}: {
  section: ProposalSection;
  currency: string;
}) {
  switch (section.type) {
    case "cover":
      return (
        <div className="border-b border-neutral-200 py-16 text-center">
          {section.content.tagline && (
            <p className="mb-3 text-sm font-medium uppercase tracking-wide text-neutral-400">
              {section.content.tagline}
            </p>
          )}
          <h1 className="text-4xl font-semibold text-neutral-900">
            {section.content.projectTitle}
          </h1>
          <div className="mt-6 flex flex-wrap justify-center gap-x-12 gap-y-4 text-sm text-neutral-500">
            <div>
              <p className="font-medium text-neutral-400">Prepared for</p>
              <p className="mt-1 text-neutral-800">
                {section.content.clientName}
              </p>
            </div>
            <div>
              <p className="font-medium text-neutral-400">Prepared by</p>
              <p className="mt-1 text-neutral-800">
                {section.content.preparedBy}
              </p>
            </div>
            <div>
              <p className="font-medium text-neutral-400">Date</p>
              <p className="mt-1 text-neutral-800">{section.content.date}</p>
            </div>
          </div>
        </div>
      );

    case "intro":
      return (
        <section className="border-b border-neutral-200 py-10">
          <h2 className="mb-4 text-xl font-semibold text-neutral-900">
            {section.content.heading}
          </h2>
          <Prose text={section.content.body} />
        </section>
      );

    case "scope_of_work":
      return (
        <section className="border-b border-neutral-200 py-10">
          <h2 className="mb-6 text-xl font-semibold text-neutral-900">
            {section.content.heading}
          </h2>
          <ul className="space-y-5">
            {section.content.items.map((item, i) => (
              <li key={i} className="flex gap-4">
                <span className="mt-1 flex h-6 w-6 flex-none items-center justify-center rounded-full bg-neutral-900 text-xs font-medium text-white">
                  {i + 1}
                </span>
                <div>
                  <p className="font-medium text-neutral-900">
                    {item.title}
                  </p>
                  <p className="mt-1 text-neutral-600">{item.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      );

    case "timeline":
      return (
        <section className="border-b border-neutral-200 py-10">
          <h2 className="mb-6 text-xl font-semibold text-neutral-900">
            {section.content.heading}
          </h2>
          <ol className="space-y-6 border-l border-neutral-200 pl-6">
            {section.content.milestones.map((milestone, i) => (
              <li key={i} className="relative">
                <span className="absolute -left-[29px] top-1 h-2.5 w-2.5 rounded-full bg-neutral-900" />
                <p className="font-medium text-neutral-900">
                  {milestone.label}{" "}
                  <span className="font-normal text-neutral-400">
                    · {milestone.duration}
                  </span>
                </p>
                <p className="mt-1 text-neutral-600">
                  {milestone.description}
                </p>
              </li>
            ))}
          </ol>
        </section>
      );

    case "pricing":
      return (
        <section className="border-b border-neutral-200 py-10">
          <h2 className="mb-6 text-xl font-semibold text-neutral-900">
            {section.content.heading}
          </h2>
          <div className="overflow-hidden rounded-lg border border-neutral-200">
            <table className="w-full text-sm">
              <tbody>
                {section.content.lineItems.map((item, i) => (
                  <tr
                    key={i}
                    className="border-b border-neutral-200 last:border-0"
                  >
                    <td className="px-4 py-3 text-neutral-700">
                      {item.description}
                    </td>
                    <td className="px-4 py-3 text-right text-neutral-700">
                      {formatMoney(item.amount, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {section.content.notes && (
            <p className="mt-3 text-sm text-neutral-500">
              {section.content.notes}
            </p>
          )}
        </section>
      );

    case "terms":
      return (
        <section className="py-10">
          <h2 className="mb-4 text-xl font-semibold text-neutral-900">
            {section.content.heading}
          </h2>
          <Prose text={section.content.body} />
        </section>
      );

    case "signature":
      return null;

    default:
      return null;
  }
}
