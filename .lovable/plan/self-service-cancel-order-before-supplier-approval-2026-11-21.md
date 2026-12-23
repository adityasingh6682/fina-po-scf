# Self-service "Cancel order" before supplier approval

Design-only prototype changes (no real backend), using the existing session-scoped order store.

## What the buyer will see

1. **PO detail page (status Awaiting Supplier only)**
   - New secondary "Cancel order" button in the action area (desktop header, right side; phone: pinned bottom bar as a secondary full-width button).
   - Hidden for every other status (Review Revision, Authorize Payment, Upload Invoice, Confirm Delivery, etc.).

2. **"Cancel this order?" confirmation** — dialog on desktop, drawer on phone
   - Short impact line: "The supplier hasn't approved this order yet. Cancelling withdraws it and releases your credit hold. This can't be undone."
   - Framed snapshot: PO reference, Supplier, Order principal (SAR), Credit hold released (SAR).
   - Actions: "Keep Order" (secondary) and "Cancel order" (destructive red).
   - Prototype-only demo switch inside the dialog: "Normal" / "Supplier approved meanwhile" to show the conflict case.

3. **After cancelling**
   - Status pill becomes **Cancelled** (neutral grey), timeline adds "Cancelled by buyer · before supplier approval".
   - Success banner on the page: "Order cancelled. SAR X credit hold released and the supplier has been notified."
   - No further actions on the page.

4. **Conflict case (supplier approved concurrently)**
   - Dialog closes, red alert banner: "This order can no longer be cancelled — the supplier approved it just now." Page refreshes into Authorize Payment (Pay Before Delivery) or Confirm Delivery (Pay After Delivery).

5. **Orders list**
   - Cancelled orders leave In Progress / Action needed / Awaiting Supplier and appear under the historical tab with a grey "Cancelled" pill (mobile cards and desktop table).

## Technical details
- Extend the revision-decision store (`src/lib/po-revisions.ts`) with a `cancelled` status plus `cancelledAt` and `cancellationStage: "pre_supplier_approval"`; add `canBuyerCancel(status)` (true only for Awaiting Supplier) with tests asserting only that state is eligible.
- New `CancelOrderFlow.tsx` (dialog/drawer via `useIsMobile`), wired into `po.$id.tsx`; map `cancelled` in `purchase-orders.tsx` labels, grouping and pill colours.
- Add the Cancelled status to the PO statuses memory.
