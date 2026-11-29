# #358 re-check (de8e81a7, check-circle clip fix): PASS

- **calback, at 390 and 1194:** Back with "Add a date" open closes only that sheet and stays in Calendar (2 sheets → 1).
- **section:Calendar hostv2 at 390/834/1194/1440, dark and light:**
  - pressing every control gives 0 errors and 0 writes;
  - page floors are clean;
  - Back and Esc on "Add a date" both keep the section.
- **Nit, the same on 9b996036:** at 1440 the "Add a date" Cancel and Save are 72x32 and 58x32, under the 44px target the floors check uses.
  - At 390, 834 and 1194 they pass.
  - Desktop with a mouse; not a blocker.
