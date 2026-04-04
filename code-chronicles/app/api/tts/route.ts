import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const { text } = await req.json();

        if (!text) {
            return NextResponse.json({ error: "Text is required" }, { status: 400 });
        }

        const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
        const voiceId = process.env.ELEVENLABS_VOICE_ID || "N2lVS1w4EtoT3dr4eOWO"; // Callum - Verified ID for this account

        if (!apiKey) {
            console.warn("[TTS] ELEVENLABS_API_KEY missing");
            return NextResponse.json({ error: "ElevenLabs API Key missing" }, { status: 500 });
        }


        // Call ElevenLabs API
        let response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
            method: "POST",
            headers: {
                "xi-api-key": apiKey,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                text: text,
                model_id: "eleven_monolingual_v1",
                voice_settings: {
                    stability: 0.5,
                    similarity_boost: 0.75,
                },
            }),
        });

        // FALLBACK LOGIC: If the specific ID fails, try to get the FIRST available voice from the account
        if (response.status === 404) {
            console.warn(`[TTS API] Voice ID ${voiceId} not found, attempting auto-fallback...`);
            const listRes = await fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': apiKey } });
            const listData = await listRes.json();
            
            if (listData.voices && listData.voices.length > 0) {
                const fallbackId = listData.voices[0].voice_id;
                console.log(`[TTS API] Falling back to voice: ${listData.voices[0].name} (${fallbackId})`);
                
                response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${fallbackId}`, {
                    method: "POST",
                    headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
                    body: JSON.stringify({
                        text: text,
                        model_id: "eleven_monolingual_v1",
                        voice_settings: { stability: 0.5, similarity_boost: 0.75 }
                    }),
                });
            }
        }

        if (!response.ok) {
            const errorRaw = await response.text();
            console.error("[TTS API] ElevenLabs Error:", errorRaw);
            try {
                const errorData = JSON.parse(errorRaw);
                throw new Error(errorData.detail?.message || errorData.error || "ElevenLabs TTS Failed");
            } catch (e: any) {
                throw new Error("ElevenLabs API error: " + errorRaw.substring(0, 100));
            }
        }





        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        return new NextResponse(buffer, {
            headers: {
                "Content-Type": "audio/mpeg",
                "Content-Length": buffer.length.toString(),
            },
        });

    } catch (error: any) {
        console.error("ElevenLabs TTS Error:", error);
        return NextResponse.json({ error: error.message || "Failed to generate speech" }, { status: 500 });
    }
}

