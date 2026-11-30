# Documentation index

Read by responsibility. Each category has exactly one current source; plans,
review notes and logs are history and never carry current facts.

| Category | Location | Owns | Update when |
|---|---|---|---|
| Entry (agent routing + hard rules) | [`../AGENTS.md`](../AGENTS.md) | reading order, scrcpy CLI rules, session/device/process rules, i18n rules | rules or reading order change |
| Project intro | [`../README.md`](../README.md) (+ 6 `README_<locale>.md`) | what it is, features, quick start, project structure | user-facing behaviour or structure changes |
| User guide | [`../documents/`](../documents/) (7 locales) | end-user manual | UI features change |
| Architecture facts | [`architecture.md`](architecture.md) | processes, trust boundaries, device-status pipeline, session lifecycle, IPC contract, packaging | module boundaries, IPC or lifecycle change |
| Development & operations | [`development.md`](development.md) | environment, commands, verification gate, Tailwind/beUI workflow, patch checklist, i18n, release | commands, tooling or process change |
| Design system | [`design-system.md`](design-system.md) | tokens, component inventory, UI patterns, theme and sound policy, a11y baseline | UI conventions change |
| Plans (current tasks) | [`plans/`](plans/) | goal, work items, acceptance, test plan, phase log | task starts / changes / completes |
| Decisions | inside each plan's `Ruled out` and Phase log | why alternatives were rejected | when a decision is made |
| History / work records | `.devflow/` (gitignored), [`../CHANGELOG.md`](../CHANGELOG.md) | review notes, handoffs, changelog | append only |
| Third-party reference | [`../doc/`](../doc/) | vendored scrcpy upstream docs (tunnels, build, camera, …) | with scrcpy upgrades |

## Single sources

- Architecture facts only in `architecture.md`.
- Commands and gates only in `development.md`.
- UI rules only in `design-system.md`.
- Plan status only in `plans/*.md`.
- Hard rules only in `AGENTS.md`; it links here instead of repeating details.

## Status conventions

- Plans carry `- Status: draft | active | done | archived` and per-item `[ ] [~] [x] [?] [!] [–]`.
- Work items flip to `[x]` only after the plan's verification commands pass and the review record is archived under `.devflow/<plan>/`.
