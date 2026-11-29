interface DepositorPayload {
  country_id: string;
  date_of_birth: string;
  first_name: string;
  last_name: string;
  passport: string;
  tin: string;
  phone: string;
  email: string;
  address: string;
}

interface DepositorRecord extends Omit<DepositorPayload, "country_id"> {
  id: number;
  country_id: number;
  country: string;
  active_deposits: number;
  opened: string;
}

interface DepositorListResponse extends PaginatedResponse {
  depositors: DepositorRecord[];
}

const DEPOSITOR_LIST_URL = "/pages/depositor/depositors.html";
const DEPOSITOR_FIELDS: FormRows = [
  [
    { id: "first_name", label: "First name", placeholder: "Enter first name", preview: true, required: true },
    { id: "last_name", label: "Last name", placeholder: "Enter last name", preview: true, required: true },
  ],
  [
    { type: "date", id: "date_of_birth", label: "Date of Birth", placeholder: "Choose date", blockFuture: true, required: true },
    { type: "select", id: "country_id", label: "Country", placeholder: "Choose country", required: true },
  ],
  [
    { id: "passport", label: "Passport", placeholder: "Enter passport", preview: true, required: true },
    { id: "tin", label: "TIN", placeholder: "Enter tax id", preview: true, required: true },
  ],
  [
    { id: "phone", label: "Phone", placeholder: "Enter phone", preview: true, required: true },
    { id: "email", label: "Email", placeholder: "Enter email", preview: true, required: true },
  ],
  [
    { id: "address", label: "Address", placeholder: "Enter address", preview: true, required: true },
  ],
];

const DEPOSITOR_TEXT_FIELDS = ["first_name", "last_name", "passport", "tin", "phone", "email", "address"] as const;

let depositorPreviewExtra: Pick<DepositorRecord, "active_deposits" | "opened"> | null = null;

function collectDepositor(): DepositorPayload {
  return {
    country_id: fieldValue("country_id"),
    date_of_birth: fieldValue("date_of_birth"),
    first_name: fieldValue("first_name"),
    last_name: fieldValue("last_name"),
    passport: fieldValue("passport"),
    tin: fieldValue("tin"),
    phone: fieldValue("phone"),
    email: fieldValue("email"),
    address: fieldValue("address"),
  };
}

function depositorCountryName() {
  return fieldValue("country_id")
    ? requireQuery(document, '[data-select="country_id"] [data-text]').textContent
    : "";
}

function renderDepositorPreview() {
  const values = collectDepositor();
  let rows = "";
  rows += previewRow("First name", values.first_name);
  rows += previewRow("Last name", values.last_name);
  rows += previewRow("Date of Birth", values.date_of_birth ? formatDate(values.date_of_birth) : "");
  rows += previewRow("Country", depositorCountryName());
  rows += previewRow("Passport", values.passport);
  rows += previewRow("TIN", values.tin);
  rows += previewRow("Phone", values.phone);
  rows += previewRow("Email", values.email);
  rows += previewRow("Address", values.address);
  if (depositorPreviewExtra) {
    rows += previewRow("Active deposits", String(depositorPreviewExtra.active_deposits));
    rows += previewRow("Opened", formatDate(depositorPreviewExtra.opened));
  }
  requireElement("previewRows").innerHTML = rows;
}

async function loadCountries() {
  const data = await apiRead<{ countries: { id: number; name: string }[] }>("/api/countries");
  if (!data) {
    return;
  }
  fillOptions("country_id", data.countries.map((country) => ({ value: country.id, text: country.name })));
}

function fillDepositorForm(depositor: DepositorRecord) {
  depositorPreviewExtra = { active_deposits: depositor.active_deposits, opened: depositor.opened };
  DEPOSITOR_TEXT_FIELDS.forEach((id) => {
    requireQuery<HTMLInputElement>(document, "#" + id).value = depositor[id];
  });
  setSelect("country_id", depositor.country_id, depositor.country);
  calendars.date_of_birth.setIso(depositor.date_of_birth);
  renderDepositorPreview();
}
