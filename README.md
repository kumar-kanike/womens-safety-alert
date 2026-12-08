# SafeHer – Women's Safety Alert System

React (Vite) frontend + Node/Express/MongoDB backend. One tap sends an SOS with live location to trusted contacts by SMS (Twilio) and email (Resend).

## Setup

```bash
npm install
cp server/.env.example server/.env   # fill in MONGODB_URI and a long random JWT_SECRET (16+ chars)
echo "VITE_API_URL=http://localhost:5000/api" > .env

npm run server    # backend  -> http://localhost:5000
npm run dev       # frontend -> http://localhost:5173  (second terminal)
```

`NOTIFICATION_MODE=mock` logs messages instead of sending them. Set it to `production` with Twilio/Resend keys for real delivery.

## Server environment variables

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Required, 16+ characters; the server refuses to start without it |
| `JWT_EXPIRES_IN` | Session length, default `7d` |
| `NOTIFICATION_MODE` | `mock` or `production` |
| `NOTIFICATION_TIMEZONE` | Timezone used in SMS/email timestamps, default `Asia/Kolkata` |

## Tests and checks

```bash
npm test            # frontend (vitest + jsdom)
npm run test:server # backend (downloads an in-memory MongoDB on first run)
npm run lint
```
