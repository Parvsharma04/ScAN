const http = require('http');

const API_HOST = '192.168.1.61';
const API_PORT = 3000;

console.log(`Checking connectivity to http://${API_HOST}:${API_PORT}...`);

// 1. Check Root/Health
const req = http.request({
    host: API_HOST,
    port: API_PORT,
    path: '/',
    method: 'GET',
}, (res) => {
    console.log(`\n[GET /] Status: ${res.statusCode}`);
    console.log('Headers:', JSON.stringify(res.headers, null, 2));
});

req.on('error', (e) => {
    console.error(`\n[GET /] Error: ${e.message}`);
});

req.end();

// 2. Check CORS for Login
const corsReq = http.request({
    host: API_HOST,
    port: API_PORT,
    path: '/auth/login',
    method: 'OPTIONS',
    headers: {
        'Origin': 'http://localhost:8081', // Common Expo Web origin
        'Access-Control-Request-Method': 'POST',
    }
}, (res) => {
    console.log(`\n[OPTIONS /auth/login] Status: ${res.statusCode}`);
    console.log('Headers:', JSON.stringify(res.headers, null, 2));
});

corsReq.on('error', (e) => {
    console.error(`\n[OPTIONS /auth/login] Error: ${e.message}`);
});

corsReq.end();
