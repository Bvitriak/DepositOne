async function startNewContract() {
  connectFields(CONTRACT_FIELDS, updateContractForm);
  await loadContractDepositOptions();
}

connectFormPage({
  apiPath: "/api/contracts",
  listUrl: CONTRACT_LIST_URL,
  fields: CONTRACT_FIELDS,
  collect: collectContract,
});

startNewContract();
