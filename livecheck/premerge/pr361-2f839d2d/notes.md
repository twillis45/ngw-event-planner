# #361 pre-merge (2f839d2d): "The spread" is now "Food & drinks" — PASS

- **Sets run:** full, with run.cjs using `EXTRA_QS='&guests=old'`, plus section:Food (section-check and workflow-check in both apps).
- **run.cjs: 5 failing steps, all "menu lacks: The spread & shopping".**
  - These are the probe's fixed name list, not the site. The section opens under its new name: run.cjs's openSection already matched either name, and the Food steps passed.
  - run.cjs's menu check now accepts either name too.
  - run.cjs wrote its folder as `unknown-…`; it's moved into `run-out/`.
- **section:Food:** the section opens in both apps at 390 and 1194, and every control pressed reports no errors.
- **Workflow:** 0 questions and 21/20 controls at 390/1194. That is identical to live `spread|Food` today, so the rename didn't change it. (Food is not a one-question flow yet. That isn't new, and isn't in this PR's scope.)
- **Everything else matches live:**
  - sheets-esc: the same 13 known BAD lines.
  - invite (both apps), e2e, kit probes: clean.
