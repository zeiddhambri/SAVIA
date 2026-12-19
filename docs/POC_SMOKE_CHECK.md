# SAVIA — Investor POC preflight

This check makes the live-demo readiness reproducible. It does not seed or alter learner data.

## Run locally

```bash
npm run poc:smoke
```

Against a deployed demo:

```bash
npm run poc:smoke -- --url=https://YOUR-DEMO-HOST
```

The default run checks:
- API health;
- public CP / French curriculum catalogue;
- public gamification preview;
- presence of the server-side `GEMINI_API_KEY`.

A configured key is **not** proof that Google accepts it or that generation works. The status endpoint reports configuration only.

## Exercise real Gemini calls

```bash
npm run poc:smoke -- --url=https://YOUR-DEMO-HOST --live-ai
```

This sends one fictitious CP-level tutor question and one short French-vowel resource-generation request. It may incur Gemini usage charges. Run it against the investor demo deployment, not a production learner environment. No learner identity or personal data is sent.

## Release gate

Do not describe the AI tutor or resource generator as live until both live checks pass against the exact URL that will be shown to investors. Save the terminal output with the demo evidence. A successful API preflight does not prove the frontend's Firebase sign-in flow, every role dashboard, or 24/7 worker execution; those require separate end-to-end checks.
