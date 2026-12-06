import { z } from 'zod';

/**
 * Baustein-DSL gemäß SPEC.md §5.
 *
 * Das lokale LLM generiert niemals ausführbaren Code, sondern ausschließlich
 * JSON gegen BotScriptSchema.
 */

/** Basis-Sensoren (Stufe 0, immer aktiv). */
export const BaseSensorIdsSchema = z.enum([
  'self.hpPct',
  'self.batteryPct',
  'self.cargoFree',
  'self.distToCamp',
  'nearestObjectDist',
]);

/** Freischaltbare Sensor-IDs. */
export const UnlockableSensorIdsSchema = z.enum([
  'nearestEnemyDist',
  'enemiesInRadius',
  'enemyThreatLevel',
  'nearestLootTier',
  'nearestLootDist',
  'hazardAhead',
  'ticksRemaining',
  'shieldReady',
]);

/** Alle gültigen Sensor-IDs. */
export const SensorIdSchema = z.union([BaseSensorIdsSchema, UnlockableSensorIdsSchema]);
export type SensorId = z.infer<typeof SensorIdSchema>;

/** Basis-Aktionen (Stufe 0, immer aktiv). */
export const BaseActionIdsSchema = z.enum(['retreatToCamp', 'moveToBeacon', 'collectNearest', 'wander']);

/** Freischaltbare Aktions-IDs. */
export const UnlockableActionIdsSchema = z.enum([
  'evadeEnemy',
  'kiteAndPulse',
  'collectHighTier',
  'avoidHazard',
  'activateShield',
  'stunStrike',
]);

/** Alle gültigen Aktions-IDs. */
export const ActionIdSchema = z.union([BaseActionIdsSchema, UnlockableActionIdsSchema]);
export type ActionId = z.infer<typeof ActionIdSchema>;

/** Erlaubte Vergleichsoperatoren (SPEC.md §5). */
export const OperatorSchema = z.enum(['<', '<=', '==', '>=', '>']);
export type Operator = z.infer<typeof OperatorSchema>;

/** Eine einzelne Bedingung: Sensor-Vergleich mit numerischem Wert. */
export const ConditionSchema = z.object({
  sensor: SensorIdSchema,
  op: OperatorSchema,
  value: z.number(),
});
export type Condition = z.infer<typeof ConditionSchema>;

/** Bedingungs-Block einer Regel: currently nur UND-Verknüpfung (`all`). */
export const ConditionGroupSchema = z.object({
  all: z.array(ConditionSchema),
});
export type ConditionGroup = z.infer<typeof ConditionGroupSchema>;

/** Aktions-Block einer Regel. */
export const ActionBlockSchema = z.object({
  action: ActionIdSchema,
  params: z.record(z.string(), z.unknown()),
});
export type ActionBlock = z.infer<typeof ActionBlockSchema>;

/** Eine einzelne Regel des Bot-Skripts. */
export const RuleSchema = z.object({
  id: z.string().min(1),
  /** Höhere Zahl = höhere Priorität. */
  priority: z.number().int(),
  when: ConditionGroupSchema,
  do: ActionBlockSchema,
  /** Kurze Begründung für HUD & Telemetrie. */
  reason: z.string().min(1),
});
export type Rule = z.infer<typeof RuleSchema>;

/** Vollständiges Bot-Skript (max. 40 Zeichen Name, JSON-DSL). */
export const BotScriptSchema = z.object({
  scriptName: z.string().min(1).max(40),
  rules: z.array(RuleSchema),
});
export type BotScript = z.infer<typeof BotScriptSchema>;