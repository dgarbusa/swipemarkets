import { polymarketService, adaptPolymarketEvent } from './polymarketService';
import { coingeckoService, adaptCoinToMarket } from './coingeckoService';

// API Service with Mock Data for Multiple Providers

// Helper to generate more mock data
const generateBigMockData = (baseData, count = 20) => {
    let generated = [];
    for (let i = 0; i < count; i++) {
        baseData.forEach((item, index) => {
            // Randomize probability for variety (10% to 90%)
            const randomProb = Math.floor(Math.random() * 81) + 10;

            // Random endDate: some very soon (for testing notifications), some later
            // 20% chance to end in next 2 minutes. 80% chance 1-7 days.
            const isSoon = Math.random() < 0.2;
            const timeLeft = isSoon ? (Math.random() * 120 * 1000) : (Math.random() * 7 * 24 * 60 * 60 * 1000);
            const endDate = Date.now() + timeLeft;

            generated.push({
                ...item,
                id: `v2_${item.id}_${i}_${index}`, // Unique ID (v2 to force fresh markets)
                title: i === 0 ? item.title : `${item.title} (Batch ${i + 1})`,
                volume: Math.floor(item.volume * (0.8 + Math.random() * 0.4)), // Randomize volume slightly
                probability: randomProb,
                endDate: endDate,
                isLive: false
            });
        });
    }
    return generated;
};

const BASE_DATA = {
    polymarket: [
        {
            id: "p1",
            title: "Bitcoin > $100k in 2026?",
            description: "Will Bitcoin trade above $100,000 at any point in 2026?",
            image: "https://polymarket.com/images/bitcoin.png",
            slug: "btc-100k-2026",
            outcomes: ["Yes", "No"],
            volume: 5300000,
            url: "https://polymarket.com/event/bitcoin-100k-2026",
            probability: 65
        },
        {
            id: "p2",
            title: "Ethereum ETF Approval in May?",
            description: "Will the SEC approve an Ethereum ETF by May 31st?",
            image: "https://polymarket.com/images/ethereum.png",
            slug: "eth-etf-may",
            outcomes: ["Yes", "No"],
            volume: 2100000,
            url: "https://polymarket.com/event/eth-etf-may",
            probability: 20
        },
        {
            id: "p3",
            title: "Fed Interest Rate Cut in June?",
            description: "Will the Federal Reserve cut interest rates at the June meeting?",
            image: "https://polymarket.com/images/fed.png",
            slug: "fed-rate-cut-june",
            outcomes: ["Yes", "No"],
            volume: 1500000,
            url: "https://polymarket.com/event/fed-rate-cut-june",
            probability: 45
        }
    ],
    kalshi: [
        {
            id: "k1",
            title: "US GDP Growth > 2.5% in Q2?",
            description: "Will US GDP growth exceed 2.5% in the second quarter?",
            image: "https://kalshi.com/images/gdp.png",
            slug: "us-gdp-q2",
            outcomes: ["Yes", "No"],
            volume: 800000,
            url: "https://kalshi.com/markets/gdp",
            probability: 30
        },
        {
            id: "k2",
            title: "NYC Temperature > 90°F on July 1st?",
            description: "Will the temperature in Central Park exceed 90 degrees Fahrenheit?",
            image: "https://kalshi.com/images/weather.png",
            slug: "nyc-temp-july1",
            outcomes: ["Yes", "No"],
            volume: 120000,
            url: "https://kalshi.com/markets/weather",
            probability: 60
        },
        {
            id: "k3",
            title: "TSA Checkpoints > 2.5M Travelers?",
            description: "Will TSA screen more than 2.5 million travelers on Friday?",
            image: "https://kalshi.com/images/travel.png",
            slug: "tsa-travelers",
            outcomes: ["Yes", "No"],
            volume: 300000,
            url: "https://kalshi.com/markets/transportation",
            probability: 85
        }
    ],
    myriad: [
        {
            id: "m1",
            title: "SOL next move: Pump to $160 or Dump to $40?",
            description: "Predicting Solana's price action.",
            image: "https://myriad.markets/images/solana.png",
            slug: "sol-next-move",
            outcomes: ["Pump", "Dump"],
            volume: 1250000,
            url: "https://myriad.markets/markets/sol-next-move-pump-to-160-or-dump-to-40",
            probability: 50
        },
        {
            id: "m2",
            title: "Will Aston Villa defeat Brighton?",
            description: "Premier League Match Winner.",
            image: "https://myriad.markets/images/football.png",
            slug: "aston-villa-brighton",
            outcomes: ["Yes", "No"],
            volume: 850000,
            url: "https://myriad.markets/markets/will-aston-villa-defeat-brighton",
            probability: 40
        },
        {
            id: "m4",
            title: "Oscars 2026: Will \"Sinners\" win more than 4 Oscars?",
            description: "Academy Awards prediction.",
            image: "https://myriad.markets/images/oscars.png",
            slug: "oscars-sinners",
            outcomes: ["Yes", "No"],
            volume: 420000,
            url: "https://myriad.markets/markets/oscars-2026-will-sinners-win-more-than-4-oscars",
            probability: 15
        }
    ]
};

export const fetchMarkets = async (provider = 'polymarket') => {
    let resultData = [];

    // Implementation: Try Real Data First (Polymarket)
    if (provider === 'polymarket') {
        try {
            console.log("Fetching Real Data from Polymarket...");
            // Reduced timeout to 2s to fail faster if blocked
            const events = await Promise.race([
                polymarketService.getTopMarkets(20),
                new Promise((_, reject) => setTimeout(() => reject(new Error("Polymarket Timeout")), 2000))
            ]);

            // Adapt to our format (flatMap to handle multiple markets per event)
            const adapted = events
                .flatMap(event => adaptPolymarketEvent(event))
                .filter(item => item !== null); // Remove invalid

            // Force fallback if empty
            if (adapted.length === 0) {
                console.warn("Polymarket returned 0 valid markets. Triggering fallback.");
                throw new Error("Polymarket returned 0 valid markets.");
            }

            console.log("Adapted Real Data (Polymarket):", adapted);
            return adapted;
        } catch (error) {
            console.warn("Polymarket failed (likely blocked). Using Mock Fallback immediately.", error.message);
            // Skip CoinGecko for now to ensure we get SOMETHING (Mock Data)
            // Just fall through to Mock Data
        }
    }

    // Return data immediately based on provider (Mock Fallback)
    const base = BASE_DATA[provider] || BASE_DATA.polymarket;
    // Generate 20 items based on the base items
    const generated = generateBigMockData(base, 20);

    console.log(`Fetched data for ${provider}:`, generated.length);
    return generated;
};
