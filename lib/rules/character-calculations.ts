import type { CharacterSheetData, InventoryItem, ItemBonus } from "@/lib/types";
import { calculateDerivedStats } from "@/lib/rules/stat-rules";

type BonusTotals = Record<ItemBonus["type"], number>;

export type CalculatedCharacterSheet = {
  derived: ReturnType<typeof calculateDerivedStats>;

  bonuses: BonusTotals;

  resources: {
    hp: {
      current: number;
      baseMax: number;
      bonusMax: number;
      finalMax: number;
    };
    mana: {
      current: number;
      baseMax: number;
      bonusMax: number;
      finalMax: number;
    };
    stamina: {
      current: number;
      baseMax: number;
      bonusMax: number;
      finalMax: number;
    };
    fatigue: {
      base: number;
      bonus: number;
      final: number;
    };
  };

  defenses: {
    armor: {
      base: number;
      statBonus: number;
      itemBonus: number;
      final: number;
    };
    magic: {
      base: number;
      itemBonus: number;
      final: number;
    };
    dodge: {
      base: number;
      itemBonus: number;
      final: number;
    };
    resist: {
      base: number;
      itemBonus: number;
      final: number;
    };
  };

  attack: {
    baseFlatDamage: number;
    statFlatDamage: number;
    itemFlatDamage: number;
    finalFlatDamage: number;
    diceCount: number;
    diceType: string;
    itemAttackDice: {
      itemName: string;
      diceCount: number;
      diceType: string;
    }[];
    impale: number;
  };

  slots: {
    magicSlotLimit: number;
    trinketLimit: number;
    usedMagicSlots: number;
    usedTrinkets: number;
    weaponHandLimit: number;
    usedWeaponHands: number;
    isWeaponLoadoutValid: boolean;
  };
};

function emptyBonuses(): BonusTotals {
  return {
    hp: 0,
    mana: 0,
    impale: 0,
    fatigue: 0,
    damage: 0,
    armor: 0,
    magic: 0,
    dodge: 0,
    resist: 0,
    stamina: 0,
    custom: 0,
  };
}

function getResource(sheet: CharacterSheetData, id: string) {
  return sheet.resources?.find((resource) => {
    const normalizedLabel = resource.label.trim().toLowerCase();

    return (
      resource.id === id ||
      normalizedLabel === id ||
      (id === "hp" && normalizedLabel === "health") ||
      (id === "mana" && normalizedLabel === "mp") ||
      (id === "stamina" && normalizedLabel === "stamina")
    );
  });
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

function getBreakpointBonus(value: number, breakpoint: number) {
  return Math.floor(value / breakpoint);
}

function getStaminaLevelBonus(level: number) {
  return Math.floor(level / 4);
}

function getEquippedItems(items: InventoryItem[] = []) {
  return items.filter((item) => item.equipped === true);
}

function getItemBonusTotals(items: InventoryItem[] = []) {
  const totals = emptyBonuses();

  for (const item of items) {
    for (const bonus of item.bonuses ?? []) {
      totals[bonus.type] += bonus.value ?? 0;
    }
  }

  return totals;
}

function getUsedSlots(
  items: InventoryItem[] = [],
  slotType: "magic_slot" | "trinket"
) {
  return items
    .filter((item) => item.slotType === slotType)
    .reduce((total, item) => total + (item.slotCost ?? 1), 0);
}

function getUsedWeaponHands(items: InventoryItem[] = []) {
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

function getItemAttackDice(items: InventoryItem[] = []) {
  return items
    .filter((item) => (item.attackDiceCount ?? 0) > 0)
    .map((item) => ({
      itemName: item.name,
      diceCount: item.attackDiceCount ?? 0,
      diceType: item.attackDiceType || "d6",
    }));
}

function getSlotLimit(level: number) {
  return Math.floor(level / 2);
}

export function calculateCharacterSheet(
  sheet: CharacterSheetData
): CalculatedCharacterSheet {
  const level = sheet.level ?? 1;
  const stats = sheet.stats ?? [];
  const inventory = sheet.inventory ?? [];
  const equippedInventory = getEquippedItems(inventory);

  const derived = calculateDerivedStats(stats);
  const bonuses = getItemBonusTotals(equippedInventory);
  const itemAttackDice = getItemAttackDice(equippedInventory);
  const usedWeaponHands = getUsedWeaponHands(equippedInventory);

  const enduranceValue = getStatValue(stats, [
    "resilience",
    "odolnosť",
    "odolnost",
    "end",
    "endurance",
  ]);

  const enduranceBreakpointBonus = getBreakpointBonus(enduranceValue, 25);
  const staminaLevelBonus = getStaminaLevelBonus(level);

  const hp = getResource(sheet, "hp");
  const mana = getResource(sheet, "mana");
  const stamina = getResource(sheet, "stamina");

  const baseHpMax = hp?.max ?? 0;
  const baseManaMax = mana?.max ?? 0;
  const baseStaminaMax = stamina?.max ?? 0;

  const hpBonusMax = derived.vitality.hpTotalBonus + bonuses.hp;
  const manaBonusMax = derived.intelligence.manaTotalBonus + bonuses.mana;

  const staminaBonusMax =
    staminaLevelBonus + enduranceBreakpointBonus + bonuses.stamina;

  const fatigueBonus = enduranceBreakpointBonus + bonuses.fatigue;

  const baseArmor = sheet.defenses?.armor ?? 0;
  const baseMagic = sheet.defenses?.magic ?? 0;
  const baseDodge = sheet.defenses?.dodge ?? 0;
  const baseResist = sheet.defenses?.resist ?? 0;

  const armorStatBonus = derived.resilience.flatArmorClass;

  const baseFlatDamage = sheet.combat?.attack?.flatDamage ?? 0;
  const statFlatDamage = derived.strength.flatDamage;
  const itemFlatDamage = bonuses.damage;

  return {
    derived,

    bonuses,

    resources: {
      hp: {
        current: hp?.current ?? 0,
        baseMax: baseHpMax,
        bonusMax: hpBonusMax,
        finalMax: baseHpMax + hpBonusMax,
      },
      mana: {
        current: mana?.current ?? 0,
        baseMax: baseManaMax,
        bonusMax: manaBonusMax,
        finalMax: baseManaMax + manaBonusMax,
      },
      stamina: {
        current: stamina?.current ?? 0,
        baseMax: baseStaminaMax,
        bonusMax: staminaBonusMax,
        finalMax: baseStaminaMax + staminaBonusMax,
      },
      fatigue: {
        base: sheet.combat?.fatigue ?? 0,
        bonus: fatigueBonus,
        final: (sheet.combat?.fatigue ?? 0) + fatigueBonus,
      },
    },

    defenses: {
      armor: {
        base: baseArmor,
        statBonus: armorStatBonus,
        itemBonus: bonuses.armor,
        final: baseArmor + armorStatBonus + bonuses.armor,
      },
      magic: {
        base: baseMagic,
        itemBonus: bonuses.magic,
        final: baseMagic + bonuses.magic,
      },
      dodge: {
        base: baseDodge,
        itemBonus: bonuses.dodge,
        final: baseDodge + bonuses.dodge,
      },
      resist: {
        base: baseResist,
        itemBonus: bonuses.resist,
        final: baseResist + bonuses.resist,
      },
    },

    attack: {
      baseFlatDamage,
      statFlatDamage,
      itemFlatDamage,
      finalFlatDamage: baseFlatDamage + statFlatDamage + itemFlatDamage,
      diceCount: itemAttackDice[0]?.diceCount ?? 0,
      diceType: itemAttackDice[0]?.diceType ?? "",
      itemAttackDice,
      impale: bonuses.impale,
    },

    slots: {
      magicSlotLimit: getSlotLimit(level),
      trinketLimit: getSlotLimit(level),
      usedMagicSlots: getUsedSlots(equippedInventory, "magic_slot"),
      usedTrinkets: getUsedSlots(equippedInventory, "trinket"),
      weaponHandLimit: 2,
      usedWeaponHands,
      isWeaponLoadoutValid: usedWeaponHands <= 2,
    },
  };
}