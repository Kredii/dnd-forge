"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  RpgButton,
  RpgErrorMessage,
  RpgFieldLabel,
  RpgInput,
  RpgPanel,
  RpgPanelTitle,
  RpgSectionHeader,
  RpgTextarea,
} from "@/components/rpg-ui";
import { createClient } from "@/lib/supabase/client";
import type { CharacterSheetData } from "@/lib/types";

const initialSheetData: CharacterSheetData = {
  origin: "",
  archetype: "",
  level: 1,
  stats: [
    { id: "strength", label: "Sila", value: 0, locked: true },
    { id: "resilience", label: "Odolnosť", value: 0, locked: true },
    { id: "vitality", label: "Vitalita", value: 0, locked: true },
    { id: "agility", label: "Obratnosť", value: 0, locked: true },
    { id: "intelligence", label: "Inteligencia", value: 0, locked: true },
    { id: "charisma", label: "Charizma", value: 0, locked: true },
    { id: "perception", label: "Vnímavosť", value: 0, locked: true },
    { id: "morale", label: "Morálka", value: 0, locked: true },
    { id: "will", label: "Will", value: 0, locked: true },
  ],
  resources: [
    { id: "hp", label: "HP", current: 10, max: 10 },
    { id: "mana", label: "Mana", current: 20, max: 20 },
    { id: "stamina", label: "Stamina", current: 4, max: 4 },
  ],
  defenses: {
    armor: 0,
    magic: 0,
    dodge: 0,
    resist: 0,
  },
  characteristics: [],
  notes: "",
  characterInfo: {
    race: "",
    exp: 0,
    expToNextLevel: 100,
    companion: "",
    className: "",
  },
  combat: {
    fatigue: 0,
    attack: {
      flatDamage: 0,
      diceCount: 0,
      diceType: "",
    },
  },
  inventory: [],
  spellbook: [],
};

export default function NewCharacterPage() {
  const router = useRouter();
  const supabase = createClient();

  const [name, setName] = useState("");
  const [summary, setSummary] = useState("");
  const [origin, setOrigin] = useState("");
  const [archetype, setArchetype] = useState("");
  const [level, setLevel] = useState(1);
  const [race, setRace] = useState("");
  const [className, setClassName] = useState("");
  const [companion, setCompanion] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      setLoading(false);
      setError("Musíš byť prihlásený.");
      return;
    }

    const sheetData: CharacterSheetData = {
      ...initialSheetData,
      origin,
      archetype,
      level,
      notes,
      characterInfo: {
        ...initialSheetData.characterInfo,
        race,
        className,
        companion,
      },
    };

    const { data, error } = await supabase
      .from("characters")
      .insert({
        user_id: user.id,
        name,
        summary,
        sheet_data: sheetData,
      })
      .select("id")
      .single();

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.push(`/characters/${data.id}`);
    router.refresh();
  }

  return (
    <main className="rpg-page px-6 py-8">
      <section className="rpg-container">
        <form
          onSubmit={handleCreate}
          className="rpg-shell rounded-[2rem] p-5 sm:p-7"
        >
          <RpgSectionHeader
            kicker="New Character"
            title="Nová postava"
            subtitle="Vytvor základný homebrew character sheet a potom ho doladíš v editore."
            action={
              <Link href="/dashboard">
                <RpgButton>Späť na dashboard</RpgButton>
              </Link>
            }
          />

          <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <RpgPanel>
              <RpgPanelTitle
                icon="🧙"
                title="Základ postavy"
                subtitle="Meno, popis, pôvod a class"
              />

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <RpgFieldLabel>Meno postavy</RpgFieldLabel>
                  <RpgInput
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                  />
                </div>

                <div>
                  <RpgFieldLabel>Rasa</RpgFieldLabel>
                  <RpgInput
                    value={race}
                    onChange={(event) => setRace(event.target.value)}
                  />
                </div>

                <div>
                  <RpgFieldLabel>Class</RpgFieldLabel>
                  <RpgInput
                    value={className}
                    onChange={(event) => setClassName(event.target.value)}
                  />
                </div>

                <div>
                  <RpgFieldLabel>Companion</RpgFieldLabel>
                  <RpgInput
                    value={companion}
                    onChange={(event) => setCompanion(event.target.value)}
                  />
                </div>

                <div>
                  <RpgFieldLabel>Pôvod</RpgFieldLabel>
                  <RpgInput
                    value={origin}
                    onChange={(event) => setOrigin(event.target.value)}
                  />
                </div>

                <div>
                  <RpgFieldLabel>Archetyp</RpgFieldLabel>
                  <RpgInput
                    value={archetype}
                    onChange={(event) => setArchetype(event.target.value)}
                  />
                </div>

                <div>
                  <RpgFieldLabel>Level</RpgFieldLabel>
                  <RpgInput
                    type="number"
                    min={1}
                    value={level}
                    onChange={(event) => setLevel(Number(event.target.value))}
                  />
                </div>
              </div>

              <div className="mt-4">
                <RpgFieldLabel>Krátky popis</RpgFieldLabel>
                <RpgTextarea
                  className="min-h-24"
                  value={summary}
                  onChange={(event) => setSummary(event.target.value)}
                />
              </div>

              <div className="mt-4">
                <RpgFieldLabel>Poznámky</RpgFieldLabel>
                <RpgTextarea
                  className="min-h-32"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </div>
            </RpgPanel>

            <aside className="space-y-5 xl:sticky xl:top-8 xl:self-start">
              <RpgPanel>
                <RpgPanelTitle icon="📜" title="Predvolený sheet" />

                <div className="mt-5 space-y-3 text-sm leading-6 text-zinc-400">
                  <p>Postava sa vytvorí s fixnými statmi od 0.</p>
                  <p>HP, Mana a Stamina budú pripravené ako základné zdroje.</p>
                  <p>Inventár a spellbook môžeš doplniť po vytvorení.</p>
                </div>
              </RpgPanel>

              <RpgPanel>
                <RpgPanelTitle icon="⚡" title="Rýchla kontrola" />

                <div className="mt-5 grid gap-3">
                  <div className="rpg-card rounded-2xl px-4 py-3">
                    <p className="text-[11px] font-black uppercase tracking-[0.2em] text-zinc-500">
                      Level
                    </p>
                    <p className="mt-1 text-xl font-black text-white">
                      {level}
                    </p>
                  </div>

                  <div className="rpg-card rounded-2xl px-4 py-3">
                    <p className="text-[11px] font-black uppercase tracking-[0.2em] text-zinc-500">
                      Rasa
                    </p>
                    <p className="mt-1 text-xl font-black text-white">
                      {race || "—"}
                    </p>
                  </div>

                  <div className="rpg-card rounded-2xl px-4 py-3">
                    <p className="text-[11px] font-black uppercase tracking-[0.2em] text-zinc-500">
                      Class
                    </p>
                    <p className="mt-1 text-xl font-black text-white">
                      {className || "—"}
                    </p>
                  </div>
                </div>
              </RpgPanel>
            </aside>
          </div>

          {error && <RpgErrorMessage>{error}</RpgErrorMessage>}

          <div className="mt-6 flex flex-wrap gap-3 border-t border-amber-900/30 pt-5">
            <RpgButton type="submit" variant="primary" disabled={loading}>
              {loading ? "Ukladám..." : "Vytvoriť postavu"}
            </RpgButton>

            <Link href="/dashboard">
              <RpgButton>Zrušiť</RpgButton>
            </Link>
          </div>
        </form>
      </section>
    </main>
  );
}