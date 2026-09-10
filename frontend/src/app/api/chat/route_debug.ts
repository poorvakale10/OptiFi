import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { streamText } from 'ai';

const google = createGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || '',
});

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { messages, context, agentMode } = await req.json();
    const systemPrompt = "You are a helpful assistant.";

    const result = streamText({
      model: google('gemini-1.5-pro-latest'),
      system: systemPrompt,
      messages,
    });
    
    return result.toTextStreamResponse();
  } catch (error: any) {
    console.error("ERROR IS: ", error);
    return new Response(JSON.stringify({error: error.message, stack: error.stack}), { status: 500 });
  }
}
