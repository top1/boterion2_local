import { z } from 'zod';

/**
 * Welt-Schemas gemäß SPEC.md §3.
 *
 * Spielfeld: quadratische 2D-Logikebene 64x64, x und z in [-32, +32].
 * Camp bei (0, 0), sicherer Radius 5.0.
 */

/** 2D-Koordinate auf der Logikebene (Meter). */
export const Vec2Schema = z.object({
  x: z.number().min(-32).max(32),
  z: z.number().min(-32).max(32),
});
export type Vec2 = z.infer<typeof Vec2Schema>;

/** Zonenring-Identität (1: Schrottplatz, 2: Nebel-Ruinen, 3: Hochrisiko-Sektor). */
export const ZoneIdSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type ZoneId = z.infer<typeof ZoneIdSchema>;

/** Zellenstatus des Navigations-Gitters (64x64, 1 Zelle = 1 Meter). */
export const NavCellStatusSchema = z.enum(['walkable', 'blocked', 'hazard']);
export type NavCellStatus = z.infer<typeof NavCellStatusSchema>;

/** Eine Zelle des Navigations-Gitters. */
export const NavCellSchema = z.object({
  /** Gitter-Spalte 0..63. */
  col: z.number().int().min(0).max(63),
  /** Gitter-Zeile 0..63. */
  row: z.number().int().min(0).max(63),
  status: NavCellStatusSchema,
});
export type NavCell = z.infer<typeof NavCellSchema>;

/** Statisches Hindernis, blockiert Bewegung und Sichtlinie. */
export const ObstacleSchema = z.object({
  id: z.string().min(1),
  pos: Vec2Schema,
  radius: z.number().positive(),
});
export type Obstacle = z.infer<typeof ObstacleSchema>;

/** Ressourcen-Typen von Loot-Knoten. */
export const ResourceTypeSchema = z.enum(['scrap', 'core_shard', 'rare_core']);
export type ResourceType = z.infer<typeof ResourceTypeSchema>;

/** Ressourcen-Knoten (Loot) mit Tier 1..3. */
export const LootNodeSchema = z.object({
  id: z.string().min(1),
  pos: Vec2Schema,
  resource: ResourceTypeSchema,
  tier: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  /** Sammelzeit in Ticks. */
  collectTicks: z.number().int().nonnegative(),
});
export type LootNode = z.infer<typeof LootNodeSchema>;

/** Verstecktes Bot-Hardware-Teil, das der Junge tagsüber bergen kann. */
export const HardwarePickupSchema = z.object({
  id: z.string().min(1),
  pos: Vec2Schema,
  /** Hardware-ID, die an diesem Punkt geborgen werden kann. */
  hardwareId: z.string().min(1),
  /** Ob der Junge das Teil bereits geborgen hat. */
  collected: z.boolean(),
});
export type HardwarePickup = z.infer<typeof HardwarePickupSchema>;

/** Kreisförmiges Gefahrenfeld (Radius 2.0..3.5), Schaden pro Tick, -40 % Tempo. */
export const HazardZoneSchema = z.object({
  id: z.string().min(1),
  pos: Vec2Schema,
  radius: z.number().min(2.0).max(3.5),
  /** Schaden, den das Feld pro Tick verursacht. */
  damagePerTick: z.number().nonnegative(),
});
export type HazardZone = z.infer<typeof HazardZoneSchema>;

/** Beacon des Jungen: maximal B1, B2, B3. */
export const BeaconSchema = z.object({
  id: z.union([z.literal('B1'), z.literal('B2'), z.literal('B3')]),
  pos: Vec2Schema,
});
export type Beacon = z.infer<typeof BeaconSchema>;

/** Gegnertypen. */
export const EnemyTypeSchema = z.enum(['patrol', 'guardian']);
export type EnemyType = z.infer<typeof EnemyTypeSchema>;

/** Gegner: patrol (Sicht 6.0) oder guardian (Sicht 8.0). */
export const EnemySchema = z.object({
  id: z.string().min(1),
  type: EnemyTypeSchema,
  pos: Vec2Schema,
  /** Sichtradius in Metern (patrol: 6.0, guardian: 8.0). */
  sightRadius: z.number().positive(),
});
export type Enemy = z.infer<typeof EnemySchema>;

/** Vollständiger Weltzustand der 2D-Logikebene. */
export const WorldStateSchema = z.object({
  /** Nav-Gitter: 64x64 Zellen, 1 Zelle = 1 Meter. */
  navGrid: z.array(NavCellSchema).length(64 * 64),
  obstacles: z.array(ObstacleSchema),
  lootNodes: z.array(LootNodeSchema),
  hardwarePickups: z.array(HardwarePickupSchema),
  hazardZones: z.array(HazardZoneSchema),
  /** Vom Jungen gesetzte Beacons (maximal 3). */
  beacons: z.array(BeaconSchema).max(3),
  enemies: z.array(EnemySchema),
  /** Aktuelles Spieltag-Zählprofil (1-basiert). */
  day: z.number().int().positive(),
});
export type WorldState = z.infer<typeof WorldStateSchema>;