# EventSpot

**Discover. Connect. Experience.**

EventSpot is a community-driven event discovery platform. People find events happening near them and list the ones they host, giving visibility to the small, free and niche events that ticketing sites usually miss.

## Why

Finding local events means checking posters, group chats and social media. Ticketing platforms focus on large paid events, so community gatherings, workshops and free events go unnoticed. EventSpot puts them in one searchable place.

## Features

- **Search and filters:** search by keyword (title, description, venue) and filter by city, category and price (free or paid)
- **Event hosting:** any signed-in user can submit an event with date, venue, price and capacity, and edit it later
- **Admin vetting:** new and edited events wait in an admin review queue and go live only after approval; rejections carry a reason the host can see
- **Ticket registration:** one ticket per person with a unique code (for example `ES-7KQ2MX`), capacity limits, and cancellation before check-in
- **Attendee check-in:** hosts check people in at the door by ticket code and see who has arrived
- **Registration trends:** hosts see registrations per day for their event; admins see them across all events
- **Sign-in:** Firebase Authentication with Google or email and password
- **Responsive UI:** works on desktop and mobile

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19 (Vite), React Router |
| Backend | Node.js, Express.js (REST API, deployed as a Vercel serverless function) |
| Database | MongoDB (Mongoose) |
| Authentication | Firebase Authentication; the API verifies Firebase ID tokens |
| Hosting | Vercel |
| Testing | Vitest, Supertest |

## Project structure

```
api/index.js          Vercel entry point for the REST API
server/app.js         Express routes (events, registrations, check-in, admin)
server/store/         MongoDB store, plus an in-memory store used by the tests
server/auth.js        Firebase ID token verification
server/validate.js    Input validation
src/                  React app (pages, components, styles)
tests/api.test.js     API tests
```

## REST API

| Method | Path | Who |
| --- | --- | --- |
| GET | `/api/events?q=&location=&category=&price=` | Anyone |
| GET | `/api/events/:id` | Anyone (approved events) |
| POST | `/api/events` | Signed-in users |
| PUT / DELETE | `/api/events/:id` | Host or admin |
| POST / DELETE | `/api/events/:id/register` | Signed-in users |
| GET | `/api/events/:id/registrations` | Host or admin |
| POST | `/api/events/:id/checkin` | Host or admin |
| GET | `/api/events/:id/trend` | Host or admin |
| GET | `/api/me/events`, `/api/me/registrations` | Signed-in users |
| GET | `/api/admin/events?status=`, `/api/admin/stats` | Admins |
| POST | `/api/admin/events/:id/review` | Admins |

## Testing

The API has automated tests (`npm test`) covering sign-in checks, admin vetting, search and filters, registration and capacity limits, check-in, cancellation and registration trends. The main user flows (sign-in, search and filters, hosting, registration and check-in) were also tested by hand in the browser.

## Getting started

```bash
git clone https://github.com/Nandhu2575/EventSpot.git
cd EventSpot
npm install

cp .env.example .env     # then fill in the values (see below)

npm run dev:api          # API on http://localhost:3001
npm run dev              # app on http://localhost:5173 (proxies /api to the API)
npm test                 # API tests
```

### Environment variables

| Name | Where to find it |
| --- | --- |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` | Firebase console > Project settings > Your apps > Web app config |
| `FIREBASE_PROJECT_ID` | Same project ID as above |
| `MONGODB_URI` | MongoDB Atlas > Connect > Drivers (add a database name, e.g. `/eventspot`) |
| `ADMIN_EMAILS` | Your own email, comma-separated for more admins |

In Firebase, enable the **Google** and **Email/Password** sign-in providers, and add your deployed domain under Authentication > Settings > Authorized domains. In MongoDB Atlas, allow access from anywhere (`0.0.0.0/0`) under Network Access so Vercel can connect.

### Deploying to Vercel

Import the repository in Vercel (framework preset: Vite), add the environment variables above, and deploy. `vercel.json` routes `/api/*` to the Express API and everything else to the React app. After the first deploy, sign in with an admin email and open **Admin** to load sample events into the empty database if you want some to start with.

## Author

**Nandhagopu A** · [LinkedIn](https://www.linkedin.com/in/nandhagopu/) · [GitHub](https://github.com/Nandhu2575)
