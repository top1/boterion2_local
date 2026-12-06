import { z } from 'zod';

/**
 * Hardware-Katalog & Capability-API gemäß SPEC.md §4 und Tech-Gadgets gemäß §8.
 */

/** Allekbare Hardware-IDs (Stufe 0 Chassis ist hier nicht gelistet, da immer aktiv). */
export const HardwareIdSchema = z.enum([
  'sensor_thermal',
  'sensor_material',
  'cpu_tactical',
  'module_shield',
  'module_heavy_arm',
]);
export type HardwareId = z.infer<typeof HardwareIdSchema>;

/** Sockets am Bot-Chassis (SPEC.md §9.6: Pflicht-Sockets am Modell). */
export const SocketNameSchema = z.enum([
  'SOCKET_HEAD',
  'SOCKET_LEFT_ARM',
  'SOCKET_RIGHT_ARM',
  'SOCKET_BACK',
]);
export type SocketName = z.infer<typeof SocketNameSchema>;

/** Sensoren und Aktionen, die ein Modul freischaltet. */
export const UnlockedIdsSchema = z.object({
  sensors: z.array(z.string()),
  actions: z.array(z.string()),
});
export type UnlockedIds = z.infer<typeof UnlockedIdsSchema>;

/** Spezifikation eines freischaltbaren Hardware-Moduls. */
export const HardwareSpecSchema = z.object({
  id: HardwareIdSchema,
  name: z.string().min(1),
  socket: SocketNameSchema,
  /** Sensoren, die das Modul freischaltet. */
  unlocksSensors: z.array(z.string()),
  /** Aktionen/Boni, die das Modul freischaltet. */
  unlocksActions: z.array(z.string()),
});
export type HardwareSpec = z.infer<typeof HardwareSpecSchema>;

/** Konstanter Hardware-Katalog exakt gemäß SPEC.md §4. */
export const HARDWARE_CATALOG: readonly HardwareSpec[] = [
  {
    id: 'sensor_thermal',
    name: 'Wärmesensor',
    socket: 'SOCKET_HEAD',
    unlocksSensors: ['nearestEnemyDist', 'enemiesInRadius', 'enemyThreatLevel'],
    unlocksActions: ['evadeEnemy', 'kiteAndPulse'],
  },
  {
    id: 'sensor_material',
    name: 'Material-Scanner',
    socket: 'SOCKET_HEAD',
    unlocksSensors: ['nearestLootTier', 'nearestLootDist', 'hazardAhead'],
    unlocksActions: ['collectHighTier', 'avoidHazard'],
  },
  {
    id: 'cpu_tactical',
    name: 'Taktik-Co-Prozessor',
    socket: 'SOCKET_BACK',
    unlocksSensors: ['ticksRemaining'],
    unlocksActions: [],
  },
  {
    id: 'module_shield',
    name: 'Schild-Emitter',
    socket: 'SOCKET_LEFT_ARM',
    unlocksSensors: ['shieldReady'],
    unlocksActions: ['activateShield'],
  },
  {
    id: 'module_heavy_arm',
    name: 'Schwerlast-Arm',
    socket: 'SOCKET_RIGHT_ARM',
    unlocksSensors: [],
    unlocksActions: ['stunStrike'],
  },
] as const;

/** Vollständiger Capability-Manifest eines Bots (für DSL-Validierung). */
export const CapabilityManifestSchema = z.object({
  /** IDs der aktuell verbauten Hardware. */
  installedHardware: z.array(HardwareIdSchema),
  /** Alle aktuell freigeschalteten Sensor-IDs. */
  unlockedSensors: z.array(z.string()),
  /** Alle aktuell freigeschalteten Aktions-IDs. */
  unlockedActions: z.array(z.string()),
  /** Maximale Anzahl Regeln im Bot-Skript (Basis 4, mit cpu_tactical 8). */
  maxRules: z.number().int().positive(),
  /** Maximale Bedingungen pro Regel (Basis 1, mit cpu_tactical bis zu 3). */
  maxConditionsPerRule: z.number().int().positive(),
  /** Chassis-HP. */
  hp: z.number().positive(),
  /** Batterie in Ticks. */
  batteryTicks: z.number().int().nonnegative(),
  /** Tempo in m/s. */
  speed: z.number().positive(),
  /** Cargo-Slots. */
  cargoSlots: z.number().int().nonnegative(),
  /** speechTier des BotMindState (1..3). */
  speechTier: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});
export type CapabilityManifest = z.infer<typeof CapabilityManifestSchema>;

/** Tech-Gadget-IDs für den Jungen (SPEC.md §8). */
export const GadgetSchema = z.enum(['gadget_visor', 'gadget_boots', 'gadget_decoy']);
export type GadgetSchema = z.infer<typeof GadgetSchema>;

/** Alias-Typname gemäß Ticket M0 (`GadgetId`). */
export type GadgetId = GadgetSchema;

/** Kosten eines Gadgets in Ressourcen. */
export const GadgetCostSchema = z.object({
  scrap: z.number().int().nonnegative(),
  core_shard: z.number().int().nonnegative(),
  rare_core: z.number().int().nonnegative(),
});
export type GadgetCost = z.infer<typeof GadgetCostSchema>;

/** Spezifikation eines Tech-Gadgets. */
export const GadgetSpecSchema = z.object({
  id: GadgetSchema,
  name: z.string().min(1),
  cost: GadgetCostSchema,
  /** Effekt-Beschreibung am Tag. */
  effect: z.string().min(1),
});
export type GadgetSpec = z.infer<typeof GadgetSpecSchema>;

/** Konstanter Gadget-Katalog exakt gemäß SPEC.md §8. */
export const GADGET_CATALOG: readonly GadgetSpec[] = [
  {
    id: 'gadget_visor',
    name: 'Scanner-Brille',
    cost: { scrap: 10, core_shard: 2, rare_core: 0 },
    effect:
      'Zeigt Sichtkegel von Patrouillen/Wächtern und markiert hardware_pickup-Signale durch Nebel hindurch.',
  },
  {
    id: 'gadget_boots',
    name: 'Schub-Stiefel',
    cost: { scrap: 15, core_shard: 4, rare_core: 0 },
    effect:
      'Aktiviert einen Dash (Spacebar, 3 s Cooldown), der kurzzeitig über hazard-Felder hinwegspringt.',
  },
  {
    id: 'gadget_decoy',
    name: 'EMP-Lockvogel',
    cost: { scrap: 20, core_shard: 0, rare_core: 3 },
    effect:
      'Wirft einen Lockvogel (E-Taste, 12 s Cooldown), der Wächter in Zone 3 weglockt und den Zugang zu High-End-Bot-Teilen öffnet.',
  },
] as const;