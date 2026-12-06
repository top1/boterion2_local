import { z } from 'zod';

/**
 * Lokale KI-Schicht: BotMindState & Morgen-Bericht gemäß SPEC.md §7.
 */

/** Kognitive Sprach-Stufen des BotMindState. */
export const SpeechTierSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type SpeechTier = z.infer<typeof SpeechTierSchema>;

/** Persönlichkeits-Traits des BotMindState (jeweils 0..100). */
export const BotTraitsSchema = z.object({
  caution: z.number().min(0).max(100),
  trustInBoy: z.number().min(0).max(100),
  curiosity: z.number().min(0).max(100),
});
export type BotTraits = z.infer<typeof BotTraitsSchema>;

/** Vollständiger Geisteszustand des BotMindState. */
export const BotMindStateSchema = z.object({
  speechTier: SpeechTierSchema,
  traits: BotTraitsSchema,
  /** Rolling Window, max. 5 Ein-Satz-Einträge. */
  memoryLog: z.array(z.string()).max(5),
  /** Tag, ab dem der-State aktuell ist (1-basiert). */
  day: z.number().int().positive(),
});
export type BotMindState = z.infer<typeof BotMindStateSchema>;

/** Konkreter Patch-Vorschlag für das nächste Skript. */
export const PatchSuggestionSchema = z.object({
  title: z.string().min(1),
  reason: z.string().min(1),
  /** Instruktion für die 1-Klick-Übernahme in den Compiler. */
  suggestedInstruction: z.string().min(1),
});
export type PatchSuggestion = z.infer<typeof PatchSuggestionSchema>;

/**output des Morgen-Chronisten. */
export const MorningReportSchema = z.object({
  /** Bericht im Stil des speechTier (max. 120 Wörter). */
  reportText: z.string().min(1),
  /** 1-2 Vorschläge. */
  patchSuggestions: z.array(PatchSuggestionSchema).min(1).max(2),
  /** 1 Satz für das memoryLog. */
  memoryEntry: z.string().min(1),
});
export type MorningReport = z.infer<typeof MorningReportSchema>;