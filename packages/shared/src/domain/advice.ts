import { z } from 'zod';

import { localDateSchema } from '../primitives';
import { recordBaseShape } from '../records';
import { safeTextSchema } from '../text';
import { ulidSchema } from '../ulid';

/**
 * One line of coaching feedback — from the rule engine or from the AI coach (build plan
 * Phase 1 prompt schema list and §5.3, Review §6.2; DR-17, DR-18).
 *
 * `source` decides where the advice came from and therefore whether it must name a rule:
 * an engine advice carries the rule id that produced it (`R15`…), an AI advice carries `null`
 * and is never mistaken for a deterministic engine result.
 *
 * `message` is untrusted text: bounded, control characters stripped, HTML kept as plain text
 * (AGENTS.md). Nothing here executes, escapes, logs or transmits the string.
 */

/** Longest advice message accepted, in characters (§5.3/§5.4 message bound). */
const MAX_MESSAGE_LENGTH = 400;

/** Longest rule id accepted; engine rule ids are short (`R09`, `R15`). */
const MAX_RULE_ID_LENGTH = 20;

/** The two producers of an advice record. */
const adviceSourceSchema = z.enum(['engine', 'ai']);

/** How loudly an advice record speaks on the plan, home and review cards. */
const adviceSeveritySchema = z.enum(['info', 'warn', 'alert']);

/**
 * An advice record: the F01 envelope plus source, rule id, severity, message and the two
 * optional links to the session and the activity the advice is about.
 *
 * Cross-field rule (REQ-F06-1): `source: 'engine'` requires a rule id, `source: 'ai'` requires
 * `null`; both directions report on the `ruleId` path.
 */
export const adviceSchema = z
  .strictObject({
    ...recordBaseShape,
    source: adviceSourceSchema,
    ruleId: z.string().min(1).max(MAX_RULE_ID_LENGTH).nullable(),
    severity: adviceSeveritySchema,
    message: safeTextSchema(MAX_MESSAGE_LENGTH),
    date: localDateSchema,
    plannedSessionId: ulidSchema.nullable(),
    activityId: ulidSchema.nullable(),
  })
  .superRefine((advice, ctx) => {
    if (advice.source === 'engine' && advice.ruleId === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['ruleId'],
        message: 'ruleId is required when source is engine',
      });
    }

    if (advice.source === 'ai' && advice.ruleId !== null) {
      ctx.addIssue({
        code: 'custom',
        path: ['ruleId'],
        message: 'ruleId must be null when source is ai',
      });
    }
  });

/** A validated advice record. */
export type Advice = z.infer<typeof adviceSchema>;
