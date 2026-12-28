(function () {
  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

  const applyTheme = (theme) => {
    document.documentElement.setAttribute("data-theme", theme);
  };

  mediaQuery.addEventListener("change", (event) => {
    try {
      if (!localStorage.getItem("theme")) {
        applyTheme(event.matches ? "dark" : "light");
      }
    } catch {
      applyTheme(event.matches ? "dark" : "light");
    }
  });

  window.addEventListener("DOMContentLoaded", () => {
    const toggle = document.getElementById("theme-toggle");
    if (!toggle) return;

    toggle.addEventListener("click", () => {
      const currentTheme = document.documentElement.getAttribute("data-theme");
      const newTheme = currentTheme === "dark" ? "light" : "dark";
      applyTheme(newTheme);
      try {
        localStorage.setItem("theme", newTheme);
      } catch {
        // Ignore storage errors (e.g. private mode restrictions)
      }
    });
  });
})();
