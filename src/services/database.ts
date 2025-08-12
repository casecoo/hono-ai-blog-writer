import type { D1Database } from '@cloudflare/workers-types'
import type { CreateBlogData, ListBlogQuery } from '~/types/blog-type'

export async function insertBlogRequest(
  db: D1Database,
  data: CreateBlogData
) {
  const newId = crypto.randomUUID()
  const createdAt = new Date()
    .toLocaleString('en-CA', { timeZone: 'Europe/Istanbul', hour12: false })
    .replace(',', '')

  const query = `
    INSERT INTO blog_requests (id, productTitle, productDescription, language, createdAt)
    VALUES (?, ?, ?, ?, ?)
    RETURNING *
  `

  return await db
    .prepare(query)
    .bind(
      newId,
      data.productTitle,
      data.productDescription || null,
      data.language,
      createdAt
    )
    .first()
}

export async function getBlogRequests(
  db: D1Database,
  queryParams: ListBlogQuery
) {
  const { limit, offset } = queryParams
  const query = `
    SELECT * FROM blog_requests
    ORDER BY createdAt DESC
    LIMIT ? OFFSET ?
  `

  return await db.prepare(query).bind(limit, offset).all()
}
