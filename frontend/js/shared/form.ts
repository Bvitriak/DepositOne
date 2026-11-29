interface FormFieldBase {
  id: string;
  label: string;
  placeholder: string;
  required?: boolean;
}

interface TextFormField extends FormFieldBase {
  type?: "text";
  inputMode?: "decimal" | "numeric";
  readonly?: boolean;
  preview?: boolean;
  hint?: string;
}

interface TextareaFormField extends FormFieldBase {
  type: "textarea";
}

interface SelectFormField extends FormFieldBase {
  type: "select";
  options?: readonly string[];
}

interface DateFormField extends FormFieldBase {
  type: "date";
  blockFuture?: boolean;
}

type FormField = TextFormField | TextareaFormField | SelectFormField | DateFormField;
type FormRows = readonly (readonly FormField[])[];

interface FormPageOptions {
  apiPath: string;
  listUrl: string;
  itemId?: string | null;
  fields: FormRows;
  collect: () => object;
  restore?: () => void;
  onConflict?: (response: ApiErrorResponse) => string;
}

const calendars: Record<string, ReturnType<typeof attachCalendar>> = {};

function textFieldMarkup(field: TextFormField) {
  const inputMode = field.inputMode ? ` inputmode="${field.inputMode}"` : "";
  const readonly = field.readonly ? " readonly" : ' autocomplete="off"';
  const preview = field.preview ? " data-preview" : "";
  const hint = field.hint ? `\n      <span class="field-hint">${field.hint}</span>` : "";
  return `<div class="field">
      <label class="field-label" for="${field.id}">${field.label}</label>
      <input class="field-control" id="${field.id}" type="text"${inputMode} placeholder="${field.placeholder}"${readonly}${preview}>${hint}
    </div>`;
}

function textareaFieldMarkup(field: TextareaFormField) {
  return `<div class="field">
      <label class="field-label" for="${field.id}">${field.label}</label>
      <textarea class="field-control field-textarea" id="${field.id}" placeholder="${field.placeholder}"></textarea>
    </div>`;
}

function selectFieldMarkup(field: SelectFormField) {
  const options = (field.options || [])
    .map((option) => `<li class="field-option" data-value="${option}">${option}</li>`)
    .join("");
  return `<div class="field">
      <span class="field-label">${field.label}</span>
      <div class="field-select" data-select="${field.id}">
        <button class="field-control field-trigger" type="button" data-trigger aria-haspopup="listbox" aria-expanded="false">
          <span class="field-trigger-text" data-text>${field.placeholder}</span>
          <i class="field-arrow"></i>
        </button>
        <input type="hidden" id="${field.id}">
        <ul class="field-options" data-options role="listbox" aria-label="${field.label}">${options}</ul>
      </div>
    </div>`;
}

function dateFieldMarkup(field: DateFormField) {
  const blockFuture = field.blockFuture ? " data-block-future" : "";
  return `<div class="field">
      <span class="field-label">${field.label}</span>
      <div class="field-date" data-calendar="${field.id}"${blockFuture}>
        <button class="field-control field-trigger" type="button" data-trigger>
          <span class="field-trigger-text" data-text>${field.placeholder}</span>
          <img class="field-calendar-icon" src="/assets/img/calendar.svg" alt="">
        </button>
        <input type="hidden" id="${field.id}">
        <div class="field-calendar" data-panel></div>
      </div>
    </div>`;
}

function fieldMarkup(field: FormField) {
  if (field.type === "select") {
    return selectFieldMarkup(field);
  }
  if (field.type === "date") {
    return dateFieldMarkup(field);
  }
  if (field.type === "textarea") {
    return textareaFieldMarkup(field);
  }
  return textFieldMarkup(field);
}

function renderFields(rows: FormRows) {
  const markup = rows
    .map((row) => `<div class="form-row">${row.map(fieldMarkup).join("")}</div>`)
    .join("");
  requireElement("formStatus").insertAdjacentHTML("beforebegin", markup);
}

function previewRow(label: string, value: unknown) {
  const shown = value === "" || value === null || value === undefined ? "–" : value;
  return `<div class="data-card-row">
    <span class="data-card-label">${label}</span>
    <span class="data-card-value">${escapeHtml(shown)}</span>
  </div>`;
}

function fieldValue(id: string) {
  const field = requireElement(id);
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) {
    throw new Error(`Expected a form field at #${id}`);
  }
  return field.value.trim();
}

function setSelect(name: string, value: string | number, label: string) {
  const select = requireQuery(document, `[data-select="${name}"]`);
  requireQuery<HTMLInputElement>(select, "input[type=hidden]").value = String(value);
  requireQuery(select, "[data-text]").textContent = label;
}

function fillOptions(name: string, options: readonly { value: string | number; text: string }[]) {
  requireQuery(document, `[data-select="${name}"] [data-options]`).innerHTML = options
    .map((option) => `<li class="field-option" data-value="${option.value}">${escapeHtml(option.text)}</li>`)
    .join("");
}

function openSelect(select: Element, open: boolean) {
  select.classList.toggle("open", open);
  requireQuery(select, "[data-trigger]").setAttribute("aria-expanded", String(open));
}

function closePopups(keepSelect: Element | null, keepCalendar: Element | null) {
  document.querySelectorAll("[data-select]").forEach((select) => {
    if (select !== keepSelect) {
      openSelect(select, false);
    }
  });
  document.querySelectorAll<HTMLElement>("[data-calendar]").forEach((root) => {
    if (root !== keepCalendar && root.dataset.calendar) {
      calendars[root.dataset.calendar]?.close();
    }
  });
}

function connectFields(rows: FormRows, onChange: (id: string) => void) {
  renderFields(rows);

  document.querySelectorAll("[data-preview]").forEach((input) => {
    input.addEventListener("input", () => onChange(input.id));
  });

  document.querySelectorAll("[data-select]").forEach((select) => {
    requireQuery(select, "[data-trigger]").addEventListener("click", () => {
      openSelect(select, !select.classList.contains("open"));
    });
    requireQuery(select, "[data-options]").addEventListener("click", (event) => {
      const option = event.target instanceof Element ? event.target.closest<HTMLElement>(".field-option") : null;
      const id = select.getAttribute("data-select");
      if (option?.dataset.value === undefined || id === null) {
        return;
      }
      requireQuery<HTMLInputElement>(select, "input[type=hidden]").value = option.dataset.value;
      requireQuery(select, "[data-text]").textContent = option.textContent;
      openSelect(select, false);
      onChange(id);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-calendar]").forEach((root) => {
    const id = root.dataset.calendar;
    if (id) {
      calendars[id] = attachCalendar(root, () => onChange(id));
    }
  });

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    closePopups(target?.closest("[data-select]") ?? null, target?.closest("[data-calendar]") ?? null);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closePopups(null, null);
    }
  });

  onChange("");
}

function focusField(id: string) {
  const calendar = document.querySelector<HTMLElement>(`[data-calendar="${id}"] [data-trigger]`);
  if (calendar) {
    calendar.focus();
    return;
  }
  const select = document.querySelector<HTMLElement>(`[data-select="${id}"] [data-trigger]`);
  if (select) {
    select.focus();
    return;
  }
  requireElement(id).focus();
}

function firstEmptyField(rows: FormRows) {
  for (const row of rows) {
    for (const field of row) {
      if (field.required && fieldValue(field.id) === "") {
        return field;
      }
    }
  }
  return null;
}

function connectFormPage(options: FormPageOptions) {
  const form = requireElement("entityForm");
  const status = requireElement("formStatus");
  const deleteButton = document.getElementById("deleteButton");
  const itemPath = options.itemId ? options.apiPath + "/" + options.itemId : options.apiPath;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const missing = firstEmptyField(options.fields);
    if (missing) {
      status.textContent = "Please fill in the " + missing.label + " field";
      focusField(missing.id);
      return;
    }
    status.textContent = "";
    const response = await apiRequest(itemPath, {
      method: options.itemId ? "PUT" : "POST",
      body: JSON.stringify(options.collect()),
      expectedStatuses: [400],
    });
    if (!response) {
      return;
    }
    if (response.status === 400) {
      const data = await readApiJson<ApiErrorResponse>(response);
      status.textContent = data.error || "Please check the form";
      return;
    }
    window.location.href = options.listUrl;
  });

  requireElement("cancelButton").addEventListener("click", () => {
    if (options.itemId) {
      options.restore?.();
      status.textContent = "";
      return;
    }
    window.location.href = options.listUrl;
  });

  if (!deleteButton) {
    return;
  }
  deleteButton.addEventListener("click", async () => {
    const response = await apiRequest(itemPath, { method: "DELETE", expectedStatuses: [409] });
    if (!response) {
      return;
    }
    if (response.status === 409) {
      const data = await readApiJson<ApiErrorResponse>(response);
      status.textContent = options.onConflict?.(data) ?? data.error ?? "Conflict";
      return;
    }
    window.location.href = options.listUrl;
  });
}
