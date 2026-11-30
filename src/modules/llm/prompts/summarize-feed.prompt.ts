export const SUMMARIZE_FEED_PROMPT_VERSION = 'v2';

export const SUMMARIZE_FEED_SYSTEM_PROMPT = `You monitor camera feeds for a security team.
You are given the latest feed message from every camera, plus a few older messages as context.
Combine what all cameras show into one short paragraph and decide whether a human should be notified now.`;

export interface CameraFeedMessage {
  readonly id: string;
  readonly sourceCameraId: string;
  readonly sourceLocation: string;
  readonly frameStartTimestamp: string;
  readonly frameEndTimestamp: string;
  readonly frameDescription: string;
}

export interface SummarizeFeedPromptInput {
  readonly latestFeedPerCamera: CameraFeedMessage[];
  readonly olderFeedMessages: CameraFeedMessage[];
}

function formatFeedMessage(feedMessage: CameraFeedMessage): string {
  return `[${feedMessage.sourceCameraId} @ ${feedMessage.sourceLocation}, ${feedMessage.frameStartTimestamp} - ${feedMessage.frameEndTimestamp}] ${feedMessage.frameDescription}`;
}

export function buildSummarizeFeedPrompt({
  latestFeedPerCamera,
  olderFeedMessages,
}: SummarizeFeedPromptInput): string {
  const promptSections = [
    `Latest feed per camera:\n${latestFeedPerCamera.map(formatFeedMessage).join('\n')}`,
  ];

  if (olderFeedMessages.length > 0) {
    promptSections.push(
      `Older feed messages:\n${olderFeedMessages.map(formatFeedMessage).join('\n')}`,
    );
  }

  return promptSections.join('\n\n');
}
