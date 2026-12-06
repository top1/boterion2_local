import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ActionBlockSchema,
  BeaconSchema,
  BotMindStateSchema,
  BotScriptSchema,
  BotTraitsSchema,
  CapabilityManifestSchema,
  ConditionSchema,
  EnemySchema,
  GADGET_CATALOG,
  GadgetSpecSchema,
  HARDWARE_CATALOG,
  HardwareSpecSchema,
  HazardZoneSchema,
  LootNodeSchema,
  MorningReportSchema,
  NavCellSchema,
  NightOutcomeSchema,
  NightResultSchema,
  NightTelemetrySchema,
  ObstacleSchema,
  PatchSuggestionSchema,
  ReplayFrameSchema,
  RuleSchema,
  SpeechTierSchema,
  Vec2Schema,
  WorldStateSchema,
  type Vec2,
} from '../../src/contracts/index';
import { z } from 'zod';

// ---------------------------------------------------------------------------
// world.schema.ts
// ---------------------------------------------------------------------------

describe('world.schema', () => {
  it('akzeptiert gültige Vec2', () => {
    const v: Vec2 = { x: 12.5, z: -3.25 };
    expect(Vec2Schema.parse(v)).toEqual(v);
  });

  it('lehnt Vec2 außerhalb [-32, 32] ab', () => {
    expect(() => Vec2Schema.parse({ x: 33, z: 0 })).toThrow();
    expect(() => Vec2Schema.parse({ x: 0, z: -32.5 })).toThrow();
  });

  it('akzeptiert gültige NavCell', () => {
    const cell = { col: 0, row: 63, status: 'blocked' as const };
    expect(NavCellSchema.parse(cell)).toEqual(cell);
  });

  it('lehnt NavCell mit ungültigem Status oder Index ab', () => {
    expect(() => NavCellSchema.parse({ col: 0, row: 0, status: 'fancy' })).toThrow();
    expect(() => NavCellSchema.parse({ col: 64, row: 0, status: 'walkable' })).toThrow();
  });

  it('akzeptiert gültiges Obstacle', () => {
    const o = { id: 'rock_1', pos: { x: 4, z: 4 }, radius: 1.5 };
    expect(ObstacleSchema.parse(o)).toEqual(o);
  });

  it('lehnt Obstacle ohne id oder mit negativem radius ab', () => {
    expect(() => ObstacleSchema.parse({ id: '', pos: { x: 0, z: 0 }, radius: 1 })).toThrow();
    expect(() => ObstacleSchema.parse({ id: 'x', pos: { x: 0, z: 0 }, radius: -1 })).toThrow();
  });

  it('akzeptiert gültigen LootNode (Tier 1..3)', () => {
    const loot = { id: 'loot_1', pos: { x: 8, z: 8 }, resource: 'core_shard' as const, tier: 2 as const, collectTicks: 10 };
    expect(LootNodeSchema.parse(loot)).toEqual(loot);
  });

  it('lehnt LootNode mit ungültigem tier ab', () => {
    expect(() =>
      LootNodeSchema.parse({ id: 'l', pos: { x: 0, z: 0 }, resource: 'scrap', tier: 4, collectTicks: 5 }),
    ).toThrow();
  });

  it('akzeptiert gültige HazardZone mit Radius 2.0..3.5', () => {
    const hz = { id: 'h1', pos: { x: 10, z: 0 }, radius: 2.5, damagePerTick: 2 };
    expect(HazardZoneSchema.parse(hz)).toEqual(hz);
  });

  it('lehnt HazardZone mit Radius außerhalb 2.0..3.5 ab', () => {
    expect(() =>
      HazardZoneSchema.parse({ id: 'h', pos: { x: 0, z: 0 }, radius: 1.9, damagePerTick: 1 }),
    ).toThrow();
  });

  it('akzeptiert gültigen Beacon B1..B3', () => {
    const b = { id: 'B2' as const, pos: { x: 5, z: 5 } };
    expect(BeaconSchema.parse(b)).toEqual(b);
  });

  it('lehnt Beacon mit ungültiger id ab', () => {
    expect(() => BeaconSchema.parse({ id: 'B9', pos: { x: 0, z: 0 } })).toThrow();
  });

  it('akzeptiert gültigen Enemy', () => {
    const e = { id: 'e1', type: 'patrol' as const, pos: { x: 12, z: 0 }, sightRadius: 6 };
    expect(EnemySchema.parse(e)).toEqual(e);
  });

  it('lehnt Enemy mit unbekanntem Typ ab', () => {
    expect(() =>
      EnemySchema.parse({ id: 'e', type: 'dragon', pos: { x: 0, z: 0 }, sightRadius: 5 }),
    ).toThrow();
  });

  it('akzeptiert gültigen WorldState (64x64 NavGrid, max 3 Beacons)', () => {
    const navGrid = Array.from({ length: 64 * 64 }, (_, i) => ({
      col: i % 64,
      row: Math.floor(i / 64),
      status: 'walkable' as const,
    }));
    const ws = {
      navGrid,
      obstacles: [],
      lootNodes: [],
      hardwarePickups: [],
      hazardZones: [],
      beacons: [{ id: 'B1' as const, pos: { x: 3, z: 3 } }],
      enemies: [],
      day: 1,
    };
    expect(WorldStateSchema.parse(ws)).toEqual(ws);
  });

  it('lehnt WorldState mit zuvielen Beacons oder falschem Grid ab', () => {
    const base = {
      navGrid: [],
      obstacles: [],
      lootNodes: [],
      hardwarePickups: [],
      hazardZones: [],
      beacons: [],
      enemies: [],
      day: 1,
    };
    expect(() => WorldStateSchema.parse({ ...base, navGrid: Array.from({ length: 10 }) })).toThrow();
    expect(() =>
      WorldStateSchema.parse({
        ...base,
        navGrid: Array.from({ length: 64 * 64 }, (_, i) => ({ col: i % 64, row: Math.floor(i / 64), status: 'walkable' })),
        beacons: [
          { id: 'B1', pos: { x: 0, z: 0 } },
          { id: 'B2', pos: { x: 1, z: 0 } },
          { id: 'B3', pos: { x: 2, z: 0 } },
          { id: 'B1', pos: { x: 3, z: 0 } },
        ],
      }),
    ).toThrow();
  });
});

// ---------------------------------------------------------------------------
// hardware.schema.ts
// ---------------------------------------------------------------------------

describe('hardware.schema', () => {
  it('HARDWARE_CATALOG enthält exakt die 5 Module aus SPEC §4', () => {
    const ids = HARDWARE_CATALOG.map((h) => h.id);
    expect(ids).toEqual(['sensor_thermal', 'sensor_material', 'cpu_tactical', 'module_shield', 'module_heavy_arm']);
  });

  it('jedes HardwareSpec im Katalog ist valide', () => {
    for (const spec of HARDWARE_CATALOG) {
      expect(HardwareSpecSchema.parse(spec)).toEqual(spec);
    }
  });

  it('sensor_thermal nutzt SOCKET_HEAD und schaltet die korrekten Sensoren frei', () => {
    const t = HARDWARE_CATALOG.find((h) => h.id === 'sensor_thermal');
    expect(t?.socket).toBe('SOCKET_HEAD');
    expect(t?.unlocksSensors).toEqual(['nearestEnemyDist', 'enemiesInRadius', 'enemyThreatLevel']);
    expect(t?.unlocksActions).toEqual(['evadeEnemy', 'kiteAndPulse']);
  });

  it('GADGET_CATALOG enthält exakt die 3 Gadgets aus SPEC §8 mit korrekten Kosten', () => {
    expect(GADGET_CATALOG.map((g) => g.id)).toEqual(['gadget_visor', 'gadget_boots', 'gadget_decoy']);
    const visor = GADGET_CATALOG.find((g) => g.id === 'gadget_visor');
    expect(visor?.cost).toEqual({ scrap: 10, core_shard: 2, rare_core: 0 });
    const decoy = GADGET_CATALOG.find((g) => g.id === 'gadget_decoy');
    expect(decoy?.cost).toEqual({ scrap: 20, core_shard: 0, rare_core: 3 });
  });

  it('jedes GadgetSpec im Katalog ist valide', () => {
    for (const g of GADGET_CATALOG) {
      expect(GadgetSpecSchema.parse(g)).toEqual(g);
    }
  });

  it('akzeptiert gültiges CapabilityManifest', () => {
    const manifest = {
      installedHardware: ['sensor_thermal'],
      unlockedSensors: ['self.hpPct', 'nearestEnemyDist'],
      unlockedActions: ['retreatToCamp', 'evadeEnemy'],
      maxRules: 4,
      maxConditionsPerRule: 1,
      hp: 100,
      batteryTicks: 300,
      speed: 2.5,
      cargoSlots: 4,
      speechTier: 1 as const,
    };
    expect(CapabilityManifestSchema.parse(manifest)).toEqual(manifest);
  });

  it('lehnt CapabilityManifest mit ungültigem speechTier ab', () => {
    expect(() =>
      CapabilityManifestSchema.parse({
        installedHardware: [],
        unlockedSensors: [],
        unlockedActions: [],
        maxRules: 4,
        maxConditionsPerRule: 1,
        hp: 100,
        batteryTicks: 300,
        speed: 2.5,
        cargoSlots: 4,
        speechTier: 4,
      }),
    ).toThrow();
  });
});

// ---------------------------------------------------------------------------
// dsl.schema.ts
// ---------------------------------------------------------------------------

describe('dsl.schema', () => {
  const validScript = {
    scriptName: 'Nacht-Patrouille',
    rules: [
      {
        id: 'r1',
        priority: 100,
        when: { all: [{ sensor: 'self.hpPct' as const, op: '<=' as const, value: 30 }] },
        do: { action: 'retreatToCamp' as const, params: {} },
        reason: 'Bei wenig HP Rückzug.',
      },
    ],
  };

  it('akzeptiert gültiges BotScript (SPEC-Beispiel)', () => {
    expect(BotScriptSchema.parse(validScript)).toEqual(validScript);
  });

  it('lehnt BotScript mit scriptName > 40 Zeichen ab', () => {
    expect(() => BotScriptSchema.parse({ ...validScript, scriptName: 'x'.repeat(41) })).toThrow();
  });

  it('lehnt BotScript mit unbekanntem Operator ab', () => {
    const bad = {
      ...validScript,
      rules: [{ ...validScript.rules[0], when: { all: [{ sensor: 'self.hpPct', op: '!=', value: 30 }] } }],
    };
    expect(() => BotScriptSchema.parse(bad)).toThrow();
  });

  it('lehnt BotScript mit unbekanntem Sensor ab', () => {
    const bad = {
      ...validScript,
      rules: [{ ...validScript.rules[0], when: { all: [{ sensor: 'self.mood', op: '<', value: 5 }] } }],
    };
    expect(() => BotScriptSchema.parse(bad)).toThrow();
  });

  it('lehnt BotScript mit unbekannter Aktion ab', () => {
    const bad = {
      ...validScript,
      rules: [{ ...validScript.rules[0], do: { action: 'selfDestruct', params: {} } }],
    };
    expect(() => BotScriptSchema.parse(bad)).toThrow();
  });

  it('akzeptiert gültige Condition und Rule einzeln', () => {
    const cond = { sensor: 'self.batteryPct', op: '>=' as const, value: 20 };
    expect(ConditionSchema.parse(cond)).toEqual(cond);
    const rule = {
      id: 'r2',
      priority: 50,
      when: { all: [cond] },
      do: { action: 'collectNearest' as const, params: {} },
      reason: 'Sammeln bei genug Batterie.',
    };
    expect(RuleSchema.parse(rule)).toEqual(rule);
  });

  it('akzeptiert gültigen ActionBlock mit Parametern', () => {
    const block = { action: 'moveToBeacon' as const, params: { beaconId: 'B1' } };
    expect(ActionBlockSchema.parse(block)).toEqual(block);
  });
});

// ---------------------------------------------------------------------------
// telemetry.schema.ts
// ---------------------------------------------------------------------------

describe('telemetry.schema', () => {
  const validFrame = {
    tick: 10,
    botPos: { x: 1.5, z: -2.25 },
    botRotY: 1.57,
    botHpPct: 80,
    botBatteryPct: 90,
    activeRuleId: 'r1',
    activeAction: 'collectNearest',
    enemies: [{ id: 'e1', x: 5, z: 5, alert: false }],
    events: [{ type: 'loot' as const, x: 3, z: 3, value: 1 }],
  };

  it('akzeptiert gültigen ReplayFrame', () => {
    expect(ReplayFrameSchema.parse(validFrame)).toEqual(validFrame);
  });

  it('lehnt ReplayFrame mit HP außerhalb 0..100 ab', () => {
    expect(() => ReplayFrameSchema.parse({ ...validFrame, botHpPct: 101 })).toThrow();
  });

  it('lehnt ReplayFrame mit unbekanntem Event-Typ ab', () => {
    expect(() =>
      ReplayFrameSchema.parse({ ...validFrame, events: [{ type: 'banana', x: 0, z: 0 }] }),
    ).toThrow();
  });

  it('akzeptiert alle drei NightOutcomes', () => {
    for (const o of ['returned', 'emergency_retreat', 'wrecked'] as const) {
      expect(NightOutcomeSchema.parse(o)).toBe(o);
    }
  });

  it('lehnt unbekannten NightOutcome ab', () => {
    expect(() => NightOutcomeSchema.parse('died')).toThrow();
  });

  it('akzeptiert gültige NightTelemetry mit max. 6 keyMoments', () => {
    const tel = {
      day: 1,
      outcome: 'returned' as const,
      ticksSurvived: 300,
      endHpPct: 70,
      endBatteryPct: 20,
      lootCollected: { scrap: 5, core_shard: 2, rare_core: 0 },
      lootLost: 0,
      ruleStats: [{ ruleId: 'r1', triggerCount: 4 }],
      keyMoments: Array.from({ length: 6 }, (_, i) => ({
        tick: i * 50,
        type: 'hit',
        zone: 1 as const,
        detail: `Moment ${i}`,
      })),
    };
    expect(NightTelemetrySchema.parse(tel)).toEqual(tel);
  });

  it('lehnt NightTelemetry mit mehr als 6 keyMoments ab', () => {
    expect(() =>
      NightTelemetrySchema.parse({
        day: 1,
        outcome: 'returned',
        ticksSurvived: 100,
        endHpPct: 50,
        endBatteryPct: 50,
        lootCollected: { scrap: 0, core_shard: 0, rare_core: 0 },
        lootLost: 0,
        ruleStats: [],
        keyMoments: Array.from({ length: 7 }, (_, i) => ({ tick: i, type: 't', zone: 2, detail: 'd' })),
      }),
    ).toThrow();
  });

  it('akzeptiert gültiges NightResult', () => {
    const result = {
      outcome: 'returned' as const,
      ticksSurvived: 300,
      endHpPct: 60,
      endBatteryPct: 10,
      loot: { scrap: 3, core_shard: 1, rare_core: 0 },
      lootLost: 0,
      telemetry: {
        day: 2,
        outcome: 'returned' as const,
        ticksSurvived: 300,
        endHpPct: 60,
        endBatteryPct: 10,
        lootCollected: { scrap: 3, core_shard: 1, rare_core: 0 },
        lootLost: 0,
        ruleStats: [],
        keyMoments: [],
      },
      replay: [validFrame],
    };
    expect(NightResultSchema.parse(result)).toEqual(result);
  });
});

// ---------------------------------------------------------------------------
// bot-mind.schema.ts
// ---------------------------------------------------------------------------

describe('bot-mind.schema', () => {
  it('SpeechTier erlaubt nur 1, 2, 3', () => {
    expect(SpeechTierSchema.parse(1)).toBe(1);
    expect(SpeechTierSchema.parse(3)).toBe(3);
    expect(() => SpeechTierSchema.parse(0)).toThrow();
    expect(() => SpeechTierSchema.parse(4)).toThrow();
  });

  it('akzeptiert gültige BotTraits in 0..100', () => {
    const traits = { caution: 50, trustInBoy: 70, curiosity: 30 };
    expect(BotTraitsSchema.parse(traits)).toEqual(traits);
  });

  it('lehnt BotTraits außerhalb 0..100 ab', () => {
    expect(() => BotTraitsSchema.parse({ caution: -1, trustInBoy: 0, curiosity: 0 })).toThrow();
    expect(() => BotTraitsSchema.parse({ caution: 0, trustInBoy: 101, curiosity: 0 })).toThrow();
  });

  it('akzeptiert gültigen BotMindState mit max. 5 memoryLog-Einträgen', () => {
    const state = {
      speechTier: 2 as const,
      traits: { caution: 40, trustInBoy: 60, curiosity: 55 },
      memoryLog: ['Erster Satz.', 'Zweiter Satz.'],
      day: 3,
    };
    expect(BotMindStateSchema.parse(state)).toEqual(state);
  });

  it('lehnt BotMindState mit mehr als 5 memoryLog-Einträgen ab', () => {
    expect(() =>
      BotMindStateSchema.parse({
        speechTier: 1,
        traits: { caution: 0, trustInBoy: 0, curiosity: 0 },
        memoryLog: ['1', '2', '3', '4', '5', '6'],
        day: 1,
      }),
    ).toThrow();
  });

  it('akzeptiert gültige PatchSuggestion', () => {
    const p = { title: 'T', reason: 'R', suggestedInstruction: 'I' };
    expect(PatchSuggestionSchema.parse(p)).toEqual(p);
  });

  it('akzeptiert gültigen MorningReport mit 1..2 Vorschlägen', () => {
    const report = {
      reportText: 'KONTAKT SEKTOR 2.',
      patchSuggestions: [
        { title: 'T1', reason: 'R1', suggestedInstruction: 'I1' },
        { title: 'T2', reason: 'R2', suggestedInstruction: 'I2' },
      ],
      memoryEntry: 'Nacht 1 abgeschlossen.',
    };
    expect(MorningReportSchema.parse(report)).toEqual(report);
  });

  it('lehnt MorningReport mit 0 oder 3 Vorschlägen ab', () => {
    const base = { reportText: 'x', memoryEntry: 'y' };
    expect(() => MorningReportSchema.parse({ ...base, patchSuggestions: [] })).toThrow();
    expect(() =>
      MorningReportSchema.parse({
        ...base,
        patchSuggestions: [
          { title: 'a', reason: 'b', suggestedInstruction: 'c' },
          { title: 'a', reason: 'b', suggestedInstruction: 'c' },
          { title: 'a', reason: 'b', suggestedInstruction: 'c' },
        ],
      }),
    ).toThrow();
  });
});

// ---------------------------------------------------------------------------
// Import-Grenzen-Test: contracts darf nur zod importieren
// ---------------------------------------------------------------------------

describe('import boundary (contracts)', () => {
  it('src/contracts/index.ts importiert nur lokale Schema-Dateien (keine externen Pakete)', () => {
    const src = readFileSync(join(process.cwd(), 'src', 'contracts', 'index.ts'), 'utf8');
    const importLines = src
      .split('\n')
      .map((l: string) => l.trim())
      .filter((l: string) => l.startsWith('import') || l.startsWith('export'));
    const external = importLines.filter(
      (l: string) => /['"]/.test(l) && !/['"]\.\/[^'"]*['"]/.test(l),
    );
    expect(external).toEqual([]);
    expect(src).toContain("from './world.schema'");
  });
});

// Statische Typ-Zuweisungen: stellten sicher, dass abgeleitete Typen existieren.
const _typeChecks: z.infer<typeof Vec2Schema> = { x: 0, z: 0 };
void _typeChecks;