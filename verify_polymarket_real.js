
import { polymarketService, adaptPolymarketEvent } from './src/services/polymarketService.js';

async function verify() {
    console.log("Fetching REAL Polymarket data...");
    try {
        const events = await polymarketService.getTopMarkets(5);
        console.log(`Raw Events: ${events ? events.length : 0}`);

        if (events && events.length > 0) {
            console.log("First Raw Event:", JSON.stringify(events[0], null, 2));

            const adapted = events
                .flatMap(event => adaptPolymarketEvent(event))
                .filter(item => item !== null);

            console.log(`Adapted Items: ${adapted.length}`);
            if (adapted.length > 0) {
                console.log("First Adapted Item ID:", adapted[0].id);
                console.log("First Adapted Item Title:", adapted[0].title);
            } else {
                console.error("Adapter returned empty list!");
            }
        } else {
            console.error("API returned empty list!");
        }
    } catch (e) {
        console.error("API Request Failed:", e.message);
        if (e.response) {
            console.error("Status:", e.response.status);
            console.error("Data:", e.response.data);
        }
    }
}

verify();
