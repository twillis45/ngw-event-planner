## December 9, 2026: the depth look, phase 3a, money and the day (branch `neu-phase3-money`, stacked on #552, not merged)

Behind `?neu=1`:
- **Money that moves is a hold everywhere,** not only on the step (P1). On a vendor, "Mark deposit paid" and "Mark paid in full" are holds. Un-marking "Paid in full" stays one tap.
- **Money styles** (`neu-money.css`): a money chip that has moved sits pressed in, and one still owed is raised.
- **The Day** (`neu-money.css`): the head is a raised plate, the rows are keys (a finished one pressed in), "more" is a carved well, and the day's action is the lit key.
- **Test:** `hostv2/test/moneyThatMovesIsAHold.test.mjs`. The scope and no-colour-literal checks were run by hand with node.
- **Not in 3a, needs real components (3b):** the Day dial (P2), the calendar rail (P3) and the money well (a meter of spent vs. budget). Note: P2 and P3 were approved on 12/8 but never built. Only P1 (hold to pay + the lights) shipped in #540.

