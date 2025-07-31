export class StreamingError extends Error {
  constructor(
    message: string,
    public readonly phase: 'connection' | 'generation' | 'parsing',
    public readonly recoverable: boolean = false
  ) {
    super(message);
    this.name = 'StreamingError';
  }
}

export function handleStreamingError(error: Error, stream: any) {
  console.error('Streaming error:', {
    error: error.message,
    timestamp: new Date().toISOString(),
    phase: error instanceof StreamingError ? error.phase : 'unknown'
  });

  stream.write(`data: ${JSON.stringify({
    type: 'error',
    data: 'Streaming interrupted. Please try again.',
    recoverable: error instanceof StreamingError ? error.recoverable : false
  })}\n\n`);
}