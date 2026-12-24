# Adixa Payroll — Employee Management & Salary Calculator

Adixa Tech Solutions — Software Development Internship Assessment.

## Technology Stack

- **HTML5** (semantic layout, sidebar app shell, accessible dialogs, and native SVG icons/charts)
- **CSS3** (modern SaaS layout, responsive mobile drawer, data visualizations, tables, and timelines; no frameworks)
- **Vanilla JavaScript (ES6+)** (multi-view navigation, salary calculations, CRUD, metadata, history diffing, analytics, global audit log, and `localStorage` migration/persistence)

No external libraries, build tools, backend services, or dependencies are required.

## Application Views

1. **Dashboard**: KPI cards (Active Employees, Total Net Payroll, Average Net Salary, Total Deductions), salary distribution chart, payroll composition bar, quick action shortcuts, recently updated employees, and recent activity.
2. **Employees**: Full directory with search, the four required net salary filters, inclusive custom range filter, sorting, add/edit/details/archive actions, and detailed employee profile modal.
3. **Payroll**: Calculated employee-wise breakdown (Basic, Allowance, Gross Earnings, Deduction, Net Payable) with search and range filter (computed values only, not confirmed disbursements).
4. **Salary Analytics**: Highest/lowest/average net salary, total allowances/deductions, native SVG salary distribution chart, employee net salary comparison, and recorded salary progression (only genuine `SALARY_CHANGED` events).
5. **Employee History**: Per-employee chronological timeline explorer for both active and archived records.
6. **Audit Logs**: Centralized log with search by name/ID, event-type filter, date filter, newest-first sorting, and clear filters (`Local User` / `System` actors; stored locally, not tamper-proof).
7. **Archived Employees**: Safely archived records excluded from active payroll totals, with Details and Restore actions preserving original ID and history.
8. **Settings**: Application info, INR currency formatting, `localStorage` keys, and live record/event counts.

## How to Run

1. Open `index.html` directly in any modern web browser (Chrome, Edge, Firefox, or Safari).
2. The five starter employees load automatically on first visit, and all changes and audit logs persist locally via `localStorage`.

## Assessment Notes

I handled edge cases including deductions exceeding `basicSalary + allowance`, zero salary values (including zero initial basic salary in percentage progression calculations), inclusive filter boundaries, unchanged edits producing no duplicate audit events, starter timestamps clearly separated from joining dates, and backward-compatible migration of existing `localStorage` records. With two additional hours, I would add CSV/JSON export for payroll and audit reports, pagination for larger histories, and automated end-to-end browser tests. AI assistance (Antigravity) was used to scaffold and refine the multi-view HTML, CSS, JavaScript logic, native SVG charts, and README draft, while I should personally review the code, visually test all sidebar views and mobile drawer behavior in a browser, and adjust anything manually before submitting.

## AI Usage Disclosure

- **ChatGPT:** Used for understanding the assessment requirements, planning features, reviewing implementation approaches, and preparing development prompts.
- **Google Antigravity:** Used for generating and refining HTML, CSS, and JavaScript code, implementing features, and assisting with testing.
- **My involvement:** I reviewed the generated implementation, guided changes to the application, and used the available tests to check functionality.
