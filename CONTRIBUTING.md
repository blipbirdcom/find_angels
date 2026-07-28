# Contributing

## Setup

```bash
npm install
npm run build
npm test
```

## Commands

- `npm run dev -- <cmd>` — run the CLI via tsx
- `npm run demo` — offline fixture pipeline
- `npm run typecheck` — strict TypeScript check

## Guidelines

- Keep providers behind the `Provider` interface and normalize to `RawSignal`
- Add unit tests for filter and email parsing changes
- Do not commit `.env`, `*.db`, or `output/`
