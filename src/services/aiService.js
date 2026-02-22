import { GoogleGenerativeAI } from "@google/generative-ai";

// Neutral AI Persona
const PERSONA = {
    name: "AI Assistant",
    role: "Market Analyst",
    avatar: "🤖",
    style: "Helpful, analytical, and concise."
};

const MOCK_TEMPLATES = [
    (market, diff) => `Based on current data for "${market.title}", I see a ${Math.abs(diff)}% edge here. The market is ${diff > 0 ? 'undervaluing' : 'overvaluing'} this outcome.`,
    (market, diff) => `My models suggest the true probability is closer to ${Math.min(99, Math.max(1, market.probability + diff))}%. At ${market.probability}%, this is a ${diff > 0 ? 'strong buy' : 'sell'}.`,
    (market, diff) => `Implied odds of ${market.probability}% seem ${Math.abs(diff) < 5 ? 'fair' : (diff > 0 ? 'too low' : 'too high')}. ${Math.abs(diff) < 5 ? 'I would wait for a better entry.' : `Accumulate ${diff > 0 ? 'YES' : 'NO'} shares.`}`,
];

// Helper for Mock Analysis
const getMockAnalysis = async (market) => {
    await new Promise(resolve => setTimeout(resolve, 800));

    const currentProb = market.probability || 50;
    const trueProb = Math.min(99, Math.max(1, currentProb + (Math.random() * 30 - 15)));
    const diff = Math.round(trueProb - currentProb);
    const sentiment = Math.round(trueProb);

    const template = MOCK_TEMPLATES[Math.floor(Math.random() * MOCK_TEMPLATES.length)];
    const analysisText = template(market, diff);

    return {
        persona: PERSONA,
        stats: {
            volatility: Math.floor(Math.random() * 80) + 10,
            sentiment: sentiment,
            volume: (Math.random() * 10).toFixed(2) + "M",
            winProbability: Math.round(trueProb) + "%",
            fairValue: Math.round(trueProb)
        },
        summary: analysisText,
        initialMessages: [
            { sender: 'bot', text: `Hi! I've analyzed "${market.title}".\n\nCurrent Odds: ${currentProb}%\nMy Est. Value: ${Math.round(trueProb)}%\n\n${Math.abs(diff) > 5 ? 'Potential mispricing detected.' : 'Market looks efficient.'} (Add API Key in Settings for real AI Chat!)` }
        ]
    };
};

// --- GEMINI SERVICE ---
const MODELS_TO_TRY = ["gemini-1.5-flash", "gemini-2.0-flash", "gemini-1.5-pro"];

const tryGenerateContentGemini = async (genAI, prompt, systemInstruction = undefined) => {
    let errors = [];
    for (const modelName of MODELS_TO_TRY) {
        try {
            console.log(`Trying Gemini model: ${modelName}`);
            const model = genAI.getGenerativeModel({
                model: modelName,
                systemInstruction: systemInstruction
            });
            const result = await model.generateContent(prompt);
            const response = await result.response;
            return response.text();
        } catch (e) {
            console.warn(`Failed with ${modelName}:`, e.message);
            errors.push(e);
        }
    }

    const quotaError = errors.find(e => e.message.includes('429'));
    if (quotaError) throw new Error("QUOTA_EXCEEDED");
    throw errors[0];
};

const geminiService = {
    getAnalysis: async (apiKey, market) => {
        const genAI = new GoogleGenerativeAI(apiKey);
        const prompt = `
            You are a helpful betting market analyst.
            Analyze: "${market.title}" (${market.description || ''})
            Current Odds: ${market.probability}%
            
            Task:
            1. Estimate TRUE probability.
            2. Provide Volatility (0-100) and Sentiment (0-100).
            3. Write a short summary (2 sentences).
            4. Write an initial chat message.
            
            Respond in strictly valid JSON:
            {
                "volatility": number,
                "sentiment": number,
                "trueProbability": number,
                "summary": "string",
                "initialMessage": "string"
            }
        `;
        const text = await tryGenerateContentGemini(genAI, prompt);
        const jsonStr = text.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(jsonStr);
    },
    chat: async (apiKey, message, context) => {
        const genAI = new GoogleGenerativeAI(apiKey);
        const prompt = `
            You are a helpful AI assistant analyzing a betting market.
            Market: "${context.market.title}"
            User: "${message}"
            
            Be concise, helpful, and friendly. No formatting constraints.
        `;
        return await tryGenerateContentGemini(genAI, prompt);
    }
};

// --- OPENAI SERVICE ---
const openAIService = {
    getAnalysis: async (apiKey, market) => {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: "gpt-4o-mini", // Fallback to gpt-3.5-turbo if needed
                messages: [
                    {
                        role: "system",
                        content: `You are a betting market analyst. Respond in valid JSON only. Structure: {"volatility": number, "sentiment": number, "trueProbability": number, "summary": "string", "initialMessage": "string"}`
                    },
                    {
                        role: "user",
                        content: `Analyze market: "${market.title}". Odds: ${market.probability}%. Estimate true probability and stats.`
                    }
                ],
                temperature: 0.7
            })
        });

        if (!response.ok) {
            if (response.status === 429) throw new Error("QUOTA_EXCEEDED");
            throw new Error(`OpenAI Error: ${response.statusText}`);
        }

        const data = await response.json();
        const content = data.choices[0].message.content;
        const jsonStr = content.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(jsonStr);
    },
    chat: async (apiKey, message, context) => {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: "gpt-4o-mini",
                messages: [
                    {
                        role: "system",
                        content: `You are a helpful AI assistant analyzing the market "${context.market.title}". Be concise.`
                    },
                    {
                        role: "user",
                        content: message
                    }
                ]
            })
        });

        if (!response.ok) {
            if (response.status === 429) throw new Error("QUOTA_EXCEEDED");
            throw new Error(`OpenAI Error: ${response.statusText}`);
        }

        const data = await response.json();
        return data.choices[0].message.content;
    }
};


export const aiService = {
    getAnalysis: async (market) => {
        const provider = localStorage.getItem('swipemarkets_ai_provider') || 'gemini';
        let apiKey, data;

        try {
            if (provider === 'openai') {
                apiKey = localStorage.getItem('swipemarkets_openai_key');
                if (!apiKey || !apiKey.startsWith('sk-')) throw new Error("MISSING_KEY");
                data = await openAIService.getAnalysis(apiKey, market);
            } else {
                apiKey = localStorage.getItem('swipemarkets_gemini_key');
                if (!apiKey || !apiKey.startsWith('AIza')) throw new Error("MISSING_KEY");
                data = await geminiService.getAnalysis(apiKey, market);
            }

            return {
                persona: PERSONA,
                stats: {
                    volatility: data.volatility,
                    sentiment: data.sentiment,
                    volume: ((Math.random() * 10) + 0.5).toFixed(2) + "M",
                    winProbability: data.trueProbability + "%",
                    fairValue: data.trueProbability
                },
                summary: data.summary,
                initialMessages: [
                    { sender: 'bot', text: data.initialMessage }
                ]
            };

        } catch (error) {
            console.warn("AI Service Error:", error);
            // Fallback to mock on any error (missing key, quota, net error)
            return getMockAnalysis(market);
        }
    },

    chat: async (message, context) => {
        const provider = localStorage.getItem('swipemarkets_ai_provider') || 'gemini';
        let apiKey;

        try {
            let responseText;
            if (provider === 'openai') {
                apiKey = localStorage.getItem('swipemarkets_openai_key');
                if (!apiKey || !apiKey.startsWith('sk-')) throw new Error("OpenAI Key missing.");
                responseText = await openAIService.chat(apiKey, message, context);
            } else {
                apiKey = localStorage.getItem('swipemarkets_gemini_key');
                if (!apiKey || !apiKey.startsWith('AIza')) throw new Error("Gemini Key missing.");
                responseText = await geminiService.chat(apiKey, message, context);
            }

            return { sender: 'bot', text: responseText };

        } catch (e) {
            console.error("AI Chat Error:", e);
            let errorMsg = "Connection error.";

            if (e.message.includes('QUOTA_EXCEEDED') || e.message.includes('429')) {
                if (provider === 'openai') {
                    return { sender: 'bot', text: "⏳ OpenAI Limit Reached. Check your billing at platform.openai.com." };
                }
                return { sender: 'bot', text: "⏳ Gemini Free Limit Reached. Wait a minute or switch to OpenAI in Settings." };
            }
            if (e.message.includes('MISSING_KEY')) {
                return { sender: 'bot', text: "🔑 Please add your API Key in Settings to chat." };
            }

            return { sender: 'bot', text: `⚠️ Error: ${e.message || errorMsg}` };
        }
    }
};
