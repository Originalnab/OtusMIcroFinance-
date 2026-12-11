# OTUS Micro Finance — 10 Responsive Hero Images

10 themed image sets, each with a desktop WebP, mobile WebP, and original/master PNG. All assets are images only: overlay the authentic OTUS logo and all text in your frontend.

## Visual quality notes

- **01–06** are newly generated individual, high-resolution photographic hero scenes.
- **07–10** are separately cropped from a newly generated 10-scene collage and have **lower underlying detail**; use as supporting panels or replace with individually generated originals before large full-width production deployment.
- The mobile WebPs are **responsive crops of the desktop/master artwork** rather than independently illustrated mobile versions; important subjects are preserved where possible. Review the crops in the application.
- All scenes are synthetic photography with fictional subjects; they are not photographs of real OTUS customers or staff.

## Brand system

Use the supplied official OTUS logo outside these assets. The overall page follows **60% neutral / 30% supporting surfaces / 10% green accent**. This distribution refers to the UI, not the photograph itself. No branding text or CTAs should be burned into images.

## React responsive usage

```jsx
<picture>
  <source media="(max-width: 767px)" srcSet="/assets/otus-hero/mobile/01-welcome.webp" />
  <img src="/assets/otus-hero/desktop/01-welcome.webp" alt="Ghanaian produce trader at her market stall" className="w-full h-full object-cover" />
</picture>
```

For login and registration, use imagery on the side of the form at desktop breakpoints and a shallow, cropped masthead on mobile. On internal dashboards, favour text and work controls above photography. Never use imagery to claim real regulated services, licensing, or customer testimonials.

## Set mapping

| Asset | Page |
|---|---|
| `01-welcome` | Welcome / Landing |
| `02-proudly-ghanaian` | Registration / Login |
| `03-build-savings` | Savings / Susu |
| `04-business-loans` | Loans / Business Growth |
| `05-save-together` | Susu / Community Savings |
| `06-field-officer` | Field Officer / Collection |
| `07-customer-service` | Staff / Customer Records |
| `08-branch-manager` | Manager / Loan Review |
| `09-operations` | Admin / Operational Management |
| `10-governance` | Super Admin / Governance |
