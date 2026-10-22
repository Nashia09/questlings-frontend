// Where the Express API lives.
// Running the site on your own computer uses the local server; anywhere else (GitHub Pages) uses Render.
// Replace RENDER_URL with your real Render address once the backend is deployed.
const RENDER_URL = 'https://questlings-backend.onrender.com';

const API_URL = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  ? 'http://localhost:3000'
  : RENDER_URL;
