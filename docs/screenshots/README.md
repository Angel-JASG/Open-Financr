# Screenshots

Real captures of the app with the demo seed applied (dark theme, 1440×900).

| File | Page |
|---|---|
| `dashboard-home.png` | Main dashboard |
| `transactions.png` | Transactions |
| `accounts-list.png` | Accounts |
| `research.png` | Investment research lab |

Regenerate them with the app running and the demo seed applied:

```bash
BASE_URL=http://localhost:3000 \
DEMO_EMAIL=admin@openfinancr.com \
DEMO_PASSWORD=admin123 \
node scripts/screenshots.mjs
```

Do not commit screenshots containing real financial data.
