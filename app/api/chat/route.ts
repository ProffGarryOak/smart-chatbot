import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { GoogleGenerativeAI } from '@google/generative-ai';

// ===== ENV & MODEL SETUP =====
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";

if (!GEMINI_API_KEY) {
    console.error("❌ GEMINI_API_KEY missing in .env.local");
}

const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
// (If this ever breaks in demo, switch to 'gemini-1.5-flash')

// ===== FAQ INTERFACE =====
interface FAQ {
    question: string;
    answer: string;
    found_duplicate?: boolean;
}

// ===== GENERIC QUERY DETECTOR =====
function isGenericQuery(query: string) {
    const genericPatterns = [
        "hello", "hi", "hey", "hii",
        "who are you", "what can you do", "help",
        "how are you", "good morning", "good evening"
    ];

    const q = query.toLowerCase();
    return genericPatterns.some(p => q.includes(p));
}

// ===== FUZZY MATCH SCORE =====
function fuzzyScore(text: string, query: string) {
    const t = text.toLowerCase();
    const q = query.toLowerCase();

    let score = 0;
    if (t.includes(q)) score += 5;

    const words = q.split(/\s+/);
    words.forEach(word => {
        if (t.includes(word)) score += 1;
    });

    return score;
}

// ===== API HANDLER =====
export async function POST(req: NextRequest) {
    try {
        if (!GEMINI_API_KEY) {
            return NextResponse.json(
                { replyParts: ["Configuration Error: GEMINI_API_KEY is missing."] },
                { status: 500 }
            );
        }

        const body = await req.json();
        const userQuery: string = body.userQuery || "";

        // ✅ ✅ ✅ GENERIC QUERY MODE (WITH FULL DEBUG)
        if (isGenericQuery(userQuery)) {
            const genericPrompt = `
You are a friendly professional Aadhaar support chatbot.

Respond in 2 short parts ONLY, separated using:
===PART===

User said: "${userQuery}"

Part 1: Greet politely.
Part 2: Explain briefly that you only answer Aadhaar-related questions using official FAQ data.
`;

            const exactPromptSentToGemini = genericPrompt;

            const result = await model.generateContent(exactPromptSentToGemini);
            const geminiResponse = await result.response;
            const exactRawGeminiOutput = geminiResponse.text();

            const replyParts = exactRawGeminiOutput
                .split("===PART===")
                .map(p => p.trim())
                .filter(Boolean);

            return NextResponse.json({
                replyParts,
                debug: {
                    prompt: exactPromptSentToGemini,
                    rawResponse: exactRawGeminiOutput
                }
            });
        }

        // ===== 1. LOAD FAQ JSON =====
        const filePath = path.join(process.cwd(), 'public', 'faqs.json');
        const fileContents = fs.readFileSync(filePath, 'utf8');
        const faqs: FAQ[] = JSON.parse(fileContents);

        // ===== 2. FUZZY FAQ RETRIEVAL =====
        const scoredFAQs = faqs
            .map(faq => {
                const combinedText = `${faq.question} ${faq.answer}`;
                const score = fuzzyScore(combinedText, userQuery);
                return { ...faq, score };
            })
            .filter(f => f.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 3);

        // ===== 3. BUILD CONTEXT =====
        let contextText = "";

        if (scoredFAQs.length > 0) {
            contextText = scoredFAQs
                .map(f => `Q: ${f.question}\nA: ${f.answer}`)
                .join("\n\n");
        }

        // ===== 4. MULTI-PART RAG PROMPT =====
        const prompt = `
You are a helpful government Aadhaar customer support chatbot.

STRICT RULES:
- Use ONLY the FAQ context to answer.
- DO NOT repeat the user question.
- DO NOT write "Part 1", "Part 2", or any labels.
- DO NOT add headings.
- The output MUST contain 2 or 3 short paragraphs only.
- Separate each paragraph strictly using:
===PART===
- If the answer is not in the context, the FIRST paragraph must be exactly:
"I do not have that information available at the moment."

FAQ CONTEXT:
---
${contextText || "No matching FAQ found."}
---

USER QUERY:
${userQuery}

OUTPUT FORMAT (EXACT):
Paragraph 1 text only
===PART===
Paragraph 2 text only
(Optional)
===PART===
Paragraph 3 text only
`;

        // ✅ ✅ ✅ EXACT PROMPT + EXACT RAW RESPONSE CAPTURE
        const exactPromptSentToGemini = prompt;

        const result = await model.generateContent(exactPromptSentToGemini);
        const geminiResponse = await result.response;
        const exactRawGeminiOutput = geminiResponse.text();

        // ===== 6. SPLIT INTO PARTS FOR UI =====
        const replyParts = exactRawGeminiOutput
            .split("===PART===")
            .map(p =>
                p
                    .replace(/^part\s*\d+\s*[:\-]*/i, "")
                    .replace(/^how\s+.*\?\s*/i, "")
                    .replace(/^user\s+query\s*[:\-]*/i, "")
                    .trim()
            )
            .filter(Boolean);

        return NextResponse.json({
            replyParts,
            debug: {
                prompt: exactPromptSentToGemini,        // ✅ EXACT PROMPT
                rawResponse: exactRawGeminiOutput       // ✅ EXACT RAW OUTPUT
            }
        });

    } catch (error: any) {
        console.error("❌ Error in chat route:", error);
        return NextResponse.json(
            { replyParts: ["An internal server error occurred."] },
            { status: 500 }
        );
    }
}
