import axios from 'axios';

const BASE_URL = 'https://gamma-api.polymarket.com/events';

async function testFetch() {
    try {
        const response = await axios.get(BASE_URL, {
            params: {
                limit: 5,
                active: true,
                closed: false
            }
        });
        console.log(JSON.stringify(response.data, null, 2));
    } catch (error) {
        console.error("Error:", error.message);
    }
}

testFetch();
