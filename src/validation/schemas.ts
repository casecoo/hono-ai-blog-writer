import { z } from 'zod';


export const createBlogSchema = z.object({
    productTitle: z.string().min(5),
    productDescription: z.string().optional(),
    language: z.enum(['tr', 'en', 'fr']).default('tr'),
});



// A validator for pagination or filtering
export const listBlogSchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(10),
    offset: z.coerce.number().int().min(0).default(0),
});

