# SAC Savings — Member Portal

A member self-service portal for a savings and credit cooperative (SACCO). Members can view their accounts, loans, repayment schedules and statements in one place.

> **Status:** UI prototype. All data is mocked in [`lib/data.ts`](lib/data.ts) and sign-in is not yet connected to a backend.

## Features

- **Overview** — balances, savings goals, dividends and recent activity at a glance
- **Accounts** — account list with filterable, sortable transaction tables
- **Loans** — loan summary, progress and a computed repayment schedule
- **Statements** — transaction statements and a downloadable statement archive, with CSV export and print support
- **Profile** — member details, next of kin and security settings
- **Sign in** — member-number and password sign-in screen
- Responsive layout with sidebar navigation and a mobile drawer

## Tech stack

- [Next.js](https://nextjs.org) 16 (App Router, Turbopack)
- [React](https://react.dev) 19
- [TypeScript](https://www.typescriptlang.org) 5
- [Tailwind CSS](https://tailwindcss.com) 4
- ESLint 10 with `eslint-config-next`

## Getting started

### Prerequisites

- Node.js 20 or later
- npm

### Install and run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use [http://localhost:3000/sign-in](http://localhost:3000/sign-in) to view the sign-in screen.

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
  (auth)/         Sign-in page
  layout.tsx      Root layout, fonts and metadata
  globals.css     Global styles and Tailwind setup
components/
  accounts/       Account tables
  auth/           Sign-in form
  data-table/     Reusable table with filters, column headers and CSV export
  layout/         Header, sidebar, mobile drawer, navigation and user menu
  loans/          Repayment schedule table
  transactions/   Transaction, statement and archive tables
  ui/             Shared UI primitives (buttons, cards, badges, fields, etc.)
lib/
  data.ts         Mock member, account, loan and transaction data; navigation items
  format.ts       Currency (UGX) and date formatting
  loans.ts        Loan payment and amortization schedule calculations
  statements.ts   Statement helpers
  table.ts        Table sorting and filtering helpers
  csv.ts          CSV export helpers
  navigation.ts   Active-route helpers
types/            Shared TypeScript types
```

## Configuration notes

- Amounts are formatted in Ugandan shillings (`UGX`) via [`lib/format.ts`](lib/format.ts).
- Navigation items are defined in [`lib/data.ts`](lib/data.ts) (`navItems`).
- The path alias `@/` maps to the project root (see [`tsconfig.json`](tsconfig.json)).

## Roadmap

- Connect sign-in to a real authentication provider
- Replace mock data with API-backed data
- Add tests

## Deployment

Build with `npm run build` and serve with `npm run start`, or deploy to any platform that supports Next.js (e.g. [Vercel](https://vercel.com)).