# SAC Savings — Member Portal

A member self-service portal for a savings and credit cooperative (SACCO). Members can view their accounts, loans, repayment schedules and statements in one place.

> **Status:** prototype. Members, password hashes, the session and the ledger of confirmed transactions are stored in the browser's localStorage — this is **not secure** and must be replaced with a server API before real use.
>
> Demo accounts: `admin@example.com` / `admin1234` (admin) and e.g. `paul.banumba@example.com` / `member1234` (member).

## Features

- **Overview** — the signed-in member's balance, deposits, withdrawals and recent transactions
- **Statement** — every confirmed transaction with a running balance, filters, CSV export and print support
- **Profile** — member details and password change
- **Sign in** — email and password sign-in
- **Admin · Statement import** (`/admin/imports`) — reads large bank statement PDFs in the browser, rebuilds the Debit/Credit/Balance table from column positions and verifies every running balance with exact integer maths. Each row gets an owner (member or charge) matched from phone numbers and names; admins can change it from a dropdown (applied to all rows from the same sender), confirm rows individually or in bulk (confirmed rows are posted straight to the member's Overview and Statement; re-importing a statement never double-posts), and see per-member and per-charge credit/debit totals on the Allocations tab
- **Admin · Members** (`/admin/members`) — sign-in accounts with name, email, phones, role (member/admin) and password; admins can reset any member's password; supports pasting rows from a spreadsheet
- **Roles** — members sign in to their own portal; admins land in the admin console and can switch between portals from the account menu
- Responsive layout with sidebar navigation and a mobile drawer

## Tech stack

- [Next.js](https://nextjs.org) 16 (App Router, Turbopack)
- [React](https://react.dev) 19
- [TypeScript](https://www.typescriptlang.org) 5
- [Tailwind CSS](https://tailwindcss.com) 4
- ESLint 10 with `eslint-config-next`
- [pdf.js](https://mozilla.github.io/pdf.js/) (`pdfjs-dist`) for PDF text extraction in a web worker
- [TanStack Virtual](https://tanstack.com/virtual) for rendering thousands of statement rows

## Getting started

### Prerequisites

- Node.js 20 or later
- npm

### Install and run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign in at [http://localhost:3000/sign-in](http://localhost:3000/sign-in) with one of the demo accounts above.

### Scripts

| Command         | Description                          |
| --------------- | ------------------------------------ |
| `npm run dev`   | Start the development server         |
| `npm run build` | Create a production build            |
| `npm run start` | Serve the production build           |
| `npm run lint`  | Run ESLint                           |

## Project structure

```
app/
  (app)/          Authenticated pages: overview, accounts, loans, statements, profile
  (admin)/admin/  Admin pages: statement import, members
  (auth)/         Sign-in page
  layout.tsx      Root layout, fonts and metadata
  globals.css     Global styles and Tailwind setup
components/
  admin/          Statement importer, extracted rows table, member management
  member/         Member overview, statement and profile
  auth/           Sign-in form
  data-table/     Reusable table with filters, column headers and CSV export
  layout/         Header, sidebar, mobile drawer, navigation and user menu
  transactions/   Transaction and statement tables
  ui/             Shared UI primitives (buttons, cards, badges, fields, etc.)
lib/
  data.ts         Navigation items, route constants and demo member accounts
  format.ts       Currency (UGX) and date formatting
  statements.ts   Money in/out totals
  ledger/         Confirmed transactions posted to members (store.ts) and each member's statement (member.ts)
  table.ts        Table sorting and filtering helpers
  csv.ts          CSV export helpers
  navigation.ts   Active-route helpers
  statement-import/  PDF reading (pdf.ts), column layout (layout.ts), exact money extraction and balance checks (extract.ts)
  members/        Owner matching by phone, name and recognition strings (match.ts); member storage (store.ts)
types/            Shared TypeScript types
```

## Configuration notes

- Amounts are formatted in Ugandan shillings (`UGX`) via [`lib/format.ts`](lib/format.ts).
- Navigation items are defined in [`lib/data.ts`](lib/data.ts) (`navItems`).
- The path alias `@/` maps to the project root (see [`tsconfig.json`](tsconfig.json)).

## Roadmap

- Move members, passwords and sessions to a server (hashed passwords, HTTP-only session cookies)
- Replace mock data with API-backed data (admin members are currently stored in browser localStorage)
- Add tests

## Deployment

Build with `npm run build` and serve with `npm run start`, or deploy to any platform that supports Next.js (e.g. [Vercel](https://vercel.com)).


Account	Email	Password
Admin	admin@example.com	admin1234
Members	paul.banumba@example.com, muhamad.wanadi@example.com, sarah.nakato@example.com, james.okello@example.com, grace.akello@example.com	member1234 (same for all five)