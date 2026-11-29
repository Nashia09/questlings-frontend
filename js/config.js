// Where the Express API lives.
// Running the site on your own computer uses the local server; anywhere else (GitHub Pages) uses Render.
// The Render service is m01146739-questlings (student number in the address, as the brief requires).
const RENDER_URL = 'https://m01146739-questlings.onrender.com';

// Locally you can point the page at a different API by adding ?api=… to the address, e.g.
//   http://localhost:5500/?api=http://localhost:3001                      (port 3000 is busy)
//   http://localhost:5500/?api=https://m01146739-questlings.onrender.com  (try the live API)
const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const apiOverride = new URLSearchParams(window.location.search).get('api');

const API_URL = isLocal ? apiOverride || 'http://localhost:3000' : RENDER_URL;
