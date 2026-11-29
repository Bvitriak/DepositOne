{
  const form = requireQuery<HTMLFormElement>(document, "#setPasswordForm");
  const emailFromUrl = new URLSearchParams(window.location.search).get("email");

  if (emailFromUrl) {
    authField(form, "email").value = emailFromUrl;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    showAuthError("");
    const response = await publicPost("/api/reset-password/confirm", {
      email: authField(form, "email").value.trim(),
      password: authField(form, "password").value,
    });
    if (!response) {
      return;
    }
    if (!response.ok) {
      const data = await readApiJson<ApiErrorResponse>(response);
      showAuthError(data.error || "Reset failed");
      return;
    }
    window.location.href = "/pages/auth/login.html";
  });
}
