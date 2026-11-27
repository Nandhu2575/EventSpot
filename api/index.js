// Vercel serverless entry point: every /api/* request is rewritten here (see vercel.json).
import { createProductionApp } from '../server/production.js';

export default createProductionApp();
