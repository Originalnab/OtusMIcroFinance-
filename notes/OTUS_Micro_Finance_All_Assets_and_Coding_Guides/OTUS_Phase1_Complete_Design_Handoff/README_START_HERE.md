# OTUS Micro Finance — Phase 1 Design-to-Code Handoff

This package contains **the original provided/generated image files, copied unchanged**: 10 canonical desktop page references, 11 mobile page references, 5 abstract background assets, 2 Ghanaian hero photographs (AI illustrations), and 1 authoritative original OTUS green logo. Earlier supplementary OTUS concepts are included separately as **non-canonical reference** images. **Each included PNG has a Markdown instruction file of the same stem beside it.**

# Repository-ready structure

```text
OTUS_Phase1_Complete_Design_Handoff/
├── README_START_HERE.md
├── AGENT_IMPLEMENTATION_PROMPT.md
├── SCREEN_MAP.md
├── DESIGN_TOKENS.md
├── assets/
│   ├── desktop/          # 10 canonical desktop screenshot PNG + adjacent MD
│   ├── mobile/           # 11 selected mobile screenshot PNG + adjacent MD
│   ├── backgrounds/      # 5 abstract backgrounds + adjacent MD
│   ├── hero/             # 2 Ghanaian hero/backdrop images + adjacent MD
│   ├── brand/            # original green logo + adjacent MD
│   └── archive_earlier_concepts/ # earlier references ONLY, not canonical
├── docs/                 # 3 preserved product/frontend/backend PRDs
└── manifests/            # asset hash manifest
```


## Getting started — coding agent
1. Read `AGENT_IMPLEMENTATION_PROMPT.md` and `DESIGN_TOKENS.md`.
2. Read all three PRDs in `docs/`, prioritising Phase 1 Basic; Phases 2 and 3 are only extension planning, not features to build yet.
3. Read `SCREEN_MAP.md` for desktop/mobile pairs and role assignments.
4. For the route being built, **view the adjacent image AND read its matching `.md`** in both desktop and mobile folders.
5. Implement real reusable React + TypeScript + Tailwind components. Use pictures as visual specifications, not as the UI itself.
6. Use original `assets/brand/otus_approved_green_logo.png` across all pages. AI screenshots sometimes alter this logo; never copy those altered marks.
7. Use the background and hero images unchanged where helpful, follow their companion MD layout instructions.
8. Verify the 60/30/10 area mix and contrast, and conduct side-by-side screenshots at mobile/desktop sizes.

## Mandatory scope and conflict precedence
**Phase 1 is one branch, online only.** No AI, WhatsApp, SMS, OTP, offline, NIA API, MoMo API, multi-branch, group products, goal savings, automated transfers. **Never implement a visual-only Phase 2 button just because an image depicts one.**

**Authority order:** 1) user-agreed Phase 1 constraints and backend financial integrity, 2) Phase 1 in PRDs, 3) 60/30/10 + original logo, 4) selected canonical screenshots, 5) earlier concept archive. This handles screenshots that have inconsistent wording/menus or offer future features.

## Important fidelity and realism notes
- Images are **reference designs**, not runnable code or a guarantee of pixel-identical output. Screenshots have some inconsistent sample balances, dates, decorative percentages and occasionally distorted logo marks.
- Do not hardcode screenshot financial balances as real data. Seed fictional test fixtures for visual tests only.
- Never assume an app URL shown in a mockup is an existing deployed website; it is mock browser chrome.
- Actual compliance and financial operations require appropriate regulatory permissions; implement simulated financial transactions during development.
- **Source images are unchanged**; see `manifests/assets.json` for SHA-256 per copied file and original source names.

## Reference counts
- Desktop: 10
- Mobile: 11
- Abstract backgrounds: 5
- Ghanaian photography-style hero assets: 2
- Original logo: 1
- Earlier concept archive: 17
