import { Context, Hono } from 'hono';
import { stream } from 'hono/streaming';
import { zValidator } from '@hono/zod-validator';
import { blogQuerySchema, createBlogSchema, listBlogSchema } from '~/validation/schemas';
import { createBlogRequest, listBlogRequests } from '~/services/blog-generator';
import type { AppContext } from '~/types/env';
import { AIService } from '~/services/ai-service';
import { langMap } from '~/utils/constants';
import { CreateBlogData } from '~/types/blog-type';
import { StreamingError, handleStreamingError } from '~/utils/streaming-error';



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
    zValidator('query',blogQuerySchema),
    async (c) => {
        const body = c.req.valid('json');
        const query = c.req.valid('query');

        if (query.stream || body.stream) {
          console.log("stream worked")
          return streamBlogGeneration(c, body);
        }
        return createBlogRequest(c, body);


    }
);

  async function streamBlogGeneration(c: Context, data: CreateBlogData) {
    c.header('Content-Type', 'text/event-stream'); 
    c.header('Cache-Control', 'no-cache');
    c.header('Connection', 'keep-alive');
  
    const aiService = new AIService(c);
    const language = langMap[data.language] || 'Unknown';
  
    const prompt = `Product: ${data.productTitle}
    ${data.productDescription ? `Description: ${data.productDescription}` : ''}
    Language: ${language}`;
  
    return stream(c, async (stream) => {
      try {
      stream.onAbort(() => {
        console.log('Client disconnected.');
      });
  
      for await (const chunk of aiService.generateBlogStream(prompt)) {
        console.log('Stream chunk:', chunk); // DEBUG
        await stream.write(`data: ${JSON.stringify(chunk)}\n\n`);
      }
      }
      catch (error) {
      const streamingError =
        error instanceof StreamingError
          ? error
          : new StreamingError('Unexpected error occurred during streaming.', 'generation', false);

      handleStreamingError(streamingError, stream);
      }
    });
}
  