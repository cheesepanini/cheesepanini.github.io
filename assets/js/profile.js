(() => {
  const theme = document.querySelector(".switch");
  const menu = document.querySelector("#menu");
  const hamburger = document.querySelector("#hamb");
  const openings = document.querySelector(".opps");
  const filters = document.querySelectorAll("[data-show]");
  const groups = document.querySelectorAll("[data-kind]");

  // Share the theme preference with the Publications page.
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  let preference;
  try {
    preference = localStorage.getItem("theme");
  } catch {
    // Storage can be unavailable in private browsing.
  }
  function applyTheme(dark) {
    document.documentElement.classList.toggle("dark", dark);
    theme.setAttribute("aria-pressed", String(dark));
    theme.title = dark ? "Light mode" : "Dark mode";
  }
  applyTheme(preference ? preference === "dark" : systemTheme.matches);
  theme.addEventListener("click", () => {
    const dark = !document.documentElement.classList.contains("dark");
    applyTheme(dark);
    preference = dark ? "dark" : "light";
    try {
      localStorage.setItem("theme", preference);
    } catch {
      // The current page still responds to the toggle.
    }
  });
  systemTheme.addEventListener("change", event => {
    if (!preference) applyTheme(event.matches);
  });

  function displayMenu(open) {
    hamburger.setAttribute("aria-expanded", String(open));
    menu.classList.toggle("expanded", open);
  }
  hamburger.addEventListener("click", () => displayMenu(!menu.classList.contains("expanded")));
  document.addEventListener("click", event => {
    if (!hamburger.contains(event.target)) displayMenu(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.classList.contains("expanded")) {
      displayMenu(false);
      hamburger.focus();
    }
  });
  if (openings) {
    menu.querySelector('a[href="#join-my-team--opportunities"]').addEventListener("click", () => {
      openings.open = true;
    });
  }

  function filterPapers(value) {
    filters.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.show === value)));
    groups.forEach(group => {
      group.hidden = value !== "all" && group.dataset.kind !== value;
    });
  }
  filters.forEach(button => {
    const type = button.dataset.show;
    const selector = type === "all" ? "[data-kind] li" : '[data-kind="' + type + '"] li';
    button.querySelector("span").textContent = document.querySelectorAll(selector).length;
    button.addEventListener("click", () => filterPapers(type));
  });

  // Follow existing links even when their target is collapsed or filtered out.
  function revealSection() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    if (target === openings) openings.open = true;
    if (target.closest("[data-kind][hidden]")) {
      filterPapers("all");
      target.scrollIntoView();
    }
  }
  revealSection();
  window.addEventListener("hashchange", revealSection);
})();
