/* Early theme boot — must stay CSP-friendly (external file, script-src 'self'). */
(function () {
  var t = null;
  try {
    t = localStorage.getItem("cq-theme");
  } catch (e) {}
  if (t !== "light" && t !== "dark") {
    t =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark";
  }
  document.documentElement.setAttribute("data-theme", t);
})();
