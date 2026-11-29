interface RepaymentPlan {
  deposit_id: number;
  deposit_number: string;
  contract_number: string | null;
  depositor_id: number;
  depositor: string;
  phone: string;
  email: string;
  currency: string;
  amount: number;
  interest_rate: number;
  term_months: number;
  term_end_accruals: number;
  accrued: number;
  total_refund: number;
  start_date: string;
  payout_date: string;
}

interface PlanAccrual {
  number: number;
  date: string;
  accrued: number;
  capitalization: boolean;
  total: number;
}

interface RepaymentPlanDetail extends RepaymentPlan {
  accruals: PlanAccrual[];
}

const PLAN_LIST_URL = "/pages/plan/return-plans.html";
const planId = new URLSearchParams(window.location.search).get("id");

function planSummaryCard(label: string, value: string) {
  return `<article class="plan-summary-card panel">
    <p class="plan-summary-label">${label}</p>
    <p class="plan-summary-value">${value}</p>
  </article>`;
}

function planSummaryCards(plan: RepaymentPlan) {
  const currency = escapeHtml(plan.currency);
  return `<div class="plan-cards">
    ${planSummaryCard("To be paid", formatMoney(plan.total_refund) + " " + currency)}
    ${planSummaryCard("Principal amount", formatMoney(plan.amount))}
    ${planSummaryCard("Accrued", formatMoney(plan.accrued))}
    ${planSummaryCard("Term-end accruals", formatMoney(plan.term_end_accruals))}
  </div>`;
}

function refundRow(label: string, value: string) {
  return `<div class="refund-row">
    <span class="refund-label">${label}</span>
    <span class="refund-value">${value}</span>
  </div>`;
}

function refundCard(plan: RepaymentPlan) {
  const currency = escapeHtml(plan.currency);
  return `<article class="refund-card panel">
    <p class="refund-title">Refund calculation</p>
    <div class="refund-details">
      ${refundRow("Principal amount", formatMoney(plan.amount))}
      ${refundRow("Opening date", formatDate(plan.start_date))}
      ${refundRow("Interest rate", plan.interest_rate + "%")}
      ${refundRow("Return date", formatDate(plan.payout_date))}
    </div>
    <div class="refund-summary">
      ${refundRow("Deposit body at the end of the term", formatMoney(plan.amount) + " " + currency)}
      ${refundRow("Accrued interest", "+" + formatMoney(plan.term_end_accruals) + " " + currency)}
      ${refundRow("Total Payout", formatMoney(plan.total_refund) + " " + currency)}
    </div>
  </article>`;
}

function accrualRow(accrual: PlanAccrual) {
  const capitalization = accrual.capitalization
    ? `<img class="accrual-check" src="/assets/img/check.svg" alt="">`
    : "Payout";
  return `<tr>
    <td>${accrual.number}</td>
    <td>${formatDate(accrual.date)}</td>
    <td>${formatMoney(accrual.accrued)}</td>
    <td>${capitalization}</td>
    <td>${formatMoney(accrual.total)}</td>
  </tr>`;
}

function accrualCard(plan: RepaymentPlanDetail) {
  return `<article class="accrual-card panel">
    <p class="accrual-title">Accrual history</p>
    <div class="accrual-scroll">
      <table class="accrual-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Date</th>
            <th>Accrued</th>
            <th>Capitalization</th>
            <th>Including accruals</th>
          </tr>
        </thead>
        <tbody>${plan.accruals.map(accrualRow).join("")}</tbody>
      </table>
    </div>
  </article>`;
}

function planDepositorRow(label: string, value: string) {
  return `<div class="depositor-details-row">
    <span class="depositor-details-label">${label}</span>
    <span class="depositor-details-value">${value}</span>
  </div>`;
}

function planDepositorCard(plan: RepaymentPlan) {
  return `<article class="depositor-details-card panel">
    <p class="depositor-details-title">Depositor</p>
    <div class="depositor-details">
      ${planDepositorRow("Name", formatText(plan.depositor))}
      ${planDepositorRow("Phone", formatText(plan.phone))}
      ${planDepositorRow("Email", formatText(plan.email))}
      ${planDepositorRow("Deposit ID", formatText(plan.deposit_number))}
      ${planDepositorRow("Contract", formatText(plan.contract_number))}
    </div>
  </article>`;
}

function planLayout(plan: RepaymentPlanDetail) {
  return `<div class="plan-layout">
    <div class="plan-main">
      ${refundCard(plan)}
      ${accrualCard(plan)}
    </div>
    ${planDepositorCard(plan)}
  </div>`;
}

async function loadPlan() {
  if (!planId) {
    window.location.href = PLAN_LIST_URL;
    return;
  }
  const plan = await apiReadItem<RepaymentPlanDetail>("/api/plans/" + planId, PLAN_LIST_URL);
  if (!plan) {
    return;
  }
  requireElement("summaryCards").innerHTML = planSummaryCards(plan);
  requireElement("planLayout").innerHTML = planLayout(plan);
}

loadPlan();
