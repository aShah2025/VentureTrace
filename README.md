# VentureTrace

Startup unit-economics and stress-test engine. Set seven inputs and see LTV, LTV:CAC, CAC payback, 24-month runway under three scenarios, a cohort payback matrix and a generated deal memo.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # financial engine tests
npm run typecheck
npm run lint
npm run build
```

- `lib/engine.ts`: the whole financial model, as pure functions
- `lib/memo.ts`: verdict rules and memo text
- `lib/presets.ts`: the four archetypes and the lever ranges
- `components/`: the interface

Built with Next.js, TypeScript, Tailwind CSS, Recharts and Lucide.
