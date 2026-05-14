"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { RpgAppShell } from "@/components/rpg-app-shell";
import {
  RpgButton,
  RpgEmptyState,
  RpgErrorMessage,
  RpgFieldLabel,
  RpgInput,
  RpgPanel,
  RpgPanelTitle,
  RpgSectionHeader,
  RpgSelect,
  RpgTextarea,
} from "@/components/rpg-ui";
import { createClient } from "@/lib/supabase/client";
import type {
  Character,
  CharacterInfo,
  CharacterSheetData,
  CombatData,
  DefenseStats,
  EquipmentSlot,
  InventoryItem,
  ItemBonus,
  Resource,
  SpellOrAbility,
  Stat,
  WeaponHands,
} from "@/lib/types";

type EditTab = "character" | "combat" | "inventory" | "spells";
type BonusType = ItemBonus["type"];
type SlotType = NonNullable<InventoryItem["slotType"]>;
type InventoryFilter = "all" | "equipped" | "unequipped" | "slotted" | "bonus";
type SpellFilter = "all" | "filled" | "empty";

function isEditTab(value: string | null): value is EditTab {
  return (
    value === "character" ||
    value === "combat" ||
    value === "inventory" ||
    value === "spells"
  );
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const FIXED_STAT_ORDER = [
  { id: "strength", label: "Sila" },
  { id: "resilience", label: "Odolnosť" },
  { id: "vitality", label: "Vitalita" },
  { id: "agility", label: "Obratnosť" },
  { id: "intelligence", label: "Inteligencia" },
  { id: "charisma", label: "Charizma" },
  { id: "perception", label: "Vnímavosť" },
  { id: "morale", label: "Morálka" },
  { id: "will", label: "Will" },
];

const BONUS_TYPES: { value: BonusType; label: string }[] = [
  { value: "hp", label: "HP" },
  { value: "mana", label: "Mana" },
  { value: "impale", label: "Impale" },
  { value: "fatigue", label: "Fatigue" },
  { value: "damage", label: "Damage" },
  { value: "armor", label: "Armor" },
  { value: "magic", label: "Magic" },
  { value: "dodge", label: "Dodge" },
  { value: "resist", label: "Resist" },
  { value: "stamina", label: "Stamina" },
  { value: "custom", label: "Custom" },
];

const SLOT_TYPES: { value: SlotType; label: string }[] = [
  { value: "none", label: "Nezaberá slot" },
  { value: "magic_slot", label: "Magický slot" },
  { value: "trinket", label: "Trinket" },
];

const EQUIPMENT_SLOTS: { value: EquipmentSlot; label: string }[] = [
  { value: "none", label: "Bez equipment slotu" },
  { value: "helmet", label: "Helma" },
  { value: "chest", label: "Chest plate" },
  { value: "legs", label: "Legs" },
  { value: "boots", label: "Boots" },
  { value: "gloves", label: "Gloves" },
  { value: "weapon", label: "Weapon" },
  { value: "shield", label: "Shield" },
];

const WEAPON_HANDS: { value: WeaponHands; label: string }[] = [
  { value: "none", label: "Nie je weapon" },
  { value: "one_handed", label: "One handed" },
  { value: "two_handed", label: "Two handed" },
];
const INVENTORY_FILTERS: { value: InventoryFilter; label: string }[] = [
  { value: "all", label: "Všetko" },
  { value: "equipped", label: "Equipnuté" },
  { value: "unequipped", label: "Neequipnuté" },
  { value: "slotted", label: "So slotom" },
  { value: "bonus", label: "S bonusmi" },
];

const SPELL_FILTERS: { value: SpellFilter; label: string }[] = [
  { value: "all", label: "Všetko" },
  { value: "filled", label: "S popisom" },
  { value: "empty", label: "Bez popisu" },
];

function normalizeText(value: string) {
  return value.trim().toLowerCase();
}

function normalizeFixedStats(existingStats: Stat[]) {
  const willPowerStat = existingStats.find((stat) => {
    const normalizedLabel = normalizeText(stat.label);

    return (
      stat.id === "willPower" ||
      normalizedLabel === "will power" ||
      normalizedLabel === "willpower"
    );
  });

  return FIXED_STAT_ORDER.map((fixedStat) => {
    if (fixedStat.id === "will" && willPowerStat) {
      return {
        id: "willPower",
        label: "Will Power",
        value: willPowerStat.value,
        locked: true,
      };
    }

    const existingStat = existingStats.find((stat) => {
      const normalizedExistingLabel = normalizeText(stat.label);
      const normalizedFixedLabel = normalizeText(fixedStat.label);

      return (
        stat.id === fixedStat.id ||
        normalizedExistingLabel === normalizedFixedLabel
      );
    });

    return {
      id: fixedStat.id,
      label: fixedStat.label,
      value: existingStat?.value ?? 0,
      locked: true,
    };
  });
}

function normalizeInventoryItems(items: InventoryItem[]) {
  return items.map((item) => ({
    ...item,
    equipped: item.equipped ?? false,
    bonuses: item.bonuses ?? [],
    equipmentSlot: item.equipmentSlot ?? "none",
    weaponHands: item.weaponHands ?? "none",
    slotType: item.slotType ?? "none",
    slotCost: item.slotCost ?? 1,
    weight: item.weight ?? 0,
    description: item.description ?? "",
    specialEffect: item.specialEffect ?? "",
    attackDiceCount: item.attackDiceCount ?? 0,
    attackDiceType: item.attackDiceType ?? "d6",
  }));
}

function getEquippedItems(items: InventoryItem[]) {
  return items.filter((item) => item.equipped === true);
}

function getSlotLimit(level: number) {
  return Math.floor(level / 2);
}

function getUsedSlots(items: InventoryItem[], slotType: SlotType) {
  return items
    .filter((item) => item.slotType === slotType)
    .reduce((total, item) => total + (item.slotCost ?? 1), 0);
}

function getUsedWeaponHands(items: InventoryItem[]) {
  return items.reduce((total, item) => {
    if (item.equipmentSlot === "weapon") {
      return total + (item.weaponHands === "two_handed" ? 2 : 1);
    }

    if (item.equipmentSlot === "shield") {
      return total + 1;
    }

    return total;
  }, 0);
}

function SummaryCard({
  icon,
  label,
  value,
  danger = false,
}: {
  icon: string;
  label: string;
  value: ReactNode;
  danger?: boolean;
}) {
  return (
    <div
      className={
        danger
          ? "rounded-2xl border border-red-900/70 bg-red-950/30 p-4"
          : "rpg-card p-4"
      }
    >
      <div className="flex items-center gap-3">
        <span className="text-xl">{icon}</span>
        <p className="text-sm font-semibold text-zinc-400">{label}</p>
      </div>

      <p
        className={
          danger
            ? "mt-2 text-2xl font-black text-red-300"
            : "mt-2 text-2xl font-black text-zinc-100"
        }
      >
        {value}
      </p>
    </div>
  );
}

export default function EditCharacterPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);

  const activeTabParam = searchParams.get("tab");
const activeTab: EditTab = isEditTab(activeTabParam)
  ? activeTabParam
  : "character";

  const [character, setCharacter] = useState<Character | null>(null);

  const [name, setName] = useState("");
  const [summary, setSummary] = useState("");
  const [origin, setOrigin] = useState("");
  const [archetype, setArchetype] = useState("");
  const [level, setLevel] = useState(1);
  const [notes, setNotes] = useState("");

  const [characterInfo, setCharacterInfo] = useState<CharacterInfo>({
    race: "",
    exp: 0,
    expToNextLevel: 100,
    companion: "",
    className: "",
  });

  const [stats, setStats] = useState<Stat[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [defenses, setDefenses] = useState<DefenseStats>({
    armor: 0,
    magic: 0,
    dodge: 0,
    resist: 0,
  });

  const [combat, setCombat] = useState<CombatData>({
    fatigue: 0,
    attack: {
      flatDamage: 0,
      diceCount: 0,
      diceType: "",
    },
  });

  const [inventory, setInventory] = useState<InventoryItem[]>([]);
const [expandedItemIds, setExpandedItemIds] = useState<string[]>([]);

const [inventorySearch, setInventorySearch] = useState("");
const [inventoryFilter, setInventoryFilter] = useState<InventoryFilter>("all");
const [spellbook, setSpellbook] = useState<SpellOrAbility[]>([]);
const [expandedSpellIds, setExpandedSpellIds] = useState<string[]>([]);
const [spellSearch, setSpellSearch] = useState("");
const [spellFilter, setSpellFilter] = useState<SpellFilter>("all");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const equippedInventory = getEquippedItems(inventory);
  const normalizedInventorySearch = inventorySearch.trim().toLowerCase();

const filteredInventory = inventory.filter((item) => {
  const matchesSearch =
    normalizedInventorySearch.length === 0 ||
    item.name.toLowerCase().includes(normalizedInventorySearch) ||
    (item.description ?? "").toLowerCase().includes(normalizedInventorySearch) ||
    (item.specialEffect ?? "").toLowerCase().includes(normalizedInventorySearch);

  const matchesFilter =
    inventoryFilter === "all" ||
    (inventoryFilter === "equipped" && item.equipped === true) ||
    (inventoryFilter === "unequipped" && item.equipped !== true) ||
    (inventoryFilter === "slotted" && item.slotType !== "none") ||
    (inventoryFilter === "bonus" && (item.bonuses ?? []).length > 0);

  return matchesSearch && matchesFilter;
});

const totalInventoryWeight = inventory.reduce(
  (total, item) => total + (item.weight ?? 0),
  0
);

const equippedInventoryWeight = equippedInventory.reduce(
  (total, item) => total + (item.weight ?? 0),
  0
);

const normalizedSpellSearch = spellSearch.trim().toLowerCase();

const filteredSpellbook = spellbook.filter((spell) => {
  const spellName = spell.name ?? "";
  const spellDescription = spell.description ?? "";

  const matchesSearch =
    normalizedSpellSearch.length === 0 ||
    spellName.toLowerCase().includes(normalizedSpellSearch) ||
    spellDescription.toLowerCase().includes(normalizedSpellSearch);

  const hasDescription = spellDescription.trim().length > 0;

  const matchesFilter =
    spellFilter === "all" ||
    (spellFilter === "filled" && hasDescription) ||
    (spellFilter === "empty" && !hasDescription);

  return matchesSearch && matchesFilter;
});

const spellsWithDescriptionCount = spellbook.filter(
  (spell) => (spell.description ?? "").trim().length > 0
).length;

  const magicSlotLimit = getSlotLimit(level);
  const trinketLimit = getSlotLimit(level);
  const usedMagicSlots = getUsedSlots(equippedInventory, "magic_slot");
  const usedTrinkets = getUsedSlots(equippedInventory, "trinket");
  const usedWeaponHands = getUsedWeaponHands(equippedInventory);
  const weaponHandLimit = 2;
const weaponLoadoutValid = usedWeaponHands <= weaponHandLimit;

const magicSlotsValid = usedMagicSlots <= magicSlotLimit;
const trinketsValid = usedTrinkets <= trinketLimit;

const hasSlotWarnings =
  !magicSlotsValid || !trinketsValid || !weaponLoadoutValid;

  useEffect(() => {
    async function loadCharacter() {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from("characters")
        .select("*")
        .eq("id", params.id)
        .single();

      setLoading(false);

      if (error || !data) {
        setError(error?.message ?? "Postava sa nenašla.");
        return;
      }

      const loadedCharacter = data as Character;
      const sheet = loadedCharacter.sheet_data;

      setCharacter(loadedCharacter);
      setName(loadedCharacter.name);
      setSummary(loadedCharacter.summary ?? "");
      setOrigin(sheet.origin ?? "");
      setArchetype(sheet.archetype ?? "");
      setLevel(sheet.level ?? 1);
      setNotes(sheet.notes ?? "");

      setCharacterInfo({
        race: sheet.characterInfo?.race ?? "",
        exp: sheet.characterInfo?.exp ?? 0,
        expToNextLevel: sheet.characterInfo?.expToNextLevel ?? 100,
        companion: sheet.characterInfo?.companion ?? "",
        className: sheet.characterInfo?.className ?? "",
      });

      setStats(normalizeFixedStats(sheet.stats ?? []));
      setResources(sheet.resources ?? []);
      setDefenses({
        armor: sheet.defenses?.armor ?? 0,
        magic: sheet.defenses?.magic ?? 0,
        dodge: sheet.defenses?.dodge ?? 0,
        resist: sheet.defenses?.resist ?? 0,
      });

      setCombat({
        fatigue: sheet.combat?.fatigue ?? 0,
        attack: {
          flatDamage: sheet.combat?.attack?.flatDamage ?? 0,
          diceCount: 0,
          diceType: "",
        },
      });

      const normalizedInventory = normalizeInventoryItems(sheet.inventory ?? []);

const loadedSpellbook = sheet.spellbook ?? [];

setInventory(normalizedInventory);
setExpandedItemIds(normalizedInventory.map((item) => item.id));
setSpellbook(loadedSpellbook);
setExpandedSpellIds(loadedSpellbook.map((spell) => spell.id));
    }

    loadCharacter();
  }, [params.id, supabase]);

  function updateCharacterInfo(changes: Partial<CharacterInfo>) {
    setCharacterInfo((currentInfo) => ({
      ...currentInfo,
      ...changes,
    }));
  }

  function updateStat(statId: string, changes: Partial<Stat>) {
    setStats((currentStats) =>
      currentStats.map((stat) =>
        stat.id === statId ? { ...stat, ...changes } : stat
      )
    );
  }

  function toggleWillType(value: "Will" | "Will Power") {
    setStats((currentStats) =>
      currentStats.map((stat) => {
        const isWillStat =
          stat.id === "will" ||
          stat.id === "willPower" ||
          stat.label === "Will" ||
          stat.label === "Will Power";

        if (!isWillStat) {
          return stat;
        }

        return {
          ...stat,
          id: value === "Will" ? "will" : "willPower",
          label: value,
          locked: true,
        };
      })
    );
  }

  function updateResource(resourceId: string, changes: Partial<Resource>) {
    setResources((currentResources) =>
      currentResources.map((resource) =>
        resource.id === resourceId ? { ...resource, ...changes } : resource
      )
    );
  }

  function addResource() {
    setResources((currentResources) => [
      ...currentResources,
      {
        id: makeId("resource"),
        label: "Nový zdroj",
        current: 0,
        max: 0,
      },
    ]);
  }

  function removeResource(resourceId: string) {
    setResources((currentResources) =>
      currentResources.filter((resource) => resource.id !== resourceId)
    );
  }

  function updateDefense(key: keyof DefenseStats, value: number) {
    setDefenses((currentDefenses) => ({
      ...currentDefenses,
      [key]: value,
    }));
  }

  function updateCombat(changes: Partial<CombatData>) {
    setCombat((currentCombat) => ({
      ...currentCombat,
      ...changes,
    }));
  }

  function updateAttack(changes: Partial<NonNullable<CombatData["attack"]>>) {
    setCombat((currentCombat) => ({
      ...currentCombat,
      attack: {
        flatDamage: currentCombat.attack?.flatDamage ?? 0,
        diceCount: 0,
        diceType: "",
        ...changes,
      },
    }));
  }

function addInventoryItem() {
  const newItemId = makeId("item");

  setInventory((currentInventory) => [
    ...currentInventory,
    {
      id: newItemId,
      name: "Nový item",
      description: "",
      bonuses: [],
      equipmentSlot: "none",
      weaponHands: "none",
      slotType: "none",
      slotCost: 1,
      weight: 0,
      specialEffect: "",
      attackDiceCount: 0,
      attackDiceType: "d6",
      equipped: false,
    },
  ]);

  setExpandedItemIds((currentIds) => [...currentIds, newItemId]);
}

function isInventoryItemExpanded(itemId: string) {
  return expandedItemIds.includes(itemId);
}

function toggleInventoryItemExpanded(itemId: string) {
  setExpandedItemIds((currentIds) =>
    currentIds.includes(itemId)
      ? currentIds.filter((currentId) => currentId !== itemId)
      : [...currentIds, itemId]
  );
}

function expandAllInventoryItems() {
  setExpandedItemIds(filteredInventory.map((item) => item.id));
}

function collapseAllInventoryItems() {
  setExpandedItemIds([]);
}

function updateInventoryItem(itemId: string, changes: Partial<InventoryItem>) {
  setInventory((currentInventory) =>
    currentInventory.map((item) =>
      item.id === itemId ? { ...item, ...changes } : item
    )
  );
}

function removeInventoryItem(itemId: string) {
  setInventory((currentInventory) =>
    currentInventory.filter((item) => item.id !== itemId)
  );

  setExpandedItemIds((currentIds) =>
    currentIds.filter((currentId) => currentId !== itemId)
  );
}

function duplicateInventoryItem(itemId: string) {
  const duplicatedItemId = makeId("item");

  setInventory((currentInventory) => {
    const itemToDuplicate = currentInventory.find((item) => item.id === itemId);

    if (!itemToDuplicate) {
      return currentInventory;
    }

    const duplicatedItem: InventoryItem = {
      ...itemToDuplicate,
      id: duplicatedItemId,
      name: `${itemToDuplicate.name} copy`,
      equipped: false,
      bonuses: (itemToDuplicate.bonuses ?? []).map((bonus) => ({
        ...bonus,
        id: makeId("bonus"),
      })),
    };

    return [...currentInventory, duplicatedItem];
  });

  setExpandedItemIds((currentIds) => [...currentIds, duplicatedItemId]);
}

  function addItemBonus(itemId: string) {
    setInventory((currentInventory) =>
      currentInventory.map((item) =>
        item.id === itemId
          ? {
              ...item,
              bonuses: [
                ...(item.bonuses ?? []),
                {
                  id: makeId("bonus"),
                  type: "damage",
                  value: 0,
                  label: "",
                },
              ],
            }
          : item
      )
    );
  }

  function updateItemBonus(
    itemId: string,
    bonusId: string,
    changes: Partial<ItemBonus>
  ) {
    setInventory((currentInventory) =>
      currentInventory.map((item) =>
        item.id === itemId
          ? {
              ...item,
              bonuses: (item.bonuses ?? []).map((bonus) =>
                bonus.id === bonusId ? { ...bonus, ...changes } : bonus
              ),
            }
          : item
      )
    );
  }

  function removeItemBonus(itemId: string, bonusId: string) {
    setInventory((currentInventory) =>
      currentInventory.map((item) =>
        item.id === itemId
          ? {
              ...item,
              bonuses: (item.bonuses ?? []).filter(
                (bonus) => bonus.id !== bonusId
              ),
            }
          : item
      )
    );
  }

  function addSpell() {
  const newSpellId = makeId("spell");

  setSpellbook((currentSpellbook) => [
    ...currentSpellbook,
    {
      id: newSpellId,
      name: "Nový spell / ability",
      description: "",
    },
  ]);

  setExpandedSpellIds((currentIds) => [...currentIds, newSpellId]);
}

function isSpellExpanded(spellId: string) {
  return expandedSpellIds.includes(spellId);
}

function toggleSpellExpanded(spellId: string) {
  setExpandedSpellIds((currentIds) =>
    currentIds.includes(spellId)
      ? currentIds.filter((currentId) => currentId !== spellId)
      : [...currentIds, spellId]
  );
}

function expandAllSpells() {
  setExpandedSpellIds(filteredSpellbook.map((spell) => spell.id));
}

function collapseAllSpells() {
  setExpandedSpellIds([]);
}

function updateSpell(spellId: string, changes: Partial<SpellOrAbility>) {
  setSpellbook((currentSpellbook) =>
    currentSpellbook.map((spell) =>
      spell.id === spellId ? { ...spell, ...changes } : spell
    )
  );
}

function duplicateSpell(spellId: string) {
  const duplicatedSpellId = makeId("spell");

  setSpellbook((currentSpellbook) => {
    const spellToDuplicate = currentSpellbook.find(
      (spell) => spell.id === spellId
    );

    if (!spellToDuplicate) {
      return currentSpellbook;
    }

    const duplicatedSpell: SpellOrAbility = {
      ...spellToDuplicate,
      id: duplicatedSpellId,
      name: `${spellToDuplicate.name} copy`,
    };

    return [...currentSpellbook, duplicatedSpell];
  });

  setExpandedSpellIds((currentIds) => [...currentIds, duplicatedSpellId]);
}

function removeSpell(spellId: string) {
  setSpellbook((currentSpellbook) =>
    currentSpellbook.filter((spell) => spell.id !== spellId)
  );

  setExpandedSpellIds((currentIds) =>
    currentIds.filter((currentId) => currentId !== spellId)
  );
}

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!character) {
      return;
    }

    setSaving(true);
    setError(null);

    const updatedSheetData: CharacterSheetData = {
      ...character.sheet_data,
      origin,
      archetype,
      level,
      notes,
      characterInfo,
      stats: normalizeFixedStats(stats),
      resources,
      defenses,
      combat: {
        ...combat,
        attack: {
          flatDamage: combat.attack?.flatDamage ?? 0,
          diceCount: 0,
          diceType: "",
        },
      },
      inventory,
      spellbook,
    };

    const { error } = await supabase
      .from("characters")
      .update({
        name,
        summary,
        sheet_data: updatedSheetData,
      })
      .eq("id", character.id);

    setSaving(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.push(`/characters/${character.id}?tab=${activeTab}`);
    router.refresh();
  }

  async function handleDelete() {
    if (!character) {
      return;
    }

    const confirmed = window.confirm(
      `Naozaj chceš zmazať postavu "${character.name}"? Táto akcia sa nedá vrátiť späť.`
    );

    if (!confirmed) {
      return;
    }

    setDeleting(true);
    setError(null);

    const { error } = await supabase
      .from("characters")
      .delete()
      .eq("id", character.id);

    setDeleting(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

function handleTabChange(tabId: EditTab) {
  router.push(`/characters/${params.id}/edit?tab=${tabId}`, {
    scroll: false,
  });
}

  if (loading) {
    return (
      <RpgAppShell active="character" characterId={params.id}>
        <div className="rpg-shell rounded-[2rem] px-8 py-6">
          <p className="text-zinc-400">Načítavam postavu...</p>
        </div>
      </RpgAppShell>
    );
  }

  if (error && !character) {
    return (
      <RpgAppShell active="character" characterId={params.id}>
        <div className="rpg-shell max-w-md rounded-[2rem] p-8">
          <h1 className="text-2xl font-black text-zinc-100">Chyba</h1>
          <RpgErrorMessage>{error}</RpgErrorMessage>

          <Link
            href="/dashboard"
            className="mt-6 inline-flex rpg-button rpg-button-primary"
          >
            Späť na dashboard
          </Link>
        </div>
      </RpgAppShell>
    );
  }

  const tabs: { id: EditTab; label: string; icon: string }[] = [
    { id: "character", label: "Character", icon: "🧙" },
    { id: "combat", label: "Combat", icon: "⚔️" },
    { id: "inventory", label: "Inventár", icon: "🎒" },
    { id: "spells", label: "Spell / Ability Book", icon: "📖" },
  ];

  const shellActive =
    activeTab === "inventory"
      ? "inventory"
      : activeTab === "spells"
        ? "spells"
        : activeTab;

  return (
    <RpgAppShell active={shellActive} characterId={character?.id}>
      <form
        onSubmit={handleSave}
        className="rpg-shell rounded-[2rem] p-5 sm:p-7"
      >
        <RpgSectionHeader
          kicker="Edit Character"
          title="Upraviť postavu"
          subtitle="Uprav character, combat, inventár a spell / ability book."
          action={
            <div className="flex flex-wrap gap-3">
              {character && (
                <Link
  href={`/characters/${character.id}?tab=${activeTab}`}
  className="rpg-button"
>
  Zrušiť
</Link>
              )}

              <RpgButton
                type="button"
                variant="danger"
                onClick={handleDelete}
                disabled={deleting || saving}
              >
                {deleting ? "Mažem..." : "Zmazať"}
              </RpgButton>
            </div>
          }
        />

        <Link
          href={character ? `/characters/${character.id}?tab=${activeTab}` : "/dashboard"}
          className="mt-4 inline-flex text-sm font-semibold text-zinc-500 transition hover:text-amber-300"
        >
          ← Späť na detail
        </Link>

        <div className="mt-6 flex flex-wrap gap-2 border-b border-amber-900/30 pb-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={
                activeTab === tab.id
                  ? "rounded-xl border border-amber-500/60 bg-amber-500/15 px-4 py-2 font-black text-amber-200 shadow-[0_0_18px_rgba(245,158,11,0.12)]"
                  : "rounded-xl border border-zinc-800 bg-zinc-950/70 px-4 py-2 font-semibold text-zinc-400 transition hover:border-amber-800/60 hover:text-zinc-100"
              }
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {activeTab === "character" && (
            <div className="space-y-5">
              <RpgPanel>
                <RpgPanelTitle
                  icon="🧾"
                  title="Character"
                  subtitle="Základné informácie o postave"
                />

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <RpgFieldLabel>Meno</RpgFieldLabel>
                    <RpgInput
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <RpgFieldLabel>Rasa</RpgFieldLabel>
                    <RpgInput
                      value={characterInfo.race ?? ""}
                      onChange={(event) =>
                        updateCharacterInfo({ race: event.target.value })
                      }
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

                  <div>
                    <RpgFieldLabel>Class</RpgFieldLabel>
                    <RpgInput
                      value={characterInfo.className ?? ""}
                      onChange={(event) =>
                        updateCharacterInfo({
                          className: event.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <RpgFieldLabel>EXP</RpgFieldLabel>
                    <RpgInput
                      type="number"
                      min={0}
                      value={characterInfo.exp ?? 0}
                      onChange={(event) =>
                        updateCharacterInfo({
                          exp: Number(event.target.value),
                        })
                      }
                    />
                  </div>

                  <div>
                    <RpgFieldLabel>EXP na ďalší level</RpgFieldLabel>
                    <RpgInput
                      type="number"
                      min={1}
                      value={characterInfo.expToNextLevel ?? 100}
                      onChange={(event) =>
                        updateCharacterInfo({
                          expToNextLevel: Number(event.target.value),
                        })
                      }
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
                </div>

                <div className="mt-4">
                  <RpgFieldLabel>Companion</RpgFieldLabel>
                  <RpgInput
                    value={characterInfo.companion ?? ""}
                    onChange={(event) =>
                      updateCharacterInfo({ companion: event.target.value })
                    }
                  />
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

              <RpgPanel>
                <RpgPanelTitle
                  icon="🎚️"
                  title="Sloty podľa levelu"
                  subtitle="Počítajú sa iba equipnuté itemy"
                />

                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  <SummaryCard
                    icon="🔮"
                    label="Magické sloty"
                    value={`${usedMagicSlots} / ${magicSlotLimit}`}
                  />
                  <SummaryCard
                    icon="💍"
                    label="Trinkety"
                    value={`${usedTrinkets} / ${trinketLimit}`}
                  />
                  <SummaryCard
                    icon="🖐️"
                    label="Weapon ruky"
                    value={`${usedWeaponHands} / ${weaponHandLimit}`}
                    danger={!weaponLoadoutValid}
                  />
                </div>

                {!weaponLoadoutValid && (
                  <RpgErrorMessage>
                    Prekročený limit rúk pre weapon/shield.
                  </RpgErrorMessage>
                )}
              </RpgPanel>
            </div>
          )}



          {activeTab === "combat" && (
            <div className="space-y-5">
              <RpgPanel>
                <RpgPanelTitle
                  icon="⚔️"
                  title="Staty"
                  subtitle="Staty sú fixné. Meniť sa dá iba hodnota. Posledný stat môže byť Will alebo Will Power."
                />

                <div className="mt-5 grid gap-3 lg:grid-cols-2">
                  {stats.map((stat) => {
                    const isWillStat =
                      stat.id === "will" ||
                      stat.id === "willPower" ||
                      stat.label === "Will" ||
                      stat.label === "Will Power";

                    return (
                      <div
                        key={stat.id}
                        className="grid gap-3 rounded-2xl border border-amber-900/25 bg-zinc-950/70 p-4 sm:grid-cols-[1fr_130px]"
                      >
                        <div>
                          <RpgFieldLabel>Názov</RpgFieldLabel>

                          {isWillStat ? (
                            <RpgSelect
                              value={
                                stat.label === "Will Power" ? "Will Power" : "Will"
                              }
                              onChange={(event) =>
                                toggleWillType(
                                  event.target.value as "Will" | "Will Power"
                                )
                              }
                            >
                              <option value="Will">Will</option>
                              <option value="Will Power">Will Power</option>
                            </RpgSelect>
                          ) : (
                            <RpgInput value={stat.label} readOnly />
                          )}
                        </div>

                        <div>
                          <RpgFieldLabel>Hodnota</RpgFieldLabel>
                          <RpgInput
                            type="number"
                            value={stat.value}
                            onChange={(event) =>
                              updateStat(stat.id, {
                                value: Number(event.target.value),
                              })
                            }
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </RpgPanel>

              <RpgPanel>
                <RpgPanelTitle icon="🛡️" title="Obrana" />

                <div className="mt-5 grid gap-4 sm:grid-cols-4">
                  <div>
                    <RpgFieldLabel>Armor</RpgFieldLabel>
                    <RpgInput
                      type="number"
                      value={defenses.armor ?? 0}
                      onChange={(event) =>
                        updateDefense("armor", Number(event.target.value))
                      }
                    />
                  </div>

                  <div>
                    <RpgFieldLabel>Magic</RpgFieldLabel>
                    <RpgInput
                      type="number"
                      value={defenses.magic ?? 0}
                      onChange={(event) =>
                        updateDefense("magic", Number(event.target.value))
                      }
                    />
                  </div>

                  <div>
                    <RpgFieldLabel>Dodge</RpgFieldLabel>
                    <RpgInput
                      type="number"
                      value={defenses.dodge ?? 0}
                      onChange={(event) =>
                        updateDefense("dodge", Number(event.target.value))
                      }
                    />
                  </div>

                  <div>
                    <RpgFieldLabel>Resist</RpgFieldLabel>
                    <RpgInput
                      type="number"
                      value={defenses.resist ?? 0}
                      onChange={(event) =>
                        updateDefense("resist", Number(event.target.value))
                      }
                    />
                  </div>
                </div>
              </RpgPanel>

              <RpgPanel>
                <RpgPanelTitle
                  icon="❤️"
                  title="Zdroje"
                  subtitle="HP, Mana, Stamina alebo ďalšie vlastné zdroje"
                  action={
                    <RpgButton type="button" onClick={addResource}>
                      Pridať zdroj
                    </RpgButton>
                  }
                />

                <div className="mt-5 space-y-3">
                  {resources.map((resource) => (
                    <div
                      key={resource.id}
                      className="grid gap-3 rounded-2xl border border-amber-900/25 bg-zinc-950/70 p-4 sm:grid-cols-[1fr_120px_120px_auto]"
                    >
                      <div>
                        <RpgFieldLabel>Názov</RpgFieldLabel>
                        <RpgInput
                          value={resource.label}
                          onChange={(event) =>
                            updateResource(resource.id, {
                              label: event.target.value,
                            })
                          }
                        />
                      </div>

                      <div>
                        <RpgFieldLabel>Aktuálne</RpgFieldLabel>
                        <RpgInput
                          type="number"
                          value={resource.current}
                          onChange={(event) =>
                            updateResource(resource.id, {
                              current: Number(event.target.value),
                            })
                          }
                        />
                      </div>

                      <div>
                        <RpgFieldLabel>Maximum</RpgFieldLabel>
                        <RpgInput
                          type="number"
                          value={resource.max}
                          onChange={(event) =>
                            updateResource(resource.id, {
                              max: Number(event.target.value),
                            })
                          }
                        />
                      </div>

                      <RpgButton
                        type="button"
                        variant="danger"
                        onClick={() => removeResource(resource.id)}
                        className="sm:self-end"
                      >
                        Odstrániť
                      </RpgButton>
                    </div>
                  ))}

                  {resources.length === 0 && (
                    <RpgEmptyState>Zatiaľ nemáš žiadne zdroje.</RpgEmptyState>
                  )}
                </div>
              </RpgPanel>

              <RpgPanel>
                <RpgPanelTitle
                  icon="🔥"
                  title="Combat"
                  subtitle="Útočná kocka sa nastavuje iba na iteme v inventári"
                />

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <RpgFieldLabel>Fatigue</RpgFieldLabel>
                    <RpgInput
                      type="number"
                      value={combat.fatigue ?? 0}
                      onChange={(event) =>
                        updateCombat({ fatigue: Number(event.target.value) })
                      }
                    />
                  </div>

                  <div>
                    <RpgFieldLabel>Base flat dmg</RpgFieldLabel>
                    <RpgInput
                      type="number"
                      value={combat.attack?.flatDamage ?? 0}
                      onChange={(event) =>
                        updateAttack({
                          flatDamage: Number(event.target.value),
                        })
                      }
                    />
                  </div>
                </div>
              </RpgPanel>
            </div>
          )}

          {activeTab === "inventory" && (
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
              <RpgPanel>
                <RpgPanelTitle
  icon="🎒"
  title="Inventár"
  subtitle="Do výpočtov sa rátajú iba equipnuté itemy"
  action={
    <div className="flex flex-wrap gap-2">
      <RpgButton type="button" onClick={expandAllInventoryItems}>
        Rozbaliť všetko
      </RpgButton>

      <RpgButton type="button" onClick={collapseAllInventoryItems}>
        Zbaliť všetko
      </RpgButton>

      <RpgButton type="button" onClick={addInventoryItem} variant="primary">
        Pridať item
      </RpgButton>
    </div>
  }
/>

                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  <SummaryCard
  icon="🔮"
  label="Magické sloty"
  value={`${usedMagicSlots} / ${magicSlotLimit}`}
  danger={!magicSlotsValid}
/>

<SummaryCard
  icon="💍"
  label="Trinkety"
  value={`${usedTrinkets} / ${trinketLimit}`}
  danger={!trinketsValid}
/>

                  <SummaryCard
                    icon="🖐️"
                    label="Weapon ruky"
                    value={`${usedWeaponHands} / ${weaponHandLimit}`}
                    danger={!weaponLoadoutValid}
                  />
                </div>

                <div className="mt-5 grid gap-4 rounded-2xl border border-amber-900/25 bg-zinc-950/60 p-4 lg:grid-cols-[minmax(0,1fr)_220px]">
  <div>
    <RpgFieldLabel>Hľadať item</RpgFieldLabel>
    <RpgInput
      value={inventorySearch}
      onChange={(event) => setInventorySearch(event.target.value)}
      placeholder="Názov, popis alebo efekt..."
    />
  </div>

  <div>
    <RpgFieldLabel>Filter</RpgFieldLabel>
    <RpgSelect
      value={inventoryFilter}
      onChange={(event) =>
        setInventoryFilter(event.target.value as InventoryFilter)
      }
    >
      {INVENTORY_FILTERS.map((filter) => (
        <option key={filter.value} value={filter.value}>
          {filter.label}
        </option>
      ))}
    </RpgSelect>
  </div>
</div>

<div className="mt-3 text-sm font-semibold text-zinc-500">
  Zobrazené itemy: {filteredInventory.length} / {inventory.length}
</div>

                {hasSlotWarnings && (
  <div className="mt-5 rounded-2xl border border-red-900/70 bg-red-950/30 px-4 py-3 text-sm font-semibold text-red-300">
    {!magicSlotsValid && (
      <p>
        Prekročený limit magických slotov: {usedMagicSlots} /{" "}
        {magicSlotLimit}.
      </p>
    )}

    {!trinketsValid && (
      <p>
        Prekročený limit trinketov: {usedTrinkets} / {trinketLimit}.
      </p>
    )}

    {!weaponLoadoutValid && (
      <p>
        Prekročený limit rúk pre weapon/shield: {usedWeaponHands} /{" "}
        {weaponHandLimit}.
      </p>
    )}
  </div>
)}

                <div className="mt-6 space-y-5">
                  {inventory.length === 0 && (
  <RpgEmptyState>Zatiaľ nemáš žiadne itemy.</RpgEmptyState>
)}

{inventory.length > 0 && filteredInventory.length === 0 && (
  <RpgEmptyState>
    Žiadne itemy nezodpovedajú aktuálnemu filtru alebo hľadaniu.
  </RpgEmptyState>
)}

{filteredInventory.map((item) => {
  const isExpanded = isInventoryItemExpanded(item.id);

  return (
    <div
      key={item.id}
      className={
        item.equipped
          ? "rounded-[1.5rem] border border-amber-600/50 bg-amber-950/20 p-4 shadow-[0_0_24px_rgba(245,158,11,0.08)]"
          : "rounded-[1.5rem] border border-zinc-800 bg-zinc-950/70 p-4"
      }
    >
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <button
          type="button"
          onClick={() => toggleInventoryItemExpanded(item.id)}
          className="flex flex-1 items-start justify-between gap-4 rounded-2xl border border-amber-900/25 bg-zinc-950/60 px-4 py-3 text-left transition hover:border-amber-700/50 hover:bg-zinc-900/70"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg">{isExpanded ? "▾" : "▸"}</span>

              <h3 className="truncate text-xl font-black text-zinc-100">
                {item.name || "Bez názvu"}
              </h3>

              {item.equipped && (
                <span className="rounded-full border border-amber-500/50 bg-amber-500/10 px-2 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-amber-200">
                  Equipnuté
                </span>
              )}
            </div>

            <p className="mt-2 text-sm text-zinc-500">
              {item.equipmentSlot ?? "none"} · {item.slotType ?? "none"} · bonusy{" "}
              {(item.bonuses ?? []).length}
            </p>
          </div>

          <div className="shrink-0 text-right text-sm font-semibold text-zinc-400">
            Váha {item.weight ?? 0}
          </div>
        </button>

        <div className="flex flex-col gap-2 xl:min-w-[150px]">
          <RpgButton
            type="button"
            onClick={() => duplicateInventoryItem(item.id)}
          >
            Duplikovať
          </RpgButton>

          <RpgButton
            type="button"
            variant="danger"
            onClick={() => removeInventoryItem(item.id)}
          >
            Odstrániť item
          </RpgButton>
        </div>
      </div>

      {isExpanded && (
        <div className="mt-5">
          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <RpgFieldLabel>Názov</RpgFieldLabel>
              <RpgInput
                value={item.name}
                onChange={(event) =>
                  updateInventoryItem(item.id, {
                    name: event.target.value,
                  })
                }
              />
            </div>

            <div>
              <RpgFieldLabel>Váha</RpgFieldLabel>
              <RpgInput
                type="number"
                value={item.weight ?? 0}
                onChange={(event) =>
                  updateInventoryItem(item.id, {
                    weight: Number(event.target.value),
                  })
                }
              />
            </div>

            <div className="rounded-2xl border border-amber-900/30 bg-zinc-950/80 px-4 py-4 lg:col-span-2">
              <label className="flex cursor-pointer items-center justify-between gap-4">
                <span>
                  <span className="block font-black text-zinc-100">
                    Equipnuté
                  </span>
                  <span className="mt-1 block text-sm leading-5 text-zinc-500">
                    Len equipnuté itemy sa rátajú do bonusov, slotov, armoru,
                    útoku a weapon rúk.
                  </span>
                </span>

                <input
                  className="h-5 w-5 accent-amber-400"
                  type="checkbox"
                  checked={item.equipped ?? false}
                  onChange={(event) =>
                    updateInventoryItem(item.id, {
                      equipped: event.target.checked,
                    })
                  }
                />
              </label>
            </div>

            <div className="lg:col-span-2">
              <RpgFieldLabel>Popis itemu</RpgFieldLabel>
              <RpgTextarea
                className="min-h-20"
                value={item.description ?? ""}
                onChange={(event) =>
                  updateInventoryItem(item.id, {
                    description: event.target.value,
                  })
                }
              />
            </div>

            <div>
              <RpgFieldLabel>Equipment slot</RpgFieldLabel>
              <RpgSelect
                value={item.equipmentSlot ?? "none"}
                onChange={(event) => {
                  const nextSlot = event.target.value as EquipmentSlot;
                  const isWeaponOrShield =
                    nextSlot === "weapon" || nextSlot === "shield";

                  updateInventoryItem(item.id, {
                    equipmentSlot: nextSlot,
                    weaponHands: isWeaponOrShield
                      ? item.weaponHands === "none" || !item.weaponHands
                        ? "one_handed"
                        : item.weaponHands
                      : "none",
                  });
                }}
              >
                {EQUIPMENT_SLOTS.map((slot) => (
                  <option key={slot.value} value={slot.value}>
                    {slot.label}
                  </option>
                ))}
              </RpgSelect>
            </div>

            {(item.equipmentSlot === "weapon" ||
              item.equipmentSlot === "shield") && (
              <div>
                <RpgFieldLabel>Weapon hands</RpgFieldLabel>
                <RpgSelect
                  value={item.weaponHands ?? "one_handed"}
                  onChange={(event) =>
                    updateInventoryItem(item.id, {
                      weaponHands: event.target.value as WeaponHands,
                    })
                  }
                >
                  {WEAPON_HANDS.filter((hands) => hands.value !== "none").map(
                    (hands) => (
                      <option key={hands.value} value={hands.value}>
                        {hands.label}
                      </option>
                    )
                  )}
                </RpgSelect>
              </div>
            )}

            <div>
              <RpgFieldLabel>Typ slotu</RpgFieldLabel>
              <RpgSelect
                value={item.slotType ?? "none"}
                onChange={(event) =>
                  updateInventoryItem(item.id, {
                    slotType: event.target.value as SlotType,
                  })
                }
              >
                {SLOT_TYPES.map((slotType) => (
                  <option key={slotType.value} value={slotType.value}>
                    {slotType.label}
                  </option>
                ))}
              </RpgSelect>
            </div>

            <div>
              <RpgFieldLabel>Cena slotu</RpgFieldLabel>
              <RpgInput
                type="number"
                min={0}
                value={item.slotCost ?? 1}
                onChange={(event) =>
                  updateInventoryItem(item.id, {
                    slotCost: Number(event.target.value),
                  })
                }
              />
            </div>

            <div>
              <RpgFieldLabel>Počet útočných kociek</RpgFieldLabel>
              <RpgInput
                type="number"
                min={0}
                value={item.attackDiceCount ?? 0}
                onChange={(event) =>
                  updateInventoryItem(item.id, {
                    attackDiceCount: Number(event.target.value),
                  })
                }
              />
            </div>

            <div>
              <RpgFieldLabel>Útočná kocka</RpgFieldLabel>
              <RpgInput
                value={item.attackDiceType ?? ""}
                onChange={(event) =>
                  updateInventoryItem(item.id, {
                    attackDiceType: event.target.value,
                  })
                }
              />
            </div>
          </div>

          <div className="mt-4">
            <RpgFieldLabel>Špeciálny efekt / poznámka</RpgFieldLabel>
            <RpgTextarea
              className="min-h-24"
              value={item.specialEffect ?? ""}
              onChange={(event) =>
                updateInventoryItem(item.id, {
                  specialEffect: event.target.value,
                })
              }
            />
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="font-black text-zinc-100">Bonusy</h3>

            <RpgButton type="button" onClick={() => addItemBonus(item.id)}>
              Pridať bonus
            </RpgButton>
          </div>

          <div className="mt-3 space-y-3">
            {(item.bonuses ?? []).length === 0 && (
              <RpgEmptyState>Tento item zatiaľ nemá bonusy.</RpgEmptyState>
            )}

            {(item.bonuses ?? []).map((bonus) => (
              <div
                key={bonus.id}
                className="grid gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/90 p-3 sm:grid-cols-[1fr_120px_1fr_auto]"
              >
                <div>
                  <RpgFieldLabel>Bonus</RpgFieldLabel>
                  <RpgSelect
                    value={bonus.type}
                    onChange={(event) =>
                      updateItemBonus(item.id, bonus.id, {
                        type: event.target.value as BonusType,
                      })
                    }
                  >
                    {BONUS_TYPES.map((bonusType) => (
                      <option key={bonusType.value} value={bonusType.value}>
                        {bonusType.label}
                      </option>
                    ))}
                  </RpgSelect>
                </div>

                <div>
                  <RpgFieldLabel>Hodnota</RpgFieldLabel>
                  <RpgInput
                    type="number"
                    value={bonus.value}
                    onChange={(event) =>
                      updateItemBonus(item.id, bonus.id, {
                        value: Number(event.target.value),
                      })
                    }
                  />
                </div>

                <div>
                  <RpgFieldLabel>Custom názov</RpgFieldLabel>
                  <RpgInput
                    value={bonus.label ?? ""}
                    onChange={(event) =>
                      updateItemBonus(item.id, bonus.id, {
                        label: event.target.value,
                      })
                    }
                  />
                </div>

                <RpgButton
                  type="button"
                  variant="danger"
                  onClick={() => removeItemBonus(item.id, bonus.id)}
                  className="sm:self-end"
                >
                  Odstrániť
                </RpgButton>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
   );
})}
                </div>
              </RpgPanel>

              <aside className="space-y-5 xl:sticky xl:top-8 xl:self-start">
                <RpgPanel>
                  <RpgPanelTitle icon="🎒" title="Inventár prehľad" />

                  <div className="mt-5 space-y-3">
                    <SummaryCard
                      icon="📦"
                      label="Počet itemov"
                      value={inventory.length}
                    />

                    <SummaryCard
                      icon="✅"
                      label="Equipnuté"
                      value={equippedInventory.length}
                    />
                    <SummaryCard
  icon="⚖️"
  label="Váha spolu"
  value={totalInventoryWeight}
/>

<SummaryCard
  icon="🧳"
  label="Váha equipnuté"
  value={equippedInventoryWeight}
/>
                    <SummaryCard
                      icon="✨"
                      label="Bonusy"
                      value={inventory.reduce(
                        (total, item) => total + (item.bonuses ?? []).length,
                        0
                      )}
                    />

                    <SummaryCard
  icon="🔮"
  label="Magické sloty"
  value={`${usedMagicSlots} / ${magicSlotLimit}`}
  danger={!magicSlotsValid}
/>

<SummaryCard
  icon="💍"
  label="Trinkety"
  value={`${usedTrinkets} / ${trinketLimit}`}
  danger={!trinketsValid}
/>

                    <SummaryCard
                      icon="🖐️"
                      label="Weapon ruky"
                      value={`${usedWeaponHands} / ${weaponHandLimit}`}
                      danger={!weaponLoadoutValid}
                    />
                  </div>
                </RpgPanel>

                <RpgPanel>
                  <RpgPanelTitle icon="⚡" title="Rýchle akcie" />

                  <div className="mt-5 grid gap-3">
                    <RpgButton
                      type="button"
                      onClick={addInventoryItem}
                      variant="primary"
                    >
                      🎒 Pridať item
                    </RpgButton>

                    <Link
                      href={
                        character
                          ? `/characters/${character.id}?tab=inventory`
                          : "/dashboard"
                      }
                      className="rpg-button"
                    >
                      👁️ Náhľad postavy
                    </Link>
                  </div>
                </RpgPanel>
              </aside>
            </div>
          )}

          {activeTab === "spells" && (
  <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
    <RpgPanel>
      <RpgPanelTitle
        icon="📖"
        title="Spell / Ability Book"
        subtitle="Každý spell alebo ability má názov a popis účinku"
        action={
          <div className="flex flex-wrap gap-2">
            <RpgButton type="button" onClick={expandAllSpells}>
              Rozbaliť všetko
            </RpgButton>

            <RpgButton type="button" onClick={collapseAllSpells}>
              Zbaliť všetko
            </RpgButton>

            <RpgButton type="button" onClick={addSpell} variant="primary">
              Pridať spell / ability
            </RpgButton>
          </div>
        }
      />

      <div className="mt-5 grid gap-4 rounded-2xl border border-amber-900/25 bg-zinc-950/60 p-4 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div>
          <RpgFieldLabel>Hľadať spell / ability</RpgFieldLabel>
          <RpgInput
            value={spellSearch}
            onChange={(event) => setSpellSearch(event.target.value)}
            placeholder="Názov alebo popis účinku..."
          />
        </div>

        <div>
          <RpgFieldLabel>Filter</RpgFieldLabel>
          <RpgSelect
            value={spellFilter}
            onChange={(event) =>
              setSpellFilter(event.target.value as SpellFilter)
            }
          >
            {SPELL_FILTERS.map((filter) => (
              <option key={filter.value} value={filter.value}>
                {filter.label}
              </option>
            ))}
          </RpgSelect>
        </div>
      </div>

      <div className="mt-3 text-sm font-semibold text-zinc-500">
        Zobrazené spelly / ability: {filteredSpellbook.length} /{" "}
        {spellbook.length}
      </div>

      <div className="mt-6 space-y-5">
        {spellbook.length === 0 && (
          <RpgEmptyState>
            Zatiaľ nemáš žiadne spelly ani ability.
          </RpgEmptyState>
        )}

        {spellbook.length > 0 && filteredSpellbook.length === 0 && (
          <RpgEmptyState>
            Žiadne spelly ani ability nezodpovedajú aktuálnemu filtru alebo
            hľadaniu.
          </RpgEmptyState>
        )}

        {filteredSpellbook.map((spell) => {
          const isExpanded = isSpellExpanded(spell.id);
          const hasDescription = (spell.description ?? "").trim().length > 0;

          return (
            <div
              key={spell.id}
              className="rounded-[1.5rem] border border-zinc-800 bg-zinc-950/70 p-4"
            >
              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <button
                  type="button"
                  onClick={() => toggleSpellExpanded(spell.id)}
                  className="flex flex-1 items-start justify-between gap-4 rounded-2xl border border-amber-900/25 bg-zinc-950/60 px-4 py-3 text-left transition hover:border-amber-700/50 hover:bg-zinc-900/70"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-lg">
                        {isExpanded ? "▾" : "▸"}
                      </span>

                      <h3 className="truncate text-xl font-black text-zinc-100">
                        {spell.name || "Bez názvu"}
                      </h3>

                      <span
                        className={
                          hasDescription
                            ? "rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-emerald-200"
                            : "rounded-full border border-zinc-700 bg-zinc-900 px-2 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-zinc-400"
                        }
                      >
                        {hasDescription ? "S popisom" : "Bez popisu"}
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-zinc-500">
                      {spell.description || "Bez popisu účinku."}
                    </p>
                  </div>

                  <div className="shrink-0 text-right text-sm font-semibold text-zinc-400">
                    Spell / Ability
                  </div>
                </button>

                <div className="flex flex-col gap-2 xl:min-w-[150px]">
                  <RpgButton
                    type="button"
                    onClick={() => duplicateSpell(spell.id)}
                  >
                    Duplikovať
                  </RpgButton>

                  <RpgButton
                    type="button"
                    variant="danger"
                    onClick={() => removeSpell(spell.id)}
                  >
                    Odstrániť
                  </RpgButton>
                </div>
              </div>

              {isExpanded && (
                <div className="mt-5 space-y-4">
                  <div>
                    <RpgFieldLabel>Názov</RpgFieldLabel>
                    <RpgInput
                      value={spell.name}
                      onChange={(event) =>
                        updateSpell(spell.id, {
                          name: event.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <RpgFieldLabel>Popis účinku</RpgFieldLabel>
                    <RpgTextarea
                      className="min-h-40"
                      value={spell.description}
                      onChange={(event) =>
                        updateSpell(spell.id, {
                          description: event.target.value,
                        })
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </RpgPanel>

    <aside className="space-y-5 xl:sticky xl:top-8 xl:self-start">
      <RpgPanel>
        <RpgPanelTitle icon="📖" title="Spellbook prehľad" />

        <div className="mt-5 space-y-3">
          <SummaryCard
            icon="✨"
            label="Spelly / Ability"
            value={spellbook.length}
          />

          <SummaryCard
            icon="📝"
            label="S popisom"
            value={spellsWithDescriptionCount}
          />

          <SummaryCard
            icon="◌"
            label="Bez popisu"
            value={spellbook.length - spellsWithDescriptionCount}
          />

          <SummaryCard
            icon="🔮"
            label="Magické sloty"
            value={`${usedMagicSlots} / ${magicSlotLimit}`}
            danger={!magicSlotsValid}
          />

          <SummaryCard
            icon="💍"
            label="Trinkety"
            value={`${usedTrinkets} / ${trinketLimit}`}
            danger={!trinketsValid}
          />
        </div>
      </RpgPanel>

      <RpgPanel>
        <RpgPanelTitle icon="⚡" title="Rýchle akcie" />

        <div className="mt-5 grid gap-3">
          <RpgButton type="button" onClick={addSpell} variant="primary">
            📖 Pridať spell
          </RpgButton>

          <RpgButton type="button" onClick={expandAllSpells}>
            Rozbaliť všetko
          </RpgButton>

          <RpgButton type="button" onClick={collapseAllSpells}>
            Zbaliť všetko
          </RpgButton>

          <Link
            href={
              character ? `/characters/${character.id}?tab=spells` : "/dashboard"
            }
            className="rpg-button"
          >
            👁️ Náhľad postavy
          </Link>
        </div>
      </RpgPanel>
    </aside>
  </div>
)}
 </div>

        {error && <RpgErrorMessage>{error}</RpgErrorMessage>}

        <div className="mt-6 flex flex-wrap gap-3 border-t border-amber-900/30 pt-5">
          <RpgButton
            type="submit"
            variant="primary"
            disabled={saving || deleting}
          >
            {saving ? "Ukladám..." : "Uložiť zmeny"}
          </RpgButton>

          {character && (
            <Link
              href={`/characters/${character.id}?tab=${activeTab}`}
              className="rpg-button"
            >
              Zrušiť
            </Link>
          )}
        </div>
      </form>
    </RpgAppShell>
  );
}