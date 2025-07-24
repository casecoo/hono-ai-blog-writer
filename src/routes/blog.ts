import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { createBlogSchema, listBlogSchema } from '~/validation/schemas';
import { createBlogRequest, listBlogRequests } from '~/services/blog-generator';
import type { AppContext } from '~/types/env';



export const blogRoutes = new Hono<AppContext>()
// List all blog requests
.get(
    '/',
    zValidator('query', listBlogSchema),
    (c) => listBlogRequests(c, c.req.valid('query'))
)
// Create new blog request
.post(
    '/',
    zValidator('json', createBlogSchema),
    (c) => createBlogRequest(c, c.req.valid('json'))
);

