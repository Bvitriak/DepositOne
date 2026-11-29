interface DepositRecord {
  id: number;
  deposit_number: string;
  depositor_id: number;
  depositor: string;
  status: string;
  currency_id: number;
  currency: string;
  amount: number;
  interest_rate: number;
  start_date: string;
  end_date: string;
  term_months: number;
  term_end_accruals: number;
  amount_to_be_paid: number;
  accrued: number;
  opened: string;
}

interface DepositStatusTotals {
  total: number;
  active: number;
  pending: number;
  closed: number;
  blocked: number;
}

interface DepositCurrencyTotals {
  total: number;
  usd: number;
  eur: number;
  rub: number;
}

interface DepositStatsResponse {
  total: number;
  active: number;
  next_number: string;
  statuses: DepositStatusTotals;
  currencies: DepositCurrencyTotals;
  amounts: DepositCurrencyTotals;
  accrued: number;
}

interface DepositPayload {
  depositor_id: string;
  currency_id: string;
  status: string;
  amount: string;
  interest_rate: string;
  start_date: string;
  end_date: string;
}

const DEPOSIT_LIST_URL = "/pages/deposit/deposits.html";
const DEPOSIT_FIELDS: FormRows = [
  [
    { type: "select", id: "depositor_id", label: "Depositor", placeholder: "Choose depositor", required: true },
  ],
  [
    { type: "select", id: "status", label: "Status", placeholder: "Choose status", options: ["Active", "Pending", "Closed", "Blocked"], required: true },
    { type: "select", id: "currency_id", label: "Currency", placeholder: "Choose currency", required: true },
  ],
  [
    { type: "date", id: "start_date", label: "Start date", placeholder: "Choose start date", required: true },
    { type: "date", id: "end_date", label: "End date", placeholder: "Choose end date", required: true },
  ],
  [
    { id: "amount", label: "Amount", placeholder: "Enter amount", inputMode: "decimal", preview: true, required: true },
    { id: "interest_rate", label: "Interest rate", placeholder: "Enter interest rate", inputMode: "decimal", preview: true, required: true },
  ],
];

const depositPreview: { number: string; accrued: number | null } = { number: "", accrued: null };

function monthsBetween(startIso: string, endIso: string) {
  const start = startIso.split("-");
  const end = endIso.split("-");
  let months = (Number(end[0]) - Number(start[0])) * 12 + (Number(end[1]) - Number(start[1]));
  if (Number(end[2]) < Number(start[2])) {
    months = months - 1;
  }
  return months;
}

function daysBetween(startIso: string, endIso: string) {
  const start = new Date(startIso);
  const end = new Date(endIso);
  return Math.round((end.getTime() - start.getTime()) / 86400000);
}

function termText(months: number, days: number) {
  if (months === 0) {
    return days === 1 ? "1 day" : days + " days";
  }
  if (months === 1) {
    return "1 month";
  }
  return months + " months";
}

function collectDeposit(): DepositPayload {
  return {
    depositor_id: fieldValue("depositor_id"),
    currency_id: fieldValue("currency_id"),
    status: fieldValue("status"),
    amount: fieldValue("amount"),
    interest_rate: fieldValue("interest_rate"),
    start_date: fieldValue("start_date"),
    end_date: fieldValue("end_date"),
  };
}

function depositCurrencyName() {
  return fieldValue("currency_id")
    ? requireQuery(document, '[data-select="currency_id"] [data-text]').textContent
    : "";
}

function renderDepositPreview() {
  const values = collectDeposit();
  const amountNumber = Number(values.amount);
  const rateNumber = Number(values.interest_rate);
  const hasPeriod = values.start_date && values.end_date && values.end_date > values.start_date;
  let term = null;
  let accruals = null;
  let toPay = null;
  if (hasPeriod) {
    term = monthsBetween(values.start_date, values.end_date);
    if (values.amount !== "" && values.interest_rate !== "") {
      accruals = amountNumber * rateNumber / 100 * daysBetween(values.start_date, values.end_date) / 365;
      toPay = amountNumber + accruals;
    }
  }
  let rows = "";
  rows += previewRow("Deposit ID", depositPreview.number);
  rows += previewRow("Status", values.status);
  rows += previewRow("Amount", values.amount !== "" ? formatMoney(amountNumber, 2) : "");
  rows += previewRow("Currency", depositCurrencyName());
  rows += previewRow("Term", term !== null ? termText(term, daysBetween(values.start_date, values.end_date)) : "");
  rows += previewRow("Interest rate", values.interest_rate !== "" ? values.interest_rate + "%" : "");
  rows += previewRow("Term-end accruals", accruals !== null ? formatMoney(accruals, 2) : "");
  rows += previewRow("Amount to be paid", toPay !== null ? formatMoney(toPay, 2) : "");
  if (depositPreview.accrued !== null) {
    rows += previewRow("Accrued", formatMoney(depositPreview.accrued, 2));
  }
  requireElement("previewRows").innerHTML = rows;
}

async function loadDepositOptions() {
  const depositors = await apiRead<{ depositors: { id: number; name: string }[] }>("/api/depositors/options");
  if (!depositors) {
    return;
  }
  fillOptions("depositor_id", depositors.depositors.map((depositor) => ({ value: depositor.id, text: depositor.name })));
  const currencies = await apiRead<{ currencies: { id: number; code: string }[] }>("/api/currencies");
  if (!currencies) {
    return;
  }
  fillOptions("currency_id", currencies.currencies.map((currency) => ({ value: currency.id, text: currency.code })));
}

function fillDepositForm(deposit: DepositRecord) {
  requireQuery<HTMLInputElement>(document, "#amount").value = String(deposit.amount);
  requireQuery<HTMLInputElement>(document, "#interest_rate").value = String(deposit.interest_rate);
  setSelect("depositor_id", deposit.depositor_id, deposit.depositor);
  setSelect("currency_id", deposit.currency_id, deposit.currency);
  setSelect("status", deposit.status, deposit.status);
  calendars.start_date.setIso(deposit.start_date);
  calendars.end_date.setIso(deposit.end_date);
  renderDepositPreview();
}
