(() => {
  'use strict';

  const EMPLOYEE_STORAGE_KEY = 'adixa_employee_salary_calculator_v1';
  const AUDIT_STORAGE_KEY = 'adixa_employee_audit_logs_v1';

  const VIEW_META = {
    dashboard: { title: 'Dashboard', breadcrumb: 'Dashboard' },
    employees: { title: 'Employees', breadcrumb: 'Employees' },
    payroll: { title: 'Payroll', breadcrumb: 'Payroll' },
    analytics: { title: 'Salary Analytics', breadcrumb: 'Salary Analytics' },
    history: { title: 'Employee History', breadcrumb: 'Employee History' },
    audit: { title: 'Audit Logs', breadcrumb: 'Audit Logs' },
    archived: { title: 'Archived Employees', breadcrumb: 'Archived Employees' },
    settings: { title: 'Settings', breadcrumb: 'Settings' }
  };

  const STARTER_EMPLOYEES = [
    { id: 1, name: 'Rahul Sharma', basicSalary: 25000, allowance: 5000, deduction: 2000 },
    { id: 2, name: 'Priya Patel', basicSalary: 30000, allowance: 6000, deduction: 3000 },
    { id: 3, name: 'Amit Verma', basicSalary: 20000, allowance: 4000, deduction: 1000 },
    { id: 4, name: 'Sneha Joshi', basicSalary: 35000, allowance: 7000, deduction: 4000 },
    { id: 5, name: 'Karan Mehta', basicSalary: 28000, allowance: 3000, deduction: 1500 }
  ];

  const currencyFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });

  const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  const state = {
    employees: [],
    auditLogs: [],
    activeView: 'dashboard',

    // Employees directory filters
    searchQuery: '',
    salaryFilter: 'all',
    customMinSalary: '',
    customMaxSalary: '',
    sortBy: 'default',

    // Payroll filters
    payrollSearchQuery: '',
    payrollFilter: 'all',

    // History view selection
    selectedHistoryEmployeeId: null,

    // Audit filters
    auditSearchQuery: '',
    auditTypeFilter: 'all',
    auditDateFilter: '',

    // Modal state
    editingEmployeeId: null,
    viewingEmployeeId: null,
    pendingArchiveId: null,
    lastFocusedElement: null
  };

  let bannerTimerId = null;
  let eventSequence = 0;

  const elements = {
    sidebar: document.getElementById('sidebar'),
    sidebarBackdrop: document.getElementById('sidebar-backdrop'),
    sidebarCloseBtn: document.getElementById('sidebar-close-btn'),
    mobileMenuBtn: document.getElementById('mobile-menu-btn'),
    navItems: Array.from(document.querySelectorAll('.nav-item')),
    navActiveCount: document.getElementById('nav-active-count'),
    navAuditCount: document.getElementById('nav-audit-count'),
    navArchivedCount: document.getElementById('nav-archived-count'),
    breadcrumbCurrent: document.getElementById('breadcrumb-current'),
    pageTitle: document.getElementById('page-title'),

    statusBanner: document.getElementById('status-banner'),
    statusBannerText: document.getElementById('status-banner-text'),
    statusBannerClose: document.getElementById('status-banner-close'),

    // Views
    views: {
      dashboard: document.getElementById('view-dashboard'),
      employees: document.getElementById('view-employees'),
      payroll: document.getElementById('view-payroll'),
      analytics: document.getElementById('view-analytics'),
      history: document.getElementById('view-history'),
      audit: document.getElementById('view-audit'),
      archived: document.getElementById('view-archived'),
      settings: document.getElementById('view-settings')
    },

    // Dashboard
    dashTotalEmployees: document.getElementById('dash-total-employees'),
    dashTotalPayroll: document.getElementById('dash-total-payroll'),
    dashAvgSalary: document.getElementById('dash-avg-salary'),
    dashTotalDeductions: document.getElementById('dash-total-deductions'),
    dashDistributionChart: document.getElementById('dash-distribution-chart'),
    dashCompositionChart: document.getElementById('dash-composition-chart'),
    dashRecentEmployees: document.getElementById('dash-recent-employees'),
    dashRecentActivity: document.getElementById('dash-recent-activity'),

    // Employees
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

    // Payroll
    payrollTotalBasic: document.getElementById('payroll-total-basic'),
    payrollTotalAllowances: document.getElementById('payroll-total-allowances'),
    payrollTotalDeductions: document.getElementById('payroll-total-deductions'),
    payrollTotalNet: document.getElementById('payroll-total-net'),
    payrollResultsCount: document.getElementById('payroll-results-count'),
    payrollClearFiltersBtn: document.getElementById('payroll-clear-filters-btn'),
    payrollSearchInput: document.getElementById('payroll-search-input'),
    payrollFilterSelect: document.getElementById('payroll-filter-select'),
    payrollTableContainer: document.getElementById('payroll-table-container'),
    payrollTableBody: document.getElementById('payroll-table-body'),
    payrollEmptyState: document.getElementById('payroll-empty-state'),

    // Analytics
    analyticsHighest: document.getElementById('analytics-highest'),
    analyticsHighestName: document.getElementById('analytics-highest-name'),
    analyticsLowest: document.getElementById('analytics-lowest'),
    analyticsLowestName: document.getElementById('analytics-lowest-name'),
    analyticsAverage: document.getElementById('analytics-average'),
    analyticsAllowances: document.getElementById('analytics-allowances'),
    analyticsDeductions: document.getElementById('analytics-deductions'),
    analyticsDistSvg: document.getElementById('analytics-dist-svg'),
    analyticsComparison: document.getElementById('analytics-comparison'),
    analyticsProgressionList: document.getElementById('analytics-progression-list'),

    // History
    historyEmployeeSelect: document.getElementById('history-employee-select'),
    historyOpenDetailsBtn: document.getElementById('history-open-details-btn'),
    historyEmployeeSummary: document.getElementById('history-employee-summary'),
    historyTimeline: document.getElementById('history-timeline'),

    // Audit
    auditResultsCount: document.getElementById('audit-results-count'),
    auditClearFiltersBtn: document.getElementById('audit-clear-filters-btn'),
    auditSearchInput: document.getElementById('audit-search-input'),
    auditTypeFilter: document.getElementById('audit-type-filter'),
    auditDateFilter: document.getElementById('audit-date-filter'),
    auditTableContainer: document.getElementById('audit-table-container'),
    auditTableBody: document.getElementById('audit-table-body'),
    auditEmptyState: document.getElementById('audit-empty-state'),
    auditEmptyResetBtn: document.getElementById('audit-empty-reset-btn'),

    // Archived
    archivedCountLabel: document.getElementById('archived-count-label'),
    archivedTableContainer: document.getElementById('archived-table-container'),
    archivedTableBody: document.getElementById('archived-table-body'),
    archivedEmptyState: document.getElementById('archived-empty-state'),

    // Settings
    settingsActiveCount: document.getElementById('settings-active-count'),
    settingsArchivedCount: document.getElementById('settings-archived-count'),
    settingsAuditCount: document.getElementById('settings-audit-count'),

    // Add/Edit Modal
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

    // Details Modal
    detailsModal: document.getElementById('details-modal'),
    detailsModalTitle: document.getElementById('details-modal-title'),
    detailsModalSubtitle: document.getElementById('details-modal-subtitle'),
    detailsStatusBadge: document.getElementById('details-status-badge'),
    closeDetailsModalBtn: document.getElementById('close-details-modal-btn'),
    detailsCloseBtn: document.getElementById('details-close-btn'),
    detailsEditBtn: document.getElementById('details-edit-btn'),
    detailsRestoreBtn: document.getElementById('details-restore-btn'),
    detailsId: document.getElementById('details-id'),
    detailsName: document.getElementById('details-name'),
    detailsStatus: document.getElementById('details-status'),
    detailsActors: document.getElementById('details-actors'),
    detailsCreatedLabel: document.getElementById('details-created-label'),
    detailsCreatedAt: document.getElementById('details-created-at'),
    detailsUpdatedAt: document.getElementById('details-updated-at'),
    detailsStarterNote: document.getElementById('details-starter-note'),
    detailsBasic: document.getElementById('details-basic'),
    detailsAllowance: document.getElementById('details-allowance'),
    detailsDeduction: document.getElementById('details-deduction'),
    detailsNet: document.getElementById('details-net'),
    breakdownEarningsBar: document.getElementById('breakdown-earnings-bar'),
    breakdownDeductionsBar: document.getElementById('breakdown-deductions-bar'),
    detailsGross: document.getElementById('details-gross'),
    detailsDeductionLegend: document.getElementById('details-deduction-legend'),
    detailsNetLegend: document.getElementById('details-net-legend'),
    progressionContent: document.getElementById('progression-content'),
    detailsEventCount: document.getElementById('details-event-count'),
    detailsTimeline: document.getElementById('details-timeline'),

    // Archive Modal
    archiveModal: document.getElementById('archive-modal'),
    closeArchiveModalBtn: document.getElementById('close-archive-modal-btn'),
    cancelArchiveBtn: document.getElementById('cancel-archive-btn'),
    confirmArchiveBtn: document.getElementById('confirm-archive-btn'),
    archiveEmployeeName: document.getElementById('archive-employee-name'),
    archiveEmployeeId: document.getElementById('archive-employee-id')
  };

  /* ---------- Core Helpers ---------- */

  function nowIso() {
    return new Date().toISOString();
  }

  function calculateNetSalary(employee) {
    return employee.basicSalary + employee.allowance - employee.deduction;
  }

  function formatCurrency(amount) {
    return currencyFormatter.format(amount);
  }

  function formatSignedCurrency(delta) {
    const abs = formatCurrency(Math.abs(delta));
    if (delta > 0) return `+${abs}`;
    if (delta < 0) return `-${abs}`;
    return abs;
  }

  function formatDateTime(isoString) {
    if (!isoString) return '-';
    const date = new Date(isoString);
    return Number.isNaN(date.getTime()) ? '-' : dateTimeFormatter.format(date);
  }

  function toLocalDateKey(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  function generateNextEmployeeId(employees) {
    return employees.length === 0
      ? 1
      : employees.reduce((max, emp) => (emp.id > max ? emp.id : max), 0) + 1;
  }

  function generateEventId() {
    eventSequence += 1;
    return `evt_${Date.now()}_${eventSequence}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function getActiveEmployees() {
    return state.employees.filter((e) => e.status !== 'archived');
  }

  function getArchivedEmployees() {
    return state.employees.filter((e) => e.status === 'archived');
  }

  function computePayrollTotals(employees) {
    return employees.reduce(
      (acc, emp) => {
        const net = calculateNetSalary(emp);
        acc.basic += emp.basicSalary;
        acc.allowance += emp.allowance;
        acc.deduction += emp.deduction;
        acc.net += net;
        acc.gross += emp.basicSalary + emp.allowance;
        return acc;
      },
      { basic: 0, allowance: 0, deduction: 0, net: 0, gross: 0 }
    );
  }

  function computeDistribution(employees) {
    let below = 0;
    let middle = 0;
    let above = 0;
    for (const emp of employees) {
      const net = calculateNetSalary(emp);
      if (net < 25000) below += 1;
      else if (net <= 30000) middle += 1;
      else above += 1;
    }
    return [
      { key: 'below', label: 'Below ₹25,000', count: below, barClass: 'bar-fill-muted', color: '#64748b' },
      { key: 'middle', label: '₹25,000–₹30,000', count: middle, barClass: '', color: '#3659c9' },
      { key: 'above', label: 'Above ₹30,000', count: above, barClass: 'bar-fill-success', color: '#16845b' }
    ];
  }

  function formatAuditValue(field, value) {
    if (value === null || value === undefined) return '-';
    if (field === 'basicSalary' || field === 'allowance' || field === 'deduction') {
      return typeof value === 'number' ? formatCurrency(value) : String(value);
    }
    return String(value);
  }

  function getEventTone(event) {
    if (event.eventType === 'EMPLOYEE_ARCHIVED') return 'warning';
    if (event.eventType === 'SALARY_CHANGED' || event.eventType === 'ALLOWANCE_CHANGED') {
      if (typeof event.oldValue === 'number' && typeof event.newValue === 'number') {
        return event.newValue > event.oldValue ? 'increase' : 'warning';
      }
      return 'info';
    }
    if (event.eventType === 'DEDUCTION_CHANGED') {
      if (typeof event.oldValue === 'number' && typeof event.newValue === 'number') {
        return event.newValue > event.oldValue ? 'warning' : 'increase';
      }
      return 'neutral';
    }
    if (event.eventType === 'EMPLOYEE_UPDATED' || event.eventType === 'EMPLOYEE_RESTORED') {
      return 'info';
    }
    return 'neutral';
  }

  function getSortedAuditLogs(logs) {
    return logs.slice().sort((a, b) => {
      const diff = new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      return diff !== 0 ? diff : b.id.localeCompare(a.id);
    });
  }

  /* ---------- Audit Event Builders ---------- */

  function createAuditEvent(payload) {
    return {
      id: generateEventId(),
      employeeId: payload.employeeId,
      employeeName: payload.employeeName,
      eventType: payload.eventType,
      field: payload.field ?? null,
      oldValue: payload.oldValue ?? null,
      newValue: payload.newValue ?? null,
      previousNetSalary: payload.previousNetSalary ?? null,
      newNetSalary: payload.newNetSalary ?? null,
      actor: payload.actor ?? 'Local User',
      timestamp: payload.timestamp ?? nowIso(),
      description: payload.description
    };
  }

  function recordAuditEvents(events) {
    if (!Array.isArray(events) || events.length === 0) return;
    state.auditLogs.push(...events);
    saveAuditLogsToStorage(state.auditLogs);
  }

  function buildStarterEmployeesWithMetadata(timestamp) {
    return STARTER_EMPLOYEES.map((emp) => ({
      ...emp,
      createdAt: timestamp,
      updatedAt: timestamp,
      createdBy: 'System',
      updatedBy: 'System',
      status: 'active',
      isStarterRecord: true
    }));
  }

  function buildBaselineCreationEvents(employees, description, timestamp) {
    return employees.map((emp) =>
      createAuditEvent({
        employeeId: emp.id,
        employeeName: emp.name,
        eventType: 'EMPLOYEE_CREATED',
        field: 'record',
        oldValue: null,
        newValue: emp.name,
        previousNetSalary: null,
        newNetSalary: calculateNetSalary(emp),
        actor: 'System',
        timestamp,
        description
      })
    );
  }

  function buildDiffAuditEvents(oldEmp, newEmp, timestamp) {
    const events = [];
    const prevNet = calculateNetSalary(oldEmp);
    const nextNet = calculateNetSalary(newEmp);

    if (oldEmp.name !== newEmp.name) {
      events.push(
        createAuditEvent({
          employeeId: newEmp.id,
          employeeName: newEmp.name,
          eventType: 'EMPLOYEE_UPDATED',
          field: 'name',
          oldValue: oldEmp.name,
          newValue: newEmp.name,
          actor: 'Local User',
          timestamp,
          description: `Employee name updated from "${oldEmp.name}" to "${newEmp.name}"`
        })
      );
    }

    if (oldEmp.basicSalary !== newEmp.basicSalary) {
      const diff = newEmp.basicSalary - oldEmp.basicSalary;
      events.push(
        createAuditEvent({
          employeeId: newEmp.id,
          employeeName: newEmp.name,
          eventType: 'SALARY_CHANGED',
          field: 'basicSalary',
          oldValue: oldEmp.basicSalary,
          newValue: newEmp.basicSalary,
          previousNetSalary: prevNet,
          newNetSalary: nextNet,
          actor: 'Local User',
          timestamp,
          description: `Basic salary ${diff > 0 ? 'increased' : 'decreased'} by ${formatCurrency(Math.abs(diff))}`
        })
      );
    }

    if (oldEmp.allowance !== newEmp.allowance) {
      const diff = newEmp.allowance - oldEmp.allowance;
      events.push(
        createAuditEvent({
          employeeId: newEmp.id,
          employeeName: newEmp.name,
          eventType: 'ALLOWANCE_CHANGED',
          field: 'allowance',
          oldValue: oldEmp.allowance,
          newValue: newEmp.allowance,
          previousNetSalary: prevNet,
          newNetSalary: nextNet,
          actor: 'Local User',
          timestamp,
          description: `Allowance ${diff > 0 ? 'increased' : 'decreased'} by ${formatCurrency(Math.abs(diff))}`
        })
      );
    }

    if (oldEmp.deduction !== newEmp.deduction) {
      const diff = newEmp.deduction - oldEmp.deduction;
      const impact = diff > 0 ? 'reduces take-home salary' : 'increases take-home salary';
      events.push(
        createAuditEvent({
          employeeId: newEmp.id,
          employeeName: newEmp.name,
          eventType: 'DEDUCTION_CHANGED',
          field: 'deduction',
          oldValue: oldEmp.deduction,
          newValue: newEmp.deduction,
          previousNetSalary: prevNet,
          newNetSalary: nextNet,
          actor: 'Local User',
          timestamp,
          description: `Deduction ${diff > 0 ? 'increased' : 'decreased'} by ${formatCurrency(Math.abs(diff))} (${impact})`
        })
      );
    }

    return events;
  }

  /* ---------- Search / Filter / Sort ---------- */

  function matchesSearch(employee, query) {
    const normalized = query.trim().toLowerCase();
    return normalized === '' || employee.name.toLowerCase().includes(normalized);
  }

  function parseOptionalBound(rawValue, label) {
    const trimmed = String(rawValue).trim();
    if (trimmed === '') return { valid: true, value: null };
    const n = Number(trimmed);
    if (!Number.isFinite(n) || Number.isNaN(n)) return { valid: false, message: `${label} must be a valid number.` };
    if (n < 0) return { valid: false, message: `${label} cannot be negative.` };
    return { valid: true, value: n };
  }

  function validateCustomRange(rawMin, rawMax) {
    const minRes = parseOptionalBound(rawMin, 'Minimum salary');
    if (!minRes.valid) return { valid: false, minInvalid: true, maxInvalid: false, message: minRes.message };
    const maxRes = parseOptionalBound(rawMax, 'Maximum salary');
    if (!maxRes.valid) return { valid: false, minInvalid: false, maxInvalid: true, message: maxRes.message };
    if (minRes.value !== null && maxRes.value !== null && minRes.value > maxRes.value) {
      return { valid: false, minInvalid: true, maxInvalid: true, message: 'Minimum salary cannot exceed maximum salary.' };
    }
    return { valid: true, min: minRes.value, max: maxRes.value, minInvalid: false, maxInvalid: false, message: '' };
  }

  function matchesSalaryFilter(netSalary, filterValue, customRange) {
    switch (filterValue) {
      case 'below-25000': return netSalary < 25000;
      case '25000-30000': return netSalary >= 25000 && netSalary <= 30000;
      case 'above-30000': return netSalary > 30000;
      case 'custom':
        if (!customRange.valid) return false;
        if (customRange.min !== null && netSalary < customRange.min) return false;
        if (customRange.max !== null && netSalary > customRange.max) return false;
        return true;
      case 'all':
      default:
        return true;
    }
  }

  function sortEmployees(list, sortBy) {
    const copy = list.slice();
    switch (sortBy) {
      case 'name-asc': return copy.sort((a, b) => a.name.localeCompare(b.name));
      case 'name-desc': return copy.sort((a, b) => b.name.localeCompare(a.name));
      case 'net-asc': return copy.sort((a, b) => calculateNetSalary(a) - calculateNetSalary(b));
      case 'net-desc': return copy.sort((a, b) => calculateNetSalary(b) - calculateNetSalary(a));
      case 'default':
      default:
        return copy;
    }
  }

  function getVisibleActiveEmployees() {
    const active = getActiveEmployees();
    const customRange =
      state.salaryFilter === 'custom'
        ? validateCustomRange(state.customMinSalary, state.customMaxSalary)
        : { valid: true, min: null, max: null, minInvalid: false, maxInvalid: false, message: '' };

    const filtered = active.filter(
      (emp) => matchesSearch(emp, state.searchQuery) && matchesSalaryFilter(calculateNetSalary(emp), state.salaryFilter, customRange)
    );
    return { totalActive: active.length, employees: sortEmployees(filtered, state.sortBy), customRange };
  }

  function getFilteredAuditLogs() {
    const q = state.auditSearchQuery.trim().toLowerCase();
    return getSortedAuditLogs(state.auditLogs).filter((event) => {
      if (state.auditTypeFilter !== 'all' && event.eventType !== state.auditTypeFilter) return false;
      if (state.auditDateFilter !== '' && toLocalDateKey(event.timestamp) !== state.auditDateFilter) return false;
      if (q !== '') {
        const hitName = String(event.employeeName || '').toLowerCase().includes(q);
        const hitId = String(event.employeeId).toLowerCase().includes(q);
        if (!hitName && !hitId) return false;
      }
      return true;
    });
  }

  function calculateSalaryProgression(employee) {
    const events = state.auditLogs
      .filter(
        (e) =>
          e.employeeId === employee.id &&
          e.eventType === 'SALARY_CHANGED' &&
          typeof e.oldValue === 'number' &&
          typeof e.newValue === 'number'
      )
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    if (events.length === 0) return null;
    const initialBasicSalary = events[0].oldValue;
    const currentBasicSalary = employee.basicSalary;
    const absoluteChange = currentBasicSalary - initialBasicSalary;
    const percentageChange = initialBasicSalary === 0 ? null : (absoluteChange / initialBasicSalary) * 100;
    return { initialBasicSalary, currentBasicSalary, absoluteChange, percentageChange, changesCount: events.length };
  }

  /* ---------- Form Validation ---------- */

  function parseSalaryInput(rawValue) {
    const trimmed = String(rawValue).trim();
    if (trimmed === '') return { valid: false, message: 'This field is required.' };
    const n = Number(trimmed);
    if (!Number.isFinite(n) || Number.isNaN(n)) return { valid: false, message: 'Enter a valid numeric value.' };
    if (n < 0) return { valid: false, message: 'Value cannot be negative.' };
    return { valid: true, value: n };
  }

  function validateEmployeeForm(raw) {
    const errors = {};
    const name = String(raw.name).trim();
    if (!name) errors.name = 'Employee name is required.';

    const basic = parseSalaryInput(raw.basicSalary);
    if (!basic.valid) errors.basicSalary = basic.message;
    const allow = parseSalaryInput(raw.allowance);
    if (!allow.valid) errors.allowance = allow.message;
    const deduct = parseSalaryInput(raw.deduction);
    if (!deduct.valid) errors.deduction = deduct.message;

    if (basic.valid && allow.valid && deduct.valid && deduct.value > basic.value + allow.value) {
      errors.deduction = 'Deduction cannot exceed Basic Salary + Allowance.';
    }

    if (Object.keys(errors).length > 0) return { valid: false, errors };
    return { valid: true, employee: { name, basicSalary: basic.value, allowance: allow.value, deduction: deduct.value } };
  }

  /* ---------- Storage & Backward-Compatible Migration ---------- */

  function isValidCoreEmployee(r) {
    return (
      r &&
      typeof r === 'object' &&
      typeof r.id === 'number' &&
      Number.isInteger(r.id) &&
      r.id > 0 &&
      typeof r.name === 'string' &&
      r.name.trim().length > 0 &&
      typeof r.basicSalary === 'number' &&
      Number.isFinite(r.basicSalary) &&
      r.basicSalary >= 0 &&
      typeof r.allowance === 'number' &&
      Number.isFinite(r.allowance) &&
      r.allowance >= 0 &&
      typeof r.deduction === 'number' &&
      Number.isFinite(r.deduction) &&
      r.deduction >= 0 &&
      calculateNetSalary(r) >= 0
    );
  }

  function isValidAuditEvent(e) {
    return (
      e &&
      typeof e === 'object' &&
      typeof e.id === 'string' &&
      typeof e.employeeId === 'number' &&
      typeof e.employeeName === 'string' &&
      typeof e.eventType === 'string' &&
      typeof e.timestamp === 'string' &&
      typeof e.description === 'string'
    );
  }

  function saveEmployeesToStorage(employees) {
    try {
      window.localStorage.setItem(EMPLOYEE_STORAGE_KEY, JSON.stringify(employees));
    } catch (_err) {
      // Ignore storage errors safely.
    }
  }

  function saveAuditLogsToStorage(logs) {
    try {
      window.localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(logs));
    } catch (_err) {
      // Ignore storage errors safely.
    }
  }

  function loadAndMigrateData() {
    const ts = nowIso();
    let employees = null;
    let needsSave = false;
    let migrated = false;
    let freshStarter = false;

    try {
      const raw = window.localStorage.getItem(EMPLOYEE_STORAGE_KEY);
      if (raw === null) {
        employees = buildStarterEmployeesWithMetadata(ts);
        needsSave = true;
        freshStarter = true;
      } else {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
          employees = buildStarterEmployeesWithMetadata(ts);
          needsSave = true;
          freshStarter = true;
        } else {
          const seen = new Set();
          const list = [];
          let ok = true;
          for (const item of parsed) {
            if (!isValidCoreEmployee(item) || seen.has(item.id)) {
              ok = false;
              break;
            }
            seen.add(item.id);
            const missingMeta =
              typeof item.createdAt !== 'string' ||
              typeof item.updatedAt !== 'string' ||
              typeof item.createdBy !== 'string' ||
              typeof item.updatedBy !== 'string' ||
              (item.status !== 'active' && item.status !== 'archived');
            if (missingMeta) {
              needsSave = true;
              migrated = true;
            }
            list.push({
              id: item.id,
              name: item.name.trim(),
              basicSalary: item.basicSalary,
              allowance: item.allowance,
              deduction: item.deduction,
              createdAt: typeof item.createdAt === 'string' ? item.createdAt : ts,
              updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : ts,
              createdBy: typeof item.createdBy === 'string' ? item.createdBy : 'System',
              updatedBy: typeof item.updatedBy === 'string' ? item.updatedBy : 'System',
              status: item.status === 'archived' ? 'archived' : 'active',
              isStarterRecord: Boolean(
                item.isStarterRecord ?? (missingMeta && STARTER_EMPLOYEES.some((s) => s.id === item.id))
              )
            });
          }
          employees = ok ? list : buildStarterEmployeesWithMetadata(ts);
          if (!ok) {
            needsSave = true;
            freshStarter = true;
          }
        }
      }
    } catch (_err) {
      employees = buildStarterEmployeesWithMetadata(ts);
      needsSave = true;
      freshStarter = true;
    }

    let logs = null;
    try {
      const rawLogs = window.localStorage.getItem(AUDIT_STORAGE_KEY);
      if (rawLogs !== null) {
        const parsedLogs = JSON.parse(rawLogs);
        if (Array.isArray(parsedLogs)) logs = parsedLogs.filter(isValidAuditEvent);
      }
    } catch (_err) {
      logs = null;
    }

    let saveLogs = false;
    if (logs === null) {
      if (freshStarter) {
        logs = buildBaselineCreationEvents(
          employees,
          'Starter record loaded into application (not an employment joining date)',
          ts
        );
      } else if (migrated) {
        logs = buildBaselineCreationEvents(
          employees,
          'Existing record migrated with metadata (no historical changes invented)',
          ts
        );
      } else {
        logs = [];
      }
      saveLogs = true;
    }

    if (needsSave) saveEmployeesToStorage(employees);
    if (saveLogs) saveAuditLogsToStorage(logs);

    state.employees = employees;
    state.auditLogs = logs;
  }

  /* ---------- UI Helpers ---------- */

  function showStatusBanner(message, type = 'success') {
    if (bannerTimerId !== null) window.clearTimeout(bannerTimerId);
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

  function createSvgEl(tag, attrs = {}) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    return el;
  }

  function createActionButton(label, cls, dataKey, idVal, ariaLabel) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `btn-action ${cls}`;
    btn.dataset[dataKey] = String(idVal);
    btn.setAttribute('aria-label', ariaLabel);
    btn.textContent = label;
    return btn;
  }

  function createEventBadge(event) {
    const span = document.createElement('span');
    span.className = `event-badge event-badge-${getEventTone(event)}`;
    span.textContent = event.eventType;
    return span;
  }

  function buildTimelineItem(event) {
    const li = document.createElement('li');
    li.className = `timeline-item tone-${getEventTone(event)}`;

    const head = document.createElement('div');
    head.className = 'timeline-item-header';
    head.appendChild(createEventBadge(event));
    const time = document.createElement('span');
    time.className = 'timeline-time';
    time.textContent = formatDateTime(event.timestamp);
    head.appendChild(time);

    const desc = document.createElement('p');
    desc.className = 'timeline-desc';
    desc.textContent = event.description;

    const meta = document.createElement('p');
    meta.className = 'timeline-meta';
    const addSpan = (t) => {
      const s = document.createElement('span');
      s.textContent = t;
      meta.appendChild(s);
    };

    if (event.oldValue !== null || event.newValue !== null) {
      addSpan(`Change: ${formatAuditValue(event.field, event.oldValue)} → ${formatAuditValue(event.field, event.newValue)}`);
    }
    if (typeof event.oldValue === 'number' && typeof event.newValue === 'number') {
      addSpan(`Delta: ${formatSignedCurrency(event.newValue - event.oldValue)}`);
    }
    if (typeof event.previousNetSalary === 'number' && typeof event.newNetSalary === 'number') {
      addSpan(`Net Salary: ${formatCurrency(event.previousNetSalary)} → ${formatCurrency(event.newNetSalary)}`);
    }
    addSpan(`Actor: ${event.actor || 'Local User'}`);

    li.append(head, desc, meta);
    return li;
  }

  /* ---------- Navigation & Drawer ---------- */

  function closeMobileSidebar() {
    elements.sidebar.classList.remove('is-open');
    elements.sidebarBackdrop.hidden = true;
  }

  function openMobileSidebar() {
    elements.sidebar.classList.add('is-open');
    elements.sidebarBackdrop.hidden = false;
  }

  function navigateTo(view) {
    if (!VIEW_META[view]) return;
    state.activeView = view;
    elements.pageTitle.textContent = VIEW_META[view].title;
    elements.breadcrumbCurrent.textContent = VIEW_META[view].breadcrumb;

    for (const btn of elements.navItems) {
      const isCurrent = btn.dataset.nav === view;
      btn.classList.toggle('is-active', isCurrent);
      if (isCurrent) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    }

    for (const [key, section] of Object.entries(elements.views)) {
      if (section) section.hidden = key !== view;
    }

    closeMobileSidebar();
    renderCurrentView();
  }

  /* ---------- View Renderers ---------- */

  function renderNavCounts() {
    const active = getActiveEmployees();
    const archived = getArchivedEmployees();
    elements.navActiveCount.textContent = String(active.length);
    elements.navArchivedCount.textContent = String(archived.length);
    elements.navAuditCount.textContent = String(state.auditLogs.length);
  }

  function renderDistributionBars(container, employees) {
    container.innerHTML = '';
    const dist = computeDistribution(employees);
    const total = employees.length;

    for (const bucket of dist) {
      const pct = total > 0 ? Math.round((bucket.count / total) * 100) : 0;
      const row = document.createElement('div');
      row.className = 'bar-row';

      const head = document.createElement('div');
      head.className = 'bar-row-head';
      const label = document.createElement('span');
      label.className = 'bar-row-label';
      label.textContent = bucket.label;
      const val = document.createElement('span');
      val.className = 'bar-row-val';
      val.textContent = `${bucket.count} (${pct}%)`;
      head.append(label, val);

      const track = document.createElement('div');
      track.className = 'bar-track';
      const fill = document.createElement('div');
      fill.className = `bar-fill ${bucket.barClass}`.trim();
      fill.style.width = `${pct}%`;
      track.appendChild(fill);

      row.append(head, track);
      container.appendChild(row);
    }
  }

  function renderDashboardView() {
    const active = getActiveEmployees();
    const totals = computePayrollTotals(active);
    const avg = active.length > 0 ? totals.net / active.length : 0;

    elements.dashTotalEmployees.textContent = String(active.length);
    elements.dashTotalPayroll.textContent = formatCurrency(totals.net);
    elements.dashAvgSalary.textContent = formatCurrency(Math.round(avg));
    elements.dashTotalDeductions.textContent = formatCurrency(totals.deduction);

    renderDistributionBars(elements.dashDistributionChart, active);

    // Payroll composition stacked bar
    elements.dashCompositionChart.innerHTML = '';
    const denom = totals.basic + totals.allowance + totals.deduction;
    const bar = document.createElement('div');
    bar.className = 'comp-bar';
    if (denom > 0) {
      const addSeg = (cls, val) => {
        const seg = document.createElement('div');
        seg.className = cls;
        seg.style.width = `${(val / denom) * 100}%`;
        bar.appendChild(seg);
      };
      addSeg('comp-seg-basic', totals.basic);
      addSeg('comp-seg-allow', totals.allowance);
      addSeg('comp-seg-deduct', totals.deduction);
    }

    const legend = document.createElement('div');
    legend.className = 'comp-legend';
    const items = [
      { label: 'Total Basic', value: formatCurrency(totals.basic), dot: 'dot-basic' },
      { label: 'Total Allowances', value: formatCurrency(totals.allowance), dot: 'dot-earnings' },
      { label: 'Total Deductions', value: formatCurrency(totals.deduction), dot: 'dot-deductions' },
      { label: 'Total Net', value: formatCurrency(totals.net), dot: 'dot-net' }
    ];
    for (const item of items) {
      const div = document.createElement('div');
      div.className = 'comp-legend-item';
      const left = document.createElement('span');
      left.className = 'comp-legend-label';
      const dot = document.createElement('i');
      dot.className = `legend-dot ${item.dot}`;
      left.append(dot, document.createTextNode(item.label));
      const strong = document.createElement('strong');
      strong.textContent = item.value;
      div.append(left, strong);
      legend.appendChild(div);
    }
    elements.dashCompositionChart.append(bar, legend);

    // Recently updated employees (top 5)
    elements.dashRecentEmployees.innerHTML = '';
    const recentEmps = active
      .slice()
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 5);
    if (recentEmps.length === 0) {
      const p = document.createElement('li');
      p.className = 'compact-empty';
      p.textContent = 'No active employees yet.';
      elements.dashRecentEmployees.appendChild(p);
    } else {
      for (const emp of recentEmps) {
        const li = document.createElement('li');
        li.className = 'compact-list-item';
        const main = document.createElement('div');
        main.className = 'compact-item-main';
        const title = document.createElement('p');
        title.className = 'compact-item-title';
        title.textContent = emp.name;
        const sub = document.createElement('p');
        sub.className = 'compact-item-sub';
        sub.textContent = `Updated ${formatDateTime(emp.updatedAt)}`;
        main.append(title, sub);

        const right = document.createElement('div');
        right.className = 'compact-item-right';
        const amt = document.createElement('span');
        amt.className = 'compact-item-amount';
        amt.textContent = formatCurrency(calculateNetSalary(emp));
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'link-btn';
        btn.dataset.detailsId = String(emp.id);
        btn.textContent = 'Details';
        right.append(amt, btn);

        li.append(main, right);
        elements.dashRecentEmployees.appendChild(li);
      }
    }

    // Recent activity (top 5 audit events)
    elements.dashRecentActivity.innerHTML = '';
    const recentLogs = getSortedAuditLogs(state.auditLogs).slice(0, 5);
    if (recentLogs.length === 0) {
      const p = document.createElement('li');
      p.className = 'compact-empty';
      p.textContent = 'No activity recorded yet.';
      elements.dashRecentActivity.appendChild(p);
    } else {
      for (const event of recentLogs) {
        const li = document.createElement('li');
        li.className = 'compact-list-item';
        const main = document.createElement('div');
        main.className = 'compact-item-main';
        const title = document.createElement('p');
        title.className = 'compact-item-title';
        title.textContent = event.description;
        const sub = document.createElement('p');
        sub.className = 'compact-item-sub';
        sub.textContent = `${event.employeeName} (ID: ${event.employeeId}) · ${formatDateTime(event.timestamp)}`;
        main.append(title, sub);

        const right = document.createElement('div');
        right.className = 'compact-item-right';
        right.appendChild(createEventBadge(event));
        li.append(main, right);
        elements.dashRecentActivity.appendChild(li);
      }
    }
  }

  function renderEmployeesView() {
    const { totalActive, employees: visible, customRange } = getVisibleActiveEmployees();
    const isCustom = state.salaryFilter === 'custom';
    elements.customRangePanel.hidden = !isCustom;
    elements.customMinInput.classList.toggle('is-invalid', isCustom && customRange.minInvalid);
    elements.customMaxInput.classList.toggle('is-invalid', isCustom && customRange.maxInvalid);
    elements.customRangeError.textContent = isCustom && !customRange.valid ? customRange.message : '';
    elements.customRangeError.hidden = !isCustom || customRange.valid;

    const hasFilters =
      state.searchQuery.trim() !== '' ||
      state.salaryFilter !== 'all' ||
      state.customMinSalary.trim() !== '' ||
      state.customMaxSalary.trim() !== '' ||
      state.sortBy !== 'default';

    elements.resultsCount.textContent = `Showing ${visible.length} of ${totalActive} ${totalActive === 1 ? 'employee' : 'employees'}`;
    elements.clearFiltersBtn.hidden = !hasFilters;
    elements.tableBody.innerHTML = '';

    if (totalActive === 0) {
      elements.tableContainer.hidden = true;
      elements.emptyState.hidden = false;
      elements.emptyStateTitle.textContent = 'No active employees in payroll.';
      elements.emptyStateMessage.textContent = 'Add a new employee or restore one from Archived Employees.';
      elements.emptyStateResetBtn.hidden = true;
      elements.emptyStateActionBtn.hidden = false;
      return;
    }

    if (visible.length === 0) {
      elements.tableContainer.hidden = true;
      elements.emptyState.hidden = false;
      elements.emptyStateTitle.textContent = 'No employees found.';
      elements.emptyStateMessage.textContent =
        isCustom && !customRange.valid
          ? customRange.message
          : 'No employees match the active search and salary filter.';
      elements.emptyStateResetBtn.hidden = false;
      elements.emptyStateActionBtn.hidden = true;
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const emp of visible) {
      const tr = document.createElement('tr');
      const net = calculateNetSalary(emp);

      const idTd = document.createElement('td');
      const idBadge = document.createElement('span');
      idBadge.className = 'id-badge';
      idBadge.textContent = String(emp.id);
      idTd.appendChild(idBadge);

      const nameTd = document.createElement('td');
      nameTd.className = 'employee-name-cell';
      nameTd.textContent = emp.name;

      const statusTd = document.createElement('td');
      const statusBadge = document.createElement('span');
      statusBadge.className = 'status-pill status-active';
      statusBadge.textContent = 'Active';
      statusTd.appendChild(statusBadge);

      const mkNum = (val, cls = 'salary-muted') => {
        const td = document.createElement('td');
        td.className = `num-col ${cls}`;
        td.textContent = formatCurrency(val);
        return td;
      };

      const netTd = document.createElement('td');
      netTd.className = 'num-col';
      const netPill = document.createElement('span');
      netPill.className = 'net-salary-pill';
      netPill.textContent = formatCurrency(net);
      netTd.appendChild(netPill);

      const actTd = document.createElement('td');
      actTd.className = 'actions-col';
      const wrap = document.createElement('div');
      wrap.className = 'row-actions';
      wrap.append(
        createActionButton('Details', 'btn-details', 'detailsId', emp.id, `View details for ${emp.name}`),
        createActionButton('Edit', 'btn-edit', 'editId', emp.id, `Edit ${emp.name}`),
        createActionButton('Archive', 'btn-delete', 'archiveId', emp.id, `Archive ${emp.name}`)
      );
      actTd.appendChild(wrap);

      tr.append(idTd, nameTd, statusTd, mkNum(emp.basicSalary), mkNum(emp.allowance), mkNum(emp.deduction), netTd, actTd);
      fragment.appendChild(tr);
    }

    elements.tableBody.appendChild(fragment);
    elements.tableContainer.hidden = false;
    elements.emptyState.hidden = true;
  }

  function renderPayrollView() {
    const active = getActiveEmployees();
    const totals = computePayrollTotals(active);

    elements.payrollTotalBasic.textContent = formatCurrency(totals.basic);
    elements.payrollTotalAllowances.textContent = formatCurrency(totals.allowance);
    elements.payrollTotalDeductions.textContent = formatCurrency(totals.deduction);
    elements.payrollTotalNet.textContent = formatCurrency(totals.net);

    const noRange = { valid: true, min: null, max: null };
    const filtered = active.filter(
      (emp) =>
        matchesSearch(emp, state.payrollSearchQuery) &&
        matchesSalaryFilter(calculateNetSalary(emp), state.payrollFilter, noRange)
    );

    elements.payrollResultsCount.textContent = `Showing ${filtered.length} of ${active.length} ${active.length === 1 ? 'employee' : 'employees'}`;
    elements.payrollClearFiltersBtn.hidden =
      state.payrollSearchQuery.trim() === '' && state.payrollFilter === 'all';
    elements.payrollTableBody.innerHTML = '';

    if (filtered.length === 0) {
      elements.payrollTableContainer.hidden = true;
      elements.payrollEmptyState.hidden = false;
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const emp of filtered) {
      const tr = document.createElement('tr');
      const gross = emp.basicSalary + emp.allowance;
      const net = calculateNetSalary(emp);

      const idTd = document.createElement('td');
      const idBadge = document.createElement('span');
      idBadge.className = 'id-badge';
      idBadge.textContent = String(emp.id);
      idTd.appendChild(idBadge);

      const nameTd = document.createElement('td');
      nameTd.className = 'employee-name-cell';
      nameTd.textContent = emp.name;

      const mkNum = (val, cls = 'salary-muted') => {
        const td = document.createElement('td');
        td.className = `num-col ${cls}`;
        td.textContent = formatCurrency(val);
        return td;
      };

      const netTd = document.createElement('td');
      netTd.className = 'num-col';
      const pill = document.createElement('span');
      pill.className = 'net-salary-pill';
      pill.textContent = formatCurrency(net);
      netTd.appendChild(pill);

      tr.append(
        idTd,
        nameTd,
        mkNum(emp.basicSalary),
        mkNum(emp.allowance),
        mkNum(gross, ''),
        mkNum(emp.deduction, 'text-danger'),
        netTd
      );
      fragment.appendChild(tr);
    }

    elements.payrollTableBody.appendChild(fragment);
    elements.payrollTableContainer.hidden = false;
    elements.payrollEmptyState.hidden = true;
  }

  function renderAnalyticsView() {
    const active = getActiveEmployees();
    const totals = computePayrollTotals(active);

    if (active.length === 0) {
      elements.analyticsHighest.textContent = '₹0';
      elements.analyticsHighestName.textContent = 'No active employees';
      elements.analyticsLowest.textContent = '₹0';
      elements.analyticsLowestName.textContent = 'No active employees';
      elements.analyticsAverage.textContent = '₹0';
    } else {
      const sorted = active.slice().sort((a, b) => calculateNetSalary(b) - calculateNetSalary(a));
      const high = sorted[0];
      const low = sorted[sorted.length - 1];
      elements.analyticsHighest.textContent = formatCurrency(calculateNetSalary(high));
      elements.analyticsHighestName.textContent = high.name;
      elements.analyticsLowest.textContent = formatCurrency(calculateNetSalary(low));
      elements.analyticsLowestName.textContent = low.name;
      elements.analyticsAverage.textContent = formatCurrency(Math.round(totals.net / active.length));
    }

    elements.analyticsAllowances.textContent = formatCurrency(totals.allowance);
    elements.analyticsDeductions.textContent = formatCurrency(totals.deduction);

    // Native SVG Bar Chart for Salary Distribution
    elements.analyticsDistSvg.innerHTML = '';
    const dist = computeDistribution(active);
    const maxCount = Math.max(1, ...dist.map((d) => d.count));
    const svg = createSvgEl('svg', { viewBox: '0 0 420 210', class: 'svg-bar-chart', role: 'img', 'aria-label': 'Salary distribution bar chart' });

    // Baseline
    svg.appendChild(createSvgEl('line', { x1: 30, y1: 165, x2: 390, y2: 165, stroke: '#d9e1ec', 'stroke-width': 1 }));

    dist.forEach((bucket, idx) => {
      const barW = 72;
      const gap = 46;
      const x = 56 + idx * (barW + gap);
      const barH = Math.round((bucket.count / maxCount) * 125);
      const y = 165 - barH;

      svg.appendChild(createSvgEl('rect', { x, y, width: barW, height: Math.max(barH, 3), rx: 6, fill: bucket.color }));

      const countText = createSvgEl('text', {
        x: x + barW / 2,
        y: Math.max(22, y - 8),
        'text-anchor': 'middle',
        fill: '#172033',
        'font-size': 13,
        'font-weight': 700
      });
      countText.textContent = `${bucket.count}`;
      svg.appendChild(countText);

      const labelText = createSvgEl('text', {
        x: x + barW / 2,
        y: 186,
        'text-anchor': 'middle',
        fill: '#667085',
        'font-size': 11.5,
        'font-weight': 600
      });
      labelText.textContent = bucket.label;
      svg.appendChild(labelText);
    });
    elements.analyticsDistSvg.appendChild(svg);

    // Employee net salary comparison
    elements.analyticsComparison.innerHTML = '';
    if (active.length === 0) {
      const p = document.createElement('p');
      p.className = 'compact-empty';
      p.textContent = 'No active employees to compare.';
      elements.analyticsComparison.appendChild(p);
    } else {
      const sorted = active.slice().sort((a, b) => calculateNetSalary(b) - calculateNetSalary(a));
      const maxNet = Math.max(1, calculateNetSalary(sorted[0]));
      for (const emp of sorted) {
        const net = calculateNetSalary(emp);
        const pct = Math.round((net / maxNet) * 100);
        const row = document.createElement('div');
        row.className = 'bar-row';
        const head = document.createElement('div');
        head.className = 'bar-row-head';
        const label = document.createElement('span');
        label.className = 'bar-row-label';
        label.textContent = emp.name;
        const val = document.createElement('span');
        val.className = 'bar-row-val';
        val.textContent = formatCurrency(net);
        head.append(label, val);
        const track = document.createElement('div');
        track.className = 'bar-track';
        const fill = document.createElement('div');
        fill.className = 'bar-fill';
        fill.style.width = `${pct}%`;
        track.appendChild(fill);
        row.append(head, track);
        elements.analyticsComparison.appendChild(row);
      }
    }

    // Recorded Salary Progression (genuine SALARY_CHANGED events only)
    elements.analyticsProgressionList.innerHTML = '';
    const withProgression = active
      .map((emp) => ({ emp, prog: calculateSalaryProgression(emp) }))
      .filter((item) => item.prog !== null);

    if (withProgression.length === 0) {
      const p = document.createElement('p');
      p.className = 'progression-empty';
      p.textContent = 'No salary progression recorded yet. Edit an employee\'s basic salary to begin tracking recorded progression.';
      elements.analyticsProgressionList.appendChild(p);
    } else {
      const wrap = document.createElement('div');
      wrap.className = 'progression-table-wrap';
      const table = document.createElement('table');
      table.className = 'data-table';
      const thead = document.createElement('thead');
      const hr = document.createElement('tr');
      for (const h of ['ID', 'Employee', 'Initial Basic', 'Current Basic', 'Change', '% Change']) {
        const th = document.createElement('th');
        th.textContent = h;
        if (['Initial Basic', 'Current Basic', 'Change', '% Change'].includes(h)) th.className = 'num-col';
        hr.appendChild(th);
      }
      thead.appendChild(hr);
      const tbody = document.createElement('tbody');
      for (const { emp, prog } of withProgression) {
        const tr = document.createElement('tr');
        const tdId = document.createElement('td');
        tdId.textContent = String(emp.id);
        const tdName = document.createElement('td');
        tdName.className = 'employee-name-cell';
        tdName.textContent = emp.name;
        const tdInit = document.createElement('td');
        tdInit.className = 'num-col salary-muted';
        tdInit.textContent = formatCurrency(prog.initialBasicSalary);
        const tdCurr = document.createElement('td');
        tdCurr.className = 'num-col';
        tdCurr.textContent = formatCurrency(prog.currentBasicSalary);
        const tdChg = document.createElement('td');
        tdChg.className = `num-col ${prog.absoluteChange > 0 ? 'text-success' : prog.absoluteChange < 0 ? 'text-danger' : ''}`;
        tdChg.textContent = formatSignedCurrency(prog.absoluteChange);
        const tdPct = document.createElement('td');
        tdPct.className = tdChg.className;
        tdPct.textContent = prog.percentageChange === null ? 'N/A (initial ₹0)' : `${prog.percentageChange >= 0 ? '+' : ''}${prog.percentageChange.toFixed(1)}%`;
        tr.append(tdId, tdName, tdInit, tdCurr, tdChg, tdPct);
        tbody.appendChild(tr);
      }
      table.append(thead, tbody);
      wrap.appendChild(table);
      elements.analyticsProgressionList.appendChild(wrap);
    }
  }

  function renderHistoryView() {
    const all = state.employees;
    elements.historyEmployeeSelect.innerHTML = '';

    if (all.length === 0) {
      elements.historyOpenDetailsBtn.disabled = true;
      elements.historyEmployeeSummary.innerHTML = '<span>No employees available.</span>';
      elements.historyTimeline.innerHTML = '';
      return;
    }

    if (
      state.selectedHistoryEmployeeId === null ||
      !all.some((e) => e.id === state.selectedHistoryEmployeeId)
    ) {
      state.selectedHistoryEmployeeId = all[0].id;
    }

    for (const emp of all) {
      const opt = document.createElement('option');
      opt.value = String(emp.id);
      opt.textContent = `${emp.name} (ID: ${emp.id})${emp.status === 'archived' ? ' — Archived' : ''}`;
      if (emp.id === state.selectedHistoryEmployeeId) opt.selected = true;
      elements.historyEmployeeSelect.appendChild(opt);
    }

    const selected = all.find((e) => e.id === state.selectedHistoryEmployeeId);
    elements.historyOpenDetailsBtn.disabled = !selected;
    elements.historyEmployeeSummary.innerHTML = '';
    elements.historyTimeline.innerHTML = '';
    if (!selected) return;

    const addSummary = (label, val) => {
      const span = document.createElement('span');
      const strong = document.createElement('strong');
      strong.textContent = val;
      span.append(document.createTextNode(`${label}: `), strong);
      elements.historyEmployeeSummary.appendChild(span);
    };
    addSummary('Status', selected.status === 'archived' ? 'Archived' : 'Active');
    addSummary('Current Net', formatCurrency(calculateNetSalary(selected)));
    addSummary('Last Updated', formatDateTime(selected.updatedAt));

    const events = getSortedAuditLogs(state.auditLogs.filter((e) => e.employeeId === selected.id));
    if (events.length === 0) {
      const li = document.createElement('li');
      li.className = 'progression-empty';
      li.textContent = 'No history events recorded for this employee yet.';
      elements.historyTimeline.appendChild(li);
    } else {
      for (const ev of events) elements.historyTimeline.appendChild(buildTimelineItem(ev));
    }
  }

  function renderAuditView() {
    const total = state.auditLogs.length;
    const filtered = getFilteredAuditLogs();
    const hasFilters =
      state.auditSearchQuery.trim() !== '' ||
      state.auditTypeFilter !== 'all' ||
      state.auditDateFilter !== '';

    elements.auditResultsCount.textContent = `Showing ${filtered.length} of ${total} ${total === 1 ? 'event' : 'events'}`;
    elements.auditClearFiltersBtn.hidden = !hasFilters;
    elements.auditTableBody.innerHTML = '';

    if (filtered.length === 0) {
      elements.auditTableContainer.hidden = true;
      elements.auditEmptyState.hidden = false;
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const ev of filtered) {
      const tr = document.createElement('tr');
      const tdTime = document.createElement('td');
      tdTime.className = 'audit-timestamp';
      tdTime.textContent = formatDateTime(ev.timestamp);

      const tdId = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = 'id-badge';
      badge.textContent = String(ev.employeeId);
      tdId.appendChild(badge);

      const tdName = document.createElement('td');
      tdName.className = 'employee-name-cell';
      tdName.textContent = ev.employeeName;

      const tdType = document.createElement('td');
      tdType.appendChild(createEventBadge(ev));

      const tdDesc = document.createElement('td');
      tdDesc.className = 'audit-description';
      tdDesc.textContent = ev.description;

      const tdPrev = document.createElement('td');
      tdPrev.className = 'num-col audit-val-muted';
      tdPrev.textContent = formatAuditValue(ev.field, ev.oldValue);

      const tdNew = document.createElement('td');
      tdNew.className = 'num-col';
      tdNew.textContent = formatAuditValue(ev.field, ev.newValue);

      const tdActor = document.createElement('td');
      tdActor.className = 'audit-val-muted';
      tdActor.textContent = ev.actor || 'Local User';

      tr.append(tdTime, tdId, tdName, tdType, tdDesc, tdPrev, tdNew, tdActor);
      fragment.appendChild(tr);
    }

    elements.auditTableBody.appendChild(fragment);
    elements.auditTableContainer.hidden = false;
    elements.auditEmptyState.hidden = true;
  }

  function renderArchivedView() {
    const archived = getArchivedEmployees();
    elements.archivedCountLabel.textContent = `${archived.length} archived ${archived.length === 1 ? 'employee' : 'employees'}`;
    elements.archivedTableBody.innerHTML = '';

    if (archived.length === 0) {
      elements.archivedTableContainer.hidden = true;
      elements.archivedEmptyState.hidden = false;
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const emp of archived) {
      const tr = document.createElement('tr');
      const idTd = document.createElement('td');
      const idBadge = document.createElement('span');
      idBadge.className = 'id-badge';
      idBadge.textContent = String(emp.id);
      idTd.appendChild(idBadge);

      const nameTd = document.createElement('td');
      nameTd.className = 'employee-name-cell';
      nameTd.textContent = emp.name;

      const netTd = document.createElement('td');
      netTd.className = 'num-col salary-muted';
      netTd.textContent = formatCurrency(calculateNetSalary(emp));

      const updTd = document.createElement('td');
      updTd.className = 'audit-timestamp';
      updTd.textContent = formatDateTime(emp.updatedAt);

      const stTd = document.createElement('td');
      const stPill = document.createElement('span');
      stPill.className = 'status-pill status-archived';
      stPill.textContent = 'Archived';
      stTd.appendChild(stPill);

      const actTd = document.createElement('td');
      actTd.className = 'actions-col';
      const wrap = document.createElement('div');
      wrap.className = 'row-actions';
      wrap.append(
        createActionButton('Details', 'btn-details', 'detailsId', emp.id, `View details for ${emp.name}`),
        createActionButton('Restore', 'btn-restore', 'restoreId', emp.id, `Restore ${emp.name}`)
      );
      actTd.appendChild(wrap);

      tr.append(idTd, nameTd, netTd, updTd, stTd, actTd);
      fragment.appendChild(tr);
    }

    elements.archivedTableBody.appendChild(fragment);
    elements.archivedTableContainer.hidden = false;
    elements.archivedEmptyState.hidden = true;
  }

  function renderSettingsView() {
    elements.settingsActiveCount.textContent = String(getActiveEmployees().length);
    elements.settingsArchivedCount.textContent = String(getArchivedEmployees().length);
    elements.settingsAuditCount.textContent = String(state.auditLogs.length);
  }

  function renderCurrentView() {
    renderNavCounts();
    switch (state.activeView) {
      case 'dashboard': renderDashboardView(); break;
      case 'employees': renderEmployeesView(); break;
      case 'payroll': renderPayrollView(); break;
      case 'analytics': renderAnalyticsView(); break;
      case 'history': renderHistoryView(); break;
      case 'audit': renderAuditView(); break;
      case 'archived': renderArchivedView(); break;
      case 'settings': renderSettingsView(); break;
      default: renderDashboardView(); break;
    }
  }

  function renderAllViews() {
    renderNavCounts();
    renderDashboardView();
    renderEmployeesView();
    renderPayrollView();
    renderAnalyticsView();
    renderHistoryView();
    renderAuditView();
    renderArchivedView();
    renderSettingsView();
  }

  /* ---------- Details Modal ---------- */

  function renderDetailsModal(employee) {
    const isArchived = employee.status === 'archived';
    const gross = employee.basicSalary + employee.allowance;
    const net = calculateNetSalary(employee);

    elements.detailsModalTitle.textContent = employee.name;
    elements.detailsModalSubtitle.textContent = `Employee ID: ${employee.id} · Record metadata & salary history`;
    elements.detailsStatusBadge.textContent = isArchived ? 'Archived' : 'Active';
    elements.detailsStatusBadge.className = `status-pill ${isArchived ? 'status-archived' : 'status-active'}`;

    elements.detailsId.textContent = String(employee.id);
    elements.detailsName.textContent = employee.name;
    elements.detailsStatus.textContent = isArchived ? 'Archived' : 'Active';
    elements.detailsActors.textContent = `${employee.createdBy} / ${employee.updatedBy}`;
    elements.detailsCreatedLabel.textContent = employee.isStarterRecord ? 'Loaded Into App' : 'Record Created';
    elements.detailsCreatedAt.textContent = formatDateTime(employee.createdAt);
    elements.detailsUpdatedAt.textContent = formatDateTime(employee.updatedAt);
    elements.detailsStarterNote.hidden = !employee.isStarterRecord;

    elements.detailsBasic.textContent = formatCurrency(employee.basicSalary);
    elements.detailsAllowance.textContent = formatCurrency(employee.allowance);
    elements.detailsDeduction.textContent = formatCurrency(employee.deduction);
    elements.detailsNet.textContent = formatCurrency(net);
    elements.detailsGross.textContent = formatCurrency(gross);
    elements.detailsDeductionLegend.textContent = formatCurrency(employee.deduction);
    elements.detailsNetLegend.textContent = formatCurrency(net);

    if (gross > 0) {
      const dPct = Math.min(100, (employee.deduction / gross) * 100);
      elements.breakdownEarningsBar.style.width = `${Math.max(0, 100 - dPct)}%`;
      elements.breakdownDeductionsBar.style.width = `${dPct}%`;
    } else {
      elements.breakdownEarningsBar.style.width = '0%';
      elements.breakdownDeductionsBar.style.width = '0%';
    }

    elements.progressionContent.innerHTML = '';
    const prog = calculateSalaryProgression(employee);
    if (!prog) {
      const p = document.createElement('p');
      p.className = 'progression-empty';
      p.textContent = 'No salary progression recorded yet.';
      elements.progressionContent.appendChild(p);
    } else {
      const grid = document.createElement('div');
      grid.className = 'progression-grid';
      const toneCls = prog.absoluteChange > 0 ? 'text-success' : prog.absoluteChange < 0 ? 'text-danger' : '';
      const cards = [
        { label: 'Initial Recorded Basic', value: formatCurrency(prog.initialBasicSalary), cls: '' },
        { label: 'Current Basic Salary', value: formatCurrency(prog.currentBasicSalary), cls: '' },
        { label: 'Absolute Change', value: formatSignedCurrency(prog.absoluteChange), cls: toneCls },
        { label: 'Percentage Change', value: prog.percentageChange === null ? 'N/A (initial ₹0)' : `${prog.percentageChange >= 0 ? '+' : ''}${prog.percentageChange.toFixed(1)}%`, cls: toneCls }
      ];
      for (const c of cards) {
        const box = document.createElement('div');
        box.className = 'salary-kv';
        const l = document.createElement('span');
        l.className = 'salary-kv-label';
        l.textContent = c.label;
        const v = document.createElement('span');
        v.className = `salary-kv-value ${c.cls}`.trim();
        v.textContent = c.value;
        box.append(l, v);
        grid.appendChild(box);
      }
      elements.progressionContent.appendChild(grid);
    }

    const events = getSortedAuditLogs(state.auditLogs.filter((e) => e.employeeId === employee.id));
    elements.detailsEventCount.textContent = `${events.length} ${events.length === 1 ? 'event' : 'events'}`;
    elements.detailsTimeline.innerHTML = '';
    if (events.length === 0) {
      const li = document.createElement('li');
      li.className = 'progression-empty';
      li.textContent = 'No activity events recorded for this employee yet.';
      elements.detailsTimeline.appendChild(li);
    } else {
      for (const ev of events) elements.detailsTimeline.appendChild(buildTimelineItem(ev));
    }

    elements.detailsEditBtn.hidden = isArchived;
    elements.detailsRestoreBtn.hidden = !isArchived;
  }

  /* ---------- Modals & Form Helpers ---------- */

  function clearFieldErrors() {
    for (const [input, err] of [
      [elements.nameInput, elements.nameError],
      [elements.basicSalaryInput, elements.basicSalaryError],
      [elements.allowanceInput, elements.allowanceError],
      [elements.deductionInput, elements.deductionError]
    ]) {
      input.classList.remove('is-invalid');
      input.removeAttribute('aria-invalid');
      err.textContent = '';
      err.hidden = true;
    }
    elements.formErrorSummary.textContent = '';
    elements.formErrorSummary.hidden = true;
  }

  function displayFieldErrors(errors) {
    const map = {
      name: [elements.nameInput, elements.nameError],
      basicSalary: [elements.basicSalaryInput, elements.basicSalaryError],
      allowance: [elements.allowanceInput, elements.allowanceError],
      deduction: [elements.deductionInput, elements.deductionError]
    };
    let first = null;
    for (const [key, msg] of Object.entries(errors)) {
      if (!map[key]) continue;
      const [input, err] = map[key];
      input.classList.add('is-invalid');
      input.setAttribute('aria-invalid', 'true');
      err.textContent = msg;
      err.hidden = false;
      if (!first) first = input;
    }
    elements.formErrorSummary.textContent = 'Please fix the highlighted fields before saving.';
    elements.formErrorSummary.hidden = false;
    if (first) first.focus();
  }

  function updateNetSalaryPreview() {
    const est =
      (Number(elements.basicSalaryInput.value) || 0) +
      (Number(elements.allowanceInput.value) || 0) -
      (Number(elements.deductionInput.value) || 0);
    elements.netSalaryPreview.textContent = formatCurrency(est);
    elements.netSalaryPreview.style.color = est < 0 ? '#d64545' : '';
  }

  function restoreFocus() {
    if (state.lastFocusedElement instanceof HTMLElement) {
      state.lastFocusedElement.focus();
      state.lastFocusedElement = null;
    }
  }

  function openAddModal() {
    state.lastFocusedElement = document.activeElement;
    state.editingEmployeeId = null;
    elements.employeeModalTitle.textContent = 'Add Employee';
    elements.employeeModalSubtitle.textContent = 'Enter salary components to compute net pay automatically.';
    elements.saveEmployeeBtn.textContent = 'Save Employee';
    elements.employeeForm.reset();
    clearFieldErrors();
    updateNetSalaryPreview();
    elements.employeeModal.hidden = false;
    elements.nameInput.focus();
  }

  function openEditModal(employeeId) {
    const emp = state.employees.find((e) => e.id === employeeId);
    if (!emp) return;
    state.lastFocusedElement = document.activeElement;
    state.editingEmployeeId = emp.id;
    elements.employeeModalTitle.textContent = 'Edit Employee';
    elements.employeeModalSubtitle.textContent = `Updating employee ID: ${emp.id}. Only changed fields will be logged.`;
    elements.saveEmployeeBtn.textContent = 'Save Changes';
    elements.nameInput.value = emp.name;
    elements.basicSalaryInput.value = String(emp.basicSalary);
    elements.allowanceInput.value = String(emp.allowance);
    elements.deductionInput.value = String(emp.deduction);
    clearFieldErrors();
    updateNetSalaryPreview();
    elements.employeeModal.hidden = false;
    elements.nameInput.focus();
  }

  function closeEmployeeModal() {
    elements.employeeModal.hidden = true;
    state.editingEmployeeId = null;
    clearFieldErrors();
    restoreFocus();
  }

  function openDetailsModal(employeeId) {
    const emp = state.employees.find((e) => e.id === employeeId);
    if (!emp) return;
    state.lastFocusedElement = document.activeElement;
    state.viewingEmployeeId = emp.id;
    renderDetailsModal(emp);
    elements.detailsModal.hidden = false;
    elements.detailsCloseBtn.focus();
  }

  function closeDetailsModal() {
    elements.detailsModal.hidden = true;
    state.viewingEmployeeId = null;
    restoreFocus();
  }

  function openArchiveModal(employeeId) {
    const emp = state.employees.find((e) => e.id === employeeId && e.status !== 'archived');
    if (!emp) return;
    state.lastFocusedElement = document.activeElement;
    state.pendingArchiveId = emp.id;
    elements.archiveEmployeeName.textContent = emp.name;
    elements.archiveEmployeeId.textContent = String(emp.id);
    elements.archiveModal.hidden = false;
    elements.confirmArchiveBtn.focus();
  }

  function closeArchiveModal() {
    elements.archiveModal.hidden = true;
    state.pendingArchiveId = null;
    restoreFocus();
  }

  /* ---------- Mutations ---------- */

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

    const ts = nowIso();

    if (state.editingEmployeeId !== null) {
      const targetId = state.editingEmployeeId;
      const existing = state.employees.find((e) => e.id === targetId);
      if (!existing) {
        closeEmployeeModal();
        return;
      }

      const updated = {
        ...existing,
        ...validation.employee,
        id: existing.id,
        createdAt: existing.createdAt,
        createdBy: existing.createdBy,
        updatedAt: ts,
        updatedBy: 'Local User'
      };

      const diffs = buildDiffAuditEvents(existing, updated, ts);
      if (diffs.length === 0) {
        closeEmployeeModal();
        showStatusBanner(`No changes were made to ${existing.name} (ID: ${existing.id}).`);
        return;
      }

      state.employees = state.employees.map((e) => (e.id === targetId ? updated : e));
      saveEmployeesToStorage(state.employees);
      recordAuditEvents(diffs);
      closeEmployeeModal();
      renderAllViews();

      showStatusBanner(`Updated ${updated.name} (ID: ${updated.id}) — recorded ${diffs.length} audit ${diffs.length === 1 ? 'event' : 'events'}.`);
      return;
    }

    const newEmp = {
      id: generateNextEmployeeId(state.employees),
      ...validation.employee,
      createdAt: ts,
      updatedAt: ts,
      createdBy: 'Local User',
      updatedBy: 'Local User',
      status: 'active',
      isStarterRecord: false
    };

    state.employees.push(newEmp);
    saveEmployeesToStorage(state.employees);

    const net = calculateNetSalary(newEmp);
    recordAuditEvents([
      createAuditEvent({
        employeeId: newEmp.id,
        employeeName: newEmp.name,
        eventType: 'EMPLOYEE_CREATED',
        field: 'record',
        oldValue: null,
        newValue: newEmp.name,
        newNetSalary: net,
        actor: 'Local User',
        timestamp: ts,
        description: `Created employee record "${newEmp.name}" with net salary ${formatCurrency(net)}`
      })
    ]);

    closeEmployeeModal();
    renderAllViews();
    showStatusBanner(`Added ${newEmp.name} (ID: ${newEmp.id}) with net salary ${formatCurrency(net)}.`);
  }

  function handleConfirmArchive() {
    if (state.pendingArchiveId === null) {
      closeArchiveModal();
      return;
    }
    const target = state.employees.find((e) => e.id === state.pendingArchiveId && e.status !== 'archived');
    if (!target) {
      closeArchiveModal();
      return;
    }

    const ts = nowIso();
    const net = calculateNetSalary(target);
    state.employees = state.employees.map((e) =>
      e.id === target.id ? { ...e, status: 'archived', updatedAt: ts, updatedBy: 'Local User' } : e
    );
    saveEmployeesToStorage(state.employees);
    recordAuditEvents([
      createAuditEvent({
        employeeId: target.id,
        employeeName: target.name,
        eventType: 'EMPLOYEE_ARCHIVED',
        field: 'status',
        oldValue: 'active',
        newValue: 'archived',
        previousNetSalary: net,
        actor: 'Local User',
        timestamp: ts,
        description: `Archived "${target.name}" (removed from active payroll; history preserved)`
      })
    ]);

    closeArchiveModal();
    renderAllViews();
    showStatusBanner(`Archived ${target.name} (ID: ${target.id}). History and audit logs remain preserved.`);
  }

  function handleRestoreEmployee(employeeId) {
    const target = state.employees.find((e) => e.id === employeeId && e.status === 'archived');
    if (!target) return;

    const ts = nowIso();
    const net = calculateNetSalary(target);
    state.employees = state.employees.map((e) =>
      e.id === target.id ? { ...e, status: 'active', updatedAt: ts, updatedBy: 'Local User' } : e
    );
    saveEmployeesToStorage(state.employees);
    recordAuditEvents([
      createAuditEvent({
        employeeId: target.id,
        employeeName: target.name,
        eventType: 'EMPLOYEE_RESTORED',
        field: 'status',
        oldValue: 'archived',
        newValue: 'active',
        newNetSalary: net,
        actor: 'Local User',
        timestamp: ts,
        description: `Restored "${target.name}" to active payroll directory`
      })
    ]);

    renderAllViews();
    showStatusBanner(`Restored ${target.name} (ID: ${target.id}) to active payroll.`);
  }

  function handleRowActionClick(event) {
    const detailsBtn = event.target.closest('button[data-details-id]');
    if (detailsBtn) {
      const id = Number(detailsBtn.dataset.detailsId);
      if (Number.isInteger(id)) openDetailsModal(id);
      return;
    }
    const editBtn = event.target.closest('button[data-edit-id]');
    if (editBtn) {
      const id = Number(editBtn.dataset.editId);
      if (Number.isInteger(id)) openEditModal(id);
      return;
    }
    const archiveBtn = event.target.closest('button[data-archive-id]');
    if (archiveBtn) {
      const id = Number(archiveBtn.dataset.archiveId);
      if (Number.isInteger(id)) openArchiveModal(id);
      return;
    }
    const restoreBtn = event.target.closest('button[data-restore-id]');
    if (restoreBtn) {
      const id = Number(restoreBtn.dataset.restoreId);
      if (Number.isInteger(id)) handleRestoreEmployee(id);
    }
  }

  /* ---------- Event Binding ---------- */

  function bindEvents() {
    elements.statusBannerClose.addEventListener('click', hideStatusBanner);
    elements.mobileMenuBtn.addEventListener('click', openMobileSidebar);
    elements.sidebarCloseBtn.addEventListener('click', closeMobileSidebar);
    elements.sidebarBackdrop.addEventListener('click', closeMobileSidebar);

    for (const btn of elements.navItems) {
      btn.addEventListener('click', () => navigateTo(btn.dataset.nav));
    }

    document.addEventListener('click', (event) => {
      const jumpBtn = event.target.closest('[data-nav-jump]');
      if (jumpBtn) {
        navigateTo(jumpBtn.dataset.navJump);
        return;
      }
      const quickAdd = event.target.closest('[data-quick-action="add"]');
      if (quickAdd) openAddModal();
    });

    // Directory controls
    elements.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderEmployeesView();
    });
    elements.salaryFilter.addEventListener('change', (e) => {
      state.salaryFilter = e.target.value;
      renderEmployeesView();
    });
    elements.customMinInput.addEventListener('input', (e) => {
      state.customMinSalary = e.target.value;
      renderEmployeesView();
    });
    elements.customMaxInput.addEventListener('input', (e) => {
      state.customMaxSalary = e.target.value;
      renderEmployeesView();
    });
    elements.sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderEmployeesView();
    });

    const resetDir = () => {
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
      renderEmployeesView();
    };
    elements.clearFiltersBtn.addEventListener('click', resetDir);
    elements.emptyStateResetBtn.addEventListener('click', resetDir);

    // Payroll controls
    elements.payrollSearchInput.addEventListener('input', (e) => {
      state.payrollSearchQuery = e.target.value;
      renderPayrollView();
    });
    elements.payrollFilterSelect.addEventListener('change', (e) => {
      state.payrollFilter = e.target.value;
      renderPayrollView();
    });
    elements.payrollClearFiltersBtn.addEventListener('click', () => {
      state.payrollSearchQuery = '';
      state.payrollFilter = 'all';
      elements.payrollSearchInput.value = '';
      elements.payrollFilterSelect.value = 'all';
      renderPayrollView();
    });

    // History controls
    elements.historyEmployeeSelect.addEventListener('change', (e) => {
      const id = Number(e.target.value);
      state.selectedHistoryEmployeeId = Number.isInteger(id) ? id : null;
      renderHistoryView();
    });
    elements.historyOpenDetailsBtn.addEventListener('click', () => {
      if (state.selectedHistoryEmployeeId !== null) openDetailsModal(state.selectedHistoryEmployeeId);
    });

    // Audit controls
    elements.auditSearchInput.addEventListener('input', (e) => {
      state.auditSearchQuery = e.target.value;
      renderAuditView();
    });
    elements.auditTypeFilter.addEventListener('change', (e) => {
      state.auditTypeFilter = e.target.value;
      renderAuditView();
    });
    elements.auditDateFilter.addEventListener('change', (e) => {
      state.auditDateFilter = e.target.value;
      renderAuditView();
    });
    const resetAudit = () => {
      state.auditSearchQuery = '';
      state.auditTypeFilter = 'all';
      state.auditDateFilter = '';
      elements.auditSearchInput.value = '';
      elements.auditTypeFilter.value = 'all';
      elements.auditDateFilter.value = '';
      renderAuditView();
    };
    elements.auditClearFiltersBtn.addEventListener('click', resetAudit);
    elements.auditEmptyResetBtn.addEventListener('click', resetAudit);

    // Row actions
    elements.tableBody.addEventListener('click', handleRowActionClick);
    elements.archivedTableBody.addEventListener('click', handleRowActionClick);
    elements.dashRecentEmployees.addEventListener('click', handleRowActionClick);

    // Modals
    elements.openAddModalBtn.addEventListener('click', openAddModal);
    elements.emptyStateActionBtn.addEventListener('click', openAddModal);
    elements.closeEmployeeModalBtn.addEventListener('click', closeEmployeeModal);
    elements.cancelEmployeeModalBtn.addEventListener('click', closeEmployeeModal);
    elements.employeeForm.addEventListener('submit', handleEmployeeFormSubmit);
    elements.basicSalaryInput.addEventListener('input', updateNetSalaryPreview);
    elements.allowanceInput.addEventListener('input', updateNetSalaryPreview);
    elements.deductionInput.addEventListener('input', updateNetSalaryPreview);

    elements.closeDetailsModalBtn.addEventListener('click', closeDetailsModal);
    elements.detailsCloseBtn.addEventListener('click', closeDetailsModal);
    elements.detailsEditBtn.addEventListener('click', () => {
      const id = state.viewingEmployeeId;
      if (id === null) return;
      elements.detailsModal.hidden = true;
      state.viewingEmployeeId = null;
      openEditModal(id);
    });
    elements.detailsRestoreBtn.addEventListener('click', () => {
      const id = state.viewingEmployeeId;
      if (id === null) return;
      closeDetailsModal();
      handleRestoreEmployee(id);
    });

    elements.closeArchiveModalBtn.addEventListener('click', closeArchiveModal);
    elements.cancelArchiveBtn.addEventListener('click', closeArchiveModal);
    elements.confirmArchiveBtn.addEventListener('click', handleConfirmArchive);

    for (const [backdrop, closer] of [
      [elements.employeeModal, closeEmployeeModal],
      [elements.detailsModal, closeDetailsModal],
      [elements.archiveModal, closeArchiveModal]
    ]) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closer();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!elements.employeeModal.hidden) closeEmployeeModal();
      else if (!elements.detailsModal.hidden) closeDetailsModal();
      else if (!elements.archiveModal.hidden) closeArchiveModal();
      else closeMobileSidebar();
    });
  }

  function init() {
    loadAndMigrateData();
    bindEvents();
    renderAllViews();
    navigateTo('dashboard');
  }

  init();
})();
