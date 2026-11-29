const depositId = new URLSearchParams(window.location.search).get("id");
const depositDeletionCard = requireElement("deletionCard");

let originalDeposit: DepositRecord | null = null;

function depositConflictMessage() {
  depositDeletionCard.hidden = false;
  return "Deletion is impossible while there is a contract";
}

async function startDepositCard() {
  if (!depositId) {
    window.location.href = DEPOSIT_LIST_URL;
    return;
  }
  connectFields(DEPOSIT_FIELDS, renderDepositPreview);
  await loadDepositOptions();
  originalDeposit = await apiReadItem<DepositRecord>("/api/deposits/" + depositId, DEPOSIT_LIST_URL);
  if (!originalDeposit) {
    return;
  }
  depositPreview.number = originalDeposit.deposit_number;
  depositPreview.accrued = originalDeposit.accrued;
  fillDepositForm(originalDeposit);
}

connectFormPage({
  apiPath: "/api/deposits",
  listUrl: DEPOSIT_LIST_URL,
  itemId: depositId,
  fields: DEPOSIT_FIELDS,
  collect: collectDeposit,
  restore: () => {
    if (originalDeposit) {
      fillDepositForm(originalDeposit);
    }
  },
  onConflict: depositConflictMessage,
});

startDepositCard();
