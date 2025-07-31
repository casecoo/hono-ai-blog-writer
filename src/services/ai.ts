import { Context } from 'hono';
import type { AppContext } from '~/types/env';

export async function callCloudflareAI(
  c: Context<AppContext>,
  body: object
): Promise<any> {
  const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN } = c.env;

  const AI_MODEL_NAME = '@cf/meta/llama-3.1-8b-instruct'
  
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/ai/run/${AI_MODEL_NAME}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${CLOUDFLARE_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const error = await res.text();
    console.error('Cloudflare AI API request failed:', error);
    throw new Error(`AI request failed with status ${res.status}: ${error}`);
  }

  return res.json();
}
