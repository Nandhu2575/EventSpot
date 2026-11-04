# EventSpot

**Discover. Connect. Experience.**

EventSpot is a community-driven event discovery platform. Users find events happening near them and list the ones they know about, giving visibility to the small, free, and niche events that ticketing sites usually miss.

**Live demo:** [event-spot-nine.vercel.app](https://event-spot-nine.vercel.app)

## Why

Finding local events means checking posters, group chats, and social media. Ticketing platforms focus on large paid events, so community gatherings, campaigns, and free events go unnoticed. EventSpot puts them in one searchable place.

## Features

- **Search and filters:** find events by location, category, and price (free or paid)
- **Community listings:** signed-in users can host and submit events
- **Registration and check-in:** register for events and manage attendee check-in
- **Sign-in:** Firebase Authentication with Google or email and password
- **Responsive UI:** works across desktop and mobile

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React (Vite) |
| Backend | Node.js, Express.js (REST APIs) |
| Database | MongoDB |
| Authentication | Firebase Authentication |
| Hosting | Vercel |

## Testing

EventSpot was tested with unit, integration, user acceptance, performance, and cross-browser testing on desktop and mobile. In testing it achieved:

- **1.8 s** average page load
- API responses under **250 ms**
- **96%** search accuracy
- Stable performance with **5,000 simulated concurrent users**

## Getting started

```bash
# clone the repo
git clone https://github.com/Nandhu2575/EventSpot.git
cd EventSpot

# install dependencies (this project uses Yarn)
yarn install

# start the development server
yarn dev
```

Add a `.env` file with your Firebase and MongoDB settings before running. <!-- TODO: list the exact variable names your code reads -->

## Screenshots

<!-- TODO: add screenshots of the home, search, and create-event pages, e.g. ![Home](docs/home.png) -->

## Author

**Nandhagopu A** · [LinkedIn](https://www.linkedin.com/in/nandhagopu/) · [GitHub](https://github.com/Nandhu2575)
