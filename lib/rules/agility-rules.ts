export type AgilityActionMarker = "BA" | "NA" | "BA/NA" | null;

type AgilityRuleRow = {
  value: number;
  initiative: string;
  action: AgilityActionMarker;
};

const AGILITY_RULE_TABLE: AgilityRuleRow[] = [
  { value: 5, initiative: "1d4", action: null },
  { value: 10, initiative: "1d4", action: null },
  { value: 15, initiative: "1d4", action: null },
  { value: 20, initiative: "1d6", action: "NA" },
  { value: 25, initiative: "1d6", action: null },
  { value: 30, initiative: "1d6", action: "BA" },
  { value: 35, initiative: "1d6", action: null },
  { value: 40, initiative: "1d6", action: null },
  { value: 45, initiative: "1d8", action: null },
  { value: 50, initiative: "1d8", action: "NA" },
  { value: 55, initiative: "1d8", action: null },
  { value: 60, initiative: "1d8", action: "BA" },
  { value: 65, initiative: "1d10", action: null },
  { value: 70, initiative: "1d10", action: null },
  { value: 75, initiative: "1d10", action: null },
  { value: 80, initiative: "1d10", action: null },
  { value: 85, initiative: "1d10", action: "NA" },
  { value: 90, initiative: "1d12", action: null },
  { value: 95, initiative: "1d12", action: "BA" },
  { value: 100, initiative: "1d12", action: null },
  { value: 105, initiative: "1d12", action: null },
  { value: 110, initiative: "1d20", action: null },
  { value: 115, initiative: "1d20", action: null },
  { value: 120, initiative: "1d20", action: "NA" },
  { value: 125, initiative: "1d20", action: null },
  { value: 130, initiative: "1d20", action: "BA" },
  { value: 135, initiative: "1d20", action: null },
  { value: 140, initiative: "15", action: null },
  { value: 145, initiative: "20", action: null },
  { value: 150, initiative: "25", action: "BA/NA" },
];

function getCurrentAgilityRow(agility: number) {
  return (
    [...AGILITY_RULE_TABLE]
      .reverse()
      .find((row) => agility >= row.value) ?? AGILITY_RULE_TABLE[0]
  );
}

export function calculateAgilityRules(agility: number) {
  const normalizedAgility = Math.max(0, agility);
  const currentRow = getCurrentAgilityRow(normalizedAgility);

  const unlockedActions = AGILITY_RULE_TABLE.filter(
    (row) => normalizedAgility >= row.value && row.action
  );

  const combatActionBonus = unlockedActions.filter(
    (row) => row.action === "BA" || row.action === "BA/NA"
  ).length;

  const nonCombatActionBonus = unlockedActions.filter(
    (row) => row.action === "NA" || row.action === "BA/NA"
  ).length;

  return {
    value: normalizedAgility,

    initiative: currentRow.initiative,

    movement: Math.min(Math.floor(normalizedAgility / 10), 10),

    check: Math.floor(normalizedAgility / 10),

    baseCombatActions: 1,
    baseNonCombatActions: 1,

    combatActionBonus,
    nonCombatActionBonus,

    combatActions: 1 + combatActionBonus,
    nonCombatActions: 1 + nonCombatActionBonus,

    unlockedActions: unlockedActions.map((row) => ({
      value: row.value,
      action: row.action,
    })),
  };
}