import { z } from 'zod';

/**
 * Nacht-Simulation, Telemetrie & Replay-Vertrag gemäß SPEC.md §6.
 */

/** Ereignisse, die in einem Replay-Frame auftreten können. */
export const ReplayEventTypeSchema = z.enum([
  'hit',
  'loot',
  'shield',
  'stun',
  'hazard',
  'retreat',
  'wrecked',
]);
export type ReplayEventType = z.infer<typeof ReplayEventTypeSchema>;

/** Einzelnes Ereignis in einem Replay-Frame. */
export const ReplayEventSchema = z.object({
  type: ReplayEventTypeSchema,
  x: z.number(),
  z: z.number(),
  value: z.number().optional(),
});
export type ReplayEvent = z.infer<typeof ReplayEventSchema>;

/** Gegner-Snapshot in einem Replay-Frame. */
export const ReplayEnemySchema = z.object({
  id: z.string().min(1),
  x: z.number(),
  z: z.number(),
  alert: z.boolean(),
});
export type ReplayEnemy = z.infer<typeof ReplayEnemySchema>;

/** Snapshot eines Ticks für das 3D-Zeitraffer-Replay. */
export const ReplayFrameSchema = z.object({
  tick: z.number().int().nonnegative(),
  botPos: z.object({ x: z.number(), z: z.number() }),
  /** Blickrichtung des Bots in Radiant. */
  botRotY: z.number(),
  botHpPct: z.number().min(0).max(100),
  botBatteryPct: z.number().min(0).max(100),
  activeRuleId: z.string().nullable(),
  activeAction: z.string(),
  enemies: z.array(ReplayEnemySchema),
  events: z.array(ReplayEventSchema),
});
export type ReplayFrame = z.infer<typeof ReplayFrameSchema>;

/** Mögliche Nacht-Ausgänge. */
export const NightOutcomeSchema = z.enum(['returned', 'emergency_retreat', 'wrecked']);
export type NightOutcome = z.infer<typeof NightOutcomeSchema>;

/** Zonenreferenz für Schlüsselmomente. */
export const KeyMomentZoneSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type KeyMomentZone = z.infer<typeof KeyMomentZoneSchema>;

/** Ein markanter Moment der Nacht (max. 6 Einträge, priorisiert). */
export const KeyMomentSchema = z.object({
  tick: z.number().int().nonnegative(),
  type: z.string().min(1),
  zone: KeyMomentZoneSchema,
  detail: z.string().min(1),
  /** Optionaler Hinweis auf fehlende Capability. */
  missingCapabilityHint: z.string().optional(),
});
export type KeyMoment = z.infer<typeof KeyMomentSchema>;

/** Statistik einer einzelnen Regel. */
export const RuleStatSchema = z.object({
  ruleId: z.string().min(1),
  triggerCount: z.number().int().nonnegative(),
});
export type RuleStat = z.infer<typeof RuleStatSchema>;

/** Kompaktes Nacht-Log für die lokale KI (< 800 Tokens). */
export const NightTelemetrySchema = z.object({
  day: z.number().int().positive(),
  outcome: NightOutcomeSchema,
  ticksSurvived: z.number().int().nonnegative(),
  endHpPct: z.number().min(0).max(100),
  endBatteryPct: z.number().min(0).max(100),
  lootCollected: z.object({
    scrap: z.number().int().nonnegative(),
    core_shard: z.number().int().nonnegative(),
    rare_core: z.number().int().nonnegative(),
  }),
  lootLost: z.number().int().nonnegative(),
  ruleStats: z.array(RuleStatSchema),
  /** Maximal 6 Einträge, priorisiert nach Schaden/Beute/Fehlschlag. */
  keyMoments: z.array(KeyMomentSchema).max(6),
});
export type NightTelemetry = z.infer<typeof NightTelemetrySchema>;

/** Beute-Ergebnis einer Nacht. */
export const NightLootResultSchema = z.object({
  scrap: z.number().int().nonnegative(),
  core_shard: z.number().int().nonnegative(),
  rare_core: z.number().int().nonnegative(),
});
export type NightLootResult = z.infer<typeof NightLootResultSchema>;

/** Endergebnis einer Nacht-Simulation. */
export const NightResultSchema = z.object({
  outcome: NightOutcomeSchema,
  ticksSurvived: z.number().int().nonnegative(),
  endHpPct: z.number().min(0).max(100),
  endBatteryPct: z.number().min(0).max(100),
  loot: NightLootResultSchema,
  lootLost: z.number().int().nonnegative(),
  telemetry: NightTelemetrySchema,
  /** Replay-Frames für das 3D-Zeitraffer-Replay. */
  replay: z.array(ReplayFrameSchema),
});
export type NightResult = z.infer<typeof NightResultSchema>;