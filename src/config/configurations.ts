import { registerAs } from '@nestjs/config';

// TODO: keep these namespaces typed and in sync with `env.validation.ts`.

export const kafkaConfig = registerAs('kafka', () => ({
  brokers: (process.env.KAFKA_BROKERS ?? '')
    .split(',')
    .map((broker) => broker.trim())
    .filter(Boolean),
  clientId: process.env.KAFKA_CLIENT_ID ?? 'core-event-worker',
  groupId: process.env.KAFKA_GROUP_ID ?? 'core-event-worker',
}));

export const llmConfig = registerAs('llm', () => ({
  apiKey: process.env.LLM_API_KEY,
  model: process.env.LLM_MODEL,
}));

export const whatsappConfig = registerAs('whatsapp', () => ({
  token: process.env.WHATSAPP_TOKEN,
  phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
}));

export const redisConfig = registerAs('redis', () => ({
  host: process.env.REDIS_HOST ?? 'localhost',
  port: Number(process.env.REDIS_PORT ?? 6379),
}));

export const configurations = [
  kafkaConfig,
  llmConfig,
  whatsappConfig,
  redisConfig,
];
