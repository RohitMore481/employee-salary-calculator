# Employee Salary Calculator

Adixa Tech Solutions — Software Development Internship Assessment.

## Technology Stack

- **HTML5** (semantic layout, inline SVG icons, and accessible forms/dialogs)
- **CSS3** (modern SaaS dashboard styling and responsive breakpoints, no frameworks)
- **Vanilla JavaScript (ES6+)** (salary calculations, CRUD, search, filtering, custom range, sorting, validation, and `localStorage` persistence)

No external libraries, build tools, or dependencies are required.

## Features

- **Dashboard Summary**: Displays Total Employees and Total Salary Payable across all employees, independent of active search, filter, or sort settings.
- **Employee CRUD**: Add, edit (reusing the same prefilled modal while preserving the employee's unique ID), and delete employees with confirmation and instant payroll recalculation.
- **Search & Salary Filtering**: Case-insensitive partial-name search combined with the four required net salary filters (`All`, `Below ₹25,000`, `₹25,000–₹30,000`, `Above ₹30,000`) plus an optional **Custom Range** (inclusive min/max net salary).
- **Sorting & Clear Filters**: Non-mutating sorting (`Default Order`, `Name: A to Z`, `Name: Z to A`, `Net Salary: Low to High`, `Net Salary: High to Low`), live result counter, and a one-click **Clear Filters** action.
- **Validation & Persistence**: Validates names, numeric values (allowing `0`, blocking negatives/blanks), deductions exceeding `basicSalary + allowance`, and custom range bounds. Persists changes in `localStorage` and recovers to starter data if stored JSON is corrupted.

## How to Run

1. Open `index.html` directly in any modern web browser (Chrome, Edge, Firefox, or Safari).
2. The five starter employees load automatically on first visit, and all additions, edits, and deletions persist locally via `localStorage`.

## Assessment Notes

I handled edge cases such as deductions exceeding `basicSalary + allowance` (preventing negative net salaries), zero salary values, inclusive boundaries for both the ₹25,000–₹30,000 filter and custom salary ranges, and corrupted `localStorage` recovery back to the starter dataset. With two additional hours, I would add CSV export for payroll summaries, pagination for larger directories, and automated end-to-end browser tests. AI assistance (Antigravity) was used to scaffold and refine the HTML, CSS, JavaScript CRUD/filtering/sorting logic, and README draft, while I should personally review the requirements, visually test every flow across desktop and mobile in a browser, and adjust anything manually before submitting.
