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

// Keep the original string on the clipboard, including whitespace and diff markers.
async function copyText(text, target) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (target) {
      window.getSelection().selectAllChildren(target);
    } else {
      window.prompt("Copy this link with Ctrl+C or ⌘C", text);
    }
    return false;
  }
}

function copyButton(button, label, code) {
  const text = code.textContent;
  let reset;
  button.addEventListener("click", async () => {
    const copied = await copyText(text, code);
    clearTimeout(reset);
    label.textContent = copied ? "Copied!" : "Selected";
    reset = setTimeout(() => { label.textContent = "Copy"; }, 2000);
  });
}

// Rouge tokens can span several lines. Recreate the token ancestry on each
// line so quotes and comments keep their highlighting across a line break.
function decorateLines(code, highlights, diff) {
  const ranges = highlights.split(",").map(value => value.trim().split("-").map(Number));
  const lines = document.createDocumentFragment();
  let number = 0, line;
  const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode;
    for (const part of text.data.match(/[^\n]*\n|[^\n]+$/g) || []) {
      if (!line) {
        line = document.createElement("span");
        line.className = "code-line";
        line.dataset.number = ++number;
        if (ranges.some(([start, end = start]) => number >= start && number <= end)) {
          line.classList.add("marked");
        }
        lines.append(line);
      }
      let token = document.createTextNode(part);
      for (let parent = text.parentElement; parent !== code; parent = parent.parentElement) {
        const wrapper = parent.cloneNode(false);
        wrapper.append(token);
        token = wrapper;
      }
      line.append(token);
      if (part.endsWith("\n")) line = null;
    }
  }
  if (diff) {
    for (const row of lines.children) {
      const text = row.textContent;
      if (/^(diff --git |--- |\+\+\+ |@@)/.test(text)) row.classList.add("context");
      else if (text.startsWith("+")) row.classList.add("added");
      else if (text.startsWith("-")) row.classList.add("removed");
    }
  }
  code.replaceChildren(lines);
}

function initSnippet(pre) {
  const code = pre.querySelector("code") || pre;
  const options = pre.closest(".highlighter-rouge") || pre;
  const language = code.closest('[class*="language-"]')?.className.match(/language-([\w+-]+)/)?.[1];
  const names = { javascript: "JavaScript", js: "JavaScript", powershell: "PowerShell",
    typescript: "TypeScript", ts: "TypeScript", html: "HTML", css: "CSS", json: "JSON",
    plaintext: "Plain text", bash: "Bash", python: "Python", yaml: "YAML", sql: "SQL",
    diff: "Diff", patch: "Patch" };
  const box = document.createElement("div");
  box.className = "snippet";
  pre.before(box);
  const bar = document.createElement("div");
  bar.className = "codebar";
  bar.innerHTML = '<span></span><button type="button" aria-live="polite"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1"/></svg><span>Copy</span></button>';
  const name = bar.firstElementChild;
  name.className = "snippet-name";
  name.textContent = names[language] || language || "Code";
  if (options.dataset.file) {
    const filename = document.createElement("span");
    filename.className = "filename";
    filename.textContent = options.dataset.file;
    name.prepend(filename);
  }
  box.append(bar, pre);
  const button = bar.querySelector("button");
  copyButton(button, button.lastElementChild, code);
  const numbers = document.createElement("button");
  numbers.type = "button";
  numbers.className = "line-toggle";
  numbers.textContent = "#";
  numbers.title = "Line numbers";
  numbers.setAttribute("aria-label", numbers.title);
  function setNumbering(enabled) {
    box.classList.toggle("line-numbers", enabled);
    numbers.setAttribute("aria-pressed", enabled);
  }
  setNumbering(options.classList.contains("numbered"));
  numbers.addEventListener("click", () => setNumbering(!box.classList.contains("line-numbers")));
  button.before(numbers);
  decorateLines(code, options.dataset.highlight || "", language === "diff" || language === "patch");
}

const source = document.querySelector(".source");
const viewSource = document.querySelector(".view-source");
viewSource.hidden = false;
viewSource.addEventListener("click", () => source.showModal());
const copySource = source.querySelector(".copy-source");
copyButton(copySource, copySource, source.querySelector("code"));

const statusMessage = document.querySelector(".copy-status");
let hideMessage;
for (const heading of document.querySelectorAll(".prose :is(h1,h2,h3,h4,h5,h6)[id]")) {
  const link = document.createElement("a");
  link.className = "section-link";
  link.href = "#" + encodeURIComponent(heading.id);
  link.setAttribute("aria-label", "Copy link to " + heading.textContent);
  link.textContent = "#";
  link.addEventListener("click", async event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const url = new URL(link.href);
    url.search = "";
    if (!await copyText(url.href)) return;
    statusMessage.textContent = "Section link copied";
    clearTimeout(hideMessage);
    hideMessage = setTimeout(() => { statusMessage.textContent = ""; }, 2000);
  });
  heading.append(link);
}

document.querySelectorAll(".prose pre").forEach(initSnippet);
const contents = document.querySelector(".contents");
if (contents) initContents(contents);
