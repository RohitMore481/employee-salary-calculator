# Employee Salary Calculator

Adixa Tech Solutions — Software Development Internship Assessment.

## Technology Stack

- **HTML5** (semantic structure and accessible dialogs/forms)
- **CSS3** (responsive layout and minimal dashboard styling, no frameworks)
- **Vanilla JavaScript (ES6+)** (dynamic salary calculation, search, filtering, validation, CRUD, and `localStorage` persistence)

No external libraries, build tools, or dependencies are required.

## How to Run

1. Open `index.html` directly in any modern web browser (Chrome, Edge, Firefox, or Safari).
2. All five starter employees load automatically on first visit, and changes persist locally via `localStorage`.

## Assessment Notes

I handled the edge case where deductions exceed `basicSalary + allowance` by blocking form submission to prevent negative net salaries, while still allowing `0` as a valid numeric input, enforcing strict inclusive boundaries for the ₹25,000–₹30,000 range, and recovering gracefully to the starter dataset if `localStorage` contains corrupted data. With two additional hours, I would add inline editing for existing employee records, column sorting, CSV export for payroll summaries, and automated end-to-end browser tests. AI assistance (Antigravity) was used to scaffold the HTML, CSS, JavaScript structure, validation logic, and README draft, while I should personally review the requirements, test every interactive flow in the browser, and adjust any UI text or edge-case behavior as needed before submitting.
