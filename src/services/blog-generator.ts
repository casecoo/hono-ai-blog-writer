import { Context } from 'hono'
import type { AppContext } from '~/types/env'
import type { CreateBlogData, ListBlogQuery } from '~/types/blog-type'
import { AIService } from './ai-service'
import { insertBlogRequest, getBlogRequests } from './database'

export async function createBlogRequest(c: Context<AppContext>, data: CreateBlogData) {
  const aiContent = await createBlogWithAI(c, data)
  const db = c.env.DB

  const newRequest = await insertBlogRequest(db, data)

  if (!newRequest) {
    return c.json({ success: false, error: 'Database insertion failed' }, 500)
  }

  return c.json({
    success: true,
    data: newRequest,
    aiContent
  }, 201)
}

export async function listBlogRequests(c: Context<AppContext>, queryParams: ListBlogQuery) {
  const db = c.env.DB
  const { results } = await getBlogRequests(db, queryParams)
  return c.json({ success: true, data: results })
}

export async function createBlogWithAI(c: Context<AppContext>, data: CreateBlogData) {
  const aiService = new AIService(c)
  const prompt = aiService.buildPrompt(data)
  if (!prompt) {
    throw new Error('Failed to build AI prompt')
  }
  return await aiService.generateBlogPost(prompt)
}
