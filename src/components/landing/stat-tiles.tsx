import type { Dictionary } from "@/lib/i18n/dictionaries";
import { ClipboardList, Zap } from "./icons";
import { StatTile } from "./stat-tile";

/* Decorative icon per tile, in dictionary order: the questionnaire, then the instant result. */
const ICONS = [ClipboardList, Zap];

/*
 * Spec §3 "Section 3": the assessment at a glance — two StatTiles directly below the hero, side by side from md up.
 * On desktop the row rises 48 px over the hero's bottom edge. The section is a flow root so that negative margin
 * stays on the tile row instead of collapsing through and pulling this band's background over the hero.
 */
export function StatTiles({ t }: { t: Dictionary }) {
  return (
    <section aria-label={t.stats.label} className="q-noise relative isolate flow-root bg-bg-0 pb-16 lg:pb-24">
      <div className="q-container">
        <ul role="list" className="relative z-10 grid gap-4 md:grid-cols-2 md:gap-6 lg:-mt-12">
          {t.stats.items.map((item, i) => {
            const Icon = ICONS[i];
            return (
              <li key={item.label}>
                <StatTile
                  value={item.value}
                  label={item.label}
                  sub={item.sub}
                  countUp
                  icon={Icon ? <Icon /> : undefined}
                />
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
