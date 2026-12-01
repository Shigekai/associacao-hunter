# Assignment — BD2, Part 01: Application

Academic reference for UNESP Banco de Dados II (`trabalho-banco-de-dados02.pdf`): build an application on top of the Hunter × Hunter database designed in BD1 (Grupo L).

## Requirements

| # | Requirement | Implementation |
|---|---|---|
| R1 | App connected to a cloud database | PostgreSQL ≥ 15 on Neon |
| R2 | Queries with joins and conditions | Domain queries only; no per-table `SELECT *` screens |
| R3 | Practical purpose | Hunter Association registry to search, inspect, and register hunters and their Nen |
| R4 | Theme A (statistical dashboard) or Theme B (complex search + data insertion) | **Theme B** (Node.js): multi-filter hunter search and token-protected character registration |
| R5 | Hosted online | Vercel (frontend) and Render (backend) |

## Deliverables

- GitHub repository URL.
- Live application URL.
- Built directly on the BD1 relational model (translated to English, structure preserved).

## Grading criteria

1. Requirements met.
2. Database integration.
3. Effective use of the database to serve the application.
4. Recommended stack (Node.js, Express, Render, Neon, or equivalents).
5. User experience and usefulness.
