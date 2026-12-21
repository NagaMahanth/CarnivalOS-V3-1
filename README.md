# CarnivalOS V3

An independent, responsive point-of-sale interface and local workflow demonstration.

## Current scope

The app includes an overview, order entry, Orders with acceptance and decline, a dedicated Payments section for Cash and UPI, inventory, reports, and settings. Customer details remain in the order draft when quantities change. Orders can move from accepted to ready to completed. Declining a pending order restores its portions.

There is no separate order-status tracking screen and no history deletion or reset feature.

**This build is a local demonstration.** It does not include Supabase integration, staff authentication, administrative access controls, or cross-device synchronization. Browser storage is local to the browser and is unsuitable for real customer information or concurrent event operations. Do not deploy this build for live sales.

## Run locally

Install Node.js 22 or newer. No package installation is required.

```sh
node scripts/serve.mjs
```

Open http://127.0.0.1:4173.

## Tests and build

```sh
node --test tests/*.test.mjs
node scripts/build.mjs
```

The build is written to `dist/`. Tests cover order totals, inventory changes, order transitions, payment confirmation, and customer-detail persistence in the interface.

## Demonstration deployment

The generated `dist/` directory can be served by a static hosting provider. The included `netlify.toml` defines the build command and publish directory for a demonstration deployment. Upload this folder's contents to a new repository, keeping the directory structure intact.

## Before a live deployment

A complete production release still needs a Supabase database and migrations, authenticated staff access, protected administrative operations, transactional order and payment handling, and real-time cross-device updates. These are not implemented in this package. A production deployment also needs integration testing against a configured Supabase project and simultaneous staff sessions.

## Data

Sample menu items and orders are stored in browser local storage. Use fictional customer details for demonstrations. Changes propagate between tabs in the same browser through browser storage events. Separate devices do not share data.
