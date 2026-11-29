{
  const form = requireQuery<HTMLFormElement>(document, "#registerForm");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    showAuthError("");
    if (authField(form, "password").value !== authField(form, "confirm").value) {
      showAuthError("Passwords do not match");
      return;
    }
    const response = await publicPost("/api/register", {
      username: authField(form, "username").value.trim(),
      email: authField(form, "email").value.trim(),
      password: authField(form, "password").value,
    });
    if (!response) {
      return;
    }
    if (!response.ok) {
      const data = await readApiJson<ApiErrorResponse>(response);
      showAuthError(data.error || "Registration failed");
      return;
    }
    const data = await readApiJson<AccessTokenResponse>(response);
    localStorage.setItem("access_token", data.access_token);
    window.location.href = "/dashboard";
  });
}
