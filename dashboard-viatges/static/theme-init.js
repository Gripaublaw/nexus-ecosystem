(function () {
  try {
    const theme = localStorage.getItem("viatges.theme") || "dark";
    const locale = localStorage.getItem("viatges.locale") || "ca";
    document.documentElement.className = theme === "dark" ? "dark" : "light";
    document.documentElement.lang = locale;
    document.documentElement.style.colorScheme = theme;
  } catch {
    document.documentElement.className = "dark";
  }
})();
