const contractId = new URLSearchParams(window.location.search).get("id");

let originalContract: ContractRecord | null = null;

async function startContractCard() {
  if (!contractId) {
    window.location.href = CONTRACT_LIST_URL;
    return;
  }
  connectFields(CONTRACT_FIELDS, updateContractForm);
  await loadContractDepositOptions();
  originalContract = await apiReadItem<ContractRecord>("/api/contracts/" + contractId, CONTRACT_LIST_URL);
  if (!originalContract) {
    return;
  }
  fillContractForm(originalContract);
}

connectFormPage({
  apiPath: "/api/contracts",
  listUrl: CONTRACT_LIST_URL,
  itemId: contractId,
  fields: CONTRACT_FIELDS,
  collect: collectContract,
  restore: () => {
    if (originalContract) {
      fillContractForm(originalContract);
    }
  },
});

startContractCard();
