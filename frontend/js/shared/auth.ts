const EYE_ICON = `<svg class="authentication-eye-icon" viewBox="0 0 32 24" preserveAspectRatio="none" fill="none" aria-hidden="true">
  <path d="M1 12C1 12 6.45455 1 16 1C25.5455 1 31 12 31 12C31 12 25.5455 23 16 23C6.45455 23 1 12 1 12Z" stroke="#F4F7FB" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M16 16.125C18.2593 16.125 20.0909 14.2782 20.0909 12C20.0909 9.72183 18.2593 7.875 16 7.875C13.7407 7.875 11.9091 9.72183 11.9091 12C11.9091 14.2782 13.7407 16.125 16 16.125Z" stroke="#F4F7FB" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <path class="slash" d="M2 2L30 22" stroke="#F4F7FB" stroke-width="2" stroke-linecap="round" pathLength="100"/>
</svg>`;

function connectPasswordEyes() {
  document.querySelectorAll(".authentication-eye").forEach((eye) => {
    eye.innerHTML = EYE_ICON;
    const field = eye.previousElementSibling;
    if (!(field instanceof HTMLInputElement)) {
      return;
    }
    eye.addEventListener("click", () => {
      const reveal = field.type === "password";
      field.type = reveal ? "text" : "password";
      eye.classList.toggle("off", reveal);
      eye.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
    });
  });
}

function authField(form: HTMLFormElement, name: string): HTMLInputElement {
  const input = form.elements.namedItem(name);
  if (!(input instanceof HTMLInputElement)) {
    throw new Error(`Missing auth field ${name}`);
  }
  return input;
}

function showAuthError(message: string) {
  requireElement("authError").textContent = message;
}

connectPasswordEyes();
