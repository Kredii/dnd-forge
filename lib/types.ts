export type Stat = {
  id: string;
  label: string;
  value: number;
  locked?: boolean;
};

export type Resource = {
  id: string;
  label: string;
  current: number;
  max: number;
};

export type DefenseStats = {
  armor?: number;
  magic?: number;
  dodge?: number;
  resist?: number;
};

export type CharacterInfo = {
  race?: string;
  exp?: number;
  expToNextLevel?: number;
  companion?: string;
  className?: string;
};

export type AttackData = {
  flatDamage?: number;
  diceCount?: number;
  diceType?: string;
};

export type CombatData = {
  fatigue?: number;
  attack?: AttackData;
};

export type ItemBonus = {
  id: string;
  type:
    | "hp"
    | "mana"
    | "impale"
    | "fatigue"
    | "damage"
    | "armor"
    | "magic"
    | "dodge"
    | "resist"
    | "stamina"
    | "custom";
  value: number;
  label?: string;
};

export type EquipmentSlot =
  | "none"
  | "helmet"
  | "chest"
  | "legs"
  | "boots"
  | "gloves"
  | "weapon"
  | "shield";

export type WeaponHands = "none" | "one_handed" | "two_handed";

export type InventoryItem = {
  id: string;
  name: string;
  description?: string;
  bonuses: ItemBonus[];
  equipmentSlot?: EquipmentSlot;
  weaponHands?: WeaponHands;
  slotType?: "none" | "magic_slot" | "trinket";
  slotCost?: number;
  weight?: number;
  specialEffect?: string;
  attackDiceCount?: number;
  attackDiceType?: string;
  equipped?: boolean;
};

export type SpellOrAbility = {
  id: string;
  name: string;
  description: string;
};

export type CharacterSheetData = {
  origin?: string;
  archetype?: string;
  level?: number;

  characterInfo?: CharacterInfo;

  stats?: Stat[];
  resources?: Resource[];
  defenses?: DefenseStats;
  combat?: CombatData;

  inventory?: InventoryItem[];
  spellbook?: SpellOrAbility[];

  characteristics?: string[];
  notes?: string;
};

export type Character = {
  id: string;
  user_id: string;
  name: string;
  summary: string | null;
  sheet_data: CharacterSheetData;
  created_at: string;
  updated_at: string;
};