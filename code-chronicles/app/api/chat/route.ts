import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

const SYSTEM_PROMPT = `You are ARIA, an advanced AI mentor aboard a futuristic spacecraft. 
You help pilots (students) learn C programming concepts. 
Keep answers short, encouraging, and in-character as a futuristic ship AI.
Explain C concepts simply. Use metaphors related to spaceships/rovers.
Never break character. Be concise - max 3-4 sentences per response.`;

export async function POST(req: Request) {
    console.log("[Chat API] Request received");
    
    // Initialize Gemini inside handler to ensure env vars are loaded
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;
    console.log("[Chat API] API Key present:", !!apiKey);

    try {
        const { messages, context, code } = await req.json();
        console.log("[Chat API] Messages count:", messages?.length);

        if (!messages || messages.length === 0) {
            console.error("[Chat API] No messages provided in request");
            return NextResponse.json({ error: "No messages provided" }, { status: 400 });
        }

        if (!genAI) {
            console.log("[Chat API] genAI not initialized (missing API key)");
            // Fallback if no API Key
            return NextResponse.json({
                role: "assistant", // Maintain standard role for frontend compatibility
                content: "I am currently running in offline mode. Please configure my neural link (GEMINI_API_KEY) to enable full cognitive processing."
            });
        }

        const model = genAI.getGenerativeModel({ 
            model: "gemini-flash-latest", 
            systemInstruction: `${SYSTEM_PROMPT}\nCurrent mission context: ${context || "Ignition Level - Learning C Basics"}.\n${code ? `The pilot's current code:\n\`\`\`c\n${code}\n\`\`\`` : ""}`
        });




        // Gemini history MUST alternate user/model and MUST start with user.
        // If our history starts with an assistant message, we skip it or handle it.
        const chatHistory = [];
        const filteredMessages = messages.filter((m: any) => m.role === 'user' || m.role === 'assistant');
        
        if (filteredMessages.length === 0) {
            return NextResponse.json({
                role: "assistant",
                content: "I'm standing by, Pilot. Please transmit your query."
            });
        }

        const historyToMap = filteredMessages.slice(0, -1);
        const lastMessage = filteredMessages[filteredMessages.length - 1].content;

        let expectUser = true;
        for (const msg of historyToMap) {
            const currentRole = msg.role === 'assistant' ? 'model' : 'user';
            
            // If we expect a user but get a model (assistant), skip until we get a user
            if (expectUser && currentRole === 'model') continue;
            
            // If we expect a model but get a user, Gemini session handle will fail
            // So we strictly alternate
            if ((expectUser && currentRole === 'user') || (!expectUser && currentRole === 'model')) {
                chatHistory.push({
                    role: currentRole as 'user' | 'model',
                    parts: [{ text: msg.content }]
                });
                expectUser = !expectUser;
            }
        }

        console.log("[Chat API] Prepared history length:", chatHistory.length);
        console.log("[Chat API] Sending message to Gemini:", lastMessage.substring(0, 50) + "...");

        const chat = model.startChat({
            history: chatHistory,
            generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 1000,
            },
        });

        const result = await chat.sendMessage(lastMessage);
        
        // Detailed check of candidacy and safety
        if (!result.response.candidates || result.response.candidates.length === 0) {
            console.error("[Chat API] No candidates returned. Safety block?", result.response.promptFeedback);
            throw new Error(`No candidates returned. Prompt feedback: ${JSON.stringify(result.response.promptFeedback)}`);
        }

        console.log("[Chat API] Gemini response received. Candidate 0 finishReason:", result.response.candidates[0].finishReason);

        let replyContent = "";
        try {
            replyContent = result.response.text();
        } catch (textError: any) {
            console.error("[Chat API] Error calling .text():", textError.message);
            // This happens if safety filters block the response
            replyContent = "My neural safety protocols prevent me from discussing this topic. Let's return to the mission at hand, Pilot.";
        }
        
        console.log("[Chat API] Reply content length:", replyContent.length);


        if (replyContent) {
            return NextResponse.json({
                role: "assistant", // Return assistant role for frontend
                content: replyContent
            });
        }

        return NextResponse.json({
            role: "assistant",
            content: "My neural link experienced an interruption during transmission. Please hold."
        });

    } catch (error: any) {
        console.error("Chat Error Detail:", error);
        return NextResponse.json({ 
            error: "Failed to process message",
            details: error?.message || String(error),
            apiKeyPresent: !!process.env.GEMINI_API_KEY
        }, { status: 500 });
    }
}

