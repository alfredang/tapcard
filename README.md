<div align="center">

# LahLah Card — Digital Business Cards + CRM

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38BDF8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Auth.js](https://img.shields.io/badge/Auth.js-v5-000000?logo=auth0&logoColor=white)](https://authjs.dev)
[![Claude](https://img.shields.io/badge/AI-Claude%20Agent%20SDK-D97757?logo=anthropic&logoColor=white)](https://www.anthropic.com)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)](https://www.docker.com)
[![App Store](https://img.shields.io/badge/App%20Store-Available-0D96F6?logo=appstore&logoColor=white)](https://apps.apple.com/us/app/tertiary-tapcard/id6780261599)
[![Live Demo](https://img.shields.io/badge/Live-lahlahcard.tertiaryinfotech.com-22C55E?logo=vercel&logoColor=white)](https://lahlahcard.tertiaryinfotech.com/)

**Replace paper business cards with smart digital cards.**
Create, share, capture leads, and manage customer relationships — all in one platform.

[Live Site](https://lahlahcard.tertiaryinfotech.com/) · [Download on the App Store](https://apps.apple.com/us/app/tertiary-tapcard/id6780261599) · [Report Bug](https://github.com/alfredang/LahLahCard/issues) · [Request Feature](https://github.com/alfredang/LahLahCard/issues)

</div>

---

## Screenshot

![Screenshot](screenshot.png)

---

## About

**LahLah Card** is a modern, mobile-first digital business card platform with an integrated CRM — a
production-ready alternative to Blinq and CLDY. Its core promise: **publish a professional digital
business card in under two minutes**, then turn every introduction into a tracked, nurtured
relationship.

### Key features

|     | Feature              | Description                                                                                                              |
| --- | -------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| 🪪  | **Card Builder**     | Canva-style 3-panel editor (content · live preview · design) with instant preview, autosave, 20 themes and accent colors (a picked color also restyles the card's Save Contact button). |
| 🌐  | **Public cards**     | Blinq-style, mobile-first card pages at `/c/<slug>` — 20 themes, one-detail-per-row layout (company, mobile & landline, maps-linked address), bio, full-screen QR, Save Contact, WhatsApp, socials and lead capture.       |
| 📱  | **QR codes**         | Scan-to-WhatsApp (opens a chat with you, pre-filled with "Hi Alfred, I have added your contact to my WhatsApp."), LinkedIn, or open card — default set in Settings; plus save contact / email / website, color customization and PNG / SVG export. The zoom button flashes any QR full screen (switch WhatsApp ↔ LinkedIn in place; screen kept awake). |
| 📇  | **Save to Contacts** | One-tap vCard (VCF) export compatible with iPhone, Android, Google and Outlook.                                          |
| 💬  | **WhatsApp**         | Message, request-a-quote and share deep links. Local numbers get the account's country code (`9698 3731` → `wa.me/6596983731`), so links never hit WhatsApp's "invalid number" error. |
| ⚙️  | **Synced settings**  | Country code, default QR and card design are edited in the mobile apps (or `/settings`) and sync both ways via `/api/mobile/settings`. Card edits made in the app (design, accent, photo, banner) show on an open web builder within 15 s, and each side saves only the fields it changed. **Use my LinkedIn photo** imports the profile photo through Sign In with LinkedIn, from the web builder or right inside the apps (`/api/mobile/linkedin/connect` → LinkedIn → `tapcard://linkedin`); the option only appears once `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET` are set. Contact categories (`contactTags`) sync too. |
| 🎯  | **Lead capture**     | Visitors leave their details straight from your card — leads flow into the CRM.                                          |
| 📊  | **CRM**              | Contacts with categories (filter bar + manager: add, rename, reorder, delete), Company / Reach them / Opportunities sections, Call · WhatsApp · Email buttons, the scanned business-card photo (stored with the account, shared by web, iOS and Android), duplicate detection that merges a re-scan or a lead into the existing contact, CSV export, leads inbox, and a drag-and-drop Kanban sales pipeline (7 stages). |
| 📲  | **Mobile-first**     | The iOS and Android apps are the primary experience; on phones the web app uses the same bottom tabs (Home · Cards · Contacts · Planner · Settings) and Safari offers the App Store app. |
| 🍎  | **iOS app**          | LahLah Card on the App Store — scan your own paper card or other people's into Contacts (single-shot, Apple Intelligence parsing), Apple/Google sign-in, QR sharing.                                                         |
| 🤖  | **Android app**      | Native Jetpack Compose companion ([lahlahcardapp_android](https://github.com/alfredang/lahlahcardapp_android)) — same synced settings, QR modes and 20 designs. |
| 🤖  | **AI**               | Bio / about generation and lead scoring via the **Claude Agent SDK** (subscription — no API key).                        |
| 📈  | **Analytics**        | Views, taps, leads (every Lead row) and contacts, overall and for the last 30 days, with an engagement breakdown; the web page and the apps read one summary (`src/lib/analytics-summary.ts`). |
| 💡  | **About & feedback** | `/about` and the apps' About tab: what LahLah Card is, links, and a feedback form sent by WhatsApp or email. |
| 🔐  | **Auth**             | Email + password, one-time email codes, and Google SSO. (Microsoft / LinkedIn SSO auto-enable when configured.) |
| 🛡️  | **Privacy**          | [Privacy policy](https://lahlahcard.tertiaryinfotech.com/privacy) (PDPA) with an at-a-glance table matching the App Store privacy label; account deletion removes cards, contacts, leads, deals, tasks and appointments. |

---

## Live Site

LahLah Card is live in production:

**[lahlahcard.tertiaryinfotech.com](https://lahlahcard.tertiaryinfotech.com/)**

---

## iOS App

LahLah Card is now available on the App Store:

[Download LahLah Card on the App Store](https://apps.apple.com/us/app/tertiary-tapcard/id6780261599)

---

## Tech Stack

| Category               | Technologies                                                                  |
| ---------------------- | ----------------------------------------------------------------------------- |
| **Frontend**           | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion |
| **Forms & Validation** | React Hook Form, Zod                                                          |
| **Backend**            | Next.js Route Handlers, Prisma ORM                                            |
| **Database**           | PostgreSQL 16                                                                 |
| **Auth**               | Auth.js (NextAuth v5) — OAuth + email OTP; bearer tokens for mobile           |
| **AI / LLM**           | Claude Agent SDK (`@anthropic-ai/claude-agent-sdk`) — subscription auth       |
| **UI / Interaction**   | dnd-kit (Kanban), qrcode, lucide-react                                        |
| **Deployment**         | Docker, Coolify, Vercel-compatible                                            |

---

## Architecture

```
                          ┌─────────────────────────────────────────────┐
                          │                Visitors                      │
                          │   Public card  /c/<slug>  ·  QR  ·  VCF       │
                          └───────────────┬─────────────────────────────┘
                                          │ lead capture · analytics beacons
                                          ▼
┌──────────────┐   ┌──────────────────────────────────────────────────────────┐
│   Browser    │   │                  Next.js 16 (App Router)                   │
│  (Owner UI)  │──▶│                                                            │
│ Builder/CRM  │   │  (marketing)   (auth)   (app)            c/[slug]   api/   │
└──────────────┘   │   landing      login    dashboard        public    route  │
                   │                register  cards/builder    card      handlers
                   │                          crm · analytics                   │
                   └───────┬─────────────────────────┬───────────────┬─────────┘
                           │ Auth.js                  │ Prisma        │ Claude Agent SDK
                           ▼                          ▼               ▼ (subscription)
                   ┌──────────────┐          ┌─────────────────┐  ┌──────────────┐
                   │  Sessions /  │          │  PostgreSQL 16  │  │  Claude      │
                   │  OAuth / OTP │          │  (Prisma ORM)   │  │  (AI gen +   │
                   └──────────────┘          └─────────────────┘  │  lead score) │
                                                                   └──────────────┘
```

---

## Project Structure

```
LahLahCard/
├── prisma/
│   ├── schema.prisma          # full data model (cards, CRM, analytics, teams)
│   └── seed.ts                # demo account + sample data
├── src/
│   ├── app/
│   │   ├── (marketing)/       # landing page
│   │   ├── (auth)/            # login / register
│   │   ├── (app)/             # dashboard, cards, crm, analytics, settings
│   │   ├── c/[slug]/          # public card page
│   │   └── api/               # route handlers (cards, leads, deals, ai, …)
│   ├── components/            # ui · card · builder · crm · marketing · app
│   ├── lib/                   # db, ai, vcf, qr, whatsapp, themes, validators
│   └── auth.ts               # Auth.js configuration
├── docker-compose.yml         # Postgres (+ optional full-stack profile)
├── Dockerfile                 # standalone production image
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js 22+
- Docker (for local Postgres) — or your own `DATABASE_URL`

### Installation

```bash
# 1. Clone
git clone https://github.com/alfredang/LahLahCard.git
cd LahLahCard

# 2. Install
npm install
cp .env.example .env          # set AUTH_SECRET: openssl rand -base64 32

# 3. Start the database (Postgres on host port 5434)
docker compose up -d db

# 4. Migrate + seed demo data
npm run setup

# 5. Run
npm run dev
```

Open **http://localhost:3000**

|                      |                                      |
| -------------------- | ------------------------------------ |
| **Demo login**       | `demo@tapcard.app` / `password123`   |
| **Demo public card** | http://localhost:3000/c/jordan-avery |

> Email OTP codes are printed to the **server console** in dev (no email server required).

### AI (Claude Agent SDK — subscription, not an API key)

AI features run through `@anthropic-ai/claude-agent-sdk`, which uses your **Claude subscription**
via the logged-in Claude credentials — **never an `ANTHROPIC_API_KEY`**.

- **Local dev:** if you're logged into Claude Code, it just works.
- **Headless / production:** run `claude setup-token` and set `CLAUDE_CODE_OAUTH_TOKEN`. The `claude`
  CLI must be present in the runtime (see the commented line in the `Dockerfile`).
- **No credential?** Every AI feature **degrades gracefully** to a sensible templated result.

---

## Deployment

### Docker (full stack)

```bash
AUTH_SECRET=$(openssl rand -base64 32) docker compose --profile full up --build
```

Runs Postgres + the app (Next.js standalone output) together.

### Coolify / Vercel

- **Coolify:** point it at this repo; it builds the `Dockerfile`. Provision a PostgreSQL resource and
  set `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`. Run `npx prisma migrate deploy` as a
  post-deploy/release command.
- **Vercel:** compatible (standalone build). Add a hosted Postgres (Neon/Supabase), set the env vars,
  and add `prisma migrate deploy` to the build.

### Environment variables

See [`.env.example`](./.env.example). Key ones: `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`,
`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, the optional
`MICROSOFT_/LINKEDIN_CLIENT_ID/SECRET`, and `CLAUDE_CODE_OAUTH_TOKEN`.

**Enabling LinkedIn photos.** Create an app at [linkedin.com/developers](https://www.linkedin.com/developers/apps), add the
**Sign In with LinkedIn using OpenID Connect** product, and register both redirect URLs:
`https://<your-domain>/api/auth/callback/linkedin` (web) and `https://<your-domain>/api/mobile/linkedin/callback` (apps).
Set `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET` and redeploy; "Use my LinkedIn photo" then appears on the web and in both apps.

### Sign-in

Three ways in, on web and mobile alike. All resolve to the same account for a given
email address.

| Method            | Web                                        | Mobile                                         |
| ----------------- | ------------------------------------------ | ---------------------------------------------- |
| **Password**      | `signIn("password")` → session cookie      | `POST /api/mobile/login` → bearer token        |
| **One-time code** | `POST /api/otp` → `signIn("otp")`          | `POST /api/mobile/otp/request` → `/verify`     |
| **Google**        | Auth.js `google` provider → session cookie | `POST /api/mobile/oauth/google` → bearer token |

Codes and social sign-on create the account on first use; only the password route needs
an explicit sign-up (`/register` → `POST /api/register`). Accounts created by code or by
Google have `User.password` null and can't use the password tab until one is set — there
is no reset flow, so a one-time code is also the account-recovery path.

**Enabling Google.** Step-by-step walkthrough: [`docs/GOOGLE_SIGNIN_SETUP.md`](./docs/GOOGLE_SIGNIN_SETUP.md). In short, create an OAuth client in the [Google Cloud Console](https://console.cloud.google.com/auth/clients):

- **Web** — authorized redirect URI `https://<your-domain>/api/auth/callback/google` (and
  `http://localhost:3000/api/auth/callback/google` for dev). Put the pair in `GOOGLE_CLIENT_ID` /
  `GOOGLE_CLIENT_SECRET`. The button appears on `/login` automatically once both are set.
- **iOS / Android** — create a client per platform. The native SDK returns an ID token; the app posts
  it as `{ "idToken": "..." }` to `/api/mobile/oauth/google`. List those platform client IDs,
  comma-separated, in `GOOGLE_MOBILE_CLIENT_IDS` — the server checks the token's `aud` against them
  and **refuses all native sign-ins while that variable is unset**, since without it any Google app's
  token would be accepted.

---

## Scripts

| Script               | Description                          |
| -------------------- | ------------------------------------ |
| `npm run dev`        | Start the dev server                 |
| `npm run build`      | `prisma generate` + production build |
| `npm run setup`      | Migrate + seed                       |
| `npm run db:migrate` | Create/apply a migration             |
| `npm run db:seed`    | Seed demo data                       |
| `npm run db:studio`  | Open Prisma Studio                   |
| `npm run format`     | Prettier                             |

---

## Contributing

Contributions are welcome!

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m "feat: add amazing feature"`
4. Push the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

For questions and ideas, open an [issue](https://github.com/alfredang/LahLahCard/issues).

---

## Developed By

**[Tertiary Infotech Academy Pte Ltd](https://www.tertiaryinfotech.com/)**

---

## Acknowledgements

- [Next.js](https://nextjs.org) · [Prisma](https://www.prisma.io) · [Auth.js](https://authjs.dev) · [Tailwind CSS](https://tailwindcss.com)
- [Anthropic Claude](https://www.anthropic.com) via the Claude Agent SDK
- [dnd-kit](https://dndkit.com), [lucide](https://lucide.dev), [qrcode](https://github.com/soldair/node-qrcode)
- Inspired by [Blinq](https://blinq.me) and [CLDY](https://manage.cldy.com)

---

<div align="center">

⭐ If you find this useful, please star the repo!

Built as a modern alternative to Blinq and CLDY — focused on simplicity, speed, mobile usability,
lead generation, and CRM.

</div>

<!-- deploy test: 2026-06-21 -->

