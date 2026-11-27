// Builds the API with MongoDB and Firebase token checks, from environment variables.
import { createApp } from './app.js';
import { createMongoStore, connectMongo } from './store/mongo.js';
import { createFirebaseVerifier } from './auth.js';

export function createProductionApp(env = process.env) {
  const missing = ['MONGODB_URI', 'FIREBASE_PROJECT_ID'].filter((k) => !env[k]);
  if (missing.length) {
    console.error(`Missing environment variables: ${missing.join(', ')}`);
  }
  return createApp({
    store: createMongoStore(),
    verifyToken: (token) => createFirebaseVerifier(env.FIREBASE_PROJECT_ID)(token),
    adminEmails: (env.ADMIN_EMAILS || '').split(','),
    ready: async () => {
      if (missing.length) {
        const err = new Error(`Server is not configured: set ${missing.join(', ')}`);
        err.status = 503;
        throw err;
      }
      await connectMongo(env.MONGODB_URI);
    },
  });
}
