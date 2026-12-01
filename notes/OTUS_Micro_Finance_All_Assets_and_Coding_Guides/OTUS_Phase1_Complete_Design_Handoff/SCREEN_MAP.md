# Canonical Screen Map

Match desktop and mobile by **route** and role (different views are responsive presentations of the same backend data).

| Route | Desktop asset | Mobile asset | Role |
|---|---|---|---|
| `/login` | `assets/desktop/01_login.png` | `assets/mobile/02_login.png` | public |
| `/register` | `assets/desktop/02_registration.png` | `assets/mobile/03_registration.png` | public |
| `/customer/kyc` | `assets/desktop/03_kyc.png` | `assets/mobile/04_kyc.png` | customer |
| `/customer/dashboard` | `assets/desktop/04_customer_dashboard.png` | `assets/mobile/05_customer_dashboard.png` | customer |
| `/customer/savings` | `assets/desktop/05_savings.png` | `assets/mobile/06_savings.png` | customer |
| `/customer/loans` | `assets/desktop/06_loans.png` | `assets/mobile/07_loans.png` | customer |
| `/field/dashboard` | `assets/desktop/07_field_officer.png` | `assets/mobile/08_field_officer.png` | field_officer |
| `/manager/dashboard` | `assets/desktop/08_manager.png` | `assets/mobile/09_manager_dashboard.png` | manager |
| `/admin/customers` | `assets/desktop/09_admin_customers.png` | `assets/mobile/10_admin_customers.png` | admin |
| `/super-admin/roles` | `assets/desktop/10_super_admin_roles.png` | `assets/mobile/11_super_admin_roles.png` | super_admin |
| `/` | No separate canonical desktop welcome (desktop login hero is reference) | `assets/mobile/01_welcome.png` | public |

### Missing separate mockups
- A standalone Staff dashboard and standalone customer Transactions page are not separately visualised in the canonical set; implement based on Phase 1 PRD and shared components rather than hallucinating an image.
- Field Officer and Staff are separate roles even when they share collection widgets.
- Mobile Manager, Admin and Super Admin screens are **schematic/simplified** references; use matching desktop view for information hierarchy and compact vertical arrangement.

### Financial display safeguards
- Historical screenshots have inconsistent example dates/balances. Use consistent sample fixtures from one seed dataset.
- Cash records can be provisional until verified/reconciled; never infer posting from a green colour alone.
