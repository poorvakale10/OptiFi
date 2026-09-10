import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { z } from 'zod';

const google = createGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || '',
});

export async function POST(req: Request) {
  const { message } = await req.json();

  try {
    const { object } = await generateObject({
      model: google('gemini-1.5-pro-latest'),
      schema: z.object({
        found: z.boolean(),
        amount: z.number().optional(),
        merchant: z.string().optional(),
        category: z.enum(['Food', 'Transport', 'Shopping', 'Entertainment', 'Bills', 'Health', 'Other']).optional(),
        date: z.string().optional(),
        confidence: z.number().min(0).max(1).optional()
      }),
      prompt: `Extract transaction details from this message: "${message}". 
      Return structured data. Provide confidence from 0 to 1. Date should be "Today" or extracted ISO date.
      If it doesn't look like a transaction phrase, set found to false.`
    });

    return Response.json(object);
  } catch (e) {
    return Response.json({ found: false });
  }
}
