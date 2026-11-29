{
  const form = requireQuery<HTMLFormElement>(document, "#resetForm");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    showAuthError("");
    const email = authField(form, "email").value.trim();
    const response = await publicPost("/api/reset-password/check", { email: email });
    if (!response) {
      return;
    }
    if (!response.ok) {
      const data = await readApiJson<ApiErrorResponse>(response);
      showAuthError(data.error || "Reset failed");
      return;
    }
    window.location.href = "/pages/auth/set-new-password.html?email=" + encodeURIComponent(email);
  });
}
