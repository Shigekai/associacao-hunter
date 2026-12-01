# Documentation

- **Evergreen reference:** document conventions, architecture, and non-obvious behavior. Keep task boards, TODOs, open questions, and changelog narration out of `docs/`.
- **Lean:** record only what the code and config files do not make obvious.
- **Scannable:** lead with the point; use short headings, bullets, and compact tables instead of dense paragraphs or oversized table cells.
- **Concise:** short sentences, no filler.
- **English:** write all repository documentation in English. Local gitignored task specs in `.claude/specs/` follow the task workflow language.
- **No comments in code:** explain constraints, browser quirks, and workarounds in `docs/`, not inline. Tool directives (`// @vitest-environment`, `eslint-disable`) are not comments and stay.
