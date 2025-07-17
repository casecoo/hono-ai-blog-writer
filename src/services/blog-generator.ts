// Fixed the D1Database type error by using this line
/// <reference types="@cloudflare/workers-types" />

import { Context } from 'hono';



type AppEnv = { Bindings: { DB: D1Database } };
type CreateBlogData = { productTitle: string; productDescription?: string; language: string; };
type ListBlogQuery = { limit: number; offset: number; };


export async function createBlogRequest(c: Context<AppEnv>, data: CreateBlogData) {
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

  

  return c.json({ success: true, data: newRequest }, 201);
}


export async function listBlogRequests(c: Context<AppEnv>, queryParams: ListBlogQuery) {
    const db = c.env.DB;
    const { limit, offset } = queryParams;
    const query = 'SELECT * FROM blog_requests ORDER BY createdAt DESC LIMIT ? OFFSET ?';

    const { results } = await db.prepare(query).bind(limit, offset).all();

    return c.json({ success: true, data: results });
}