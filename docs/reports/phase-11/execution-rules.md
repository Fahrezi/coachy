# Phase 11 Execution Rules

Final M1 phase: demo data generator + M1 hardening/acceptance.

- Max **4 feature cards**.
- Exact ISO start/end/duration in `time-log.md` for every agent call.
- Developer + QA test authoring parallel; QA writes tests only, stops; QA verifies after build.
- Per-feature QA cap: 50 Vitest, 15 `node --test` files, no mutation, no TZ matrix, no per-feature fresh clone.
- Feature QA updates only pins its feature breaks; PM pre-authorizes.
- One cross-phase guard re-pin pass at phase end, one fresh clone, one full regression, M1 report, phase gate, stop for owner.
- Scope: deterministic seeded demo generator + Load demo data button + M1 hardening checks (rules R01-R22 fire correctly, accept/reject/undo, export/import all fields, no network in M1, 2-year render <1s, AI-readiness checklist). No AI/Coach tab/network.
