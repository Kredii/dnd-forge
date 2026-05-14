import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { RpgAppShell } from "@/components/rpg-app-shell";
import { RpgButton, RpgSectionHeader } from "@/components/rpg-ui";
import { createClient } from "@/lib/supabase/server";
import type { Character } from "@/lib/types";
import CharacterTabs from "./character-tabs";

type PageTab = "character" | "combat" | "inventory" | "spells";

function getValidTab(tab?: string): PageTab {
  if (
    tab === "character" ||
    tab === "combat" ||
    tab === "inventory" ||
    tab === "spells"
  ) {
    return tab;
  }

  return "character";
}

export default async function CharacterDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const activeTab = getValidTab(resolvedSearchParams.tab);

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data, error } = await supabase
    .from("characters")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) {
    notFound();
  }

  const character = data as Character;
  const sheet = character.sheet_data;

  return (
    <RpgAppShell active={activeTab} characterId={character.id}>
      <div className="rpg-shell rounded-[2rem] p-5 sm:p-7">
        <RpgSectionHeader
          kicker="Character Detail"
          title={character.name}
          subtitle={character.summary || "Bez popisu"}
          action={
            <Link href={`/characters/${character.id}/edit?tab=${activeTab}`}>
              <RpgButton variant="primary">Upraviť</RpgButton>
            </Link>
          }
        />

        <Link
          href="/dashboard"
          className="mt-4 inline-flex text-sm font-semibold text-zinc-500 transition hover:text-amber-300"
        >
          ← Dashboard
        </Link>

        <CharacterTabs
          characterId={character.id}
          sheet={sheet}
          characterName={character.name}
          summary={character.summary}
        />
      </div>
    </RpgAppShell>
  );
}