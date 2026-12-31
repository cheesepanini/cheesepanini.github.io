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
    theme.title = dark ? theme.dataset.light : theme.dataset.dark;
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

  // Reuse the existing year anchors so links to individual years stay shareable.
  function setupYearIndex(index) {
    const links = index.querySelector(".year-links");
    const select = index.querySelector("select");
    const entries = [];
    let current;

    function highlight() {
      // Several short sections can share the same scroll position at the page end.
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const active = atEnd
        ? entries.find(item => item.link.hash === location.hash && item.target.getBoundingClientRect().top >= 0)
          || (window.scrollY ? entries[entries.length - 1] : entries[0])
        : entries.findLast(item => item.start.getBoundingClientRect().top <= 140) || entries[0];
      if (!active || current === active) return;
      current?.link.removeAttribute("aria-current");
      current = active;
      current.link.setAttribute("aria-current", "location");
      select.value = current.target.id;
      const top = current.link.offsetTop;
      const bottom = top + current.link.offsetHeight;
      if (top < index.scrollTop) index.scrollTop = top;
      if (bottom > index.scrollTop + index.clientHeight) index.scrollTop = bottom - index.clientHeight;
    }

    select.addEventListener("change", () => {
      if (location.hash === "#" + select.value) document.getElementById(select.value).scrollIntoView();
      else location.hash = select.value;
    });
    window.addEventListener("scroll", highlight, { passive: true });
    window.addEventListener("resize", highlight);
    window.addEventListener("hashchange", highlight);

    return function refreshYears() {
      links.replaceChildren();
      select.replaceChildren();
      entries.length = 0;
      groups.forEach(group => {
        if (group.hidden) return;
        const button = document.querySelector('[data-show="' + group.dataset.kind + '"]');
        const name = button.firstChild.textContent.trim();
        const heading = document.createElement("strong");
        heading.textContent = name;
        links.append(heading);
        group.querySelectorAll(":scope > h3, :scope > ul > li[id]").forEach((target, i) => {
          const year = target.id.split("-").pop();
          const count = target.matches("h3") ? target.nextElementSibling.childElementCount : 1;
          const label = name + " · " + year + " (" + count + ")";
          const link = document.createElement("a");
          link.href = "#" + target.id;
          link.setAttribute("aria-label", label);
          const total = document.createElement("span");
          total.textContent = count;
          link.append(year, total);
          links.append(link);
          select.add(new Option(label, target.id));
          entries.push({ link, target, start: i === 0 ? group : target });
        });
      });
      index.hidden = !entries.length;
      highlight();
    };
  }
  const index = document.querySelector(".year-index");
  const refreshYears = index && setupYearIndex(index);
  function filterPapers(value) {
    filters.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.show === value)));
    groups.forEach(group => {
      group.hidden = value !== "all" && group.dataset.kind !== value;
    });
    refreshYears?.();
  }
  filters.forEach(button => {
    const type = button.dataset.show;
    const selector = type === "all" ? "[data-kind] li" : '[data-kind="' + type + '"] li';
    button.querySelector("span").textContent = document.querySelectorAll(selector).length;
    button.addEventListener("click", () => {
      filterPapers(type);
      const url = new URL(location.href);
      if (type === "all") url.searchParams.delete("filter");
      else url.searchParams.set("filter", type);
      if (document.getElementById(url.hash.slice(1))?.closest("[data-kind][hidden]")) url.hash = "";
      history.replaceState(history.state, "", url);
    });
  });
  const params = new URLSearchParams(location.search);
  const requested = params.get("filter");
  filterPapers(Array.from(filters).some(button => button.dataset.show === requested) ? requested : "all");

  // Ordinary links work without JavaScript. Carry the current reading position across languages.
  const language = document.querySelector(".language");
  const panels = document.querySelectorAll(".bio, .opps, .book-info details");
  const panelName = panel => panel.closest("li[id]")?.id || panel.id || "bio";
  const expanded = params.getAll("open");
  panels.forEach(panel => {
    if (expanded.includes(panelName(panel))) panel.open = true;
  });
  function prepareLanguageLink() {
    const url = new URL(language.pathname, location.origin);
    const filter = document.querySelector('[data-show][aria-pressed="true"]')?.dataset.show;
    if (filter && filter !== "all") url.searchParams.set("filter", filter);
    panels.forEach(panel => {
      if (panel.open) url.searchParams.append("open", panelName(panel));
    });
    const target = document.getElementById(location.hash.slice(1));
    const visible = target?.getBoundingClientRect();
    if (visible && visible.height && (scrollY === 0 || (visible.bottom > 60 && visible.top < innerHeight))) {
      url.hash = target.id;
    } else if (scrollY > 100) {
      if (index) url.hash = index.querySelector('[aria-current="location"]')?.hash || "";
      else {
        const sections = document.querySelectorAll("#profile > [id], #publications h3[id]");
        const section = Array.from(sections).findLast(el => el.offsetHeight && el.getBoundingClientRect().top <= 150);
        if (section) url.hash = section.id;
      }
    }
    language.href = url.href;
  }
  language.addEventListener("click", prepareLanguageLink);
  language.addEventListener("auxclick", prepareLanguageLink);

  // Follow existing links even when their target is collapsed or filtered out.
  function revealSection() {
    // Keep existing homepage bookmarks working after moving honors to a separate page.
    if (openings && location.hash === "#teaching") {
      location.replace(menu.querySelector(".teaching-link").href);
      return;
    }
    if (openings && location.hash === "#awards") {
      location.replace(menu.querySelector(".projects-link").href + "#awards");
      return;
    }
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
