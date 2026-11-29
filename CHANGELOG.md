# Changelog

## v1.1.0 – 2026-11-29

- Migrate all 34 browser scripts to strict TypeScript, with explicit types for forms, browser events, request payloads, and service responses.
- Build the frontend with Node.js 24 in Docker. Existing page URLs and API endpoints continue to work.
- Add type checking, linting, and production asset tests to CI.
- Publish the [project overview](https://bvitriak.github.io/DepositOne/) on GitHub Pages. Run the interactive app locally with Docker Compose.
- Display contract numbers with a # prefix and wait for card data before restoring form values.
- Include the Python runtime and dependency updates already integrated into dev.
