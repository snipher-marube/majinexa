# Engineering standards

Use uv and pnpm lockfiles. Review generated migrations and test upgrades against disposable PostGIS. Keep user-visible strings translatable and verify keyboard access.

Compatibility baseline for the initial checkout uses uv 0.13.14, Python 3.14 and Django 5.2 with psycopg 3. Node 26.15 and pnpm 10.34.10 drive Vite 8 and React 19. Prefer TypeScript 6.0 within the typescript-eslint 8 peer range. Defer MapLibre, Dexie and service workers to their integration milestones. Review upstream support before production.
