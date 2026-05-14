import Link from "next/link";
import { redirect } from "next/navigation";
import { RpgAppShell } from "@/components/rpg-app-shell";
import {
  RpgButton,
  RpgEmptyState,
  RpgFieldCard,
  RpgPanel,
  RpgPanelTitle,
  RpgSectionHeader,
} from "@/components/rpg-ui";
import { createClient } from "@/lib/supabase/server";
import type { Character } from "@/lib/types";
import LogoutButton from "./logout-button";

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: characters, error } = await supabase
    .from("characters")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const characterList = (characters ?? []) as Character[];

  return (
    <RpgAppShell active="dashboard">
      <div className="rpg-shell rounded-[2rem] p-5 sm:p-7">
        <RpgSectionHeader
          kicker="D&D Forge"
          title="Moje postavy"
          subtitle="Prehľad tvojich homebrew character sheetov."
          action={
            <div className="flex flex-wrap gap-3">
              <Link href="/characters/new">
                <RpgButton variant="primary">Nová postava</RpgButton>
              </Link>

              <LogoutButton />
            </div>
          }
        />

        <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <section>
            {characterList.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {characterList.map((character) => {
                  const sheet = character.sheet_data;
                  const level = sheet.level ?? 1;
                  const race = sheet.characterInfo?.race || "—";
                  const className = sheet.characterInfo?.className || "—";

                  return (
                    <Link
                      key={character.id}
                      href={`/characters/${character.id}`}
                      className="group block"
                    >
                      <article className="rpg-card h-full rounded-[1.5rem] p-5 transition group-hover:border-amber-500/60 group-hover:shadow-[0_0_32px_rgba(245,158,11,0.12)]">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <p className="rpg-kicker">Character Sheet</p>

                            <h2 className="mt-2 truncate text-2xl font-black tracking-tight text-zinc-100 group-hover:text-amber-200">
                              {character.name}
                            </h2>

                            <p className="mt-2 line-clamp-3 text-sm leading-6 text-zinc-400">
                              {character.summary || "Bez popisu"}
                            </p>
                          </div>

                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-amber-700/40 bg-amber-500/10 text-2xl">
                            🧙
                          </div>
                        </div>

                        <div className="mt-5 grid gap-3 sm:grid-cols-3">
                          <RpgFieldCard label="Level" value={level} />
                          <RpgFieldCard label="Rasa" value={race} />
                          <RpgFieldCard label="Class" value={className} />
                        </div>

                        <p className="mt-5 text-xs font-semibold text-zinc-600">
                          Upravené:{" "}
                          {new Date(character.updated_at).toLocaleDateString(
                            "sk-SK"
                          )}
                        </p>
                      </article>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <RpgEmptyState
                icon="🐉"
                title="Zatiaľ nemáš žiadnu postavu."
                subtitle="Začni vytvorením prvého homebrew character sheetu."
                action={
                  <Link href="/characters/new">
                    <RpgButton variant="primary">
                      Vytvoriť prvú postavu
                    </RpgButton>
                  </Link>
                }
              />
            )}
          </section>

          <aside className="space-y-5 xl:sticky xl:top-8 xl:self-start">
            <RpgPanel>
              <RpgPanelTitle icon="📚" title="Knižnica postáv" />

              <div className="mt-5 space-y-3">
                <RpgFieldCard
                  icon="🧙"
                  label="Počet postáv"
                  value={characterList.length}
                />

                <RpgFieldCard
                  icon="⚔️"
                  label="Aktívny systém"
                  value="Homebrew"
                />

                <RpgFieldCard
                  icon="🔒"
                  label="Prístup"
                  value="Private"
                />
              </div>
            </RpgPanel>

            <RpgPanel>
              <RpgPanelTitle icon="⚡" title="Rýchle akcie" />

              <div className="mt-5 grid gap-3">
                <Link href="/characters/new">
                  <RpgButton variant="primary" className="w-full">
                    ✨ Nová postava
                  </RpgButton>
                </Link>

                <LogoutButton />
              </div>
            </RpgPanel>
          </aside>
        </div>
      </div>
    </RpgAppShell>
  );
}