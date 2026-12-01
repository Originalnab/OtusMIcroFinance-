# Paste This into Your Coding Agent

You are implementing OTUS Micro Finance, Phase 1 Basic, as a responsive web + installable PWA.

**Read `README_START_HERE.md`, `SCREEN_MAP.md`, `DESIGN_TOKENS.md`, all Phase 1 sections in `docs/`, and the sidecar `.md` for EVERY image before writing components.** The asset pack has real PNG files; load them directly from `assets`. Do not regenerate artwork or replace original photos.

## Required stack
- React + TypeScript + Tailwind CSS + React Router.
- Use reusable accessible cards, tables/lists, form inputs, nav, sidebars and bottom nav; Lucide icons.
- Backend is FastAPI + PostgreSQL (integrate with contracts in backend PRD or temporarily fixtures in demo mode); authoritative balances, transactions, approval states and role claims must come from backend.
- Restrict to one branch in Phase 1; online-only transaction entry; no OTP/SMS/WhatsApp/AI/NIA API/MoMo API/offline/branch switching/group finance/goal savings.

## Build sequence
1. Initialise app, route and role guards, typography/tokens and app shells.
2. Implement login and registration plus manual-KYC review.
3. Implement customer dashboard, savings/susu, loans, transaction view.
4. Implement field officer online customer registration, collections and receipt states.
5. Implement Manager (loan review/approvals and reporting), Admin (customers/staff/configuration), Super Admin (users/roles/audit), using selected screenshots.
6. Add transaction status handling, audit-aware interactions and reconciliation UI; never put fake instant payment completion where no payment API exists.
7. Test mobile + desktop breakpoints, keyboard navigation, contrast, and loading/error/empty states.
8. Render comparable screenshots and iteratively refine against adjacent desktop/mobile PNG references.

## Required acceptance checks
- Exactly one branch; no branch switcher.
- Original logo (`assets/brand/otus_approved_green_logo.png`) always, never AI variation.
- 60/30/10 visually dominant neutral / supporting mint / restrained deep-green-lime accents.
- No prohibited Phase 2 features from mockups.
- No role overreach: Manager financial approval within limits, Admin administrative CRUD, Super Admin security/roles but no automatic posting/approval bypass.
- No client-calculated money balances; show authorised backend numbers, `GH₵` and Ghanaian context.
- Each page linked to canonical adjacent `.png` and `.md`; record deviations in a design QA log.

## Recommended repo layout after importing package
- Keep this entire folder in `design/otus/`.
- Put reusable app assets in `public/assets/otus/` as copies or static references to the design folder; avoid shipping full design screenshot reference PNGs in production frontend bundle.
- Retain sidecar `.md` files in repo as implementation and acceptance specs.
