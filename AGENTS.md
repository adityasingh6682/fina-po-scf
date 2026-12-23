<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep Create PO draft values in the parent flow and render order and delivery forms as separate steps, so back navigation preserves entered data.
- Initialize order and delivery preview fixtures together only when the upload source changes, so navigation preserves edits and manual entry stays blank; never present sample addresses as extracted data or invent exact pin coordinates.
- Keep line-item calculations in the browser-safe order-details module with focused tests, so the editable table uses one consistent currency calculation.
- Load Google Maps in the browser only through the connector's managed browser key (`VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_*`), and route all geocoding through the connector gateway from server functions — the browser key is not authorized for Geocoding/Places.
- Share the pending Google Maps script promise on window across remounts and hot updates, and keep its callback independent of picker cleanup to prevent duplicate module loading.
- Render the PO review from the parent draft and reuse the repayment calculation module, so the read-only review always reflects edits and the selected plan without separate fixture data.
- Mount prototype-only controls (the new/existing user demo switch) once in the root shell, tucked into an unobtrusive corner, so they never compete with real product UI in page headers.
- Take sidebar collapse state from the shared `useSidebarCollapsed` hook (collapsed by default on tablet widths, expanded on desktop, manual toggle wins), so every screen keeps one responsive default instead of its own.
- Style count tags, pills and badges from theme tokens (`bg-brand`/`text-primary-foreground`, `bg-badge-alert`/`text-badge-alert-fg`, `bg-foreground/N`) instead of hardcoded pale hex fills, so every tag stays legible on the dark surface.
- Keep the guided tour in one step list where phone differences are per-step flags (`mobileSkip`, `mobileTarget`, `mobileDescription`), so trimming the phone tour never removes a desktop or tablet step.
- Keep supplier revision decisions in the browser-safe revision module and the existing session-scoped prototype store, reusing repayment calculations and applying decisions to both the detail and list views so quantities, totals, and next actions stay consistent.
- Recreating a rejected PO hands off only items and repayment settings to the manual creation flow; leave the reference, dates, delivery, and supplier empty so a replacement requires fresh details.
- Render page pickers through the shared `src/components/Pagination.tsx` (never a per-route copy), and let the visible-row count recompute whenever the list or user mode changes, so a screen that overflows always offers pages instead of hiding rows.
- Reuse PoUploadField for authorization and delivery attachments so file selection, removal, and presentation stay consistent across both payment flows.
- Keep requirement rules (validation, estimate range, references, resubmit) in `src/lib/requirements.ts`, saved addresses in `src/lib/saved-addresses.ts` and directory search in `src/lib/fina-network.ts`, all browser-safe with bun tests, so Share Requirement, Request Quote and Edit & Resubmit run one flow on one session-scoped store.
- Start every requirement through `useShareRequirement` and render two-card method popups through `MethodPickerDialog`, so Create PO and requirement entry keep one layout and phones skip the popup.
- Declare sidebar groups in `Sidebar.tsx` and mirror them in `ORDER_VIEWS` / `SUPPLIER_VIEWS` of `OrderViewSwitcher.tsx`, so the phone title switcher always lists the same screens as the desktop sidebar.
- Build new screens on `PageShell` instead of repeating the sidebar/mobile-chrome frame; add a route to `ownsBottom()` when it pins its own phone action bar.
