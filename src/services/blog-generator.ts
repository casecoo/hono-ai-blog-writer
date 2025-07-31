// Fixed the D1Database type error by using this line
/// <reference types="@cloudflare/workers-types" />

import { Context } from 'hono';
import type { AppContext } from '~/types/env';
import type { CreateBlogData, ListBlogQuery } from '~/types/blog-type';
import { langMap } from '~/utils/constants';
import { AIService } from './ai-service';

export async function createBlogRequest(c: Context<AppContext>, data: CreateBlogData) {

  // Get AI content from Cloudflare AI (throws an error if the response is not OK).
  const aiContent = await createBlogWithAI(c, data);


  const db = c.env.DB;
  const newId = crypto.randomUUID();
  const createdAt = new Date().toLocaleString('en-CA', { timeZone: 'Europe/Istanbul', hour12: false }).replace(',','');
  const query = 'INSERT INTO blog_requests (id, productTitle, productDescription, language, createdAt) VALUES (?, ?, ?, ?, ?) RETURNING *';

  const newRequest = await db.prepare(query)
    .bind(newId, data.productTitle, data.productDescription || null, data.language, createdAt)
    .first();

  if (!newRequest) {
    return c.json({ success: false, error: 'Database insertion failed' }, 500);
  }
  
  return c.json({
    success: true,
    data: newRequest,
    aiContent: aiContent
  }, 201);

}


export async function listBlogRequests(c: Context<AppContext>, queryParams: ListBlogQuery) {
    const db = c.env.DB;
    const { limit, offset } = queryParams;
    const query = 'SELECT * FROM blog_requests ORDER BY createdAt DESC LIMIT ? OFFSET ?';

    const { results } = await db.prepare(query).bind(limit, offset).all();

    return c.json({ success: true, data: results });
}


export async function createBlogWithAI(c: Context<AppContext>, data: CreateBlogData) {
  const aiService = new AIService(c);
  
  const language = langMap[data.language] || 'Unknown'

  const prompt = `Product: ${data.productTitle}
${data.productDescription ? `Description: ${data.productDescription}` : ''}
Language: ${language}`;

  const content = await aiService.generateBlogPost(prompt);
  return content;
}