export function parseStreamingText(text: string): {
    title?: string;
    content?: string;
    tags?: string[];
    progress?: number;
    isComplete?: boolean;
  } {
    const titleMatch = text.match(/Title:\s*(.+)/i);
    const contentMatch = text.match(/Content:\s*([\s\S]+?)(?=Tags:|$)/i);
    const tagsMatch = text.match(/Tags:\s*(.+)/i);
    // Expected average length of content used to compute progress ratio
    const EXPECTED_TEXT_LENGTH = 2000;
  
    return {
      title: titleMatch?.[1],
      content: contentMatch?.[1],
      tags: tagsMatch?.[1]?.split(',').map(t => t.trim()),
      progress: text.length / EXPECTED_TEXT_LENGTH, 
      isComplete: !!tagsMatch,
    };
  }

  export async function handleParsed(
  parsedSections: ReturnType<typeof parseStreamingText>,
  lastYielded: { title?: string; content?: string; tags?: string[] }
): Promise<
  | { type: 'title'; value: string }
  | { type: 'content'; value: string }
  | { type: 'tags'; value: string[] }
  | { type: 'complete'; value: true }
  | null
> {
  if (parsedSections.title && lastYielded.title !== parsedSections.title) {
    lastYielded.title = parsedSections.title;
    return { type: 'title', value: parsedSections.title };
  }
  if (parsedSections.content && lastYielded.content !== parsedSections.content) {
    lastYielded.content = parsedSections.content;
    return { type: 'content', value: parsedSections.content };
  }
  if (parsedSections.tags && JSON.stringify(lastYielded.tags) !== JSON.stringify(parsedSections.tags)) {
    lastYielded.tags = parsedSections.tags;
    return { type: 'tags', value: parsedSections.tags };
  }
  if (parsedSections.isComplete) {
    return { type: 'complete', value: true };
  }
  return null;
}




