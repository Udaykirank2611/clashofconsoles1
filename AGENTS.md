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

- Keep temporary promotional pricing in a shared client-safe booking utility and recompute it server-side, so displayed and charged totals cannot diverge.
- Aggregate deposit and expense analytics in the client-safe cashflow utility from paginated, authenticated branch/date-scoped ledger reads; keep funding deposits separate from sales revenue to avoid inflated revenue.
- Transactions and reconciliation read each booking with its embedded ledger relation and paginate until an empty page; fail on read errors so incomplete requests never become false missing-ledger findings.

- Import the logo and promotional poster as bundled PNG assets so deployments do not depend on Lovable-only asset URLs.
- Bundle the homepage seasonal background as a local image import so Vercel serves it without Lovable asset infrastructure.
- Scope Play and Rewards color tokens to their page wrappers, with separate passport-panel tokens, so theme changes never affect booking or the homepage.
- GTA VI bookings reuse the regular console rows (shared availability) and are priced only from the client-safe `src/lib/booking/gta.ts`, recomputed server-side; Day/Night Passes are issued passes whose window is read from the pass name; a session past midnight keeps its pre-midnight part on the booking row and stores the rest in `bookings.overflow_minutes`, which `get_slot_availability` and `complete_past_bookings` apply to the next day, because one booking row holds one date.
- Keep the root `dom-guard` import and `translate="no"` on <html>: browser auto-translate/extensions move React text nodes and otherwise crash pages with removeChild NotFoundError.

- Keep the console loyalty schedule and time eligibility in the client-safe loyalty utility and mirror them in database visit triggers; store each booking’s visit/discount snapshot so free time and console-only discounts survive admin repricing.
- Keep reward-dialog presentation separate from phone lookup and reward eligibility; show it from the selected console slot so notices never imply phone entry redeemed a reward.
- Resolve optional reward minutes and percentages through client-safe loyalty helpers on both booking paths; persist reward selection and reserve declined rewards for the same visit so completion expires them without carry-over.
- Persist GTA VI console eligibility on each gaming station and use it in customer filtering and server validation; admin changes keep the same station IDs so availability remains shared.
- Store COC UPI as the `coc_upi_amount` portion of the ledger's combined `upi_amount`, so Cash, regular UPI, and COC UPI can coexist on one bill without changing existing cash/bank totals; use the `coc_upi` provider whenever that portion is positive.
- Keep social follow-reward platforms, links and minutes in the client-safe `src/lib/follow-rewards.ts`; grants live in `follow_rewards` and are read/written only through staff-checked server functions, since the table has no client policies.
