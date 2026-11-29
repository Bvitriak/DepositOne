{
  const form = requireQuery<HTMLFormElement>(document, "#loginForm");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    showAuthError("");
    const response = await publicPost("/api/login", {
      email: authField(form, "email").value.trim(),
      password: authField(form, "password").value,
    });
    if (!response) {
      return;
    }
    if (!response.ok) {
      const data = await readApiJson<ApiErrorResponse>(response);
      showAuthError(data.error || "Login failed");
      return;
    }
    const data = await readApiJson<AccessTokenResponse>(response);
    localStorage.setItem("access_token", data.access_token);
    window.location.href = "/dashboard";
  });
}
