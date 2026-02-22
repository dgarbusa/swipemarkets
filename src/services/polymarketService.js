import axios from 'axios';

const GAMMA_API_URL = "https://gamma-api.polymarket.com";

export const polymarketService = {
    // Fetch Active Events (Markets)
    getTopMarkets: async (limit = 20) => {
        try {
            // Polymarket usually returns 'events' which contain one or more 'markets'
            const response = await axios.get(`${GAMMA_API_URL}/events`, {
                params: {
                    limit: limit,
                    active: true,
                    closed: false,
                    order: "volume", // Get high volume events
                    ascending: false
                },
                timeout: 5000 // 5s timeout for snappy fallback
            });

            return response.data;
        } catch (error) {
            console.error("Polymarket API Error:", error);
            throw error;
        }
    },

    // Detailed Market/Event Info
    getEventDetails: async (id) => {
        try {
            const response = await axios.get(`${GAMMA_API_URL}/events/${id}`);
            return response.data;
        } catch (error) {
            console.error("Polymarket Detail Error:", error);
            throw error;
        }
    }
};

// Adapter to convert Polymarket Event to our App's Card Format
export const adaptPolymarketEvent = (event) => {
    // Basic validation
    if (!event || !event.markets || event.markets.length === 0) return null;

    // Usually take the first market for the primary probability
    // or aggregate if it's a "Yes/No" event.
    const market = event.markets[0]; // Simplified for MVP

    // Check outcome prices. Polymarket gives prices as string "0.65"
    let probability = 50;

    // Try to find "Yes" outcome price if available, or just use the first market's price
    // Ideally we look for outcome 'Yes'
    if (market.outcomes && market.outcomePrices) {
        try {
            const yesIndex = JSON.parse(market.outcomes).indexOf("Yes");
            if (yesIndex !== -1 && JSON.parse(market.outcomePrices)[yesIndex]) {
                probability = Math.round(parseFloat(JSON.parse(market.outcomePrices)[yesIndex]) * 100);
            } else {
                // Fallback: use first price
                probability = Math.round(parseFloat(JSON.parse(market.outcomePrices)[0]) * 100);
            }
        } catch (e) {
            // parsing error, ignore
        }
    }

    return {
        id: event.id,
        title: event.title,
        description: event.description || market.question || "No description available.",
        image: event.image || "https://polymarket.com/images/default-event.png", // Fallback image
        slug: event.slug,
        outcomes: market.outcomes ? JSON.parse(market.outcomes) : ["Yes", "No"],
        volume: event.volume ? Math.round(event.volume) : 0,
        url: `https://polymarket.com/event/${event.slug}`,
        probability: probability,
        endDate: market.endDate // ISO String
    };
};
