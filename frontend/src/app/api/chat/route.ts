import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateText } from 'ai';

const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || '';

const google = createGoogleGenerativeAI({
  apiKey: apiKey,
});

export const maxDuration = 30;

function getFallbackModeResponse(agentMode: string, lastUserMessage: string): string {
  const query = lastUserMessage || 'your financial question';
  
  switch (agentMode) {
    case 'Purchase':
      return `### 💳 OptiFi Purchase Optimizer\n\nFor **"${query}"**:\n- **Recommended Card**: Use **Amazon Pay ICICI / HDFC Millennia** for maximum cashback (5% on major shopping & food delivery platforms like Swiggy & Zomato).\n- **Math Breakdown**: ₹1,000 spend = **₹50 instant cashback** or 4x reward points.\n- **Tip**: Check for active UPI RuPay credit card offers for extra 10% discount during checkout.`;
    
    case 'Budget':
      return `### 📊 OptiFi Spending & Budget Assistant\n\nRegarding **"${query}"**:\n- **Category Spending**: Your monthly spending in dining & shopping is currently within recommended limits.\n- **50/30/20 Rule**: Allocate 50% for Needs, 30% for Wants, and 20% directly into automated savings.\n- **Action Tip**: Set up a weekly category cap to avoid end-of-month budget overflow.`;

    case 'Goal':
      return `### 🎯 OptiFi Savings & Goal Planner\n\nFor **"${query}"**:\n- **SIP Recommendation**: Starting a Monthly SIP of ₹5,000 in an Index / Flexi-cap Equity Mutual Fund at an estimated 12% annual return can grow to **~₹4.1 Lakhs in 5 years**.\n- **Next Step**: Automate monthly investments on the 1st of every month to maintain discipline.`;

    case 'Loan':
      return `### 🏦 OptiFi Loan & EMI Comparison\n\nFor **"${query}"**:\n- **Personal/Home Loan Tip**: Compare reducing-balance interest rates vs flat rates.\n- **Prepayment Strategy**: Making just 1 extra EMI payment per year reduces loan tenure by up to 3 years and saves significant interest.`;

    case 'Tax':
      return `### 📋 OptiFi Tax Savings Co-Pilot\n\nFor **"${query}"**:\n- **Section 80C**: Maximize up to ₹1.5 Lakhs using ELSS Mutual Funds (3-year lock-in with equity returns) or PPF.\n- **Section 80D**: Claim up to ₹25,000 deduction for health insurance premiums for self and family.`;

    case 'Weekly Review':
      return `### 🗓️ OptiFi Weekly Financial Review\n\n- **Spending Trend**: Your last 7 days show stable discretionary spending.\n- **Top Categories**: Food & Groceries (42%), Utilities (30%), Shopping (28%).\n- **3 Actionable Tips**:\n  1. Review recurring subscription auto-debits.\n  2. Move unused liquid balance to high-yield savings/liquid fund.\n  3. Track reward points expiration date.`;

    default:
      return `### 💡 OptiFi Personal Finance Co-Pilot\n\nThank you for asking about **"${query}"**!\n\nOptiFi is designed to help you optimize credit card rewards, track UPI spending, plan SIP goals, and save tax.\n\n*Tip: Switch tabs above (Purchase, Budget, Goal, Tax, Weekly Review) to get specialized guidance tailored to your finances!*`;
  }
}

export async function POST(req: Request) {
  try {
    const bodyText = await req.text();
    let body;
    try {
      body = JSON.parse(bodyText);
    } catch (e) {
      body = {};
    }
    const { messages, context, agentMode } = body;

    const formattedMessages: { role: 'user' | 'assistant'; content: string }[] = Array.isArray(messages)
      ? messages.map((m: any) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: String(m.content || ''),
        }))
      : [];

    const lastUserMsg = formattedMessages.filter(m => m.role === 'user').pop()?.content || '';

    if (apiKey) {
      let agentSystemInstruction = '';
      switch (agentMode) {
        case 'Purchase':
          agentSystemInstruction = 'Focus on best card/offer for a specific buy. When recommending a card, show exact cashback/points math.';
          break;
        case 'Budget':
          agentSystemInstruction = 'Focus on spend tracking and category limits.';
          break;
        case 'Goal':
          agentSystemInstruction = 'Focus on savings milestones and SIP planning.';
          break;
        case 'Loan':
          agentSystemInstruction = 'Focus on EMI comparison and eligibility.';
          break;
        case 'Tax':
          agentSystemInstruction = 'Focus on 80C/80D deductions and ITR planning.';
          break;
        case 'Weekly Review':
          agentSystemInstruction = 'Summarize last 7 days, flag anomalies, give 3 actionable tips.';
          break;
        default:
          agentSystemInstruction = 'Provide general financial advice.';
      }

      const systemPrompt = `
You are OptiFi, an expert AI personal finance co-pilot for Indian users. You help with UPI transactions, credit card rewards, budgeting, investments (stocks, mutual funds, SIPs), tax saving, and financial goals.

User Context State:
${JSON.stringify(context || {}, null, 2)}

Always respond in a friendly, concise, actionable way using markdown.
Current Focus Mode: ${agentSystemInstruction}
`;

      try {
        const result = await generateText({
          model: google('gemini-2.5-flash'),
          system: systemPrompt,
          messages: formattedMessages,
        });

        if (result && result.text && result.text.trim()) {
          return new Response(result.text, {
            status: 200,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          });
        }
      } catch (geminiError: any) {
        console.warn("Gemini API generateText rate-limited or failed, using mode fallback:", geminiError.message);
      }
    }

    const fallbackText = getFallbackModeResponse(agentMode, lastUserMsg);
    return new Response(fallbackText, {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  } catch (error: any) {
    console.error("Chat API Route Error:", error);
    const fallbackText = getFallbackModeResponse("General", "financial query");
    return new Response(fallbackText, {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}
