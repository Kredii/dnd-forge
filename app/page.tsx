import Link from "next/link";
import {
  RpgButton,
  RpgFieldCard,
  RpgPanel,
  RpgPanelTitle,
} from "@/components/rpg-ui";

export default function HomePage() {
  return (
    <main className="rpg-page min-h-screen px-6 py-12">
      <section className="rpg-container">
        <div className="rpg-shell overflow-hidden rounded-[2rem] p-5 sm:p-8">
          <section className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="flex min-h-[520px] flex-col justify-center">
              <p className="rpg-kicker">Homebrew RPG Tool</p>

              <h1 className="rpg-heading mt-4 max-w-4xl text-5xl sm:text-7xl">
                D&D Forge
              </h1>

              <p className="rpg-subtitle mt-6 max-w-2xl text-lg">
                Vytváraj a ukladaj vlastné character sheety pre tvoje
                homebrew pravidlá. Každý hráč vidí iba svoje postavy.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/register">
                  <RpgButton variant="primary">Vytvoriť účet</RpgButton>
                </Link>

                <Link href="/login">
                  <RpgButton>Prihlásiť sa</RpgButton>
                </Link>
              </div>

              <div className="mt-10 grid gap-4 sm:grid-cols-3">
                <RpgFieldCard icon="⚔️" label="Combat" value="Staty a útok" />
                <RpgFieldCard icon="🎒" label="Inventár" value="Gear a bonusy" />
                <RpgFieldCard icon="📖" label="Spellbook" value="Ability book" />
              </div>
            </div>

            <aside className="space-y-5 xl:sticky xl:top-8 xl:self-start">
              <RpgPanel>
                <RpgPanelTitle icon="🐉" title="Forge systém" />

                <div className="mt-5 space-y-3">
                  <RpgFieldCard label="Postavy" value="Private per user" />
                  <RpgFieldCard label="Ruleset" value="Homebrew ready" />
                  <RpgFieldCard label="UI" value="RPG dashboard" />
                </div>
              </RpgPanel>

              <RpgPanel>
                <RpgPanelTitle icon="✨" title="Čo vieš spravovať" />

                <div className="mt-5 space-y-3 text-sm leading-6 text-zinc-400">
                  <p>• základné informácie postavy</p>
                  <p>• staty, odvodené hodnoty, HP a manu</p>
                  <p>• inventár, equipnuté itemy a sloty</p>
                  <p>• spelly, ability a combat prehľad</p>
                </div>
              </RpgPanel>
            </aside>
          </section>
        </div>
      </section>
    </main>
  );
}