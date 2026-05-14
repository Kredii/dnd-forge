"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  RpgBadge,
  RpgFieldCard,
  RpgPanel,
  RpgPanelTitle,
  RpgProgressBar,
  RpgStatRow,
  RpgTabs,
} from "@/components/rpg-ui";
import type { CharacterSheetData, ItemBonus, Resource } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { calculateCharacterSheet } from "@/lib/rules/character-calculations";
import { calculateAgilityRules } from "@/lib/rules/agility-rules";

type CharacterTabsProps = {
  characterId: string;
  sheet: CharacterSheetData;
  characterName: string;
  summary: string | null;
};

type TabId = "character" | "combat" | "inventory" | "spells";
type EditableResourceId = "hp" | "mana" | "stamina";
type EditableCombatValueId = "fatigue";

function isTabId(value: string | null): value is TabId {
  return (
    value === "character" ||
    value === "combat" ||
    value === "inventory" ||
    value === "spells"
  );
}

function getBonusLabel(type: ItemBonus["type"]) {
  const labels: Record<ItemBonus["type"], string> = {
    hp: "HP",
    mana: "Mana",
    impale: "Impale",
    fatigue: "Fatigue",
    damage: "Damage",
    armor: "Armor",
    magic: "Magic",
    dodge: "Dodge",
    resist: "Resist",
    stamina: "Stamina",
    custom: "Custom",
  };

  return labels[type] ?? type;
}

function getLocalResourceValue(resources: Resource[], id: string) {
  return resources.find((resource) => resource.id === id);
}

function clampNumber(value: number, min: number, max: number) {
  if (Number.isNaN(value)) {
    return min;
  }

  return Math.min(Math.max(value, min), max);
}

function getSlotLabel(slotType?: string) {
  if (slotType === "magic_slot") return "Magický slot";
  if (slotType === "trinket") return "Trinket";

  return "Nezaberá slot";
}

function getEquipmentSlotLabel(slot?: string) {
  const labels: Record<string, string> = {
    none: "Bez equipment slotu",
    helmet: "Helma",
    chest: "Chest plate",
    legs: "Legs",
    boots: "Boots",
    gloves: "Gloves",
    weapon: "Weapon",
    shield: "Shield",
  };

  return labels[slot ?? "none"] ?? "Bez equipment slotu";
}

function getWeaponHandsLabel(hands?: string) {
  if (hands === "two_handed") return "Two handed";
  if (hands === "one_handed") return "One handed";

  return "";
}

function getStatIcon(label: string) {
  const normalizedLabel = label.toLowerCase();

  if (normalizedLabel.includes("sila")) return "⚔️";
  if (normalizedLabel.includes("odolnosť")) return "🛡️";
  if (normalizedLabel.includes("odolnost")) return "🛡️";
  if (normalizedLabel.includes("vitalita")) return "❤️";
  if (normalizedLabel.includes("obratnosť")) return "🦶";
  if (normalizedLabel.includes("obratnost")) return "🦶";
  if (normalizedLabel.includes("inteligencia")) return "🧠";
  if (normalizedLabel.includes("charizma")) return "✨";
  if (normalizedLabel.includes("vnímavosť")) return "👁️";
  if (normalizedLabel.includes("vnimavost")) return "👁️";
  if (normalizedLabel.includes("morálka")) return "🔥";
  if (normalizedLabel.includes("moralka")) return "🔥";
  if (normalizedLabel.includes("will")) return "🌀";

  return "◆";
}

function getStatValue(
  stats: CharacterSheetData["stats"] | undefined,
  aliases: string[]
) {
  const normalizedAliases = aliases.map((alias) => alias.toLowerCase());

  const found = (stats ?? []).find((stat) => {
    const id = stat.id?.toLowerCase?.() ?? "";
    const label = stat.label?.toLowerCase?.() ?? "";

    return normalizedAliases.includes(id) || normalizedAliases.includes(label);
  });

  return found?.value ?? 0;
}

function getItemArmorBonus(
  item: NonNullable<CharacterSheetData["inventory"]>[number]
) {
  return (item.bonuses ?? [])
    .filter((bonus) => bonus.type === "armor")
    .reduce((total, bonus) => total + (bonus.value ?? 0), 0);
}

function getArmorByBody(sheet: CharacterSheetData) {
  const equippedInventory = (sheet.inventory ?? []).filter(
    (item) => item.equipped === true
  );

  const getArmorForSlot = (
    slot: NonNullable<CharacterSheetData["inventory"]>[number]["equipmentSlot"]
  ) =>
    equippedInventory
      .filter((item) => item.equipmentSlot === slot)
      .reduce((total, item) => total + getItemArmorBonus(item), 0);

  const helmet = getArmorForSlot("helmet");
  const chest = getArmorForSlot("chest");
  const gloves = getArmorForSlot("gloves");
  const legs = getArmorForSlot("legs");
  const boots = getArmorForSlot("boots");

  return {
    helmet,
    chest,
    gloves,
    legs,
    boots,
    equipmentTotal: helmet + chest + gloves + legs + boots,
  };
}

function EditableResourcePanel({
  icon,
  label,
  resourceId,
  current,
  max,
  savingResource,
  onChange,
  onSave,
}: {
  icon: string;
  label: string;
  resourceId: EditableResourceId;
  current: number;
  max: number;
  savingResource: EditableResourceId | null;
  onChange: (
    resourceId: EditableResourceId,
    label: string,
    value: number
  ) => void;
  onSave: (
    resourceId: EditableResourceId,
    label: string,
    value: number,
    max: number
  ) => void;
}) {
  const resourceClassName =
    resourceId === "hp"
      ? "rpg-resource-hp"
      : resourceId === "mana"
        ? "rpg-resource-mana"
        : "border border-amber-700/30 bg-amber-500/5";

  return (
    <RpgPanel className={resourceClassName}>
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <span className="shrink-0 text-4xl leading-none">{icon}</span>
          <h2 className="text-2xl font-black leading-none text-white sm:text-3xl">
            {label}
          </h2>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 px-4 py-3">
          <input
            className="h-12 w-[86px] rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-center text-2xl font-black text-white outline-none transition focus:border-amber-500 disabled:opacity-60 sm:w-[100px]"
            type="number"
            min={0}
            max={max}
            value={current}
            disabled={savingResource === resourceId}
            onChange={(event) =>
              onChange(resourceId, label, Number(event.target.value))
            }
            onBlur={(event) =>
              onSave(resourceId, label, Number(event.currentTarget.value), max)
            }
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                onSave(
                  resourceId,
                  label,
                  Number(event.currentTarget.value),
                  max
                );
                event.currentTarget.blur();
              }
            }}
          />

          <span className="shrink-0 text-2xl font-black text-zinc-500">/</span>

          <span className="min-w-[64px] text-right text-2xl font-black text-white sm:min-w-[76px]">
            {max}
          </span>
        </div>
      </div>

      {savingResource === resourceId && (
        <p className="mt-3 text-xs text-zinc-500">Ukladám {label}...</p>
      )}
    </RpgPanel>
  );
}

function EditableFatiguePanel({
  current,
  limit,
  savingFatigue,
  onChange,
  onSave,
}: {
  current: number;
  limit: number;
  savingFatigue: EditableCombatValueId | null;
  onChange: (value: number) => void;
  onSave: (value: number) => void;
}) {
  return (
    <RpgPanel className="border border-zinc-800 bg-zinc-950/40">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <span className="shrink-0 text-4xl leading-none">💀</span>
          <h2 className="text-2xl font-black leading-none text-white sm:text-3xl">
            Fatigue
          </h2>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 px-4 py-3">
          <input
            className="h-12 w-[86px] rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-center text-2xl font-black text-white outline-none transition focus:border-amber-500 disabled:opacity-60 sm:w-[100px]"
            type="number"
            min={0}
            value={current}
            disabled={savingFatigue === "fatigue"}
            onChange={(event) => onChange(Number(event.target.value))}
            onBlur={(event) => onSave(Number(event.currentTarget.value))}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                onSave(Number(event.currentTarget.value));
                event.currentTarget.blur();
              }
            }}
          />

          <span className="shrink-0 text-2xl font-black text-zinc-500">/</span>

          <span className="min-w-[64px] text-right text-2xl font-black text-white sm:min-w-[76px]">
            {limit}
          </span>
        </div>
      </div>

      <p className="mt-3 text-xs leading-5 text-zinc-500">
        Limit = base fatigue + END breakpoint + item bonus.
      </p>

      {savingFatigue === "fatigue" && (
        <p className="mt-2 text-xs text-zinc-500">Ukladám Fatigue...</p>
      )}
    </RpgPanel>
  );
}

function BodyArmorPanel({
  armorByBody,
  globalArmor,
  finalArmor,
}: {
  armorByBody: ReturnType<typeof getArmorByBody>;
  globalArmor: number;
  finalArmor: number;
}) {
  const helmetFinal = globalArmor + armorByBody.helmet;
  const chestFinal = globalArmor + armorByBody.chest;
  const glovesFinal = globalArmor + armorByBody.gloves;
  const legsFinal = globalArmor + armorByBody.legs;
  const bootsFinal = globalArmor + armorByBody.boots;

  return (
    <div className="mt-5">
      <div className="rounded-3xl border border-amber-700/20 bg-zinc-900/50 p-4">
        <svg
          viewBox="0 0 360 460"
          className="h-[340px] w-full"
          role="img"
          aria-label="Armor body panel"
        >
          <defs>
            <linearGradient id="armorPanelGlow" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#18181b" stopOpacity="0.08" />
            </linearGradient>
          </defs>

          <rect
            x="8"
            y="8"
            width="344"
            height="444"
            rx="24"
            fill="url(#armorPanelGlow)"
            stroke="#92400e"
            strokeOpacity="0.35"
          />

          <circle
            cx="180"
            cy="70"
            r="34"
            fill="#18181b"
            stroke="#f59e0b"
            strokeOpacity="0.45"
            strokeWidth="3"
          />

          <text
            x="180"
            y="63"
            textAnchor="middle"
            fontSize="13"
            fill="#a1a1aa"
            fontWeight="700"
          >
            HELMA
          </text>

          <text
            x="180"
            y="86"
            textAnchor="middle"
            fontSize="24"
            fill="#ffffff"
            fontWeight="900"
          >
            {helmetFinal}
          </text>

          <path
            d="M126 128 L234 128 L260 250 L100 250 Z"
            fill="#18181b"
            stroke="#f59e0b"
            strokeOpacity="0.55"
            strokeWidth="3"
          />

          <text
            x="180"
            y="178"
            textAnchor="middle"
            fontSize="14"
            fill="#a1a1aa"
            fontWeight="700"
          >
            CHEST
          </text>

          <text
            x="180"
            y="208"
            textAnchor="middle"
            fontSize="34"
            fill="#ffffff"
            fontWeight="900"
          >
            {chestFinal}
          </text>

          <rect
            x="44"
            y="150"
            width="54"
            height="118"
            rx="18"
            fill="#18181b"
            stroke="#f59e0b"
            strokeOpacity="0.4"
            strokeWidth="3"
          />

          <rect
            x="262"
            y="150"
            width="54"
            height="118"
            rx="18"
            fill="#18181b"
            stroke="#f59e0b"
            strokeOpacity="0.4"
            strokeWidth="3"
          />

          <text
            x="71"
            y="202"
            textAnchor="middle"
            fontSize="11"
            fill="#a1a1aa"
            fontWeight="700"
          >
            GLOVES
          </text>

          <text
            x="71"
            y="230"
            textAnchor="middle"
            fontSize="24"
            fill="#ffffff"
            fontWeight="900"
          >
            {glovesFinal}
          </text>

          <text
            x="289"
            y="202"
            textAnchor="middle"
            fontSize="11"
            fill="#a1a1aa"
            fontWeight="700"
          >
            GLOVES
          </text>

          <text
            x="289"
            y="230"
            textAnchor="middle"
            fontSize="24"
            fill="#ffffff"
            fontWeight="900"
          >
            {glovesFinal}
          </text>

          <path
            d="M126 270 L170 270 L160 382 L104 382 Z"
            fill="#18181b"
            stroke="#f59e0b"
            strokeOpacity="0.4"
            strokeWidth="3"
          />

          <path
            d="M190 270 L234 270 L256 382 L200 382 Z"
            fill="#18181b"
            stroke="#f59e0b"
            strokeOpacity="0.4"
            strokeWidth="3"
          />

          <text
            x="180"
            y="322"
            textAnchor="middle"
            fontSize="13"
            fill="#a1a1aa"
            fontWeight="700"
          >
            LEGS
          </text>

          <text
            x="180"
            y="350"
            textAnchor="middle"
            fontSize="30"
            fill="#ffffff"
            fontWeight="900"
          >
            {legsFinal}
          </text>

          <rect
            x="90"
            y="392"
            width="74"
            height="36"
            rx="14"
            fill="#18181b"
            stroke="#f59e0b"
            strokeOpacity="0.4"
            strokeWidth="3"
          />

          <rect
            x="196"
            y="392"
            width="74"
            height="36"
            rx="14"
            fill="#18181b"
            stroke="#f59e0b"
            strokeOpacity="0.4"
            strokeWidth="3"
          />

          <text
            x="180"
            y="417"
            textAnchor="middle"
            fontSize="16"
            fill="#ffffff"
            fontWeight="900"
          >
            Boots {bootsFinal}
          </text>
        </svg>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <RpgFieldCard label="Globálny armor" value={globalArmor} />
        <RpgFieldCard label="Armor z gearu" value={armorByBody.equipmentTotal} />
        <RpgFieldCard label="Výsledný Armor" value={finalArmor} />
        <RpgFieldCard label="Logika" value="časť tela = global + gear" />
      </div>
    </div>
  );
}

function CombatSidebar({
  calculated,
  hpCurrent,
  manaCurrent,
  characterId,
}: {
  calculated: ReturnType<typeof calculateCharacterSheet>;
  hpCurrent: number;
  manaCurrent: number;
  characterId: string;
}) {
  return (
    <aside className="space-y-5 xl:sticky xl:top-8 xl:self-start">
      <RpgPanel>
        <RpgPanelTitle icon="⚔️" title="Útok" subtitle="Damage a zbrane" />

        <div className="mt-6 space-y-3">
          <RpgFieldCard
            icon="🗡️"
            label="Flat dmg"
            value={calculated.attack.finalFlatDamage}
          />

          <RpgFieldCard
            icon="🎲"
            label="Útočná kocka"
            value={
              calculated.attack.diceCount > 0 && calculated.attack.diceType
                ? `${calculated.attack.diceCount}${calculated.attack.diceType}`
                : "—"
            }
          />

          {calculated.attack.itemAttackDice.length > 0 && (
            <div className="rpg-card rounded-2xl p-4">
              <p className="text-[11px] font-black uppercase tracking-[0.2em] text-zinc-500">
                Zbrane
              </p>

              <div className="mt-3 space-y-2">
                {calculated.attack.itemAttackDice.map((itemDie, index) => (
                  <div
                    key={`${itemDie.itemName}-${index}`}
                    className="flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="text-zinc-300">{itemDie.itemName}</span>

                    <span className="font-black text-white">
                      {itemDie.diceCount}
                      {itemDie.diceType}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <RpgFieldCard
            icon="🏹"
            label="Impale"
            value={calculated.attack.impale}
          />
        </div>
      </RpgPanel>

      <RpgPanel>
        <RpgPanelTitle icon="🧭" title="Combat prehľad" />

        <div className="mt-5 space-y-3">
          <RpgStatRow
            icon="🗡️"
            label="Damage"
            value={calculated.attack.finalFlatDamage}
          />

          <RpgStatRow
            icon="🛡️"
            label="Armor"
            value={calculated.defenses.armor.final}
          />

          <RpgStatRow icon="❤️" label="HP" value={hpCurrent} />

          <RpgStatRow icon="🔮" label="Mana" value={manaCurrent} />
        </div>
      </RpgPanel>

      <RpgPanel>
        <RpgPanelTitle icon="⚡" title="Rýchle akcie" />

        <div className="mt-5 grid gap-3">
          <Link
            href={`/characters/${characterId}/edit?tab=combat`}
            className="rpg-button rpg-button-primary w-full"
          >
            ⚔️ Upraviť combat
          </Link>

          <Link
            href={`/characters/${characterId}/edit?tab=spells`}
            className="rpg-button w-full"
          >
            ✨ Použiť skill
          </Link>
        </div>
      </RpgPanel>
    </aside>
  );
}

function InventorySidebar({
  calculated,
  characterId,
}: {
  calculated: ReturnType<typeof calculateCharacterSheet>;
  characterId: string;
}) {
  return (
    <aside className="space-y-5 xl:sticky xl:top-8 xl:self-start">
      <RpgPanel>
        <RpgPanelTitle icon="🎒" title="Inventár prehľad" />

        <div className="mt-5 space-y-3">
          <RpgStatRow
            icon="🔮"
            label="Magické sloty"
            value={`${calculated.slots.usedMagicSlots} / ${calculated.slots.magicSlotLimit}`}
          />

          <RpgStatRow
            icon="💍"
            label="Trinkety"
            value={`${calculated.slots.usedTrinkets} / ${calculated.slots.trinketLimit}`}
          />

          <RpgStatRow
            icon="🖐️"
            label="Weapon ruky"
            value={`${calculated.slots.usedWeaponHands} / ${calculated.slots.weaponHandLimit}`}
          />
        </div>

        {!calculated.slots.isWeaponLoadoutValid && (
          <p className="mt-4 rounded-xl border border-red-900/70 bg-red-950/30 px-4 py-3 text-sm font-semibold text-red-300">
            Prekročený limit rúk pre weapon/shield.
          </p>
        )}
      </RpgPanel>

      <RpgPanel>
        <RpgPanelTitle icon="⚔️" title="Loadout" subtitle="Equipnuté itemy" />

        <div className="mt-5 space-y-3">
          <RpgStatRow
            icon="🛡️"
            label="Armor"
            value={calculated.defenses.armor.final}
          />

          <RpgStatRow
            icon="🗡️"
            label="Damage"
            value={calculated.attack.finalFlatDamage}
          />

          <RpgStatRow
            icon="🏹"
            label="Impale"
            value={calculated.attack.impale}
          />
        </div>
      </RpgPanel>

      <RpgPanel>
        <RpgPanelTitle icon="⚡" title="Rýchle akcie" />

        <div className="mt-5 grid gap-3">
          <Link
            href={`/characters/${characterId}/edit?tab=inventory`}
            className="rpg-button rpg-button-primary w-full"
          >
            🎒 Spravovať inventár
          </Link>

          <Link
            href={`/characters/${characterId}/edit?tab=inventory`}
            className="rpg-button w-full"
          >
            ⚔️ Skontrolovať loadout
          </Link>
        </div>
      </RpgPanel>
    </aside>
  );
}

function SpellbookSidebar({
  calculatedSheet,
  calculated,
  characterId,
}: {
  calculatedSheet: CharacterSheetData;
  calculated: ReturnType<typeof calculateCharacterSheet>;
  characterId: string;
}) {
  const spells = calculatedSheet.spellbook ?? [];
  const spellCount = spells.length;

  return (
    <aside className="space-y-5 xl:sticky xl:top-8 xl:self-start">
      <RpgPanel>
        <RpgPanelTitle icon="📖" title="Spellbook prehľad" />

        <div className="mt-5 space-y-3">
          <RpgStatRow icon="✨" label="Spelly / Ability" value={spellCount} />

          <RpgStatRow
            icon="🔮"
            label="Mana"
            value={calculated.resources.mana.finalMax}
          />

          <RpgStatRow
            icon="🧠"
            label="SHM"
            value={calculated.derived.intelligence.shm}
          />

          <RpgStatRow
            icon="🔁"
            label="Mana regen"
            value={calculated.derived.intelligence.regen}
          />
        </div>
      </RpgPanel>

      <RpgPanel>
        <RpgPanelTitle icon="🎚️" title="Magické limity" />

        <div className="mt-5 space-y-3">
          <RpgStatRow
            icon="🔮"
            label="Magické sloty"
            value={`${calculated.slots.usedMagicSlots} / ${calculated.slots.magicSlotLimit}`}
          />

          <RpgStatRow
            icon="💍"
            label="Trinkety"
            value={`${calculated.slots.usedTrinkets} / ${calculated.slots.trinketLimit}`}
          />
        </div>
      </RpgPanel>

      <RpgPanel>
        <RpgPanelTitle icon="⚡" title="Rýchle akcie" />

        <div className="mt-5 grid gap-3">
          <Link
            href={`/characters/${characterId}/edit?tab=spells`}
            className="rpg-button rpg-button-primary w-full"
          >
            📖 Spravovať spelly
          </Link>

          <Link
            href={`/characters/${characterId}/edit?tab=spells`}
            className="rpg-button w-full"
          >
            ✨ Použiť schopnosť
          </Link>
        </div>
      </RpgPanel>
    </aside>
  );
}

function CharacterSidebar({
  calculatedSheet,
  calculated,
  level,
  characterId,
}: {
  calculatedSheet: CharacterSheetData;
  calculated: ReturnType<typeof calculateCharacterSheet>;
  level: number;
  characterId: string;
}) {
  return (
    <aside className="space-y-5 xl:sticky xl:top-8 xl:self-start">
      <RpgPanel>
        <RpgPanelTitle icon="🧙" title="Character prehľad" />

        <div className="mt-5 space-y-3">
          <RpgStatRow icon="⭐" label="Level" value={level} />

          <RpgStatRow
            icon="🧬"
            label="Rasa"
            value={calculatedSheet.characterInfo?.race || "—"}
          />

          <RpgStatRow
            icon="⚜️"
            label="Class"
            value={calculatedSheet.characterInfo?.className || "—"}
          />

          <RpgStatRow
            icon="🏕️"
            label="Pôvod"
            value={calculatedSheet.origin || "—"}
          />

          <RpgStatRow
            icon="🔱"
            label="Archetyp"
            value={calculatedSheet.archetype || "—"}
          />
        </div>
      </RpgPanel>

      <RpgPanel>
        <RpgPanelTitle icon="✨" title="Progres" />

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-semibold text-zinc-400">
              {calculatedSheet.characterInfo?.exp ?? 0} EXP
            </span>

            <span className="font-semibold text-zinc-400">
              {calculatedSheet.characterInfo?.expToNextLevel ?? 100} EXP
            </span>
          </div>

          <RpgProgressBar
            value={calculatedSheet.characterInfo?.exp ?? 0}
            max={calculatedSheet.characterInfo?.expToNextLevel ?? 100}
          />
        </div>
      </RpgPanel>

      <RpgPanel>
        <RpgPanelTitle icon="🎚️" title="Sloty" />

        <div className="mt-5 space-y-3">
          <RpgStatRow
            icon="🔮"
            label="Magické sloty"
            value={`${calculated.slots.usedMagicSlots} / ${calculated.slots.magicSlotLimit}`}
          />

          <RpgStatRow
            icon="💍"
            label="Trinkety"
            value={`${calculated.slots.usedTrinkets} / ${calculated.slots.trinketLimit}`}
          />

          <RpgStatRow
            icon="🖐️"
            label="Weapon ruky"
            value={`${calculated.slots.usedWeaponHands} / ${calculated.slots.weaponHandLimit}`}
          />
        </div>

        {!calculated.slots.isWeaponLoadoutValid && (
          <p className="mt-4 rounded-xl border border-red-900/70 bg-red-950/30 px-4 py-3 text-sm font-semibold text-red-300">
            Prekročený limit rúk pre weapon/shield.
          </p>
        )}
      </RpgPanel>

      <RpgPanel>
        <RpgPanelTitle icon="⚡" title="Rýchle akcie" />

        <div className="mt-5 grid gap-3">
          <Link
            href={`/characters/${characterId}/edit?tab=character`}
            className="rpg-button rpg-button-primary w-full"
          >
            🧙 Upraviť character
          </Link>

          <Link
            href={`/characters/${characterId}/edit?tab=inventory`}
            className="rpg-button w-full"
          >
            🎒 Spravovať inventár
          </Link>
        </div>
      </RpgPanel>
    </aside>
  );
}

export default function CharacterTabs({
  characterId,
  sheet,
  characterName,
  summary,
}: CharacterTabsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);

    const activeTabParam = searchParams.get("tab");
const activeTab: TabId = isTabId(activeTabParam) ? activeTabParam : "character";
  const [localResources, setLocalResources] = useState<Resource[]>(
    sheet.resources ?? []
  );
  const [savingResource, setSavingResource] =
  useState<EditableResourceId | null>(null);
const [savingFatigue, setSavingFatigue] =
  useState<EditableCombatValueId | null>(null);
const [resourceError, setResourceError] = useState<string | null>(null);
const [localFatigue, setLocalFatigue] = useState(sheet.combat?.fatigue ?? 0);

  const calculatedSheet = useMemo<CharacterSheetData>(
  () => ({
    ...sheet,
    resources: localResources,
    combat: {
      ...sheet.combat,
      fatigue: localFatigue,
    },
  }),
  [sheet, localResources, localFatigue]
);

  const level = calculatedSheet.level ?? 1;
  const calculated = calculateCharacterSheet(calculatedSheet);

  const hp = getLocalResourceValue(localResources, "hp");
  const mana = getLocalResourceValue(localResources, "mana");
  const stamina = getLocalResourceValue(localResources, "stamina");

  const agilityValue = getStatValue(calculatedSheet.stats, [
    "agility",
    "obratnosť",
    "obratnost",
  ]);

  const agilityRules = calculateAgilityRules(agilityValue);
  const armorByBody = getArmorByBody(calculatedSheet);

  const globalArmorFromResilience =
    calculated.derived.resilience.flatArmorClass;
  const manualBaseArmor = calculated.defenses.armor.base;
  const globalArmor = manualBaseArmor + globalArmorFromResilience;

  const usesWillPower = (calculatedSheet.stats ?? []).some((stat) => {
    const normalizedId = stat.id?.toLowerCase?.() ?? "";
    const normalizedLabel = stat.label?.toLowerCase?.() ?? "";

    return (
      normalizedId === "willpower" ||
      normalizedId === "will-power" ||
      normalizedLabel === "will power" ||
      normalizedLabel === "willpower"
    );
  });

  const activeWillDerived = usesWillPower
    ? calculated.derived.willPower
    : calculated.derived.will;

  const activeWillLabel = usesWillPower ? "Will Power" : "Will";

  function updateLocalResourceCurrent(
  resourceId: EditableResourceId,
  label: string,
  current: number
) {
  setLocalResources((currentResources) => {
    const existingResource = currentResources.find(
      (resource) => resource.id === resourceId
    );

    if (!existingResource) {
      return [
        ...currentResources,
        {
          id: resourceId,
          label,
          current,
          max: 0,
        },
      ];
    }

    return currentResources.map((resource) =>
      resource.id === resourceId ? { ...resource, current } : resource
    );
  });
}

async function saveResourceCurrent(
  resourceId: EditableResourceId,
  label: string,
  value: number,
  maxValue: number
) {
  if (!characterId) {
    setResourceError("Chýba ID postavy. Skontroluj characterId v page.tsx.");
    return;
  }

  setSavingResource(resourceId);
  setResourceError(null);

  const safeCurrent = clampNumber(value, 0, maxValue);

  const hasResource = localResources.some(
    (resource) => resource.id === resourceId
  );

  const nextResources = hasResource
    ? localResources.map((resource) =>
        resource.id === resourceId
          ? {
              ...resource,
              current: safeCurrent,
            }
          : resource
      )
    : [
        ...localResources,
        {
          id: resourceId,
          label,
          current: safeCurrent,
          max: 0,
        },
      ];

  setLocalResources(nextResources);

  const nextSheetData: CharacterSheetData = {
    ...sheet,
    resources: nextResources,
    combat: {
      ...sheet.combat,
      fatigue: localFatigue,
    },
  };

  const { error } = await supabase
    .from("characters")
    .update({
      sheet_data: nextSheetData,
    })
    .eq("id", characterId);

  setSavingResource(null);

  if (error) {
    setResourceError(error.message);
    return;
  }

  router.refresh();
}

function updateLocalFatigue(value: number) {
  if (Number.isNaN(value)) {
    setLocalFatigue(0);
    return;
  }

  setLocalFatigue(Math.max(0, value));
}

async function saveFatigue(value: number) {
  if (!characterId) {
    setResourceError("Chýba ID postavy. Skontroluj characterId v page.tsx.");
    return;
  }

  setSavingFatigue("fatigue");
  setResourceError(null);

  const safeFatigue = Number.isNaN(value) ? 0 : Math.max(0, value);

  setLocalFatigue(safeFatigue);

  const nextSheetData: CharacterSheetData = {
    ...sheet,
    resources: localResources,
    combat: {
      ...sheet.combat,
      fatigue: safeFatigue,
    },
  };

  const { error } = await supabase
    .from("characters")
    .update({
      sheet_data: nextSheetData,
    })
    .eq("id", characterId);

  setSavingFatigue(null);

  if (error) {
    setResourceError(error.message);
    return;
  }

  router.refresh();
}

  const combatActionsLabel = (
    <span className="flex flex-col text-right leading-tight">
      <span>{agilityRules.combatActions}</span>
      <span className="text-xs font-semibold text-zinc-500">
        základ {agilityRules.baseCombatActions} + bonus{" "}
        {agilityRules.combatActionBonus}
      </span>
    </span>
  );

  const nonCombatActionsLabel = (
    <span className="flex flex-col text-right leading-tight">
      <span>{agilityRules.nonCombatActions}</span>
      <span className="text-xs font-semibold text-zinc-500">
        základ {agilityRules.baseNonCombatActions} + bonus{" "}
        {agilityRules.nonCombatActionBonus}
      </span>
    </span>
  );

const tabs = [
  { id: "character", label: "Character", icon: "🧙" },
  { id: "combat", label: "Combat", icon: "⚔️" },
  { id: "inventory", label: "Inventár", icon: "🎒" },
  { id: "spells", label: "Spell / Ability Book", icon: "📖" },
] as const;

function handleTabChange(tabId: TabId) {
  router.push(`/characters/${characterId}?tab=${tabId}`, {
    scroll: false,
  });
}

  return (
    <div className="mt-8">
      <RpgTabs tabs={tabs} activeTab={activeTab} onChange={handleTabChange} />

      {activeTab === "character" && (
        <section className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <RpgPanel>
            <div className="border-b border-amber-700/20 bg-gradient-to-r from-amber-900/20 via-transparent to-transparent px-1 pb-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="rpg-kicker">Character Sheet</p>

                  <h2 className="rpg-heading mt-2 text-4xl">
                    {characterName}
                  </h2>

                  <p className="rpg-subtitle mt-2 max-w-2xl">
                    {summary || "Tajomný dobrodruh bez známeho príbehu."}
                  </p>
                </div>

                <div className="grid min-w-[220px] grid-cols-2 gap-3">
                  <RpgFieldCard label="Level" value={level} />
                  <RpgFieldCard
                    label="Rasa"
                    value={calculatedSheet.characterInfo?.race || "—"}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              <RpgPanel>
                <RpgPanelTitle
                  icon="🧾"
                  title="Profil postavy"
                  subtitle="Základné informácie o hrdinovi"
                />

                <dl className="mt-6 grid gap-3 sm:grid-cols-2">
                  <RpgFieldCard label="Meno" value={characterName} />

                  <RpgFieldCard
                    label="Rasa"
                    value={calculatedSheet.characterInfo?.race || "—"}
                  />

                  <RpgFieldCard
                    label="Class"
                    value={calculatedSheet.characterInfo?.className || "—"}
                  />

                  <RpgFieldCard
                    label="Companion"
                    value={calculatedSheet.characterInfo?.companion || "—"}
                  />

                  <RpgFieldCard
                    label="Pôvod"
                    value={calculatedSheet.origin || "—"}
                  />

                  <RpgFieldCard
                    label="Archetyp"
                    value={calculatedSheet.archetype || "—"}
                  />
                </dl>
              </RpgPanel>

              <RpgPanel>
                <RpgPanelTitle
                  icon="📜"
                  title="RPG prehľad"
                  subtitle="Rýchly status postavy"
                />

                <p className="mt-5 whitespace-pre-wrap text-sm leading-6 text-zinc-400">
                  {summary || "Bez popisu"}
                </p>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <RpgFieldCard
                    icon="❤️"
                    label="HP"
                    value={calculated.resources.hp.finalMax}
                  />

                  <RpgFieldCard
                    icon="🔮"
                    label="Mana"
                    value={calculated.resources.mana.finalMax}
                  />

                  <RpgFieldCard
                    icon="🛡️"
                    label="Armor"
                    value={calculated.defenses.armor.final}
                  />

                  <RpgFieldCard
                    icon="🗡️"
                    label="Damage"
                    value={calculated.attack.finalFlatDamage}
                  />
                </div>
              </RpgPanel>
            </div>
          </RpgPanel>

          <CharacterSidebar
            calculatedSheet={calculatedSheet}
            calculated={calculated}
            level={level}
            characterId={characterId}
          />
        </section>
      )}

      {activeTab === "combat" && (
  <section className="mt-6 grid gap-5 xl:grid-cols-[280px_minmax(0,1fr)_320px]">
    <div className="xl:col-span-3">
      <RpgPanel>
        <RpgPanelTitle
          icon="⚔️"
          title="Combat snapshot"
          subtitle="Rýchly prehľad najdôležitejších bojových hodnôt"
        />

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          <RpgFieldCard
            icon="❤️"
            label="HP"
            value={`${hp?.current ?? 0} / ${calculated.resources.hp.finalMax}`}
          />

          <RpgFieldCard
            icon="🔮"
            label="Mana"
            value={`${mana?.current ?? 0} / ${calculated.resources.mana.finalMax}`}
          />

          <RpgFieldCard
            icon="🗡️"
            label="Damage"
            value={calculated.attack.finalFlatDamage}
          />

          <RpgFieldCard
            icon="🎲"
            label="Útočná kocka"
            value={
              calculated.attack.diceCount > 0 && calculated.attack.diceType
                ? `${calculated.attack.diceCount}${calculated.attack.diceType}`
                : "—"
            }
          />

          <RpgFieldCard
            icon="🛡️"
            label="Armor"
            value={calculated.defenses.armor.final}
          />

          <RpgFieldCard
            icon="💨"
            label="Dodge"
            value={calculated.defenses.dodge.final}
          />
        </div>
      </RpgPanel>
    </div>


    <RpgPanel className="xl:min-h-[620px]">
      <RpgPanelTitle
        icon="⚔️"
        title="Staty"
        subtitle="Základné atribúty"
      />

      <div className="mt-6 space-y-3">
        {(calculatedSheet.stats ?? []).map((stat) => (
          <RpgStatRow
            key={stat.id}
            icon={getStatIcon(stat.label)}
            label={stat.label}
            value={stat.value}
          />
        ))}
      </div>
    </RpgPanel>

          <section className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <EditableResourcePanel
                icon="❤️"
                label="HP"
                resourceId="hp"
                current={hp?.current ?? 0}
                max={calculated.resources.hp.finalMax}
                savingResource={savingResource}
                onChange={updateLocalResourceCurrent}
                onSave={saveResourceCurrent}
              />

              <EditableResourcePanel
                icon="🔮"
                label="Mana"
                resourceId="mana"
                current={mana?.current ?? 0}
                max={calculated.resources.mana.finalMax}
                savingResource={savingResource}
                onChange={updateLocalResourceCurrent}
                onSave={saveResourceCurrent}
              />
            </div>

            {resourceError && (
              <p className="rounded-xl border border-red-900 bg-red-950/30 px-4 py-3 text-sm text-red-300">
                {resourceError}
              </p>
            )}

            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-5">
  <EditableResourcePanel
    icon="⚡"
    label="Stamina"
    resourceId="stamina"
    current={stamina?.current ?? 0}
    max={calculated.resources.stamina.finalMax}
    savingResource={savingResource}
    onChange={updateLocalResourceCurrent}
    onSave={saveResourceCurrent}
  />

  <EditableFatiguePanel
    current={localFatigue}
    limit={calculated.resources.fatigue.final}
    savingFatigue={savingFatigue}
    onChange={updateLocalFatigue}
    onSave={saveFatigue}
  />
</div>

              <RpgPanel className="h-full">
                <RpgPanelTitle icon="🛡️" title="Obrana" />

                <div className="mt-5 space-y-3">
                  <RpgStatRow
                    icon="🛡️"
                    label="Armor"
                    value={calculated.defenses.armor.final}
                  />

                  <RpgStatRow
                    icon="🔮"
                    label="Magic"
                    value={calculated.defenses.magic.final}
                  />

                  <RpgStatRow
                    icon="💨"
                    label="Dodge"
                    value={calculated.defenses.dodge.final}
                  />

                  <RpgStatRow
                    icon="🧱"
                    label="Resist"
                    value={calculated.defenses.resist.final}
                  />
                </div>
              </RpgPanel>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <RpgPanel>
                <RpgPanelTitle
                  icon="🏃"
                  title="Akcie a iniciatíva"
                  subtitle="Odvodené z Obratnosti"
                />

                <div className="mt-5 space-y-3">
                  <RpgStatRow icon="⚔️" label="BA" value={combatActionsLabel} />

                  <RpgStatRow
                    icon="🎒"
                    label="NA"
                    value={nonCombatActionsLabel}
                  />

                  <RpgStatRow
                    icon="⏱️"
                    label="Iniciatíva"
                    value={agilityRules.initiative}
                  />

                  <RpgStatRow
                    icon="👣"
                    label="Pohyb"
                    value={agilityRules.movement}
                  />
                </div>
              </RpgPanel>

              <RpgPanel>
                <RpgPanelTitle
                  icon="🧍"
                  title="Armor na tele"
                  subtitle="Global armor + armor z equipnutého gearu"
                />

                <BodyArmorPanel
                  armorByBody={armorByBody}
                  globalArmor={globalArmor}
                  finalArmor={calculated.defenses.armor.final}
                />
              </RpgPanel>
            </div>

            <RpgPanel>
              <RpgPanelTitle
                icon="📜"
                title="Odvodené hodnoty"
                subtitle="Bonusy vypočítané zo statov podľa tabuľky"
              />

              <div className="mt-5 grid gap-3 md:grid-cols-2">
                <RpgStatRow
                  icon="❤️"
                  label="HP regen"
                  value={calculated.derived.vitality.regen}
                />

                <RpgStatRow
                  icon="🔮"
                  label="Mana regen"
                  value={calculated.derived.intelligence.regen}
                />

                <RpgStatRow
                  icon="🧠"
                  label="SHM"
                  value={calculated.derived.intelligence.shm}
                />

                <RpgStatRow
                  icon="✨"
                  label="SP/HP"
                  value={calculated.derived.charisma.spHp}
                />

                <RpgStatRow
                  icon="🌟"
                  label="SHP"
                  value={calculated.derived.charisma.shp}
                />

                <RpgStatRow
                  icon="🎯"
                  label="Mierenie"
                  value={calculated.derived.perception.aiming}
                />

                <RpgStatRow
                  icon="⚡"
                  label="Reakcia"
                  value={calculated.derived.perception.reaction}
                />

                <RpgStatRow
                  icon="🔥"
                  label="Fear/Terror"
                  value={calculated.derived.morale.fearTerror}
                />

                <RpgStatRow
                  icon="🛡️"
                  label={`${activeWillLabel} Shield`}
                  value={activeWillDerived.shield}
                />

                <RpgStatRow
                  icon="⭕"
                  label={`${activeWillLabel} Kruh`}
                  value={activeWillDerived.circle}
                />
              </div>
            </RpgPanel>
          </section>

          <CombatSidebar
            calculated={calculated}
            hpCurrent={hp?.current ?? 0}
            manaCurrent={mana?.current ?? 0}
            characterId={characterId}
          />
        </section>
      )}

      {activeTab === "inventory" && (
  <section className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
    <RpgPanel>
      <RpgPanelTitle
        icon="🎒"
        title="Inventár"
        subtitle="Predmety, bonusy, sloty a špeciálne efekty"
      />

      <div className="mt-6 space-y-4">
        {(calculatedSheet.inventory ?? []).length === 0 && (
          <p className="rounded-2xl border border-dashed border-zinc-800 p-5 text-sm text-zinc-400">
            Zatiaľ nemáš žiadne predmety.
          </p>
        )}

        {(calculatedSheet.inventory ?? []).map((item) => {
          const hasBonuses = (item.bonuses ?? []).length > 0;
          const hasAttack = (item.attackDiceCount ?? 0) > 0;
          const slotLabel = `${getSlotLabel(item.slotType)} x${
            item.slotCost ?? 1
          }`;

          return (
            <details
              key={item.id}
              open
              className={item.equipped ? "rpg-card-gold p-5" : "rpg-card p-5"}
            >
              <summary className="cursor-pointer list-none">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-lg text-zinc-400">▾</span>

                      <h3 className="text-xl font-black text-white">
                        {item.name || "Bez názvu"}
                      </h3>

                      {item.equipped && (
                        <RpgBadge variant="gold">EQUIPPED</RpgBadge>
                      )}

                      {hasBonuses && <RpgBadge>Bonusy</RpgBadge>}

                      {hasAttack && <RpgBadge>Attack</RpgBadge>}
                    </div>

                    <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-300">
                      {item.description || "Bez popisu"}
                    </p>
                  </div>

                  <div className="grid gap-2 text-right">
                    <RpgFieldCard label="Váha" value={item.weight ?? 0} />
                  </div>
                </div>
              </summary>

              <div className="mt-5">
                {item.specialEffect && (
                  <p className="rounded-2xl border border-amber-700/20 bg-amber-500/5 px-4 py-3 text-sm leading-6 text-amber-100/80">
                    <span className="font-bold text-amber-300">Efekt:</span>{" "}
                    {item.specialEffect}
                  </p>
                )}

                <div className="mt-4 grid gap-3 lg:grid-cols-3">
                  <RpgFieldCard label="Slot" value={slotLabel} />

                  <RpgFieldCard
                    label="Equipment"
                    value={
                      <>
                        {getEquipmentSlotLabel(item.equipmentSlot)}
                        {(item.equipmentSlot === "weapon" ||
                          item.equipmentSlot === "shield") &&
                          ` / ${getWeaponHandsLabel(item.weaponHands)}`}
                      </>
                    }
                  />

                  <RpgFieldCard
                    label="Attack"
                    value={
                      hasAttack
                        ? `${item.attackDiceCount}${item.attackDiceType || "d6"}`
                        : "—"
                    }
                  />
                </div>

                {hasBonuses && (
                  <div className="mt-4 flex flex-wrap gap-2 text-xs">
                    {(item.bonuses ?? []).map((bonus) => (
                      <RpgBadge key={bonus.id}>
                        {bonus.label || getBonusLabel(bonus.type)} +{bonus.value}
                      </RpgBadge>
                    ))}
                  </div>
                )}
              </div>
            </details>
          );
        })}
      </div>
    </RpgPanel>

    <InventorySidebar calculated={calculated} characterId={characterId} />
  </section>
)}

{activeTab === "spells" && (
  <section className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
    <RpgPanel>
      <RpgPanelTitle
        icon="📖"
        title="Spell / Ability Book"
        subtitle="Kúzla, schopnosti a ich účinky"
      />

      <div className="mt-6 space-y-4">
        {(calculatedSheet.spellbook ?? []).length === 0 && (
          <p className="rounded-2xl border border-dashed border-zinc-800 p-5 text-sm text-zinc-400">
            Zatiaľ nemáš žiadne spelly ani ability.
          </p>
        )}

        {(calculatedSheet.spellbook ?? []).map((spell) => {
          const hasDescription = (spell.description ?? "").trim().length > 0;

          return (
            <details
              key={spell.id}
              open
              className="rpg-card p-5"
            >
              <summary className="cursor-pointer list-none">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 flex-1 gap-4">
                    <div className="rpg-icon-box shrink-0">✨</div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-lg text-zinc-400">▾</span>

                        <h3 className="text-xl font-black text-white">
                          {spell.name || "Bez názvu"}
                        </h3>

                        <RpgBadge variant="blue">Spell / Ability</RpgBadge>

                        <RpgBadge>
                          {hasDescription ? "S popisom" : "Bez popisu"}
                        </RpgBadge>
                      </div>

                      <p className="mt-3 line-clamp-2 whitespace-pre-wrap text-sm leading-6 text-zinc-400">
                        {spell.description || "Bez popisu účinku."}
                      </p>
                    </div>
                  </div>
                </div>
              </summary>

              <div className="mt-5 rounded-2xl border border-amber-900/20 bg-zinc-950/60 p-4">
                <p className="whitespace-pre-wrap text-sm leading-6 text-zinc-300">
                  {spell.description || "Bez popisu účinku."}
                </p>
              </div>
            </details>
          );
        })}
      </div>
    </RpgPanel>

    <SpellbookSidebar
      calculatedSheet={calculatedSheet}
      calculated={calculated}
      characterId={characterId}
    />
  </section>
)}




    </div>
  );
}