import axios from 'axios';

const COINGECKO_API_URL = "https://api.coingecko.com/api/v3";

export const coingeckoService = {
    getTopCoins: async (limit = 20) => {
        try {
            const response = await axios.get(`${COINGECKO_API_URL}/coins/markets`, {
                params: {
                    vs_currency: 'usd',
                    order: 'market_cap_desc',
                    per_page: limit,
                    page: 1,
                    sparkline: false,
                    price_change_percentage: '24h'
                },
                timeout: 5000 // 5s timeout to prevent hanging
            });
            return response.data;
        } catch (error) {
            console.error("CoinGecko API Error:", error);
            throw error;
        }
    }
};

// Adapter: Turn a Coin (Spot Price) into a "Prediction Market"
export const adaptCoinToMarket = (coin) => {
    if (!coin) return null;

    const currentPrice = coin.current_price;
    const change24h = coin.price_change_percentage_24h;

    // Logic: Create a "Will X hit Y?" market
    // If trend is up, target slightly higher. If down, target slightly lower.
    const isBullish = change24h > 0;
    const targetMultiplier = isBullish ? 1.02 : 0.98; // 2% move
    const targetPrice = (currentPrice * targetMultiplier).toFixed(2);

    // Synthetic Probability based on momentum
    // If huge pump (+10%), high prob of continuing? Or mean reversion?
    // Let's keep it simple: 50% base + sentiment from price action
    let probability = 50 + (change24h * 2);
    probability = Math.min(95, Math.max(5, Math.round(probability)));

    return {
        id: `gkc_${coin.id}`,
        title: `${coin.name} > $${targetPrice}?`,
        description: `Will ${coin.name} trade above $${targetPrice} in the next 24h? (Current: $${currentPrice})`,
        image: coin.image,
        slug: `crypto-${coin.id}-target`,
        outcomes: ["Yes", "No"],
        volume: coin.total_volume, // Real volume!
        url: `https://www.coingecko.com/en/coins/${coin.id}`,
        probability: probability,
        endDate: Date.now() + (24 * 60 * 60 * 1000) // 24h from now
    };
};
