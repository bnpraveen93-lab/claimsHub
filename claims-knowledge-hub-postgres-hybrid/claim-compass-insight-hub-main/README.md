# Claim Compass Insight Hub

Build the app described in the attached spec: "Project: ClaimIQ – AI-Powered Insurance Claims Intelligence". Follow the attached file in full (product vision, technology, visual design, layout, New Claim Analysis, analysis results sections A–F, the "Why NOT this match?" panel, no-match scenario, responsible-AI notices, interactions, demo experience with eight synthetic historical claims and three switchable demo scenarios, and final expectations).

Key constraints from the spec: React + TypeScript + Tailwind + Lucide, mock JSON data structured so it can later connect to a Python FastAPI backend; do not require Supabase, paid APIs or external authentication. ClaimIQ must never automatically approve, reject or determine claim payments. Build the actual working frontend, not a static mockup, with no decorative buttons that do nothing.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://claim-compass-insight-hub.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/74218496-93e3-4c91-a8ae-94fe14f96350).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Local Spring API integration

Set `VITE_CLAIMIQ_API_URL` to the local Spring Boot backend to load historical
claims and evidence. Deterministic matching remains available without enterprise
AI. The frontend calls the AI analysis endpoint when connected to the backend;
the backend's `CLAIMS_LLM_ENABLED` setting controls whether the model is used.

The enterprise API key must be configured only in the backend process as
`CLAIMS_LLM_API_KEY`. Never use a `VITE_` variable for secrets. The AI request
is explicit per analysis and uses cached historical embeddings; it is disabled
by default and makes no automatic retries.
