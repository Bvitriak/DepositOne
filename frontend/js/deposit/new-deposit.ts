async function startNewDeposit() {
  connectFields(DEPOSIT_FIELDS, renderDepositPreview);
  await loadDepositOptions();
  const data = await apiRead<DepositStatsResponse>("/api/deposits/stats");
  if (!data) {
    return;
  }
  depositPreview.number = data.next_number;
  renderDepositPreview();
}

connectFormPage({
  apiPath: "/api/deposits",
  listUrl: DEPOSIT_LIST_URL,
  fields: DEPOSIT_FIELDS,
  collect: collectDeposit,
});

startNewDeposit();
