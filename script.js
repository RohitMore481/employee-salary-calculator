(() => {
  'use strict';

  const STORAGE_KEY = 'adixa_employee_salary_calculator_v1';

  const STARTER_EMPLOYEES = [
    {
      id: 1,
      name: 'Rahul Sharma',
      basicSalary: 25000,
      allowance: 5000,
      deduction: 2000
    },
    {
      id: 2,
      name: 'Priya Patel',
      basicSalary: 30000,
      allowance: 6000,
      deduction: 3000
    },
    {
      id: 3,
      name: 'Amit Verma',
      basicSalary: 20000,
      allowance: 4000,
      deduction: 1000
    },
    {
      id: 4,
      name: 'Sneha Joshi',
      basicSalary: 35000,
      allowance: 7000,
      deduction: 4000
    },
    {
      id: 5,
      name: 'Karan Mehta',
      basicSalary: 28000,
      allowance: 3000,
      deduction: 1500
    }
  ];

  const currencyFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });

  const state = {
    employees: [],
    searchQuery: '',
    salaryFilter: 'all',
    pendingDeleteId: null,
    lastFocusedElement: null
  };

  let bannerTimerId = null;

  const elements = {
    statusBanner: document.getElementById('status-banner'),
    statusBannerText: document.getElementById('status-banner-text'),
    statusBannerClose: document.getElementById('status-banner-close'),

    totalEmployees: document.getElementById('total-employees'),
    totalSalaryPayable: document.getElementById('total-salary-payable'),

    searchInput: document.getElementById('search-input'),
    salaryFilter: document.getElementById('salary-filter'),
    resultsCount: document.getElementById('results-count'),
    clearFiltersBtn: document.getElementById('clear-filters-btn'),

    tableContainer: document.getElementById('table-container'),
    tableBody: document.getElementById('employee-table-body'),

    emptyState: document.getElementById('empty-state'),
    emptyStateTitle: document.getElementById('empty-state-title'),
    emptyStateMessage: document.getElementById('empty-state-message'),
    emptyStateActionBtn: document.getElementById('empty-state-action-btn'),

    openAddModalBtn: document.getElementById('open-add-modal-btn'),
    addModal: document.getElementById('add-modal'),
    closeAddModalBtn: document.getElementById('close-add-modal-btn'),
    cancelAddModalBtn: document.getElementById('cancel-add-modal-btn'),
    addEmployeeForm: document.getElementById('add-employee-form'),
    formErrorSummary: document.getElementById('form-error-summary'),

    nameInput: document.getElementById('employee-name'),
    basicSalaryInput: document.getElementById('basic-salary'),
    allowanceInput: document.getElementById('allowance'),
    deductionInput: document.getElementById('deduction'),
    netSalaryPreview: document.getElementById('net-salary-preview'),

    nameError: document.getElementById('employee-name-error'),
    basicSalaryError: document.getElementById('basic-salary-error'),
    allowanceError: document.getElementById('allowance-error'),
    deductionError: document.getElementById('deduction-error'),

    deleteModal: document.getElementById('delete-modal'),
    closeDeleteModalBtn: document.getElementById('close-delete-modal-btn'),
    cancelDeleteBtn: document.getElementById('cancel-delete-btn'),
    confirmDeleteBtn: document.getElementById('confirm-delete-btn'),
    deleteEmployeeName: document.getElementById('delete-employee-name'),
    deleteEmployeeId: document.getElementById('delete-employee-id')
  };

  /* ---------- Pure Business Logic ---------- */

  function cloneStarterEmployees() {
    return STARTER_EMPLOYEES.map((employee) => ({ ...employee }));
  }

  function calculateNetSalary(employee) {
    return employee.basicSalary + employee.allowance - employee.deduction;
  }

  function formatCurrency(amount) {
    return currencyFormatter.format(amount);
  }

  function generateNextId(employees) {
    if (employees.length === 0) {
      return 1;
    }
    const maxId = employees.reduce((max, emp) => (emp.id > max ? emp.id : max), 0);
    return maxId + 1;
  }

  function matchesSearch(employee, query) {
    const normalizedQuery = query.trim().toLowerCase();
    if (normalizedQuery === '') {
      return true;
    }
    return employee.name.toLowerCase().includes(normalizedQuery);
  }

  function matchesSalaryFilter(netSalary, filterValue) {
    switch (filterValue) {
      case 'below-25000':
        return netSalary < 25000;
      case '25000-30000':
        return netSalary >= 25000 && netSalary <= 30000;
      case 'above-30000':
        return netSalary > 30000;
      case 'all':
      default:
        return true;
    }
  }

  function getFilteredEmployees(employees, searchQuery, salaryFilter) {
    return employees.filter((employee) => {
      const netSalary = calculateNetSalary(employee);
      return matchesSearch(employee, searchQuery) && matchesSalaryFilter(netSalary, salaryFilter);
    });
  }

  function parseSalaryInput(rawValue) {
    const trimmed = String(rawValue).trim();
    if (trimmed === '') {
      return { valid: false, message: 'This field is required.' };
    }
    const numericValue = Number(trimmed);
    if (!Number.isFinite(numericValue) || Number.isNaN(numericValue)) {
      return { valid: false, message: 'Enter a valid numeric value.' };
    }
    if (numericValue < 0) {
      return { valid: false, message: 'Value cannot be negative.' };
    }
    return { valid: true, value: numericValue };
  }

  function validateEmployeeForm(rawData) {
    const errors = {};
    const trimmedName = String(rawData.name).trim();

    if (trimmedName.length === 0) {
      errors.name = 'Employee name is required.';
    }

    const basicResult = parseSalaryInput(rawData.basicSalary);
    if (!basicResult.valid) {
      errors.basicSalary = basicResult.message;
    }

    const allowanceResult = parseSalaryInput(rawData.allowance);
    if (!allowanceResult.valid) {
      errors.allowance = allowanceResult.message;
    }

    const deductionResult = parseSalaryInput(rawData.deduction);
    if (!deductionResult.valid) {
      errors.deduction = deductionResult.message;
    }

    if (basicResult.valid && allowanceResult.valid && deductionResult.valid) {
      const grossSalary = basicResult.value + allowanceResult.value;
      if (deductionResult.value > grossSalary) {
        errors.deduction = 'Deduction cannot exceed Basic Salary + Allowance.';
      }
    }

    if (Object.keys(errors).length > 0) {
      return { valid: false, errors };
    }

    return {
      valid: true,
      employee: {
        name: trimmedName,
        basicSalary: basicResult.value,
        allowance: allowanceResult.value,
        deduction: deductionResult.value
      }
    };
  }

  /* ---------- Storage Helpers ---------- */

  function isValidStoredEmployee(record) {
    if (!record || typeof record !== 'object') {
      return false;
    }
    const hasValidId = typeof record.id === 'number' && Number.isInteger(record.id) && record.id > 0;
    const hasValidName = typeof record.name === 'string' && record.name.trim().length > 0;
    const hasValidNumbers =
      typeof record.basicSalary === 'number' &&
      Number.isFinite(record.basicSalary) &&
      record.basicSalary >= 0 &&
      typeof record.allowance === 'number' &&
      Number.isFinite(record.allowance) &&
      record.allowance >= 0 &&
      typeof record.deduction === 'number' &&
      Number.isFinite(record.deduction) &&
      record.deduction >= 0;

    if (!hasValidId || !hasValidName || !hasValidNumbers) {
      return false;
    }

    return calculateNetSalary(record) >= 0;
  }

  function loadEmployeesFromStorage() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === null) {
        const starter = cloneStarterEmployees();
        saveEmployeesToStorage(starter);
        return starter;
      }

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return cloneStarterEmployees();
      }

      const seenIds = new Set();
      const validated = [];

      for (const item of parsed) {
        if (!isValidStoredEmployee(item) || seenIds.has(item.id)) {
          return cloneStarterEmployees();
        }
        seenIds.add(item.id);
        validated.push({
          id: item.id,
          name: item.name.trim(),
          basicSalary: item.basicSalary,
          allowance: item.allowance,
          deduction: item.deduction
        });
      }

      return validated;
    } catch (_error) {
      return cloneStarterEmployees();
    }
  }

  function saveEmployeesToStorage(employees) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(employees));
    } catch (_error) {
      // Gracefully ignore storage errors (e.g. quota exceeded or private mode).
    }
  }

  /* ---------- Rendering ---------- */

  function showStatusBanner(message, type = 'success') {
    if (bannerTimerId !== null) {
      window.clearTimeout(bannerTimerId);
      bannerTimerId = null;
    }

    elements.statusBannerText.textContent = message;
    elements.statusBanner.classList.toggle('is-error', type === 'error');
    elements.statusBanner.hidden = false;

    bannerTimerId = window.setTimeout(() => {
      elements.statusBanner.hidden = true;
      bannerTimerId = null;
    }, 4500);
  }

  function hideStatusBanner() {
    if (bannerTimerId !== null) {
      window.clearTimeout(bannerTimerId);
      bannerTimerId = null;
    }
    elements.statusBanner.hidden = true;
  }

  function renderSummary() {
    const totalCount = state.employees.length;
    const totalPayable = state.employees.reduce(
      (sum, employee) => sum + calculateNetSalary(employee),
      0
    );

    elements.totalEmployees.textContent = String(totalCount);
    elements.totalSalaryPayable.textContent = formatCurrency(totalPayable);
  }

  function createCurrencyCell(amount, extraClass) {
    const cell = document.createElement('td');
    cell.className = extraClass ? `num-col ${extraClass}` : 'num-col';
    cell.textContent = formatCurrency(amount);
    return cell;
  }

  function createEmployeeRow(employee) {
    const row = document.createElement('tr');
    const netSalary = calculateNetSalary(employee);

    const idCell = document.createElement('td');
    const idBadge = document.createElement('span');
    idBadge.className = 'id-badge';
    idBadge.textContent = String(employee.id);
    idCell.appendChild(idBadge);

    const nameCell = document.createElement('td');
    nameCell.className = 'employee-name-cell';
    nameCell.textContent = employee.name;

    const basicCell = createCurrencyCell(employee.basicSalary);
    const allowanceCell = createCurrencyCell(employee.allowance);
    const deductionCell = createCurrencyCell(employee.deduction);
    const netCell = createCurrencyCell(netSalary, 'net-salary-cell');

    const actionCell = document.createElement('td');
    actionCell.className = 'actions-col';
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn-delete-row';
    deleteBtn.textContent = 'Delete';
    deleteBtn.dataset.deleteId = String(employee.id);
    deleteBtn.setAttribute('aria-label', `Delete ${employee.name}`);
    actionCell.appendChild(deleteBtn);

    row.append(idCell, nameCell, basicCell, allowanceCell, deductionCell, netCell, actionCell);
    return row;
  }

  function renderTable() {
    const totalCount = state.employees.length;
    const filteredEmployees = getFilteredEmployees(
      state.employees,
      state.searchQuery,
      state.salaryFilter
    );
    const hasActiveControls =
      state.searchQuery.trim() !== '' || state.salaryFilter !== 'all';

    elements.resultsCount.textContent =
      `Showing ${filteredEmployees.length} of ${totalCount} ${totalCount === 1 ? 'employee' : 'employees'}`;
    elements.clearFiltersBtn.hidden = !hasActiveControls || totalCount === 0;

    elements.tableBody.innerHTML = '';

    if (totalCount === 0) {
      elements.tableContainer.hidden = true;
      elements.emptyState.hidden = false;
      elements.emptyStateTitle.textContent = 'No employees in payroll yet.';
      elements.emptyStateMessage.textContent =
        'Add an employee to start calculating net salaries and payroll totals.';
      elements.emptyStateActionBtn.hidden = false;
      return;
    }

    if (filteredEmployees.length === 0) {
      elements.tableContainer.hidden = true;
      elements.emptyState.hidden = false;
      elements.emptyStateTitle.textContent = 'No employees found.';
      elements.emptyStateMessage.textContent =
        'No employees match the active search and salary filter.';
      elements.emptyStateActionBtn.hidden = true;
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const employee of filteredEmployees) {
      fragment.appendChild(createEmployeeRow(employee));
    }

    elements.tableBody.appendChild(fragment);
    elements.tableContainer.hidden = false;
    elements.emptyState.hidden = true;
  }

  function renderApp() {
    renderSummary();
    renderTable();
  }

  /* ---------- Form Helpers ---------- */

  function clearFieldErrors() {
    const pairs = [
      [elements.nameInput, elements.nameError],
      [elements.basicSalaryInput, elements.basicSalaryError],
      [elements.allowanceInput, elements.allowanceError],
      [elements.deductionInput, elements.deductionError]
    ];

    for (const [input, errorEl] of pairs) {
      input.classList.remove('is-invalid');
      input.removeAttribute('aria-invalid');
      errorEl.textContent = '';
      errorEl.hidden = true;
    }

    elements.formErrorSummary.textContent = '';
    elements.formErrorSummary.hidden = true;
  }

  function displayFieldErrors(errors) {
    const fieldMap = {
      name: [elements.nameInput, elements.nameError],
      basicSalary: [elements.basicSalaryInput, elements.basicSalaryError],
      allowance: [elements.allowanceInput, elements.allowanceError],
      deduction: [elements.deductionInput, elements.deductionError]
    };

    let firstInvalidInput = null;

    for (const [key, message] of Object.entries(errors)) {
      const target = fieldMap[key];
      if (!target) {
        continue;
      }
      const [input, errorEl] = target;
      input.classList.add('is-invalid');
      input.setAttribute('aria-invalid', 'true');
      errorEl.textContent = message;
      errorEl.hidden = false;
      if (!firstInvalidInput) {
        firstInvalidInput = input;
      }
    }

    elements.formErrorSummary.textContent = 'Please fix the highlighted fields before saving.';
    elements.formErrorSummary.hidden = false;

    if (firstInvalidInput) {
      firstInvalidInput.focus();
    }
  }

  function updateNetSalaryPreview() {
    const basic = Number(elements.basicSalaryInput.value) || 0;
    const allowance = Number(elements.allowanceInput.value) || 0;
    const deduction = Number(elements.deductionInput.value) || 0;
    const estimated = basic + allowance - deduction;

    elements.netSalaryPreview.textContent = formatCurrency(estimated);
    elements.netSalaryPreview.style.color = estimated < 0 ? '#b42318' : '';
  }

  /* ---------- Modals ---------- */

  function openAddModal() {
    state.lastFocusedElement = document.activeElement;
    elements.addEmployeeForm.reset();
    clearFieldErrors();
    updateNetSalaryPreview();
    elements.addModal.hidden = false;
    elements.nameInput.focus();
  }

  function closeAddModal() {
    elements.addModal.hidden = true;
    clearFieldErrors();
    if (state.lastFocusedElement instanceof HTMLElement) {
      state.lastFocusedElement.focus();
      state.lastFocusedElement = null;
    }
  }

  function openDeleteModal(employeeId) {
    const employee = state.employees.find((item) => item.id === employeeId);
    if (!employee) {
      return;
    }

    state.lastFocusedElement = document.activeElement;
    state.pendingDeleteId = employee.id;
    elements.deleteEmployeeName.textContent = employee.name;
    elements.deleteEmployeeId.textContent = String(employee.id);
    elements.deleteModal.hidden = false;
    elements.confirmDeleteBtn.focus();
  }

  function closeDeleteModal() {
    elements.deleteModal.hidden = true;
    state.pendingDeleteId = null;
    if (state.lastFocusedElement instanceof HTMLElement) {
      state.lastFocusedElement.focus();
      state.lastFocusedElement = null;
    }
  }

  /* ---------- Event Handlers ---------- */

  function handleAddEmployeeSubmit(event) {
    event.preventDefault();
    clearFieldErrors();

    const validation = validateEmployeeForm({
      name: elements.nameInput.value,
      basicSalary: elements.basicSalaryInput.value,
      allowance: elements.allowanceInput.value,
      deduction: elements.deductionInput.value
    });

    if (!validation.valid) {
      displayFieldErrors(validation.errors);
      return;
    }

    const newEmployee = {
      id: generateNextId(state.employees),
      ...validation.employee
    };

    state.employees.push(newEmployee);
    saveEmployeesToStorage(state.employees);
    closeAddModal();
    renderApp();

    const netFormatted = formatCurrency(calculateNetSalary(newEmployee));
    showStatusBanner(
      `Added ${newEmployee.name} (ID: ${newEmployee.id}) with net salary ${netFormatted}.`,
      'success'
    );
  }

  function handleConfirmDelete() {
    if (state.pendingDeleteId === null) {
      closeDeleteModal();
      return;
    }

    const target = state.employees.find((employee) => employee.id === state.pendingDeleteId);
    if (!target) {
      closeDeleteModal();
      return;
    }

    state.employees = state.employees.filter((employee) => employee.id !== target.id);
    saveEmployeesToStorage(state.employees);
    closeDeleteModal();
    renderApp();

    showStatusBanner(`Deleted ${target.name} (ID: ${target.id}) from payroll.`, 'success');
  }

  function handleResetFilters() {
    state.searchQuery = '';
    state.salaryFilter = 'all';
    elements.searchInput.value = '';
    elements.salaryFilter.value = 'all';
    renderTable();
    elements.searchInput.focus();
  }

  function bindEvents() {
    elements.statusBannerClose.addEventListener('click', hideStatusBanner);

    elements.searchInput.addEventListener('input', (event) => {
      state.searchQuery = event.target.value;
      renderTable();
    });

    elements.salaryFilter.addEventListener('change', (event) => {
      state.salaryFilter = event.target.value;
      renderTable();
    });

    elements.clearFiltersBtn.addEventListener('click', handleResetFilters);

    elements.openAddModalBtn.addEventListener('click', openAddModal);
    elements.emptyStateActionBtn.addEventListener('click', openAddModal);
    elements.closeAddModalBtn.addEventListener('click', closeAddModal);
    elements.cancelAddModalBtn.addEventListener('click', closeAddModal);
    elements.addEmployeeForm.addEventListener('submit', handleAddEmployeeSubmit);

    elements.basicSalaryInput.addEventListener('input', updateNetSalaryPreview);
    elements.allowanceInput.addEventListener('input', updateNetSalaryPreview);
    elements.deductionInput.addEventListener('input', updateNetSalaryPreview);

    elements.tableBody.addEventListener('click', (event) => {
      const deleteButton = event.target.closest('button[data-delete-id]');
      if (!deleteButton) {
        return;
      }
      const employeeId = Number(deleteButton.dataset.deleteId);
      if (Number.isInteger(employeeId)) {
        openDeleteModal(employeeId);
      }
    });

    elements.closeDeleteModalBtn.addEventListener('click', closeDeleteModal);
    elements.cancelDeleteBtn.addEventListener('click', closeDeleteModal);
    elements.confirmDeleteBtn.addEventListener('click', handleConfirmDelete);

    elements.addModal.addEventListener('click', (event) => {
      if (event.target === elements.addModal) {
        closeAddModal();
      }
    });

    elements.deleteModal.addEventListener('click', (event) => {
      if (event.target === elements.deleteModal) {
        closeDeleteModal();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') {
        return;
      }
      if (!elements.addModal.hidden) {
        closeAddModal();
      } else if (!elements.deleteModal.hidden) {
        closeDeleteModal();
      }
    });
  }

  function init() {
    state.employees = loadEmployeesFromStorage();
    bindEvents();
    renderApp();
  }

  init();
})();
