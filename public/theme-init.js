(function () {
  try {
    var stored = localStorage.getItem("titipgo-theme");
    var dark = stored
      ? stored === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    var root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "light";
  } catch (error) {
    // Theme falls back to light when storage is unavailable.
  }
})();
