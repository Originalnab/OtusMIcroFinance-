# Customer Dashboard — Mobile Implementation Instructions

**Source of truth:** `05_customer_dashboard.png` immediately beside this file. **Image dimensions:** 1024 × 1536. **Route:** `/customer/dashboard`. **Primary role:** `customer`. **Phase:** 1, single branch.

## Build objective
Recreate the visual hierarchy of the adjacent screenshot using real, accessible React + TypeScript + Tailwind components. **Do not rasterize the screenshot as the interface.** Compare your rendered viewport to the screenshot and refine spacing, visual hierarchy, sizes and responsive behavior. Use the uploaded original OTUS logo in `../brand/otus_approved_green_logo.png`, not AI-drawn variants inside mockups.

## Visible layout specification
Portrait card-based home with savings, outstanding loan, recent activity and fixed bottom nav.

## Component breakdown
- App shell: logo/header, navigation, account/role label (as shown), main content container. On mobile use a bottom nav only where the screenshot shows one; otherwise use an accessible menu/drawer.
- Reproduce the screenshot's headings, cards, summaries, inputs and rows with reusable components: `PageHeader`, `SummaryCard`, `DataList`, `StatusBadge`, `FormField`, `PrimaryButton`, `BottomNav`/`SideNav` as applicable.
- Use Lucide icons with consistent stroke width; no emoji in production UI. Render figures in `GH₵`, using `Intl.NumberFormat('en-GH')` or an equivalent GHS formatter.
- If the screenshot shows tabular financial information, use a semantic table on desktop and a legible, labelled record-card layout on mobile. Show confirmation and status explicitly.
- Use `assets/hero/` or `assets/backgrounds/` only where a corresponding photo or abstract decoration is visible; keep text and controls separate from imagery.

## Expected behavior
Read-only account summaries and navigation to supported actions.
- Implement loading, empty, validation, error, permission-denied and non-final/pending states. Sample values are fictional; never hard-code them as actual balances.
- Use semantic buttons and links, keyboard access, clear focus states, properly labeled form fields and accessible error messages.

## Visual system — 60 / 30 / 10
- Approximately **60%** neutral canvas / white content (`#F8FAF9`, `#FFFFFF`).
- Approximately **30%** gentle supportive green-grey surfaces (`#F1F5F2`, `#F0FAF3`).
- Approximately **10%** restrained brand highlights and active controls (`#075B38`, `#169C58`, sparing `#73C91B`).
- Text `#14251B`, border `#DDE7DF`; red/amber only for semantic financial statuses. Percentages are approximate **visible area**, not number of components; white cards inside a green section still count toward their respective visible area.
- Do not carry over overlarge dark-green sidebars or decorative waves if they exceed the 10% visual emphasis goal: **Phase 1 PRD and 60/30/10 compliance override screenshot decoration**.

## Responsive implementation
Reference portrait viewport is approximately 1024 × 1536 pixels. Implement a fluid 320–480 CSS-pixel mobile layout, not a fixed image overlay.
- Desktop mockups are not mobile crop templates; refer to the matched `assets/mobile/` image for responsive specifics. The same route and data logic must back both views.

## Phase 1 exclusions and fidelity exceptions
- **No SMS, OTP, WhatsApp, AI, NIA API, automated MoMo API, offline actions, multi-branch selectors, group finance, goal savings, automatic transfers, autonomous approvals or USSD.**
- Render *one configured branch* as informational text where shown; never a working branch picker.
- If artwork depicts a Phase 2 action, a misspelt label, dubious account figure, a different logo, or unsupported permissions, replace with a Phase 1-safe component/text rather than duplicating the mistake.
- Super Admin does **not** receive unrestricted financial posting/approval authority. Enforce RBAC and maker-checker rules on the backend.

## Definition of done
- [ ] Route renders without console errors on desktop and mobile.
- [ ] Headings, cards, iconography and spacing visually resemble the adjacent screenshot.
- [ ] Correct original OTUS logo and green palette are used.
- [ ] 60/30/10 surface mix is followed approximately.
- [ ] All data is sourced from authorised endpoints or a labelled fixture/demo mode.
- [ ] Phase 1-only functionality, one branch and online-only operations are enforced.
- [ ] Loading/error/empty states, accessible focus and correct financial status treatment work.
