# Chama Invest

A Kenyan investment platform for solo savers and chama groups.  
Payments are handled via **[PayHero](https://payhero.co.ke)** — a Kenyan payment
gateway that abstracts the Safaricom Daraja API.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend / SSR | React 19, TanStack Start, TanStack Router |
| Styling | Tailwind CSS v4 |
| Backend | Nitro (via TanStack Start) |
| Database | PostgreSQL (via Drizzle ORM) |
| Payments | PayHero REST API (M-Pesa STK Push) |
| Web Server | Nginx (production reverse proxy) |

---

## Local Development

### Prerequisites

- Node.js ≥ 20
- PostgreSQL ≥ 14
- A [PayHero account](https://app.payhero.co.ke) for API credentials

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and fill in:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Random string (32+ chars) for session signing |
| `PAYHERO_USERNAME` | From PayHero dashboard → API Credentials |
| `PAYHERO_PASSWORD` | From PayHero dashboard → API Credentials |
| `PAYHERO_CHANNEL_ID` | Your M-Pesa channel ID from PayHero |
| `PAYHERO_CALLBACK_URL` | Public URL for PayHero to POST payment results |

> **Tip for local callbacks:** Use [ngrok](https://ngrok.com) to expose your
> local server:
> ```bash
> ngrok http 3000
> # Then set PAYHERO_CALLBACK_URL=https://xxxxx.ngrok-free.app/api/payhero/callback
> ```

### 3. Set up the database

```bash
# Run all migrations
psql "$DATABASE_URL" -f src/lib/db/migrations/0001_initial.sql
psql "$DATABASE_URL" -f src/lib/db/migrations/0002_mpesa_payment_package.sql
psql "$DATABASE_URL" -f src/lib/db/migrations/0003_chama_balances.sql
psql "$DATABASE_URL" -f src/lib/db/migrations/0004_payhero_fields.sql
```

### 4. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## PayHero Integration

### How it works

```
User fills invest form (amount + phone)
        ↓
POST /api/invest (TanStack server action)
        ↓
payhero.server.ts → POST https://backend.payhero.co.ke/api/v2/payments
        ↓
PayHero sends M-Pesa STK Push to user's phone
        ↓
User enters M-Pesa PIN
        ↓
PayHero → POST https://yourdomain.com/api/payhero/callback
        ↓
server.ts callback handler → updates investment_packages + mpesa_payments
```

### Callback endpoint

`POST /api/payhero/callback`

Registered in `src/server.ts`. PayHero sends:

```json
{
  "status": "SUCCESS",
  "reference": "E8UWT7CLUW",
  "CheckoutRequestID": "ws_CO_15012024164321519708344109",
  "amount": 1000,
  "phone_number": "254712345678",
  "external_reference": "PKG-ABCD1234",
  "ResultCode": 0,
  "ResultDesc": "The service request is processed successfully."
}
```

### PayHero credentials

Get your credentials from [app.payhero.co.ke](https://app.payhero.co.ke):
- Go to **API Credentials** to find your username and password.
- Go to **Payment Channels** → **My Payment Channels** to find your `channel_id`.

---

## Production Deployment

### 1. Build

```bash
npm run build
# Output is in .output/
```

### 2. Copy files to server

```bash
rsync -av --exclude node_modules --exclude src \
  .output package.json .env \
  user@yourserver:/var/www/chama-invest/
```

### 3. Install production dependencies on server

```bash
ssh user@yourserver
cd /var/www/chama-invest
npm ci --omit=dev
```

### 4. Configure Nginx

```bash
sudo cp nginx/chama-invest.conf /etc/nginx/sites-available/chama-invest
# Edit the file — replace yourdomain.com with your actual domain
sudo nano /etc/nginx/sites-available/chama-invest

sudo ln -s /etc/nginx/sites-available/chama-invest \
           /etc/nginx/sites-enabled/chama-invest

sudo nginx -t && sudo systemctl reload nginx
```

### 5. TLS certificate (Let's Encrypt)

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

### 6. Run as a systemd service

```bash
sudo cp deploy/chama-invest.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now chama-invest
sudo systemctl status chama-invest
```

### 7. Update PAYHERO_CALLBACK_URL

In your server `.env`:

```
PAYHERO_CALLBACK_URL=https://yourdomain.com/api/payhero/callback
```

Then restart: `sudo systemctl restart chama-invest`

---

## Project Structure

```
chama-invest/
├── src/
│   ├── routes/             # TanStack Router page routes
│   │   ├── __root.tsx      # App shell (HTML, head, providers)
│   │   ├── index.tsx       # Landing page
│   │   ├── invest.tsx      # Investment slider + PayHero pay form
│   │   ├── dashboard.tsx   # User portfolio dashboard
│   │   ├── chama.tsx       # Chama group management
│   │   ├── login.tsx
│   │   └── signup.tsx
│   ├── lib/
│   │   ├── payhero.server.ts   # ← PayHero API integration
│   │   ├── investment.actions.ts
│   │   ├── auth.server.ts
│   │   ├── db.server.ts
│   │   ├── tiers.ts
│   │   └── db/migrations/
│   ├── components/
│   │   ├── site-header.tsx
│   │   ├── site-footer.tsx
│   │   └── ui/             # shadcn/ui components
│   ├── server.ts           # Nitro entry + /api/payhero/callback
│   └── styles.css
├── nginx/
│   └── chama-invest.conf   # Nginx reverse-proxy config
├── deploy/
│   └── chama-invest.service # systemd service unit
├── .env.example
└── README.md
```
