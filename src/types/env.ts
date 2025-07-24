
export interface Env {
    DB: D1Database;
    BLOG_API_KEY: string;
    CLOUDFLARE_ACCOUNT_ID: string;
    CLOUDFLARE_API_TOKEN: string;
}


export type AppContext = {
    Bindings: Env;
    Variables: {
        requestId?: string;
    };
}

