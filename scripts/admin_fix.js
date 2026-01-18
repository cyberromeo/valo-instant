const https = require('https');

const PROJECT_ID = '6968c05b00375da55758';
const DATABASE_ID = '69692875002833253aa7';
const COLLECTION_ID = 'lobbies';
const API_KEY = 'standard_76fe7ac53571b16813d2674f32275566b9f8b5a7bfea4b8f1b9a6ed5da69559d26a4016692023db9f880a1edeb2853fa122a4069e6fbea3eb2871797ab047c3e5e233dbac0217fcb0e095a68f845d0360c0bdadde3dcc85371c4dc9d5103eebdf324470dabdd151f1e24b4c036684133c638820f4768c52f7c7e622b45a048c1';
const ENDPOINT = 'sgp.cloud.appwrite.io'; // extracted from .env but usually cloud.appwrite.io, user said 'sgp.cloud.appwrite.io' in .env

// Helper to make requests
function apiCall(method, path, body) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: ENDPOINT,
            port: 443,
            path: `/v1${path}`,
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'X-Appwrite-Project': PROJECT_ID,
                'X-Appwrite-Key': API_KEY
            }
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const json = JSON.parse(data);
                    if (res.statusCode >= 400) {
                        // Ignore "Attribute already exists" errors (409)
                        if (res.statusCode === 409) {
                            console.log(`[SKIP] ${path} - Already exists`);
                            resolve(json);
                            return;
                        }
                        console.error(`[ERROR] ${res.statusCode} ${path}`, json);
                        resolve(json); // Resolve anyway to continue script
                    } else {
                        console.log(`[SUCCESS] ${path}`);
                        resolve(json);
                    }
                } catch (e) {
                    console.error("Failed to parse response", data);
                    resolve(null);
                }
            });
        });

        req.on('error', (e) => {
            console.error(e);
            reject(e);
        });

        if (body) req.write(JSON.stringify(body));
        req.end();
    });
}

async function run() {
    console.log("Starting Schema Update...");
    const baseUrl = `/databases/${DATABASE_ID}/collections/${COLLECTION_ID}/attributes`;

    // 1. Strings
    await apiCall('POST', `${baseUrl}/string`, { key: 'server', size: 32, required: false });
    await apiCall('POST', `${baseUrl}/string`, { key: 'hostId', size: 255, required: true });
    await apiCall('POST', `${baseUrl}/string`, { key: 'hostRiotId', size: 64, required: true });
    await apiCall('POST', `${baseUrl}/string`, { key: 'slots', size: 5000, required: true }); // JSON string
    await apiCall('POST', `${baseUrl}/string`, { key: 'partyCode', size: 16, required: false });

    // 2. Integers
    await apiCall('POST', `${baseUrl}/integer`, { key: 'hostRankTier', required: true, min: 0, max: 100 });
    await apiCall('POST', `${baseUrl}/integer`, { key: 'minRank', required: false, min: 0, max: 100 });
    await apiCall('POST', `${baseUrl}/integer`, { key: 'maxRank', required: false, min: 0, max: 100 });
    await apiCall('POST', `${baseUrl}/integer`, { key: 'memberCount', required: true, min: 0, max: 100 });
    await apiCall('POST', `${baseUrl}/integer`, { key: 'maxMembers', required: true, min: 0, max: 100 });

    // 3. Booleans
    await apiCall('POST', `${baseUrl}/boolean`, { key: 'micRequired', required: true });

    // 4. Enums (or Strings if Enums are tricky to update later, sticking to String for flexibility/safety in prototype)
    // Actually, schema.ts uses string unions. Appwrite Enum is strict.
    // Let's use String for now to avoid "Value not in enum" errors if requirements change, 
    // unless strictness is desired. 
    // Given the issues, String is safer for "mode", "region", "status", "platform".

    // Check if they exist as strings specifically
    await apiCall('POST', `${baseUrl}/string`, { key: 'mode', size: 32, required: true });
    await apiCall('POST', `${baseUrl}/string`, { key: 'status', size: 32, required: true });
    await apiCall('POST', `${baseUrl}/string`, { key: 'platform', size: 32, required: true });

    // Make sure 'region' exists too (it might be missing if they only had defaults)
    await apiCall('POST', `${baseUrl}/string`, { key: 'region', size: 32, required: true });

    // 5. Indexes (Optional but good)
    // await apiCall('POST', `/databases/${DATABASE_ID}/collections/${COLLECTION_ID}/indexes`, { key: 'idx_region', type: 'key', attributes: ['region'] });

    console.log("Schema Update Complete. Waiting 2 seconds for propagation...");
}

run();
