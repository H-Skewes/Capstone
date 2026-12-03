# Phishing Spot

Phishing Spot is a React and TypeScript dashboard for reviewing analyzed emails. The homepage shows verdict totals, daily analysis activity, and a case list with risk scores and verdict reasons.

## Run locally

Use Node.js 24 and pnpm 11. From the repository root:

```sh
cd Dashboard/frontend
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Webpack. The homepage starts with a seven-day view and shows flagged cases by default. Change the date range or verdict filter, or select an email subject to open its case details.

To build a static preview, run `pnpm build` from `Dashboard/frontend`. Open the generated `dist/index.html` in a browser.

## API configuration

The current frontend requires no API URL, credentials, or environment variables. The **Sample data** label indicates that the page is using fictional cases from [the demo fixture](frontend/src/fixtures/sampleCases.ts). You can run the preview without the backend.

Live results require a backend case endpoint. When that endpoint is available, [setup.md](docs/setup.md) will document how to start the backend, configure the frontend connection, and verify that live results appear. [api-contract.md](docs/api-contract.md) will describe the endpoint and its response format.
