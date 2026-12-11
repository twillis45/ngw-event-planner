## 2026-12-11 · neu-order-not-booking

- An order is not a booking (owner 6:15: "A Pizza Hut or Chipotle order doesn't need deposits and crazy communication and needs maybe how to order from locally. And contact info."). One rule, `src/lib/orderVendor.js` `isOrderVendor()`: a food vendor that is a known chain, or whose category/notes say restaurant, takeout, pickup or delivery, or `serviceMode` pickup/delivery/order. `serviceMode: 'service'` or "full-service/on-site/staffed" words keep it a caterer.
- Read by: obligations (no COI/deposit/contract; one "set a pickup or delivery time"), COI requirement (not needed, after the explicit status and the venue's words), challenge axes, next action, planning rows, required questions (four order questions), silent/uncontacted lists, accountability promises.
- Vendor sheet: "How to order" with phone, email, ordering link and Pickup/Delivery; no contact person and no contract row for an order.
- Test: `src/lib/__tests__/anOrderIsNotABooking.test.js` (4). coiLogic/vendorContact/vendorObligations pass counts unchanged.
