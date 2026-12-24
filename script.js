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
    customMinSalary: '',
    customMaxSalary: '',
    sortBy: 'default',
    editingEmployeeId: null,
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
    sortSelect: document.getElementById('sort-select'),
    customRangePanel: document.getElementById('custom-range-panel'),
    customMinInput: document.getElementById('custom-min-salary'),
    customMaxInput: document.getElementById('custom-max-salary'),
    customRangeError: document.getElementById('custom-range-error'),
    resultsCount: document.getElementById('results-count'),
    clearFiltersBtn: document.getElementById('clear-filters-btn'),

    tableContainer: document.getElementById('table-container'),
    tableBody: document.getElementById('employee-table-body'),

    emptyState: document.getElementById('empty-state'),
    emptyStateTitle: document.getElementById('empty-state-title'),
    emptyStateMessage: document.getElementById('empty-state-message'),
    emptyStateResetBtn: document.getElementById('empty-state-reset-btn'),
    emptyStateActionBtn: document.getElementById('empty-state-action-btn'),

    openAddModalBtn: document.getElementById('open-add-modal-btn'),
    employeeModal: document.getElementById('employee-modal'),
    employeeModalTitle: document.getElementById('employee-modal-title'),
    employeeModalSubtitle: document.getElementById('employee-modal-subtitle'),
    closeEmployeeModalBtn: document.getElementById('close-employee-modal-btn'),
    cancelEmployeeModalBtn: document.getElementById('cancel-employee-modal-btn'),
    saveEmployeeBtn: document.getElementById('save-employee-btn'),
    employeeForm: document.getElementById('employee-form'),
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

  function parseOptionalBound(rawValue, label) {
    const trimmed = String(rawValue).trim();
    if (trimmed === '') {
      return { valid: true, value: null };
    }
    const numericValue = Number(trimmed);
    if (!Number.isFinite(numericValue) || Number.isNaN(numericValue)) {
      return { valid: false, message: `${label} must be a valid number.` };
    }
    if (numericValue < 0) {
      return { valid: false, message: `${label} cannot be negative.` };
    }
    return { valid: true, value: numericValue };
  }

  function validateCustomRange(rawMin, rawMax) {
    const minResult = parseOptionalBound(rawMin, 'Minimum salary');
    if (!minResult.valid) {
      return { valid: false, minInvalid: true, maxInvalid: false, message: minResult.message };
    }

    const maxResult = parseOptionalBound(rawMax, 'Maximum salary');
    if (!maxResult.valid) {
      return { valid: false, minInvalid: false, maxInvalid: true, message: maxResult.message };
    }

    if (minResult.value !== null && maxResult.value !== null && minResult.value > maxResult.value) {
      return {
        valid: false,
        minInvalid: true,
        maxInvalid: true,
        message: 'Minimum salary cannot exceed maximum salary.'
      };
    }

    return {
      valid: true,
      min: minResult.value,
      max: maxResult.value,
      minInvalid: false,
      maxInvalid: false,
      message: ''
    };
  }

  function matchesSalaryFilter(netSalary, filterValue, customRange) {
    switch (filterValue) {
      case 'below-25000':
        return netSalary < 25000;
      case '25000-30000':
        return netSalary >= 25000 && netSalary <= 30000;
      case 'above-30000':
        return netSalary > 30000;
      case 'custom': {
        if (!customRange.valid) {
          return false;
        }
        if (customRange.min !== null && netSalary < customRange.min) {
          return false;
        }
        if (customRange.max !== null && netSalary > customRange.max) {
          return false;
        }
        return true;
      }
      case 'all':
      default:
        return true;
    }
  }

  function sortEmployees(employees, sortBy) {
    const copy = employees.slice();

    switch (sortBy) {
      case 'name-asc':
        return copy.sort((a, b) => a.name.localeCompare(b.name));
      case 'name-desc':
        return copy.sort((a, b) => b.name.localeCompare(a.name));
      case 'net-asc':
        return copy.sort((a, b) => calculateNetSalary(a) - calculateNetSalary(b));
      case 'net-desc':
        return copy.sort((a, b) => calculateNetSalary(b) - calculateNetSalary(a));
      case 'default':
      default:
        return copy;
    }
  }

  function getVisibleEmployees() {
    const customRange =
      state.salaryFilter === 'custom'
        ? validateCustomRange(state.customMinSalary, state.customMaxSalary)
        : { valid: true, min: null, max: null, minInvalid: false, maxInvalid: false, message: '' };

    const filtered = state.employees.filter((employee) => {
      const netSalary = calculateNetSalary(employee);
      return (
        matchesSearch(employee, state.searchQuery) &&
        matchesSalaryFilter(netSalary, state.salaryFilter, customRange)
      );
    });

    return {
      employees: sortEmployees(filtered, state.sortBy),
      customRange
    };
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

  /* ---------- UI Helpers ---------- */

  function hasActiveControls() {
    return (
      state.searchQuery.trim() !== '' ||
      state.salaryFilter !== 'all' ||
      state.customMinSalary.trim() !== '' ||
      state.customMaxSalary.trim() !== '' ||
      state.sortBy !== 'default'
    );
  }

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

  function createIconSvg(pathMarkup) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '13');
    svg.setAttribute('height', '13');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = pathMarkup;
    return svg;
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

  function renderCustomRangePanel(customRange) {
    const isCustom = state.salaryFilter === 'custom';
    elements.customRangePanel.hidden = !isCustom;

    if (!isCustom) {
      elements.customRangeError.textContent = '';
      elements.customRangeError.hidden = true;
      elements.customMinInput.classList.remove('is-invalid');
      elements.customMaxInput.classList.remove('is-invalid');
      return;
    }

    elements.customMinInput.classList.toggle('is-invalid', customRange.minInvalid);
    elements.customMaxInput.classList.toggle('is-invalid', customRange.maxInvalid);

    if (!customRange.valid) {
      elements.customRangeError.textContent = customRange.message;
      elements.customRangeError.hidden = false;
    } else {
      elements.customRangeError.textContent = '';
      elements.customRangeError.hidden = true;
    }
  }

  function createCurrencyCell(amount, className) {
    const cell = document.createElement('td');
    cell.className = className ? `num-col ${className}` : 'num-col';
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

    const basicCell = createCurrencyCell(employee.basicSalary, 'salary-muted');
    const allowanceCell = createCurrencyCell(employee.allowance, 'salary-muted');
    const deductionCell = createCurrencyCell(employee.deduction, 'salary-muted');

    const netCell = document.createElement('td');
    netCell.className = 'num-col';
    const netPill = document.createElement('span');
    netPill.className = 'net-salary-pill';
    netPill.textContent = formatCurrency(netSalary);
    netCell.appendChild(netPill);

    const actionCell = document.createElement('td');
    actionCell.className = 'actions-col';
    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'row-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn-action btn-edit';
    editBtn.dataset.editId = String(employee.id);
    editBtn.setAttribute('aria-label', `Edit ${employee.name}`);
    editBtn.appendChild(
      createIconSvg(
        '<path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"></path>'
      )
    );
    const editText = document.createElement('span');
    editText.textContent = 'Edit';
    editBtn.appendChild(editText);

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn-action btn-delete';
    deleteBtn.dataset.deleteId = String(employee.id);
    deleteBtn.setAttribute('aria-label', `Delete ${employee.name}`);
    deleteBtn.appendChild(
      createIconSvg(
        '<path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="M19 6l-1 14H6L5 6"></path>'
      )
    );
    const deleteText = document.createElement('span');
    deleteText.textContent = 'Delete';
    deleteBtn.appendChild(deleteText);

    actionsWrap.append(editBtn, deleteBtn);
    actionCell.appendChild(actionsWrap);

    row.append(idCell, nameCell, basicCell, allowanceCell, deductionCell, netCell, actionCell);
    return row;
  }

  function renderTable() {
    const totalCount = state.employees.length;
    const { employees: visibleEmployees, customRange } = getVisibleEmployees();

    renderCustomRangePanel(customRange);

    elements.resultsCount.textContent =
      `Showing ${visibleEmployees.length} of ${totalCount} ${totalCount === 1 ? 'employee' : 'employees'}`;
    elements.clearFiltersBtn.hidden = !hasActiveControls();

    elements.tableBody.innerHTML = '';

    if (totalCount === 0) {
      elements.tableContainer.hidden = true;
      elements.emptyState.hidden = false;
      elements.emptyStateTitle.textContent = 'No employees in payroll yet.';
      elements.emptyStateMessage.textContent =
        'Add an employee to start calculating net salaries and payroll totals.';
      elements.emptyStateResetBtn.hidden = true;
      elements.emptyStateActionBtn.hidden = false;
      return;
    }

    if (visibleEmployees.length === 0) {
      elements.tableContainer.hidden = true;
      elements.emptyState.hidden = false;
      elements.emptyStateTitle.textContent = 'No employees found.';
      elements.emptyStateMessage.textContent =
        state.salaryFilter === 'custom' && !customRange.valid
          ? customRange.message
          : 'No employees match the active search and salary filter.';
      elements.emptyStateResetBtn.hidden = false;
      elements.emptyStateActionBtn.hidden = true;
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const employee of visibleEmployees) {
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
    elements.netSalaryPreview.style.color = estimated < 0 ? '#d64545' : '';
  }

  /* ---------- Modals ---------- */

  function openAddModal() {
    state.lastFocusedElement = document.activeElement;
    state.editingEmployeeId = null;

    elements.employeeModalTitle.textContent = 'Add Employee';
    elements.employeeModalSubtitle.textContent =
      'Enter salary components to compute net pay automatically.';
    elements.saveEmployeeBtn.textContent = 'Save Employee';

    elements.employeeForm.reset();
    clearFieldErrors();
    updateNetSalaryPreview();
    elements.employeeModal.hidden = false;
    elements.nameInput.focus();
  }

  function openEditModal(employeeId) {
    const employee = state.employees.find((item) => item.id === employeeId);
    if (!employee) {
      return;
    }

    state.lastFocusedElement = document.activeElement;
    state.editingEmployeeId = employee.id;

    elements.employeeModalTitle.textContent = 'Edit Employee';
    elements.employeeModalSubtitle.textContent =
      `Updating employee record ID: ${employee.id}. Changes recalculate payroll immediately.`;
    elements.saveEmployeeBtn.textContent = 'Save Changes';

    elements.nameInput.value = employee.name;
    elements.basicSalaryInput.value = String(employee.basicSalary);
    elements.allowanceInput.value = String(employee.allowance);
    elements.deductionInput.value = String(employee.deduction);

    clearFieldErrors();
    updateNetSalaryPreview();
    elements.employeeModal.hidden = false;
    elements.nameInput.focus();
  }

  function closeEmployeeModal() {
    elements.employeeModal.hidden = true;
    state.editingEmployeeId = null;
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

  function handleEmployeeFormSubmit(event) {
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

    if (state.editingEmployeeId !== null) {
      const targetId = state.editingEmployeeId;
      const existing = state.employees.find((employee) => employee.id === targetId);
      if (!existing) {
        closeEmployeeModal();
        return;
      }

      const updatedEmployee = {
        id: targetId,
        ...validation.employee
      };

      state.employees = state.employees.map((employee) =>
        employee.id === targetId ? updatedEmployee : employee
      );

      saveEmployeesToStorage(state.employees);
      closeEmployeeModal();
      renderApp();

      const netFormatted = formatCurrency(calculateNetSalary(updatedEmployee));
      showStatusBanner(
        `Updated ${updatedEmployee.name} (ID: ${updatedEmployee.id}) — net salary is now ${netFormatted}.`,
        'success'
      );
      return;
    }

    const newEmployee = {
      id: generateNextId(state.employees),
      ...validation.employee
    };

    state.employees.push(newEmployee);
    saveEmployeesToStorage(state.employees);
    closeEmployeeModal();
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

  function handleClearFilters() {
    state.searchQuery = '';
    state.salaryFilter = 'all';
    state.customMinSalary = '';
    state.customMaxSalary = '';
    state.sortBy = 'default';

    elements.searchInput.value = '';
    elements.salaryFilter.value = 'all';
    elements.customMinInput.value = '';
    elements.customMaxInput.value = '';
    elements.sortSelect.value = 'default';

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

    elements.customMinInput.addEventListener('input', (event) => {
      state.customMinSalary = event.target.value;
      renderTable();
    });

    elements.customMaxInput.addEventListener('input', (event) => {
      state.customMaxSalary = event.target.value;
      renderTable();
    });

    elements.sortSelect.addEventListener('change', (event) => {
      state.sortBy = event.target.value;
      renderTable();
    });

    elements.clearFiltersBtn.addEventListener('click', handleClearFilters);
    elements.emptyStateResetBtn.addEventListener('click', handleClearFilters);

    elements.openAddModalBtn.addEventListener('click', openAddModal);
    elements.emptyStateActionBtn.addEventListener('click', openAddModal);
    elements.closeEmployeeModalBtn.addEventListener('click', closeEmployeeModal);
    elements.cancelEmployeeModalBtn.addEventListener('click', closeEmployeeModal);
    elements.employeeForm.addEventListener('submit', handleEmployeeFormSubmit);

    elements.basicSalaryInput.addEventListener('input', updateNetSalaryPreview);
    elements.allowanceInput.addEventListener('input', updateNetSalaryPreview);
    elements.deductionInput.addEventListener('input', updateNetSalaryPreview);

    elements.tableBody.addEventListener('click', (event) => {
      const editButton = event.target.closest('button[data-edit-id]');
      if (editButton) {
        const employeeId = Number(editButton.dataset.editId);
        if (Number.isInteger(employeeId)) {
          openEditModal(employeeId);
        }
        return;
      }

      const deleteButton = event.target.closest('button[data-delete-id]');
      if (deleteButton) {
        const employeeId = Number(deleteButton.dataset.deleteId);
        if (Number.isInteger(employeeId)) {
          openDeleteModal(employeeId);
        }
      }
    });

    elements.closeDeleteModalBtn.addEventListener('click', closeDeleteModal);
    elements.cancelDeleteBtn.addEventListener('click', closeDeleteModal);
    elements.confirmDeleteBtn.addEventListener('click', handleConfirmDelete);

    elements.employeeModal.addEventListener('click', (event) => {
      if (event.target === elements.employeeModal) {
        closeEmployeeModal();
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
      if (!elements.employeeModal.hidden) {
        closeEmployeeModal();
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
