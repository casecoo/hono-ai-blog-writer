import { callCloudflareAI } from './ai';
import { Context } from 'hono';
import type { AppContext } from '~/types/env';

const SYSTEM_PROMPT = `
      You are a helpful assistant that writes blog posts.
      The blog post should be detailed, engaging, and helpful for readers.
      The user will provide the product title, product description (optional), and the language.
      The blog will be written in the submitted language.
      `;

export class AIService {
  private c: Context<AppContext>;

  constructor(c: Context<AppContext>) {
    this.c = c;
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
}