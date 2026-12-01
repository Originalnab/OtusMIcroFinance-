# OTUS Design System — Mandatory Phase 1 Tokens

## The 60/30/10 visual surface rule
- **60%** neutral: `#FFFFFF` (cards), `#F8FAF9` (canvas).
- **30%** secondary: `#F1F5F2`, `#F0FAF3` (soft green-grey sections).
- **10%** restrained accent: `#075B38` primary green, `#169C58` emerald, `#73C91B` lime only for small highlights.
These are **approximate visible surface proportions**. Do not interpret 60/30/10 as the number of hex colors or force exact pixel area where usability suffers.

## Supporting tokens
- `text.primary`: `#14251B`; `text.secondary`: `#526458`; `border.default`: `#DDE7DF`.
- `green.50 #F0FAF3`, `.100 #DCF5E2`, `.200 #B7EBC6`, `.300 #86DBA0`, `.400 #44BF74`, `.500 #169C58`, `.600 #087C45`, `.700 #075B38`, `.800 #06472F`, `.900 #053524`, `.950 #032219`.
- `status.error #B42318`; `status.warning #8A5100`; `status.info #1457A3`; never use green for overdue/errors.

## Components
- Minimalistic professional fintech; 8–16 px radii; quiet borders and subtle shadows; clear typography, low density where mobile; 44 px touch controls minimum.
- Deep-green `brand.primary` for important primary CTA and selected nav; no large dark-green sidebar where it violates 10%.
- Implement semantic Tailwind/CSS variables rather than hardcoding color per component. Support dark mode with mapped semantic tokens when phased in.
- Logo must use original user-supplied asset only.

## Example base CSS variables
```css
:root {
  --bg-canvas: #F8FAF9;
  --bg-surface: #FFFFFF;
  --bg-subtle: #F1F5F2;
  --bg-soft-green: #F0FAF3;
  --text-primary: #14251B;
  --text-secondary: #526458;
  --border-default: #DDE7DF;
  --brand-primary: #075B38;
  --brand-emerald: #169C58;
  --brand-lime: #73C91B;
  --status-error: #B42318;
  --status-warning: #8A5100;
}
```
