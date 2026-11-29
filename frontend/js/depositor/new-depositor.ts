async function startNewDepositor() {
  connectFields(DEPOSITOR_FIELDS, renderDepositorPreview);
  await loadCountries();
}

connectFormPage({
  apiPath: "/api/depositors",
  listUrl: DEPOSITOR_LIST_URL,
  fields: DEPOSITOR_FIELDS,
  collect: collectDepositor,
});

startNewDepositor();
