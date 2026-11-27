// Local API server for development: `npm run dev:api` (reads .env), next to `npm run dev`.
import { createProductionApp } from './production.js';

const port = Number(process.env.PORT) || 3001;
createProductionApp().listen(port, () => console.log(`EventSpot API on http://localhost:${port}`));
