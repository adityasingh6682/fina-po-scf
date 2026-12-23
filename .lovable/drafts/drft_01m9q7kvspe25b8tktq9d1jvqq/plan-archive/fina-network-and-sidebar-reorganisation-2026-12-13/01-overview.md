# FINA Network and sidebar reorganisation

Add supplier discovery and requirement sourcing under Suppliers, and regroup the sidebar, without touching the Dashboard, Repayments or the Create PO flow.

## What stays untouched

- Dashboard, Credit Overview, Actions Due, Invoices Ready, Repayments.
- `+ Create PO` keeps opening the existing Create PO flow directly. No Purchase Order vs Invoice Financing chooser.
- PO detail pages, revision, authorize payment, confirm delivery and cancel flows.

## Left out from the reference design

- Its single-page Orders tabs and `+ New Order` popup.
- The "Get SAR 50 credits — Nominate Supplier" banner and popup.
- The word "Factoring" — only "Invoice Financing" is used.
- "Review quotes" and "Pay with FINA" steps.

## Navigation

```text
Dashboard
Orders ▾
   Purchase Orders        (Self Initiated | Account Manager tabs inside)
   Invoice Financing      (new list, receipt icon)
   BNPL Orders            (existing screen)
Repayments
Suppliers ▾
   My Suppliers           (Self | Assisted tabs inside)
   FINA Network           (Explore Suppliers | My Requests tabs inside)
```

- Orders and Suppliers both expand in the sidebar and open automatically when one of their screens is active.
- Collapsed sidebar (tablet default): the Orders and Suppliers icons expand the sidebar and open their group, as Orders does today.
- Phone: the bottom bar keeps its four items. The Orders page title switcher lists Purchase Orders, Invoice Financing and BNPL Orders; the Suppliers page title gets the same switcher for My Suppliers and FINA Network.
- The guided tour keeps its current steps and targets.

## Purchase Orders screen

- One screen titled "Purchase Orders" with two in-screen tabs: Self Initiated and Account Manager (with counts).
- The existing status tabs (All, In Progress, Order Fulfilled, Rejected), In Progress chips, search, filters, pagination and phone cards stay below, applied to the chosen tab.
- Existing links from repayments, supplier profile and PO detail keep landing on the right tab.

## Invoice Financing screen (new)

- A simple list in the same style as the other order lists: reference, supplier, amount, date, status; search; cards on phones.
- Sample rows only, read-only. No create flow in this round.

## My Suppliers screen

- Renamed "My Suppliers", with two in-screen tabs: Self and Assisted (with counts). The "Account Manager" tag becomes "Assisted".
- Search, `+ Add Supplier`, phone cards and the supplier profile page stay as they are.

## FINA Network screen (new)

Header: title, short description, available-credit pill and primary `+ Share Requirement`. Two tabs: Explore Suppliers (default) and My Requests (count).

Explore Suppliers
- Search "Search suppliers by name, city, or category..." plus a City dropdown. Search matches name, category, city/address and phone only.
- Dark green banner "Looking for specific items? Let FINA find the supplier." with `Share Requirements →`.
- 2×2 category grid with live counts: Food & Beverage, Retail, Manufacturing, All Categories.
- Picking a category or searching shows the supplier list, with search, city and category chips pinned on top and a Reset.
- Supplier card: initials avatar, name, FINA Verified badge, category, full address, phone.
- No results: primary `Share Requirement with FINA`.

Supplier profile
- Name, FINA Verified, category, address, phone.
- `Request Quote` (primary) opens the requirement flow with this supplier locked.
- `Contact Supplier` (secondary) is a phone link that opens the dialer.

My Requests
- Each request: reference, type pill (FINA Sourcing or Quote Request with supplier name), status (With FINA team / Resubmitted), item summary, submitted and updated times, `Edit & Resubmit`.
- Tapping a request opens its status view.

## Requirement flow (shared by Share Requirement and Request Quote)

1. Method picker: the existing two-card Create PO popup layout with "Via Quotation Upload" (Recommended, primary) and "Via Manual Entry" (secondary). On phones it opens as the first step screen, as Create PO does. A locked supplier banner shows on top when started from a profile.
2. Quotation upload: the existing Create PO upload area, preview and camera, titled "Upload Quotation to Auto-fill". After reading, the form opens pre-filled. If reading fails, the file stays attached and the form opens empty with a notice.
3. Requirement Details:
   - Requirement Title (optional) and Expected Delivery Date (optional, whole request only).
   - Line items in the existing expandable item layout: SKU / Product Name*, Quantity*, UOM (default pcs), Desired Unit Price / Min (optional), Max Unit Price (optional). Add item, bin icon, folded summary line.
   - Live estimated total range at the bottom; "Open to supplier pricing" when no prices are given.
   - Delivery Location: new saved-address picker — last-used address preselected, Change opens the saved list with add, edit and delete (popup on desktop, drawer on phones).
   - Additional Notes (optional, 500 characters, with counter).
   - Submit stays greyed until at least one item has a name and quantity; clicking it anyway reveals the missing fields, as on Order Details.
4. Status view: reference `REQ-YYYY-NNNN`, timeline (Request submitted ✓ → FINA team sourcing & review ● → Direct follow-up with pricing ○), full summary, `Edit & Resubmit`, plus Explore Suppliers and View My Requests.

Edit & Resubmit reopens the form filled with that request, the primary button reads "Update & Resubmit Request", the same record is updated and marked Resubmitted.

## Look and feel

- Built from the project's own theme: Fina green accent, existing cards, buttons, pills, tabs that fill the row on tablet/desktop and scroll on phones, dark mode included. The reference file's olive values and emoji icons are replaced by the project's tokens and icon set.
- Phones: cards instead of tables, primary action pinned at the bottom on the form and profile.

## Technical details

- Routes (flat files): `fina-network.tsx` (tab, query, city, category in URL search), `network-supplier.$id.tsx`, `share-requirement.tsx` (search: `supplier`, `edit`, `method`), `requirement.$id.tsx`, `invoice-financing.tsx`. Each with its own head title.
- `Sidebar.tsx`: second expandable group for Suppliers; Orders children become Purchase Orders, Invoice Financing, BNPL Orders. `MobileChrome.tsx` active-state rules extended. `OrderViewSwitcher.tsx` generalised into one title switcher used by Orders and Suppliers.
- `purchase-orders.tsx`: `initiator` search param kept (defaults to self) and drives the new in-screen tabs, so existing deep links keep working.
- `suppliers.tsx`: `tab` search param (self | assisted).
- `src/lib/fina-network.ts`: network suppliers, categories, search/city/category filtering and counts.
- `src/lib/requirements.ts`: request type, session-scoped store (same pattern as `submitted-pos.ts`), reference generation, validation, estimated min/max total, in-place resubmit. Focused bun tests for search matching, totals range, validation and resubmit.
- `src/lib/saved-addresses.ts`: session-scoped saved addresses with last-used tracking.
- Components: `RequirementMethodDialog` (reuses the Create PO dialog card layout, extracted so both share it), `RequirementItems` (reuses the Order Details accordion row structure and `FormField`), `SavedAddressPicker`, `RequirementTimeline`. Upload step reuses `FilePreview` and `CameraCapture`.
- No backend: all data is sample or session-only, like the rest of the prototype. Available credit pill reuses the dashboard's figure.
- AGENTS.md gets rules for the shared requirement store and saved-address module; memory gets the "never say Factoring" and no-Nominate-Supplier rules.

## Optional ideas

- Use the saved-address picker in Create PO's Delivery Details too.
- Add a FINA Network step to the guided tour.
- "Create PO" shortcut from a request once pricing is agreed.
