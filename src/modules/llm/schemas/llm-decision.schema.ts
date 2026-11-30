import { z } from 'zod';

export const llmDecisionSchema = z.object({
  summary: z.string().describe('One-paragraph summary of the feed item.'),
  shouldNotify: z
    .boolean()
    .describe('True when the item is urgent enough to notify someone about.'),
});

export type LlmDecision = z.infer<typeof llmDecisionSchema>;

// Derived from the validator so the model's schema and ours cannot drift apart.
export const LLM_DECISION_JSON_SCHEMA = z.toJSONSchema(llmDecisionSchema);
