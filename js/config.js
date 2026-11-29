const RENDER_URL = 'https://m01146739-questlings.onrender.com';

const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const apiOverride = new URLSearchParams(window.location.search).get('api');

const API_URL = isLocal ? apiOverride || 'http://localhost:3000' : RENDER_URL;
