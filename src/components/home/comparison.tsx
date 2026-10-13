import { Check, XMark } from "@/components/ui/icons";
import { Eyebrow, SectionHeading } from "@/components/ui/section-heading";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { ComparisonChart } from "./comparison-chart";

const COLUMN_KEYS = ["vigor", "viagra", "cialis", "levitra"] as const;

function BoolMark({ value, highlight, yes, no }: { value: string; highlight: boolean; yes: string; no: string }) {
  return value === "yes" ? (
    <span className={`inline-grid size-7 place-items-center rounded-full ${highlight ? "bg-brand-600 text-white" : "bg-emerald-50 text-emerald-600"}`}>
      <Check className="size-4" strokeWidth={2.6} />
      <span className="sr-only">{yes}</span>
    </span>
  ) : (
    <span className="inline-grid size-7 place-items-center rounded-full bg-rose-50 text-rose-400">
      <XMark className="size-3.5" strokeWidth={2.6} />
      <span className="sr-only">{no}</span>
    </span>
  );
}

export function Comparison({ t }: { t: Dictionary }) {
  const c = t.comparison;
  return (
    <section id="compare" className="relative overflow-hidden bg-canvas py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading eyebrow={c.eyebrow} title={c.titleLine1} accent={c.titleAccent} subtitle={c.subtitle} layout="inline" />

        <div className="reveal mt-14 rounded-[2rem] bg-white p-6 shadow-card ring-1 ring-line sm:p-10">
          <Eyebrow>{c.chart.eyebrow}</Eyebrow>
          <h3 className="mt-3 font-display text-2xl font-extrabold tracking-[-0.03em] text-brand-600 sm:text-[32px]">
            {c.chart.title}
          </h3>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-soft">{c.chart.body}</p>
          <ComparisonChart labels={c.chart} />
        </div>

        <div className="reveal mt-8 overflow-hidden rounded-[2rem] bg-white shadow-card ring-1 ring-line">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-[14px]">
              <caption className="sr-only">{c.table.title}</caption>
              <thead>
                <tr>
                  <th scope="col" className="w-[34%] px-6 pb-5 pt-8 text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
                    {c.table.feature}
                  </th>
                  {COLUMN_KEYS.map((key, i) => (
                    <th
                      key={key}
                      scope="col"
                      className={`px-4 pb-5 pt-8 text-center ${i === 0 ? "relative bg-brand-600 text-white" : "text-ink"}`}
                    >
                      {i === 0 && (
                        <span className="absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em]">
                          {c.table.badge}
                        </span>
                      )}
                      <span className="font-display text-base font-extrabold tracking-tight">{c.chart.series[key]}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {c.table.rows.map((row) => (
                  <tr key={row.label} className="border-t border-line">
                    <th scope="row" className="px-6 py-4 font-medium text-ink">
                      {row.label}
                    </th>
                    {row.values.map((value, i) => (
                      <td
                        key={COLUMN_KEYS[i]}
                        className={`px-4 py-4 text-center ${i === 0 ? "bg-brand-50 font-bold text-brand-700" : "text-ink-soft"}`}
                      >
                        {row.type === "bool" ? (
                          <BoolMark value={value} highlight={i === 0} yes={c.table.yes} no={c.table.no} />
                        ) : (
                          value
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <p className="mt-6 max-w-4xl text-xs leading-relaxed text-muted">{c.footnote}</p>
      </div>
    </section>
  );
}
