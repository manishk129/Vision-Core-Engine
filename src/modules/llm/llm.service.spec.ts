import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LlmService } from './llm.service.js';
import type { SummarizeFeedPromptInput } from './prompts/summarize-feed.prompt.js';

const { send } = vi.hoisted(() => ({ send: vi.fn() }));

vi.mock('@openrouter/sdk', () => ({
  OpenRouter: class {
    chat = { send };
  },
}));

const reply = (content: string | null) => ({ choices: [{ message: { content } }] });

const feedSummaryInput: SummarizeFeedPromptInput = {
  latestFeedPerCamera: [
    {
      id: 'a1',
      sourceCameraId: 'camera-1',
      sourceLocation: 'north gate',
      frameStartTimestamp: '2026-01-01T09:00:00.000Z',
      frameEndTimestamp: '2026-01-01T09:05:00.000Z',
      frameDescription: 'person climbing the fence',
    },
  ],
  olderFeedMessages: [],
};

describe('LlmService', () => {
  beforeEach(() => {
    process.env.OPENROUTER_API_KEY = 'test-key';
    send.mockReset();
  });

  it('sends the system prompt and combined feeds, then returns the parsed decision', async () => {
    send.mockResolvedValue(reply('{"summary":"A thing happened","shouldNotify":true}'));

    const decision = await new LlmService().summarizeFeed(feedSummaryInput);

    expect(decision).toEqual({ summary: 'A thing happened', shouldNotify: true });
    expect(send).toHaveBeenCalledWith({
      chatRequest: expect.objectContaining({
        model: 'nvidia/nemotron-3.5-super-vl:free',
        messages: [
          { role: 'system', content: expect.any(String) },
          { role: 'user', content: expect.stringContaining('person climbing the fence') },
        ],
        responseFormat: expect.objectContaining({ type: 'json_schema' }),
      }),
    });
  });

  it('throws when the model returns non-JSON content', async () => {
    send.mockResolvedValue(reply('not json'));

    await expect(new LlmService().summarizeFeed(feedSummaryInput)).rejects.toThrow();
  });

  it('throws when the model returns no text content', async () => {
    send.mockResolvedValue(reply(null));

    await expect(new LlmService().summarizeFeed(feedSummaryInput)).rejects.toThrow(
      'no text content',
    );
  });

  it('fails fast when the API key is missing', () => {
    delete process.env.OPENROUTER_API_KEY;

    expect(() => new LlmService()).toThrow('OPENROUTER_API_KEY');
  });
});
