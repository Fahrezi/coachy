# Phase 10 Execution Rules

- Max **4 feature cards** (Phase 10 likely 2-3).
- Exact ISO start/end/duration in `time-log.md` for every agent call.
- Developer + QA test authoring parallel; QA writes tests only, stops; QA verifies after build.
- Per-feature QA cap: 50 Vitest, 15 `node --test` files, no mutation, no TZ matrix, no per-feature fresh clone.
- Feature QA updates only pins its feature breaks; PM pre-authorizes pins.
- One cross-phase guard re-pin pass at phase end, one fresh clone, one full regression, one phase report/gate, stop for owner.
- Scope: calendar `.ics` download only (RFC 5545, stable UIDs, VTIMEZONE, VALARM); no Google Calendar permission/sync.
