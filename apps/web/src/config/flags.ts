/**
 * Feature flags for the app shell (ROADMAP §3 AI-readiness, DR-110 E).
 *
 * `ai_coach` is `false` in this build. Nothing in the UI reads the flag to render an AI tab, an AI
 * route, an AI card or an AI setting: the Coach tab of the roadmap is replaced by the rule-based
 * Advice screen, and Settings shows one static line ("AI coach is not part of this build.").
 */
export const FLAGS = Object.freeze({ ai_coach: false }) as Readonly<{ ai_coach: boolean }>;
