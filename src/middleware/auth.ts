import { Context, Next } from 'hono';


type AppEnv = { Bindings: {
    BLOG_API_KEY: string
}};


export async function validateApiKey(c: Context<AppEnv>, next: Next) {
    const apiKey = c.req.header('x-api-key');

    if(!apiKey) {
        return c.json({ success:false, error:'API key is required.' }, 401)
    }

    if (apiKey !== c.env.BLOG_API_KEY) {
        console.warn(`Invalid API Key attempt from IP: ${c.req.header('CF-Connecting-IP')}`);
        return c.json({ success: false, error: 'Invalid API key.' }, 403);
    }
    await next();
}