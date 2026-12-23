# Payment History refinements

## Scope
Update only the Payment History experience on the Repayments screen. Keep Overdue, Upcoming, Completed, navigation, spacing, typography, and Fina styling unchanged.

## Changes
- Replace the Receipt column with Action and use a Details button on desktop and mobile.
- Open a focused payment-details dialog showing Fina reference, optional external transaction reference, orders, method, date, amount, status, and secondary status reason.
- Show downloadable convenience-fee invoices only for successful payments; processing and failed payments show their status context without invoice actions.
- Keep Orders limited to order IDs, summarize multiple orders as the first ID plus “+ N more,” and let that interaction open the order list.
- Make payment references copyable and clearly styled as Fina references.
- Right-align and consistently format all amounts as `SAR 0,000.00`.
- Expand the status model for Successful, Processing, Failed, Refunded, and Partially refunded while preserving existing pill styling.
- Switch the Payment History search placeholder and continue matching both Fina payment reference and order ID.
- Make the existing filter dialog context-aware: Payment History gets status, method, date, custom date range, and min/max amount filters; other tabs retain their current repayment filters.

## Validation
- Verify search, filter counts, clear/apply behavior, order expansion, reference copy, details dialog, and successful-only invoice access.
- Check desktop and mobile layouts and confirm the other three repayment tabs remain unchanged.
- Confirm the preview builds without errors.

## Technical details
- Keep data local to the existing demo screen and extend the current payment record type with optional gateway reference and invoice metadata.
- Reuse existing Fina buttons and semantic styling; use the current responsive drawer/dialog pattern.
- Use the existing payment data to populate complete details rather than introducing backend changes.
