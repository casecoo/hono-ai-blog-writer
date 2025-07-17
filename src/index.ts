import { Hono } from "hono";

import { blogRoutes } from './routes/blog';

const app = new Hono();

app.route('/api/blog', blogRoutes);

app.get("/", (c) => {
  return c.text("Blog Generator API v2 is running!");
});

export default app;
