# Naming

All identifiers and file names are descriptive English. User-facing content (database values and UI copy) is Portuguese.

| Scope | Convention | Notes / Examples |
|---|---|---|
| Variables, functions, non-component files | `camelCase` | `registerForm.ts`, `readFilters` |
| React components (and their files), TS types | `PascalCase` | `HunterCard.tsx`, `CharacterSheet` |
| Next.js special files | Framework names | `page.tsx`, `layout.tsx`, `route.ts`, `proxy.ts` |
| URL routes | Lowercase English | `/hunters/[hunterId]`, `/register` |
| API payloads | `camelCase` | Translated from database `snake_case` |
| Database tables and columns | `snake_case`, plural tables | PostgreSQL lowercases unquoted identifiers |
| Database keys | `id` (PK), `<entity>_id` or `<role>_id` (FK) | `owner_id`, `winner_id`; specializations reuse parent key (`nen_abilities.ability_id`) |
