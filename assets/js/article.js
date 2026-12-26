// Keep the server-rendered links usable before this script runs.
function initContents(nav) {
  const menu = nav.querySelector("button");
  const list = nav.querySelector("ol");
  const links = Array.from(list.querySelectorAll("a"));
  const headings = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1))));
  const mobile = matchMedia("(max-width: 700px)");
  let current = -1;

  function expand(open) {
    menu.setAttribute("aria-expanded", open);
    if (open) revealCurrent();
  }

  // Move only the contents list, never the document, while the reader scrolls.
  function revealCurrent() {
    if (current < 0 || !list.clientHeight) return;
    const item = links[current].getBoundingClientRect();
    const box = list.getBoundingClientRect();
    if (item.top < box.top || item.bottom > box.bottom) {
      list.scrollTop += item.top - box.top - box.height / 3;
    }
  }

  function mark() {
    const fromTop = mobile.matches ? 80 : 44;
    let next = 0;
    for (let i = 0; i < headings.length; i++) {
      if (headings[i]?.getBoundingClientRect().top <= fromTop) next = i;
      else break;
    }
    if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
      const target = links.findIndex(link => link.hash === location.hash);
      next = target >= next ? target : links.length - 1;
    }
    if (current === next) return;
    links[current]?.removeAttribute("aria-current");
    current = next;
    links[current].setAttribute("aria-current", "location");
    revealCurrent();
  }

  nav.classList.add("interactive");
  menu.hidden = false;
  expand(false);
  menu.addEventListener("click", () => expand(menu.getAttribute("aria-expanded") !== "true"));
  list.addEventListener("click", event => {
    if (event.target.closest("a")) expand(false);
  });
  document.addEventListener("click", event => {
    if (!nav.contains(event.target)) expand(false);
  });
  nav.addEventListener("keydown", event => {
    if (event.key === "Escape" && mobile.matches) {
      expand(false);
      menu.focus();
    }
  });
  nav.addEventListener("focusout", event => {
    if (!nav.contains(event.relatedTarget)) expand(false);
  });
  window.addEventListener("scroll", mark, { passive: true });
  window.addEventListener("resize", mark);
  window.addEventListener("hashchange", mark);
  window.addEventListener("load", mark);
  mark();
}

function initSnippet(pre) {
  const code = pre.querySelector("code") || pre;
  const language = pre.closest('[class*="language-"]')?.className.match(/language-([\w+-]+)/)?.[1];
  const names = { javascript: "JavaScript", js: "JavaScript", powershell: "PowerShell",
    typescript: "TypeScript", ts: "TypeScript", html: "HTML", css: "CSS", json: "JSON",
    plaintext: "Plain text", bash: "Bash", python: "Python", yaml: "YAML", sql: "SQL" };
  const box = document.createElement("div");
  box.className = "snippet";
  pre.before(box);
  const bar = document.createElement("div");
  bar.className = "codebar";
  bar.innerHTML = '<span></span><button type="button" aria-live="polite"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1"/></svg><span>Copy</span></button>';
  bar.firstChild.textContent = names[language] || language || "Code";
  box.append(bar, pre);
  const button = bar.querySelector("button");
  const label = button.lastElementChild;
  let reset;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      label.textContent = "Copied!";
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(code);
      label.textContent = "Selected · Ctrl/Cmd+C";
    }
    clearTimeout(reset);
    reset = setTimeout(() => { label.textContent = "Copy"; }, 2300);
  });
}

document.querySelectorAll(".prose pre").forEach(initSnippet);
const contents = document.querySelector(".contents");
if (contents) initContents(contents);
