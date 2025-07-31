import { callCloudflareAI } from './ai';
import { Context } from 'hono';
import { parseStreamingText } from '~/utils/helpers';
import { SYSTEM_PROMPT } from '~/utils/constants';
import { AppContext } from '~/types/env';
import { handleParsed } from '~/utils/helpers';


export class AIService {
  private c: Context<AppContext>;
  private parseStreamingContent = parseStreamingText;
  private handleParsedSections = handleParsed;

  constructor(c: Context) {
    this.c = c;
  }


  private async processJsonLine(
  jsonLine: string,
  accumulatedText: string,
  lastYielded: { title?: string; content?: string; tags?: string[] }
): Promise<ReturnType<typeof parseStreamingText> | null> {
  try {
    const parsed = JSON.parse(jsonLine);
    if (parsed.response) {
      const newText = accumulatedText + parsed.response;
      return this.parseStreamingContent(newText);
    }
  } catch (e) {}
  return null;
}


  async generateBlogPost(prompt: string): Promise<string> {
    const body = {
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
    };
    const data = await callCloudflareAI(this.c, body);

    if (data?.result?.response) {
      return data.result.response;
    } else {
      throw new Error('Invalid API response structure: Missing result.response');
    }
    
  }

  async *generateBlogStream(strPrompt: string): AsyncGenerator<
    { type: 'title'; value: string } |
    { type: 'content'; value: string } |
    { type: 'tags'; value: string[] } |
    { type: 'complete'; value: boolean }
  > {
    const CLOUDFLARE_ACCOUNT_ID = this.c.env.CLOUDFLARE_ACCOUNT_ID; 
    const AI_MODEL_NAME = "@cf/meta/llama-3.1-8b-instruct"; 
    const endpoint = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/ai/run/${AI_MODEL_NAME}`;

    const body = JSON.stringify({
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: strPrompt },
      ],
      max_tokens: 2048,
      temperature: 0.7,
      stream: true,
    });

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.c.env.CLOUDFLARE_API_TOKEN}`, 
        'Content-Type': 'application/json',
      },
      body,
    });

    if (!response.body) {
      throw new Error('No response body');
    }

    const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let done = false;
  let buffer = '';
  let accumulatedText = '';
  const lastYielded: { title?: string; content?: string; tags?: string[] } = {};

  while (!done) {
    const { value, done: streamDone } = await reader.read();
    done = streamDone;
    if (value) {
      buffer += decoder.decode(value, { stream: !done });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('data:')) {
          const jsonStr = trimmed.replace('data: ', '');
          const parsedSections = await this.processJsonLine(jsonStr, accumulatedText, lastYielded);
          if (parsedSections) {
            accumulatedText += JSON.parse(jsonStr).response;
            const chunk = await this.handleParsedSections(parsedSections, lastYielded);
            if (chunk) {
              yield chunk;
              if (chunk.type === 'complete') return;
            }
          }
        }
      }
    }
  }

  // Process if there's any remaining buffer after the stream ends
  if (buffer.trim().startsWith('data:')) {
    const jsonStr = buffer.trim().replace('data: ', '');
    const parsedSections = await this.processJsonLine(jsonStr, accumulatedText, lastYielded);
    if (parsedSections) {
      accumulatedText += JSON.parse(jsonStr).response;
      const chunk = await this.handleParsedSections(parsedSections, lastYielded);
      if (chunk) yield chunk;
    }
  }

}
}