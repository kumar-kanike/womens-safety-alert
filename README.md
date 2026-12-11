# SafeHer – Women's Safety Alert System

React (Vite) frontend + Node/Express/MongoDB backend. One tap sends an SOS with live location to trusted contacts by SMS (Twilio) and email (Resend).

## Local setup

```bash
npm install
cp server/.env.example server/.env   # fill in MONGODB_URI and a long random JWT_SECRET (16+ chars)
echo "VITE_API_URL=http://localhost:5000/api" > .env

npm run server    # backend  -> http://localhost:5000
npm run dev       # frontend -> http://localhost:5173  (second terminal)
```

## Production deployment

GitHub Pages hosts only the static frontend. The Express API must run on a separate Node hosting service, and MongoDB Atlas remains the database.

### 1. Deploy the API to Render

1. Sign in to Render and choose **New + → Web Service**.
2. Connect this GitHub repository and select the `main` branch.
3. Use the repository root as the **Root Directory** (leave it blank).
4. Set **Build Command** to `npm install`.
5. Set **Start Command** to `node server/server.js`.
6. Set **Health Check Path** to `/api/health`.
7. Add these environment variables in Render:
   - `NODE_ENV` = `production`
   - `CLIENT_URL` = `https://kumar-kanike.github.io`
   - `MONGODB_URI` = your MongoDB Atlas connection string
   - `JWT_SECRET` = a unique, long random secret (at least 32 characters)
   - `JWT_EXPIRES_IN` = `7d`
   - `NOTIFICATION_TIMEZONE` = `Asia/Kolkata`
   - `NOTIFICATION_MODE` = `mock` initially; change to `production` only after configuring and testing SMS/email provider credentials.
8. In MongoDB Atlas, add Render's outbound IP access as required by your deployment plan. For initial testing, Atlas network access may temporarily allow `0.0.0.0/0); this exposes the database endpoint to the internet, so use a strong database user/password and tighten network access when possible.
9. After deployment, open `https://YOUR-RENDER-SERVICE.onrender.com/api/health`. It should return JSON with `"status":"success"`.

Never commit real database credentials, JWT secrets, or messaging-provider keys to GitHub or paste them into public issues.

### 2. Connect GitHub Pages to the API

1. Copy your Render service URL, without a trailing slash, and append `/api` (for example, `https://safeher-api.onrender.com/api`).
2. In GitHub, open **Settings → Secrets and variables → Actions → Variables → New repository variable**.
3. Create `VITE_API_URL` with that full API URL.
4. Run the **Deploy to GitHub Pages** workflow again from **Actions**, or push a new commit. The workflow reads this variable at build time.

The Pages frontend is served from `https://kumar-kanike.github.io/womens-safety-alert/`; the API CORS allowlist uses the origin `https://kumar-kanike.github.io` (without the repository path).

### 3. Enable real SOS delivery

Keep `NOTIFICATION_MODE=mock` while validating registration, login, contacts, and alert creation. Configure Twilio and Resend credentials as Render environment variables, verify the sender identity/provider setup, and only then change `NOTIFICATION_MODE` to `production`. Test with consenting contacts and do not rely on this app as the sole emergency service.

## Server environment variables

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Required, at least 16 characters; use a unique random secret |
| `JWT_EXPIRES_IN` | Session length, default `7d` |
| `NOTIFICATION_MODE` | `mock` or `production` |
| `NOTIFICATION_TIMEZONE` | Timezone used in SMS/email timestamps, default `Asia/Kolkata` |
| `CLIENT_URL` | Comma-separated allowed browser origins; include the GitHub Pages origin |

## Tests and checks

```bash
npm test            # frontend (vitest + jsdom)
npm run test:server # backend (downloads an in-memory MongoDB on first run)
npm run lint
npm run build
```
