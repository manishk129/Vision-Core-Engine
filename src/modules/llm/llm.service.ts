import { Injectable, Logger } from '@nestjs/common';
import { OpenRouter } from '@openrouter/sdk';
import { buildSummarizeFeedPrompt, SUMMARIZE_FEED_SYSTEM_PROMPT, type SummarizeFeedPromptInput } from './prompts/summarize-feed.prompt.js';
import {
  LLM_DECISION_JSON_SCHEMA,
  llmDecisionSchema,
  type LlmDecision,
} from './schemas/llm-decision.schema.js';

const OPENROUTER_MODEL = 'nvidia/nemotron-3.5-super-vl:free';

@Injectable()
export class LlmService {
  private readonly logger = new Logger(LlmService.name);
  private readonly client: OpenRouter;

  constructor() {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      throw new Error('OPENROUTER_API_KEY is not set');
    }
    this.client = new OpenRouter({ apiKey, appTitle: 'vision-core-engine' });
  }

  async summarizeFeed(feedSummaryInput: SummarizeFeedPromptInput): Promise<LlmDecision> {
    const result = await this.client.chat.send({
      chatRequest: {
        model: OPENROUTER_MODEL,
        messages: [
          { role: 'system', content: SUMMARIZE_FEED_SYSTEM_PROMPT },
          { role: 'user', content: buildSummarizeFeedPrompt(feedSummaryInput) },
        ],
        responseFormat: {
          type: 'json_schema',
          jsonSchema: {
            name: 'llm_decision',
            strict: true,
            schema: LLM_DECISION_JSON_SCHEMA,
          },
        },
      },
    });

    const reply = result.choices[0]?.message.content;
    if (typeof reply !== 'string') {
      throw new Error('OpenRouter returned no text content');
    }

    const { usage } = result;
    this.logger.log({
      model: OPENROUTER_MODEL,
      promptTokens: usage?.promptTokens,
      completionTokens: usage?.completionTokens,
      totalTokens: usage?.totalTokens,
      cost: usage?.cost,
    });

    return llmDecisionSchema.parse(JSON.parse(reply));
  }
}
