const https = require('https');

const API_KEY = '6f45dc34-10db-426b-a0c3-6c82c300693c';
const EMAIL = 'shreeranjan.2016@gmail.com';

function testEndpoint(url, desc) {
    return new Promise((resolve) => {
        console.log(`\n--- Testing ${desc} ---`);
        console.log(`URL: ${url}`);

        const data = JSON.stringify({ email: EMAIL });
        const options = {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-API-Key': API_KEY, // Capitalized just in case
                'Authorization': `Bearer ${API_KEY}`,
                'Content-Length': data.length
            }
        };

        const req = https.request(url, options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                console.log(`STATUS: ${res.statusCode}`);
                console.log(`BODY: ${body.substring(0, 150)}...`);
                resolve(res.statusCode === 200 || res.statusCode === 201);
            });
        });

        req.on('error', (e) => {
            console.error(`ERROR: ${e.message}`);
            resolve(false);
        });

        req.write(data);
        req.end();
    });
}

(async () => {
    // Testing path WITHOUT version prefix
    await testEndpoint('https://api.mojoauth.com/users/emailotp', 'Pure SDK Path (No V1)');
})();
