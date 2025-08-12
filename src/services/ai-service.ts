import { callCloudflareAI } from './ai';
import { Context } from 'hono';
import { parseStreamingText } from '~/utils/helpers';
import { SYSTEM_PROMPT } from '~/utils/constants';
import { AppContext } from '~/types/env';
import { handleParsed } from '~/utils/helpers';
import { StreamingError} from '~/utils/streaming-error';
import { CreateBlogData } from '~/types/blog-type';
import { langMap } from '~/utils/constants';


export class AIService {
  private c: Context<AppContext>;
  private parseStreamingContent = parseStreamingText;
  private handleParsedSections = handleParsed;

  constructor(c: Context<AppContext>) {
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
  } catch (e) {
     console.error('Failed to parse JSON line:', jsonLine, 'Error:', e);
  }
  return null;
}

   buildPrompt(data: CreateBlogData) : string {

  const language = langMap[data.language] || 'Unknown';
  const prompt = `Product: ${data.productTitle}
  ${data.productDescription ? `Description: ${data.productDescription}` : ''}
  Language: ${language}`;

  return prompt;

}


  async generateBlogPost(prompt: string): Promise<string> {
    const body = {
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
    };
    const res = await callCloudflareAI(this.c, body);
    const data = await res.json();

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
  { type: 'complete'; value: boolean } |
  { type: 'error'; value: string }
> {
  const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN } = this.c.env;
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/ai/run/@cf/meta/llama-3.1-8b-instruct`;

  const body = {
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: strPrompt },
    ],
    max_tokens: 2048,
    temperature: 0.7,
    stream: true,
  };

  let response: Response;

  try {
    response = await callCloudflareAI(this.c, body);
  } catch (err) {
    throw new StreamingError('Connection to AI service failed.', 'connection', false);
  }

  if (!response.body) {
    throw new StreamingError('AI service response has no body.', 'connection', false);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let done = false;
  let buffer = '';
  let accumulatedText = '';
  const lastYielded: { title?: string; content?: string; tags?: string[] } = {};

  try {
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
            try {
              const jsonStr = trimmed.replace('data: ', '');
              const parsedJson = JSON.parse(jsonStr);
              const parsedSections = await this.processJsonLine(jsonStr, accumulatedText, lastYielded);
              if (parsedSections) {
                accumulatedText += parsedJson.response;
                const chunk = await this.handleParsedSections(parsedSections, lastYielded);
                if (chunk) {
                  yield chunk;
                  if (chunk.type === 'complete') return;
                }
              }
            } catch (err) {
              throw new StreamingError('Failed to parse streaming data.', 'parsing', true);
            }
          }
        }
      }
    }

    // Process any remaining buffer after the stream ends
    if (buffer.trim().startsWith('data:')) {
      try {
        const jsonStr = buffer.trim().replace('data: ', '');
        const parsedJson = JSON.parse(jsonStr);
              const parsedSections = await this.processJsonLine(jsonStr, accumulatedText, lastYielded);
              if (parsedSections) {
                accumulatedText += parsedJson.response;
          const chunk = await this.handleParsedSections(parsedSections, lastYielded);
          if (chunk) yield chunk;
        }
      } catch (err) {
        throw new StreamingError('Failed to parse final chunk.', 'parsing', true);
      }
    }
  } catch (error) {
  const streamingError = error instanceof StreamingError
    ? error
    : new StreamingError('Unknown streaming error.', 'parsing', false);

  console.error('Streaming error:', {
    message: streamingError.message,
    phase: streamingError.phase,
    recoverable: streamingError.recoverable,
    timestamp: new Date().toISOString(),
  });

  yield {
    type: 'error',
    value: 'An error occurred during blog generation. Please try again.',
  };

  return;
  }
}
}