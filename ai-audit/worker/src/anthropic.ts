import Anthropic from '@anthropic-ai/sdk';
import type { Env } from './types';

/** The Claude client every part of the Worker uses: the account key, two retries, and the optional gateway address. */
export const anthropicClient = (env: Pick<Env, 'ANTHROPIC_API_KEY' | 'ANTHROPIC_BASE_URL'>): Anthropic =>
	new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 2, ...(env.ANTHROPIC_BASE_URL ? { baseURL: env.ANTHROPIC_BASE_URL } : {}) });
