// The index is built by Jekyll. Fetch it only when the reader opens search.
(() => {
  const opener = document.querySelector(".open-search");
  const dialog = document.querySelector(".palette");
  const input = dialog.querySelector("input");
  const list = dialog.querySelector("ul");
  const status = dialog.querySelector(".search-status");
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  if (mac) opener.querySelector("kbd").textContent = "⌘ K";
  opener.title = mac ? "Search (⌘ K)" : "Search (Ctrl K)";
  opener.hidden = false;

  let index, loading, matches, active;
  const normalize = text => text.normalize("NFKD").replace(/\p{Mark}/gu, "").toLowerCase();

  // A single extra, swapped or incorrect letter in a longer word.
  function closeWord(word, term) {
    if (Math.abs(word.length - term.length) > 1) return false;
    let i = 0;
    while (i < word.length && word[i] === term[i]) i++;
    if (word.length > term.length) return word.slice(i + 1) === term.slice(i);
    if (term.length > word.length) return term.slice(i + 1) === word.slice(i);
    return word.slice(i + 1) === term.slice(i + 1) ||
      (word[i] === term[i + 1] && word[i + 1] === term[i] && word.slice(i + 2) === term.slice(i + 2));
  }

  // Prefer an exact name, then prefixes, substrings and compact subsequences.
  function score(text, term) {
    if (text === term) return 100;
    if (text.startsWith(term)) return 85;
    if (text.includes(term)) return 70;
    let end = -1;
    for (const char of term) {
      end = text.indexOf(char, end + 1);
      if (end < 0) {
        return term.length >= 4 && text.split(/\s+/).some(word => closeWord(word, term)) ? 35 : 0;
      }
    }
    return 55 - Math.min(30, end + 1 - term.length);
  }

  function rank(item, terms) {
    let total = 0;
    for (const term of terms) {
      const value = Math.max(
        score(item.name, term),
        ...item.keywords.map(tag => score(tag, term) * .65),
        item.body.includes(term) ? 12 : 0
      );
      if (!value) return 0;
      total += value;
    }
    return total;
  }

  function select(next) {
    if (!matches?.length) return;
    list.children[active]?.setAttribute("aria-selected", "false");
    active = (next + matches.length) % matches.length;
    const option = list.children[active];
    option.setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", option.id);
    option.scrollIntoView({ block: "nearest", behavior: "instant" });
  }

  function render() {
    if (!index) return;
    const query = normalize(input.value.trim());
    const terms = query.split(/\s+/);
    matches = query ? index.map(item => ({ item, score: rank(item, terms) }))
      .filter(hit => hit.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(hit => hit.item) : index;
    input.removeAttribute("aria-activedescendant");
    list.replaceChildren();
    active = -1;
    status.textContent = matches.length ? "" : "No matches. Try a different search.";
    for (const [i, item] of matches.entries()) {
      const row = document.createElement("li");
      row.id = "match-" + i;
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", "false");
      const title = document.createElement("span");
      title.textContent = item.title;
      const kind = document.createElement("small");
      kind.textContent = item.kind;
      row.append(title, kind);
      row.addEventListener("click", () => navigate(item));
      list.append(row);
    }
    list.scrollTop = 0;
    select(0);
  }

  function navigate(item) {
    dialog.close();
    location.assign(item.url);
  }

  async function open() {
    document.querySelector("dialog[open]")?.close();
    input.value = "";
    dialog.showModal();
    if (!index) {
      status.textContent = "Searching…";
      try {
        loading ??= fetch(dialog.dataset.index).then(response => {
          if (!response.ok) throw new Error("Missing search index");
          return response.json();
        });
        const entries = await loading;
        index = entries.map(item => ({
          ...item,
          name: normalize(item.title),
          keywords: [...(item.tags || []), item.kind].map(normalize),
          body: normalize(item.body || "")
        }));
      } catch {
        loading = null;
        status.textContent = "Search couldn’t load. Reopen it to try again.";
        return;
      }
    }
    if (dialog.open) render();
  }

  opener.addEventListener("click", open);
  input.addEventListener("input", render);
  input.addEventListener("keydown", event => {
    if (event.isComposing || !matches?.length) return;
    if (event.key === "Enter") navigate(matches[active]);
    else if (event.key === "ArrowDown") select(active + 1);
    else if (event.key === "ArrowUp") select(active - 1);
    else return;
    event.preventDefault();
  });
  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (!event.repeat) dialog.open ? dialog.close() : open();
    }
  });

  // Native dialogs handle Escape, focus containment and focus restoration.
  for (const modal of document.querySelectorAll(".palette, .source")) {
    modal.querySelector(".close-dialog").addEventListener("click", () => modal.close());
    modal.addEventListener("click", event => {
      if (event.target === modal) modal.close();
    });
  }
})();
