"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { ChartColumn, House, Map as MapIcon, User, Wind } from "lucide-react";
import type { ComponentType } from "react";
import { cn } from "./cn";
import { haptics } from "./haptics";
import { TABS, isTabActive } from "./nav";
import { springSnappy } from "./motion";

const ICONS: Record<string, ComponentType<{ size?: number; strokeWidth?: number; "aria-hidden"?: boolean }>> = {
  "/": House,
  "/path": MapIcon,
  "/craving": Wind,
  "/stats": ChartColumn,
  "/me": User,
};

/**
 * Barre d'onglets du bas : Aujourd'hui, Parcours, bouton central lavande « J'ai envie » surélevé, Stats, Moi.
 * Rendue par le layout (app) ; masquée sur les routes plein écran (voir nav.ts).
 */
export function TabBar({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigation principale"
      className={cn(
        "relative z-20 shrink-0 border-t-2 border-mist bg-surface px-1 pb-[max(8px,env(safe-area-inset-bottom))] pt-1.5 pl-safe pr-safe",
        className,
      )}
    >
      <ul className="mx-auto flex max-w-lg items-end justify-around">
        {TABS.map((tab) => {
          const Icon = ICONS[tab.href] ?? House;
          const active = isTabActive(tab, pathname);
          if (tab.center) {
            return (
              <li key={tab.href} className="flex w-20 justify-center">
                <Link
                  href={tab.href}
                  onClick={() => haptics.soft()}
                  aria-label={tab.label}
                  aria-current={active ? "page" : undefined}
                  className="tap-none group -mt-7 flex min-h-[44px] flex-col items-center gap-0.5 outline-offset-4"
                >
                  <span className="flex h-[58px] w-[58px] items-center justify-center rounded-full bg-lav text-white shadow-edge-lav ring-4 ring-surface transition-transform duration-150 ease-spring group-active:translate-y-1 group-active:shadow-[0_1px_0_rgb(var(--lav-d))]">
                    <Icon size={28} strokeWidth={2.4} aria-hidden />
                  </span>
                  <span className="mt-1.5 font-display text-[11px] font-semibold leading-3 text-lav-text">{tab.label}</span>
                </Link>
              </li>
            );
          }
          return (
            <li key={tab.href} className="flex w-[4.5rem] justify-center">
              <Link
                href={tab.href}
                onClick={() => haptics.tap()}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "tap-none relative flex min-h-[52px] w-full flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 transition-colors",
                  active ? "text-mint-text" : "text-ink-2",
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="tab-pill"
                    transition={springSnappy}
                    className="absolute inset-x-1 inset-y-0.5 -z-10 rounded-2xl bg-mint-soft"
                    aria-hidden="true"
                  />
                ) : null}
                <Icon size={24} strokeWidth={active ? 2.6 : 2.1} aria-hidden />
                <span className="font-display text-[11px] font-semibold leading-3">{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
