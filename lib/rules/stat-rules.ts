import type { Stat } from "@/lib/types";

type TableValue = number | string | null;

type RuleRow = {
  value: number;
  primary?: TableValue;
  secondary?: TableValue;
  tertiary?: TableValue;
  check?: number;
};

function normalizeText(value: string) {
  return value.trim().toLowerCase();
}

function getStatValue(stats: Stat[], aliases: string[]) {
  const normalizedAliases = aliases.map(normalizeText);

  const found = stats.find((stat) => {
    const id = normalizeText(stat.id ?? "");
    const label = normalizeText(stat.label ?? "");

    return normalizedAliases.includes(id) || normalizedAliases.includes(label);
  });

  return found?.value ?? 0;
}

function getCurrentRow<T extends { value: number }>(
  table: T[],
  statValue: number
): T | undefined {
  return [...table].reverse().find((row) => statValue >= row.value);
}

function getCheck(statValue: number) {
  return Math.floor(Math.max(0, statValue) / 10);
}

function getCumulativePrimaryBonus(table: RuleRow[], statValue: number) {
  return table
    .filter((row) => statValue >= row.value)
    .reduce((total, row) => {
      const value = typeof row.primary === "number" ? row.primary : 0;
      return total + value;
    }, 0);
}

/**
 * SILA
 * primary = Flat dmg
 */
const STRENGTH_TABLE: RuleRow[] = [
  { value: 5, primary: 1 },
  { value: 10, primary: 2 },
  { value: 15, primary: 3 },
  { value: 20, primary: 4 },
  { value: 25, primary: 5 },
  { value: 30, primary: 6 },
  { value: 35, primary: 8 },
  { value: 40, primary: 10 },
  { value: 45, primary: 12 },
  { value: 50, primary: 14 },
  { value: 55, primary: 16 },
  { value: 60, primary: 18 },
  { value: 65, primary: 20 },
  { value: 70, primary: 22 },
  { value: 75, primary: 24 },
  { value: 80, primary: 26 },
  { value: 85, primary: 28 },
  { value: 90, primary: 30 },
  { value: 95, primary: 32 },
  { value: 100, primary: 34 },
  { value: 105, primary: 37 },
  { value: 110, primary: 40 },
  { value: 115, primary: 43 },
  { value: 120, primary: 46 },
  { value: 125, primary: 49 },
  { value: 130, primary: 52 },
  { value: 135, primary: 55 },
  { value: 140, primary: 58 },
  { value: 145, primary: 61 },
  { value: 150, primary: 64 },
];

/**
 * ODOLNOSŤ
 * primary = Flat AC
 */
const RESILIENCE_TABLE: RuleRow[] = [
  { value: 5, primary: 1 },
  { value: 10, primary: 2 },
  { value: 15, primary: 3 },
  { value: 20, primary: 4 },
  { value: 25, primary: 5 },
  { value: 30, primary: 6 },
  { value: 35, primary: 8 },
  { value: 40, primary: 10 },
  { value: 45, primary: 12 },
  { value: 50, primary: 14 },
  { value: 55, primary: 16 },
  { value: 60, primary: 18 },
  { value: 65, primary: 20 },
  { value: 70, primary: 22 },
  { value: 75, primary: 24 },
  { value: 80, primary: 26 },
  { value: 85, primary: 28 },
  { value: 90, primary: 30 },
  { value: 95, primary: 32 },
  { value: 100, primary: 34 },
  { value: 105, primary: 37 },
  { value: 110, primary: 40 },
  { value: 115, primary: 43 },
  { value: 120, primary: 46 },
  { value: 125, primary: 49 },
  { value: 130, primary: 52 },
  { value: 135, primary: 55 },
  { value: 140, primary: 58 },
  { value: 145, primary: 61 },
  { value: 150, primary: 64 },
];

/**
 * VITALITA
 * primary = HP increment
 * secondary = Regen
 *
 * HP sa ráta kumulatívne:
 * 5 = +1
 * 10 = +1 + 2 = +3
 * 15 = +1 + 2 + 3 = +6
 */
const VITALITY_TABLE: RuleRow[] = [
  { value: 5, primary: 1, secondary: "1d4" },
  { value: 10, primary: 2, secondary: "1d4" },
  { value: 15, primary: 3, secondary: "1d6" },
  { value: 20, primary: 4, secondary: "1d6" },
  { value: 25, primary: 5, secondary: "1d6" },
  { value: 30, primary: 6, secondary: "1d8" },
  { value: 35, primary: 7, secondary: "1d8" },
  { value: 40, primary: 8, secondary: "1d8" },
  { value: 45, primary: 9, secondary: "1d10" },
  { value: 50, primary: 10, secondary: "1d10" },
  { value: 55, primary: 12, secondary: "1d10" },
  { value: 60, primary: 14, secondary: "1d12" },
  { value: 65, primary: 16, secondary: "1d12" },
  { value: 70, primary: 18, secondary: "1d12" },
  { value: 75, primary: 20, secondary: "1d20" },
  { value: 80, primary: 22, secondary: "1d20" },
  { value: 85, primary: 24, secondary: "1d20" },
  { value: 90, primary: 26, secondary: "2d10" },
  { value: 95, primary: 28, secondary: "2d10" },
  { value: 100, primary: 30, secondary: "2d10" },
  { value: 105, primary: 33, secondary: "2d12" },
  { value: 110, primary: 36, secondary: "2d12" },
  { value: 115, primary: 39, secondary: "2d12" },
  { value: 120, primary: 42, secondary: "2d20" },
  { value: 125, primary: 45, secondary: "2d20" },
  { value: 130, primary: 48, secondary: "2d20" },
  { value: 135, primary: 51, secondary: "40" },
  { value: 140, primary: 54, secondary: "50" },
  { value: 145, primary: 57, secondary: "60" },
  { value: 150, primary: 64, secondary: "70" },
];

/**
 * INTELIGENCIA
 * primary = Mana increment
 * secondary = Regen
 * tertiary = SHM
 *
 * Mana sa ráta kumulatívne rovnako ako HP.
 */
const INTELLIGENCE_TABLE: RuleRow[] = [
  { value: 5, primary: 1, secondary: "1d4", tertiary: null },
  { value: 10, primary: 2, secondary: "1d4", tertiary: null },
  { value: 15, primary: 3, secondary: "1d6", tertiary: null },
  { value: 20, primary: 4, secondary: "1d6", tertiary: null },
  { value: 25, primary: 5, secondary: "1d6", tertiary: null },
  { value: 30, primary: 6, secondary: "1d8", tertiary: null },
  { value: 35, primary: 7, secondary: "1d8", tertiary: null },
  { value: 40, primary: 8, secondary: "1d8", tertiary: null },
  { value: 45, primary: 9, secondary: "1d10", tertiary: null },
  { value: 50, primary: 10, secondary: "1d10", tertiary: 20 },
  { value: 55, primary: 12, secondary: "1d10", tertiary: null },
  { value: 60, primary: 14, secondary: "1d12", tertiary: null },
  { value: 65, primary: 16, secondary: "1d12", tertiary: null },
  { value: 70, primary: 18, secondary: "1d12", tertiary: null },
  { value: 75, primary: 20, secondary: "1d20", tertiary: 40 },
  { value: 80, primary: 22, secondary: "1d20", tertiary: null },
  { value: 85, primary: 24, secondary: "1d20", tertiary: null },
  { value: 90, primary: 26, secondary: "2d10", tertiary: null },
  { value: 95, primary: 28, secondary: "2d10", tertiary: null },
  { value: 100, primary: 30, secondary: "2d10", tertiary: 60 },
  { value: 105, primary: 33, secondary: "2d12", tertiary: null },
  { value: 110, primary: 36, secondary: "2d12", tertiary: null },
  { value: 115, primary: 39, secondary: "2d12", tertiary: null },
  { value: 120, primary: 42, secondary: "2d20", tertiary: null },
  { value: 125, primary: 45, secondary: "2d20", tertiary: 80 },
  { value: 130, primary: 48, secondary: "2d20", tertiary: null },
  { value: 135, primary: 51, secondary: "40", tertiary: null },
  { value: 140, primary: 54, secondary: "50", tertiary: null },
  { value: 145, primary: 57, secondary: "60", tertiary: null },
  { value: 150, primary: 64, secondary: "70", tertiary: 100 },
];

/**
 * CHARIZMA
 * primary = SP/HP
 * secondary = SHP
 */
const CHARISMA_TABLE: RuleRow[] = [
  { value: 5, primary: 1, secondary: null },
  { value: 10, primary: 2, secondary: null },
  { value: 15, primary: 3, secondary: null },
  { value: 20, primary: 4, secondary: null },
  { value: 25, primary: 5, secondary: null },
  { value: 30, primary: 6, secondary: null },
  { value: 35, primary: 8, secondary: null },
  { value: 40, primary: 10, secondary: null },
  { value: 45, primary: 12, secondary: null },
  { value: 50, primary: 14, secondary: 20 },
  { value: 55, primary: 16, secondary: null },
  { value: 60, primary: 18, secondary: null },
  { value: 65, primary: 20, secondary: null },
  { value: 70, primary: 22, secondary: null },
  { value: 75, primary: 24, secondary: 40 },
  { value: 80, primary: 26, secondary: null },
  { value: 85, primary: 28, secondary: null },
  { value: 90, primary: 30, secondary: null },
  { value: 95, primary: 32, secondary: null },
  { value: 100, primary: 34, secondary: 60 },
  { value: 105, primary: 37, secondary: null },
  { value: 110, primary: 40, secondary: null },
  { value: 115, primary: 43, secondary: null },
  { value: 120, primary: 46, secondary: null },
  { value: 125, primary: 49, secondary: 80 },
  { value: 130, primary: 52, secondary: null },
  { value: 135, primary: 55, secondary: null },
  { value: 140, primary: 58, secondary: null },
  { value: 145, primary: 61, secondary: null },
  { value: 150, primary: 64, secondary: 100 },
];

/**
 * VNÍMAVOSŤ
 * primary = Mierenie
 * secondary = Reakcia
 */
const PERCEPTION_TABLE: RuleRow[] = [
  { value: 5, primary: 1, secondary: null },
  { value: 10, primary: null, secondary: null },
  { value: 15, primary: null, secondary: null },
  { value: 20, primary: 2, secondary: null },
  { value: 25, primary: null, secondary: "RA" },
  { value: 30, primary: null, secondary: null },
  { value: 35, primary: 4, secondary: null },
  { value: 40, primary: null, secondary: null },
  { value: 45, primary: null, secondary: null },
  { value: 50, primary: 6, secondary: null },
  { value: 55, primary: null, secondary: "RA" },
  { value: 60, primary: null, secondary: null },
  { value: 65, primary: 8, secondary: null },
  { value: 70, primary: null, secondary: null },
  { value: 75, primary: null, secondary: null },
  { value: 80, primary: 10, secondary: null },
  { value: 85, primary: null, secondary: null },
  { value: 90, primary: null, secondary: "RA" },
  { value: 95, primary: 12, secondary: null },
  { value: 100, primary: null, secondary: null },
  { value: 105, primary: null, secondary: null },
  { value: 110, primary: 14, secondary: null },
  { value: 115, primary: null, secondary: null },
  { value: 120, primary: null, secondary: null },
  { value: 125, primary: 16, secondary: "RA" },
  { value: 130, primary: null, secondary: null },
  { value: 135, primary: null, secondary: null },
  { value: 140, primary: 18, secondary: null },
  { value: 145, primary: null, secondary: null },
  { value: 150, primary: 20, secondary: "RA" },
];

/**
 * MORÁLKA
 * primary = Fear/Terror
 */
const MORALE_TABLE: RuleRow[] = [
  { value: 5, primary: null },
  { value: 10, primary: "1/0" },
  { value: 15, primary: null },
  { value: 20, primary: "2/0" },
  { value: 25, primary: null },
  { value: 30, primary: "3/1" },
  { value: 35, primary: null },
  { value: 40, primary: "4/2" },
  { value: 45, primary: null },
  { value: 50, primary: "5/3" },
  { value: 55, primary: null },
  { value: 60, primary: "6/4" },
  { value: 65, primary: null },
  { value: 70, primary: "7/5" },
  { value: 75, primary: null },
  { value: 80, primary: "10/6" },
  { value: 85, primary: null },
  { value: 90, primary: "12/8" },
  { value: 95, primary: null },
  { value: 100, primary: "14/10" },
  { value: 105, primary: null },
  { value: 110, primary: "16/12" },
  { value: 115, primary: null },
  { value: 120, primary: "18/14" },
  { value: 125, primary: null },
  { value: 130, primary: "20/16" },
  { value: 135, primary: null },
  { value: 140, primary: "22/18" },
  { value: 145, primary: null },
  { value: 150, primary: "25/20" },
];

/**
 * WILL
 * primary = Shield
 * secondary = Kruh
 */
const WILL_TABLE: RuleRow[] = [
  { value: 5, primary: 1, secondary: "1k" },
  { value: 10, primary: 2, secondary: null },
  { value: 15, primary: 3, secondary: null },
  { value: 20, primary: 4, secondary: null },
  { value: 25, primary: 5, secondary: null },
  { value: 30, primary: 6, secondary: "2k" },
  { value: 35, primary: 7, secondary: null },
  { value: 40, primary: 8, secondary: null },
  { value: 45, primary: 9, secondary: null },
  { value: 50, primary: 10, secondary: null },
  { value: 55, primary: 11, secondary: "3k" },
  { value: 60, primary: 12, secondary: null },
  { value: 65, primary: 13, secondary: null },
  { value: 70, primary: 14, secondary: null },
  { value: 75, primary: 15, secondary: null },
  { value: 80, primary: 16, secondary: null },
  { value: 85, primary: 17, secondary: "4k" },
  { value: 90, primary: 18, secondary: null },
  { value: 95, primary: 19, secondary: null },
  { value: 100, primary: 20, secondary: null },
  { value: 105, primary: 21, secondary: null },
  { value: 110, primary: 22, secondary: "5k" },
  { value: 115, primary: 23, secondary: null },
  { value: 120, primary: 24, secondary: null },
  { value: 125, primary: 25, secondary: null },
  { value: 130, primary: 26, secondary: null },
  { value: 135, primary: 27, secondary: "6k" },
  { value: 140, primary: 28, secondary: null },
  { value: 145, primary: 29, secondary: null },
  { value: 150, primary: 30, secondary: null },
];

/**
 * WILL POWER
 * primary = Shield
 * secondary = Kruh
 */
const WILL_POWER_TABLE: RuleRow[] = [
  { value: 5, primary: 1, secondary: "1k" },
  { value: 10, primary: 3, secondary: null },
  { value: 15, primary: 6, secondary: null },
  { value: 20, primary: 8, secondary: null },
  { value: 25, primary: 10, secondary: null },
  { value: 30, primary: 12, secondary: "2k" },
  { value: 35, primary: 14, secondary: null },
  { value: 40, primary: 16, secondary: null },
  { value: 45, primary: 18, secondary: null },
  { value: 50, primary: 22, secondary: null },
  { value: 55, primary: 24, secondary: "3k" },
  { value: 60, primary: 26, secondary: null },
  { value: 65, primary: 28, secondary: null },
  { value: 70, primary: 30, secondary: null },
  { value: 75, primary: 32, secondary: null },
  { value: 80, primary: 34, secondary: null },
  { value: 85, primary: 36, secondary: "4k" },
  { value: 90, primary: 38, secondary: null },
  { value: 95, primary: 40, secondary: null },
  { value: 100, primary: 44, secondary: null },
  { value: 105, primary: 46, secondary: null },
  { value: 110, primary: 48, secondary: "5k" },
  { value: 115, primary: 50, secondary: null },
  { value: 120, primary: 52, secondary: null },
  { value: 125, primary: 54, secondary: null },
  { value: 130, primary: 56, secondary: null },
  { value: 135, primary: 58, secondary: "6k" },
  { value: 140, primary: 60, secondary: null },
  { value: 145, primary: 62, secondary: null },
  { value: 150, primary: 64, secondary: null },
];

function valueOrZero(value: TableValue | undefined) {
  return typeof value === "number" ? value : 0;
}

function valueOrDash(value: TableValue | undefined) {
  return value ?? "—";
}

export function calculateDerivedStats(stats: Stat[]) {
  const strengthValue = getStatValue(stats, ["strength", "sila"]);
  const resilienceValue = getStatValue(stats, [
    "resilience",
    "odolnosť",
    "odolnost",
  ]);
  const vitalityValue = getStatValue(stats, ["vitality", "vitalita"]);
  const agilityValue = getStatValue(stats, [
    "agility",
    "obratnosť",
    "obratnost",
  ]);
  const intelligenceValue = getStatValue(stats, [
    "intelligence",
    "inteligencia",
  ]);
  const charismaValue = getStatValue(stats, ["charisma", "charizma"]);
  const perceptionValue = getStatValue(stats, [
    "perception",
    "vnímavosť",
    "vnimavost",
  ]);
  const moraleValue = getStatValue(stats, ["morale", "morálka", "moralka"]);
  const willValue = getStatValue(stats, ["will"]);
  const willPowerValue = getStatValue(stats, [
    "willpower",
    "will power",
    "willPower",
  ]);

  const strengthRow = getCurrentRow(STRENGTH_TABLE, strengthValue);
  const resilienceRow = getCurrentRow(RESILIENCE_TABLE, resilienceValue);
  const vitalityRow = getCurrentRow(VITALITY_TABLE, vitalityValue);
  const intelligenceRow = getCurrentRow(INTELLIGENCE_TABLE, intelligenceValue);
  const charismaRow = getCurrentRow(CHARISMA_TABLE, charismaValue);
  const perceptionRow = getCurrentRow(PERCEPTION_TABLE, perceptionValue);
  const moraleRow = getCurrentRow(MORALE_TABLE, moraleValue);
  const willRow = getCurrentRow(WILL_TABLE, willValue);
  const willPowerRow = getCurrentRow(WILL_POWER_TABLE, willPowerValue);

  return {
    strength: {
      value: strengthValue,
      flatDamage: valueOrZero(strengthRow?.primary),
      check: getCheck(strengthValue),
    },

    resilience: {
      value: resilienceValue,
      flatArmorClass: valueOrZero(resilienceRow?.primary),
      check: getCheck(resilienceValue),
    },

    vitality: {
      value: vitalityValue,
      hpStepBonus: valueOrZero(vitalityRow?.primary),
      hpTotalBonus: getCumulativePrimaryBonus(VITALITY_TABLE, vitalityValue),
      regen: valueOrDash(vitalityRow?.secondary),
      check: getCheck(vitalityValue),
    },

    agility: {
      value: agilityValue,
      check: getCheck(agilityValue),
    },

    intelligence: {
      value: intelligenceValue,
      manaStepBonus: valueOrZero(intelligenceRow?.primary),
      manaTotalBonus: getCumulativePrimaryBonus(
        INTELLIGENCE_TABLE,
        intelligenceValue
      ),
      regen: valueOrDash(intelligenceRow?.secondary),
      shm: valueOrDash(intelligenceRow?.tertiary),
      check: getCheck(intelligenceValue),
    },

    charisma: {
      value: charismaValue,
      spHp: valueOrDash(charismaRow?.primary),
      shp: valueOrDash(charismaRow?.secondary),
      check: getCheck(charismaValue),
    },

    perception: {
      value: perceptionValue,
      aiming: valueOrDash(perceptionRow?.primary),
      reaction: valueOrDash(perceptionRow?.secondary),
      check: getCheck(perceptionValue),
    },

    morale: {
      value: moraleValue,
      fearTerror: valueOrDash(moraleRow?.primary),
      check: getCheck(moraleValue),
    },

    will: {
      value: willValue,
      shield: valueOrDash(willRow?.primary),
      circle: valueOrDash(willRow?.secondary),
      check: getCheck(willValue),
    },

    willPower: {
      value: willPowerValue,
      shield: valueOrDash(willPowerRow?.primary),
      circle: valueOrDash(willPowerRow?.secondary),
      check: getCheck(willPowerValue),
    },
  };
}