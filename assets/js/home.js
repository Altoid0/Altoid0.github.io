const results = document.querySelector(".posts");
const filter = document.querySelector(".filter");

function filterPosts() {
  const tag = new URLSearchParams(location.search).get("tag");
  let count = 0;
  for (const row of results.children) {
    row.hidden = !!tag && !Array.from(row.querySelectorAll(".tag")).some(link => link.textContent === tag);
    if (!row.hidden) count++;
  }
  filter.hidden = !tag;
  filter.querySelector("[role=status]").textContent =
    tag ? count + (count === 1 ? " post" : " posts") + " tagged “" + tag + "”" : "";
}

document.querySelector("main").addEventListener("click", event => {
  const link = event.target.closest(".tag, .filter a");
  if (!link || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  history.pushState(null, "", link.href);
  filterPosts();
  const focus = filter.hidden ? results.querySelector("a") : filter.querySelector("a");
  focus?.focus({ preventScroll: true });
  if (results.getBoundingClientRect().top < 0) document.getElementById("main").scrollIntoView();
});
window.addEventListener("popstate", filterPosts);
filterPosts();

// The still frame is also the entire experience when animation isn't available.
const space = document.querySelector(".space");
const scene = space.querySelector(".scene");
const button = space.querySelector(".motion");
const scriptBase = document.currentScript.src;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let playing = !reduced.matches;
let visible = false;
let worker;
let handle = 0;
let x = 0, y = 0, targetX = 0, targetY = 0, scroll = 0;

function startRenderer() {
  const canvas = document.createElement("canvas");
  const halo = new Image();
  halo.alt = "";
  halo.src = scene.dataset.halo;
  const surface = canvas.transferControlToOffscreen();
  worker = new Worker(new URL("disk.js", scriptBase));
  function fallback() {
    worker?.terminate();
    worker = null;
    playing = false;
    button.hidden = true;
    scene.querySelector(".poster").style.opacity = 1;
  }
  worker.onerror = fallback;
  worker.onmessage = async () => {
    try {
      await halo.decode();
      scene.prepend(halo, canvas);
      scene.querySelector(".poster").style.opacity = 0;
    } catch {
      fallback();
    }
  };
  // Cap the raster on high-density phones and ultrawide monitors.
  const density = Math.max(1.4, devicePixelRatio);
  const width = Math.min(1620, Math.max(864, 2 * Math.round(scene.clientWidth * density / 2)));
  worker.postMessage({ surface, width }, [surface]);
}

function parallax() {
  const travel = Math.min(185, window.scrollY);
  x += (targetX - x) * .09;
  y += (targetY - y) * .09;
  scroll += (travel - scroll) * .23;
  scene.style.transform = "translate3d(calc(-50% + " + x + "px),calc(-50% + " + (y + scroll * .235) + "px),0)";
  handle = 0;
  if (Math.abs(targetX - x) + Math.abs(targetY - y) + Math.abs(travel - scroll) > .1) updateParallax();
}

function updateParallax() {
  if (!handle && playing && visible && !reduced.matches) handle = requestAnimationFrame(parallax);
}

function updatePlayback() {
  const active = playing && visible && !document.hidden;
  button.classList.toggle("paused", !playing);
  button.setAttribute("aria-label", playing ? "Pause animation" : "Play animation");
  if (!worker && active) {
    try {
      startRenderer();
    } catch {
      button.hidden = true;
      return;
    }
  }
  worker?.postMessage({ active });
  if (active) updateParallax();
  else {
    cancelAnimationFrame(handle);
    handle = 0;
  }
}

if (window.Worker && HTMLCanvasElement.prototype.transferControlToOffscreen) {
  button.hidden = false;
  button.addEventListener("click", () => { playing = !playing; updatePlayback(); });
  reduced.addEventListener("change", () => {
    playing = !reduced.matches;
    if (reduced.matches) scene.style.transform = "";
    updatePlayback();
  });
  document.addEventListener("visibilitychange", updatePlayback);
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    updatePlayback();
  }).observe(space);
  window.addEventListener("pointermove", event => {
    if (event.pointerType === "touch") return;
    const scale = Math.min(1, innerWidth / 780);
    targetX = (1 - 2 * event.clientX / innerWidth) * 14 * scale;
    targetY = (1 - 2 * event.clientY / innerHeight) * 10 * scale;
    updateParallax();
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => {
    targetX = targetY = 0;
    updateParallax();
  });
  window.addEventListener("scroll", updateParallax, { passive: true });
  updatePlayback();
}
