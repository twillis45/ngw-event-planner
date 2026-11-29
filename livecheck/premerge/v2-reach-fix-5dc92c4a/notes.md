# v2-reach-fix pre-merge (5dc92c4a): "Add how to reach them" opens the guest — PASS

- **guests-e2e, hostv2 and hostv4 at 390 and 1194:**
  1. Add 3 names with no contact details.
  2. "I already sent it another way".
  3. Mark Ada Coming.
  4. Press "Add how to reach them".
- **In all 4 cases:**
  - Bo Reed (the first silent guest) opens.
  - It opens as a sheet at 390 and as a pane at 1194.
  - The cursor is in Phone; the email and phone fields are visible.
  - 0 page errors. Before the fix: "Cannot read properties of undefined (reading 'id')".
- The rest of the path is unchanged: The count, then Lock the count after Dec 9.
- **signedout-kit, guests-kit, replies:** clean. The only blocked calls are the known signed-out 401 reads; no writes went out.
