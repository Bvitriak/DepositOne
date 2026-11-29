{
  const code = new URLSearchParams(window.location.search).get("code");
  if (code) {
    requireElement("errorCode").textContent = code;
    document.title = "Error " + code;
  }
}
