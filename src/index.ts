import { Hono } from "hono";
import { blogRoutes } from './routes/blog';
import { blogGenerationRateLimit } from "./middleware/rate-limit";
import { validateApiKey } from "./middleware/auth";
import { corsMiddleware } from "./middleware/cors";
import { AppContext } from "./types/env";


const app = new Hono<AppContext>();


app.use('*', corsMiddleware);

app.use('/api/blog', validateApiKey);

app.post('/api/blog', blogGenerationRateLimit);

app.route('/api/blog', blogRoutes);

app.get("/", (c) => {
  return c.text("Blog Generator API v2 is running!");
});


export default app;
