# Documentation Guide

Standards for writing and maintaining repository documentation (`CLAUDE.md` and `docs/`) so it stays accurate, concise, and easy to scan for both humans and coding agents.

## Scope and boundaries

- **Evergreen reference only:** document conventions, architecture, domain rules, and non-obvious behavior. Keep task boards, TODOs, open questions, unfinished-feature gap lists, gitignored spec IDs, and past-tense changelog narration out of `docs/`.
- **No comments in code:** record constraints, browser quirks, and framework workarounds in `docs/` rather than inline. Tool directives (`// @vitest-environment`, `eslint-disable`) are not comments and stay.
- **English:** write all tracked documentation in English. Local gitignored task specs in `.claude/specs/` follow the task workflow language.
- **Do not mirror the obvious:** leave facts directly readable from `package.json`, config files, or code structure to the codebase itself. Document the *why*, the unwritten convention, and the gotcha.

## Writing for legibility

- **Lead with the point:** use short, present-tense sentences with no filler.
- **Group by concern:** use clear `##` and `###` headings instead of long flat bullet lists.
- **Pick the right format:**
  - Use **tables** only for compact, single-line mappings (conventions, route/file maps, short case → approach lookups).
  - Use **bold-lead bullet lists** when items need two or more sentences — never pack multi-sentence paragraphs into narrow table cells.
- **Single source of truth:** keep each rule or explanation in one owning document and reference it from other files rather than repeating it.
- **Prefer positive phrasing:** state the target convention directly; when a hard prohibition is necessary, pair it with the preferred alternative.

## Maintaining `CLAUDE.md`

`CLAUDE.md` is loaded into agent context on every turn, so it must stay compact:

- Separate **Documentation pointers**, **Project layout**, and **Runtime and workflow**.
- Give each doc pointer a concrete **"Read when"** trigger so readers open the doc only when working on that branch of the codebase.
- Push detailed conventions, screen behaviors, and test recipes into `docs/` (progressive disclosure) rather than inlining them in `CLAUDE.md`.

## Keeping docs up to date

- **Update with the change:** whenever code adds a convention, browser/framework quirk, schema change, or architectural trade-off, update the owning doc in the same branch.
- **Edit in place, in present tense:** replace outdated statements directly instead of appending "previously X, now Y" or duplicating entries chronologically.
- **Prune sediment periodically:** remove resolved caveats, stale paths, and obsolete workarounds, and verify referenced paths and commands against the repo.

### Where to document changes

| Change | Target file |
|---|---|
| Documentation standards or doc layout | `docs/reference/documentation.md` (and `CLAUDE.md` if adding/moving a doc) |
| Naming rules (files, symbols, routes, DB, UI language) | `docs/naming.md` |
| Tokens, Tailwind config, animations, visual patterns | `docs/styling.md` |
| Test strategy, shared mocks, Vitest/jsdom/Playwright quirks | `docs/testing.md` |
| Frontend data flow, screen behavior, modal/form/browser quirks | `docs/frontend.md` |
| Schema, migrations/deviations from BD1, seed rules, SQL recipes | `docs/database.md` |
| Architectural trade-offs and design rationale (report reference) | `docs/diary.md` |
| Academic requirements, deliverables, or grading criteria | `docs/assignment.md` |
