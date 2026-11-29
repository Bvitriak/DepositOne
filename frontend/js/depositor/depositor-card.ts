const depositorId = new URLSearchParams(window.location.search).get("id");
const depositorDeletionCard = requireElement("deletionCard");
const depositorDeletionText = requireElement("deletionText");

let originalDepositor: DepositorRecord | null = null;

function depositorConflictMessage(data: ApiErrorResponse) {
  const active = data.error === "depositor has active deposits";
  depositorDeletionText.textContent = active
    ? "There are active deposits assigned to the card. Close them before deleting."
    : "There are deposits assigned to the card. Delete them before deleting.";
  depositorDeletionCard.hidden = false;
  return active
    ? "Deletion is impossible while there are active deposits"
    : "Deletion is impossible while there are deposits";
}

async function startDepositorCard() {
  if (!depositorId) {
    window.location.href = DEPOSITOR_LIST_URL;
    return;
  }
  connectFields(DEPOSITOR_FIELDS, renderDepositorPreview);
  await loadCountries();
  originalDepositor = await apiReadItem<DepositorRecord>("/api/depositors/" + depositorId, DEPOSITOR_LIST_URL);
  if (!originalDepositor) {
    return;
  }
  fillDepositorForm(originalDepositor);
  depositorDeletionCard.hidden = originalDepositor.active_deposits === 0;
}

connectFormPage({
  apiPath: "/api/depositors",
  listUrl: DEPOSITOR_LIST_URL,
  itemId: depositorId,
  fields: DEPOSITOR_FIELDS,
  collect: collectDepositor,
  restore: () => {
    if (originalDepositor) {
      fillDepositorForm(originalDepositor);
    }
  },
  onConflict: depositorConflictMessage,
});

startDepositorCard();
