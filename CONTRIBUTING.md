# Contributing to Sponsorship Checker

Thanks for your interest in contributing! This guide explains how to set up your environment, our workflow, and how to submit changes.

## Project Setup

Prerequisites:
- Node.js 18+
- Git

Install dependencies:
```bash
npm install
```

Build the extension:
```bash
npm run build
```

Load unpacked extension from the `dist` folder in your Chromium-based browser.

Useful scripts:
- `npm run build` — compile TypeScript to `dist`
- `npm run convert` — convert/update `sponsorshipList.json` from the CSV source

## Development Workflow

1. Fork and clone the repository.
2. Create a feature branch:
   ```bash
   git checkout -b feat/short-description
   ```
3. Make your changes. Keep code clear and readable; prefer explicit names and early returns.
4. Build locally and test the extension manually on supported sites.
5. Commit with a conventional-style message:
   - `feat: add new selector for Indeed`
   - `fix: prevent duplicate indicators`
   - `docs: update README quick start`
6. Push and open a Pull Request. Link any related issues and describe the change, rationale, and testing steps.

## Style Guidelines

- TypeScript only; avoid `any` where practical.
- Keep functions focused, add guard clauses, avoid deep nesting.
- Match existing formatting; prefer multi-line clarity over clever one-liners.

## Adding Site Support

- Update selectors in `src/contentScript.ts` within `getCompanySelectors()`.
- Test on multiple listings and detail views.
- Avoid overly broad selectors that may match non-company elements.

## Data Updates

- CSV source: `2025-06-24_-_Worker_and_Temporary_Worker.csv`
- Run `npm run convert` to regenerate `sponsorshipList.json`.
- Verify diffs to ensure only intended company entries changed.

## Reporting Issues

Please include:
- Browser and version
- Page URL(s)
- What happened vs expected
- Console logs if relevant
- Screenshots/GIFs where helpful

## Code of Conduct

By participating, you agree to abide by our `CODE_OF_CONDUCT.md`.

## License

By contributing, you agree that your contributions will be licensed under the Apache-2.0 License.
