# Discord Gumroad Roles Bot

Buyers run `/verify <license_key>` in Discord; the bot checks the key with Gumroad's License API and gives them a role.

**No coding required.** Configure via `.env` and `config.json`.

> RootBench **Lite** (free, MIT) — one Gumroad product → one role. Need multiple products, automatic role removal on refund/chargeback/subscription end, SQLite, and Docker deploys? See the [Pro edition on RootBench](https://rootbench.gumroad.com/l/yalkyf).
>
> Not affiliated with or endorsed by Discord Inc. or Gumroad.

## Features

| Command | What it does |
|---------|--------------|
| `/verify license_key:` | Verifies the key and assigns the configured role (replies are ephemeral) |
| `/unverify` | Removes your own verified role |

A license is accepted only if Gumroad returns success **and** the purchase is not refunded, disputed, or charged back, and the membership (if any) has not ended or failed to renew. A membership that was **cancelled** but has not ended yet is still valid, so the buyer keeps the role until the paid period ends. Keys already used by another member are rejected.

Lite has no webhook listener: roles are **not** removed automatically when a purchase is refunded later.

## Lite vs. Pro

| | Lite (this repo, free, MIT) | Pro |
|---|---|---|
| Gumroad products mapped to roles | One product → one role | Multiple products → different roles |
| `/verify` license check via Gumroad's License API | Yes | Yes |
| Cancelled membership | Key stays valid, buyer keeps the role until the paid period ends | Same: role is kept until the paid period ends |
| Role removal after a later refund, dispute, chargeback, or ended subscription | Manual (no webhook listener) | Automatic |
| Storage | Local JSON file | SQLite |
| Deploy configs | Plain Node.js | Docker, docker-compose, Railway, and Render configs |

**[Get Gumroad Roles Bot Pro — $29](https://rootbench.gumroad.com/l/yalkyf)**

Browse the [full RootBench store](https://rootbench.gumroad.com/) or grab every Pro bot in the [All-Access 6-Bot Bundle — $39](https://rootbench.gumroad.com/l/mtlwwp).

## Setup

### 1. Gumroad

1. Open your product → **Content** tab → enable **Generate a unique license key per sale**.
2. Copy the **product ID** shown in the license key block (not the URL permalink).

### 2. Discord application

1. [Discord Developer Portal](https://discord.com/developers/applications) → **New Application** → **Bot** → **Reset Token** → copy it.
2. Copy the **Application ID**.
3. No privileged intents are needed.
4. Invite the bot (replace `YOUR_CLIENT_ID`):

```
https://discord.com/api/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=268454912&scope=bot%20applications.commands
```

Permissions integer `268454912`: Manage Roles, View Channels, Send Messages, Embed Links.

5. **Role hierarchy:** in Server Settings → Roles, drag the bot's role **above** the role it assigns. Discord refuses to assign roles at or above the bot's highest role.

### 3. Configure

```bash
cp .env.example .env
cp config.example.json config.json
```

Edit `.env` (`DISCORD_TOKEN`, `CLIENT_ID`, optional `GUILD_ID`) and `config.json`:

| Key | Description |
|-----|-------------|
| `gumroadProductId` | Gumroad **product_id** (not the permalink) |
| `verifiedRoleId` | Role given on successful `/verify` |
| `logChannelId` | Optional channel for verify/unverify log embeds |
| `incrementUsesCount` | `false` (default). `true` makes every `/verify` count as a license use on Gumroad |
| `embedColor` | Hex color for log embeds |

### 4. Run

```bash
npm install
npm run deploy
npm start
```

Verified users are stored in `data/verified.json` (`guildId → userId → {saleId, productId, roleId, at}`). License keys are never stored.

## Scripts

| Script | Purpose |
|--------|---------|
| `npm start` | Run the bot |
| `npm run deploy` | Register slash commands |
| `npm run check` | Syntax-check |
| `npm test` | Unit tests (no network, no Discord connection) |

Requires Node.js 18+.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| "Move the bot's role above…" | Drag the bot's role above the verified role |
| "not valid for this product" | Check you used the **product_id**, and that the key belongs to that product |
| Commands don't appear | Run `npm run deploy`; set `GUILD_ID` for instant registration while testing |

## License

MIT — see `LICENSE`. Gumroad's own terms apply to your use of its API.
