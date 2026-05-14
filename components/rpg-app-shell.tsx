"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

type AppShellActive =
  | "dashboard"
  | "character"
  | "combat"
  | "inventory"
  | "spells";

type RpgAppShellProps = {
  children: ReactNode;
  active?: AppShellActive;
  characterId?: string;
};

const navigationItems = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: "⌂",
  },
  {
    id: "character",
    label: "Character",
    icon: "♙",
  },
  {
    id: "combat",
    label: "Combat",
    icon: "⚔",
  },
  {
    id: "inventory",
    label: "Inventár",
    icon: "▣",
  },
  {
    id: "spells",
    label: "Spell / Ability Book",
    icon: "▤",
  },
] as const;

function isAppShellActive(value: string | null): value is AppShellActive {
  return (
    value === "dashboard" ||
    value === "character" ||
    value === "combat" ||
    value === "inventory" ||
    value === "spells"
  );
}

function getNavigationHref({
  itemId,
  characterId,
  isEditPage,
}: {
  itemId: (typeof navigationItems)[number]["id"];
  characterId?: string;
  isEditPage: boolean;
}) {
  if (itemId === "dashboard") {
    return "/dashboard";
  }

  if (!characterId) {
    return "/dashboard";
  }

  if (isEditPage) {
    return `/characters/${characterId}/edit?tab=${itemId}`;
  }

  return `/characters/${characterId}?tab=${itemId}`;
}

export function RpgAppShell({
  children,
  active = "dashboard",
  characterId,
}: RpgAppShellProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const isEditPage = pathname.includes("/edit");
  const tabFromUrl = searchParams.get("tab");

  const resolvedActive: AppShellActive = isAppShellActive(tabFromUrl)
    ? tabFromUrl
    : active;

  return (
    <main className="rpg-page min-h-screen">
      <aside className="fixed left-0 top-0 z-30 hidden h-screen w-24 border-r border-amber-900/30 bg-black/35 backdrop-blur-xl xl:block">
        <div className="flex h-20 items-center justify-center border-b border-amber-900/30">
          <Link
            href="/dashboard"
            className="flex h-12 w-12 items-center justify-center rounded-2xl text-3xl transition hover:bg-amber-500/10"
            aria-label="D&D Forge dashboard"
          >
            🐉
          </Link>
        </div>

        <nav className="mt-2">
          {navigationItems.map((item) => {
            const isActive = resolvedActive === item.id;
            const href = getNavigationHref({
              itemId: item.id,
              characterId,
              isEditPage,
            });

            return (
              <Link
                key={item.id}
                href={href}
                className={
                  isActive
                    ? "group relative flex min-h-20 flex-col items-center justify-center gap-2 border-l-2 border-amber-400 bg-amber-500/10 px-2 text-center text-xs font-bold text-amber-300"
                    : "group relative flex min-h-20 flex-col items-center justify-center gap-2 border-l-2 border-transparent px-2 text-center text-xs font-semibold text-zinc-300 transition hover:bg-amber-500/5 hover:text-amber-200"
                }
              >
                <span className="text-lg leading-none">{item.icon}</span>
                <span className="leading-tight">{item.label}</span>

                {isActive && (
                  <span className="absolute right-0 top-1/2 h-10 w-[3px] -translate-y-1/2 rounded-l-full bg-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.75)]" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 border-t border-amber-900/30">
          <Link
            href="/dashboard"
            className="flex min-h-20 flex-col items-center justify-center gap-2 px-2 text-center text-xs font-semibold text-zinc-400 transition hover:bg-amber-500/5 hover:text-amber-200"
          >
            <span className="text-lg leading-none">⚙</span>
            <span>Nastavenia</span>
          </Link>
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-amber-900/30 bg-black/35 backdrop-blur-xl xl:pl-24">
        <div className="flex h-20 items-center justify-between px-6">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 text-xl font-black text-amber-100"
          >
            <span className="text-3xl">🐉</span>
            <span>D&D Forge</span>
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-800 bg-zinc-950/70 text-zinc-400 transition hover:border-amber-700/60 hover:text-amber-200"
              aria-label="Theme"
            >
              ◊
            </button>

            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-800 bg-zinc-950/70 text-zinc-400 transition hover:border-amber-700/60 hover:text-amber-200"
              aria-label="Help"
            >
              ?
            </button>

            <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-amber-500/70 bg-amber-500/10 font-black text-amber-200">
              N
              <span className="absolute bottom-1 right-1 h-3 w-3 rounded-full border-2 border-black bg-emerald-400" />
            </div>
          </div>
        </div>
      </header>

      <div className="px-6 py-8 xl:pl-[8.5rem]">
        <div className="mx-auto w-full max-w-[1440px]">{children}</div>
      </div>
    </main>
  );
}