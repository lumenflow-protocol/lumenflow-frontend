# Contributing to lumenflow-frontend

This repo contains the Next.js dApp for LumenFlow — the interface for creating streams, viewing live balances, and managing withdrawals on Stellar.

---

## Prerequisites

- Node.js 24 LTS (24.11+)
- Bun 1.4.5 (pinned in `package.json`)
- [Freighter](https://freighter.app) browser extension for wallet testing
- A running `lumenflow-backend` instance (for API calls)

---

## Development workflow

```bash
# Clone
git clone https://github.com/lumenflow-protocol/lumenflow-frontend.git
cd lumenflow-frontend

# Install dependencies
bun install --frozen-lockfile

# Configure environment
cp .env.example .env.local
# Edit .env.local — set NEXT_PUBLIC_STREAM_CONTRACT_ID and NEXT_PUBLIC_API_URL

# Start dev server
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser with Freighter installed.

---

## Where things live

```
components/
├── atoms/          — smallest reusable pieces (Badge, Button, ConnectButton)
├── molecules/      — composed components (StreamCard, StreamDetail, CreateStreamForm)
└── organisms/      — page-level sections (Navbar, StreamList)

hooks/              — React hooks (useWallet, useStream, useStreamBalance)
lib/                — non-React utilities (contract.ts, api.ts, constants.ts)
pages/              — Next.js routes
styles/             — globals.css (Tailwind base + custom utilities)
```

---

## Design system

| Token | Value | Usage |
|---|---|---|
| Brand violet | `#8B5CF6` | Primary actions, gradients |
| Accent cyan | `#06B6D4` | Gradient endpoint, accents |
| Background | `#08090e` | Page background |
| Surface | `#0f1117` | Cards and panels |

- Buttons use `bg-gradient-to-r from-violet-600 to-cyan-500`
- All new UI must work in the dark theme (light theme not supported)
- Follow the atoms → molecules → organisms hierarchy for new components

---

## Adding a new page

1. Create `pages/<route>.tsx`
2. Wrap content in the shared layout (navbar is in `_app.tsx`)
3. Add the route to the navbar links in `components/organisms/navbar/index.tsx` if needed
4. Run `bun run build` — must pass before opening a PR

---

## Adding a new component

1. Create a folder under the correct level (`atoms/`, `molecules/`, or `organisms/`)
2. Export from the folder's `index.tsx`
3. Add the export to the barrel `components/<level>/index.tsx`

---

## Branch naming

```
feat/stream-history-page
fix/balance-flicker-on-pause
ui/dashboard-empty-state
docs/hook-jsdoc
```

---

## Commit format

```
feat: add stream history page
fix: prevent balance flash on stream pause
ui: improve dashboard empty state design
chore: upgrade next to v14.1
```

---

## Opening a PR

- Target branch: `main`
- `bun run build` must pass with zero TypeScript errors
- Include screenshots for any UI changes
- Test with Freighter connected on Stellar testnet if touching wallet/contract code

---

For questions, open a GitHub Issue or Discussion.

## Reviewing dependency and tooling changes

Inspect the Files changed view before checking out an unfamiliar contribution. Review manifest scripts, new package sources, lifecycle permissions in `trustedDependencies`, the lockfile, editor tasks and workflow changes. Use a disposable environment without wallet keys or developer credentials when running a contribution. The Bun audit job reads the lockfile without installing packages.

Repository administrators should verify the build owners listed in `.github/CODEOWNERS` have write access, enable the dependency graph and private vulnerability reporting, and protect main with code-owner review and dismissal of stale approvals. Require the Frontend CI result and the dependency-review and audit jobs once those checks have run. Test the rule with a harmless tooling edit from a fork and a second commit after approval. Until private reporting is enabled, request a private contact from a maintainer before sharing sensitive details.

For public fork contributions, require maintainer approval before running workflows from outside collaborators. The metadata-only Contributor tooling review runs from the base branch and counts sensitive additions, deletions and renames without checking out the PR.

The Next ESLint plugins currently require ESLint 9 and TypeScript below 6.1. Recheck those peer ranges on the next framework upgrade. Use `bun run lint`, `bun run typecheck`, `bun run test`, and `bun run build`. After the build, install Chromium with `bunx --no-install playwright install chromium --only-shell` and run `bun run test:e2e`.
