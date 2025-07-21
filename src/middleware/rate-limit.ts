import { cloudflareRateLimiter } from "@hono-rate-limiter/cloudflare";
import { Context } from 'hono';



// Generates a unique key for rate limiting using API key or IP address
const keyGenerator = (c: Context) => {
    const apiKey = c.req.header('x-api-key');
    const ip = c.req.header('CF-Connecting-IP');
    return apiKey || ip || 'unknown';
};

// 10 requests per minute
export const blogGenerationRateLimit = cloudflareRateLimiter({
    rateLimitBinding: (c: Context) => c.env.RATE_LIMITER,
    keyGenerator,
});
  