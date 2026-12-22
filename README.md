# Northstar School Workspace

A fresh React and TypeScript foundation for a modular school management system. The current implementation includes a responsive blue, navy, red, and purple theme; a dashboard with school metrics, upcoming activity, and workspace shortcuts; tab-style navigation for all 21 modules; and workspace outlines.

## Development

```sh
npm install
npm run dev
```

## Validation

```sh
npm run build
npm run lint
```

## Vercel deployment

The root `vercel.json` configures Vercel to run `npm run build`, publish the Vite `dist` directory, and serve the SPA entry point for client-side routes.

## Current scope

This phase is frontend structure and navigation only. Firebase, database persistence, authentication, role enforcement, and live school records are not connected. Dashboard metrics intentionally show an unavailable state rather than sample school data. Module pages describe their planned workflows and do not claim to save or update records.
