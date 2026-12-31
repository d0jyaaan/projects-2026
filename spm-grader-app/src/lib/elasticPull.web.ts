/** Elastic pull for the web app on phones and tablets: dragging a page past
 * its top or bottom stretches it, with more resistance the harder it is
 * pulled, and it springs back on release. Computers scroll as usual. One
 * listener covers every scrolling page. */
const LIMIT = 110;
const SPRING = "transform 520ms cubic-bezier(0.2, 1.45, 0.35, 1)";

let installed = false;

/** The page under the pointer, unless a text box there scrolls by itself. */
function scrollerOf(target: EventTarget | null): HTMLElement | null {
  let el = target instanceof Element ? (target as HTMLElement) : null;
  for (; el && el !== document.body; el = el.parentElement) {
    if (el.tagName === "TEXTAREA" && el.scrollHeight > el.clientHeight + 1) return null;
    const overflow = getComputedStyle(el).overflowY;
    if ((overflow === "auto" || overflow === "scroll") && el.tagName !== "TEXTAREA") return el;
  }
  return null;
}

const resist = (d: number) => Math.sign(d) * LIMIT * (1 - Math.exp(-Math.abs(d) / (LIMIT * 2.2)));
const atTop = (el: HTMLElement) => el.scrollTop <= 0;
const atBottom = (el: HTMLElement) => el.scrollTop + el.clientHeight >= el.scrollHeight - 1;

export function installElasticPull() {
  if (installed || typeof document === "undefined") return;
  installed = true;
  if (!window.matchMedia?.("(pointer: coarse)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let page: HTMLElement | null = null;
  let content: HTMLElement | null = null;
  let startX = 0;
  let lastY = 0;
  let startY = 0;
  let sideways = false;
  let pull = 0;

  const grab = (el: HTMLElement | null) => {
    page = el;
    content = (el?.firstElementChild as HTMLElement | null) ?? null;
    // Safari's own bounce would add to this one.
    if (el) el.style.overscrollBehaviorY = "none";
  };
  const draw = () => {
    if (!content) return;
    content.style.transition = "none";
    content.style.transform = `translateY(${resist(pull)}px)`;
  };
  const release = () => {
    if (pull && content) {
      const el = content;
      el.style.transition = SPRING;
      el.style.transform = "translateY(0px)";
      // A leftover transform would change how fixed children are placed.
      setTimeout(() => {
        if (el.style.transform === "translateY(0px)") {
          el.style.transform = "";
          el.style.transition = "";
        }
      }, 540);
    }
    pull = 0;
  };

  document.addEventListener(
    "touchstart",
    (e) => {
      release();
      if (e.touches.length !== 1) return grab(null);
      grab(scrollerOf(e.target));
      startX = e.touches[0].clientX;
      startY = lastY = e.touches[0].clientY;
      sideways = false;
    },
    { passive: true }
  );
  document.addEventListener(
    "touchmove",
    (e) => {
      if (!page || sideways || e.touches.length !== 1) return;
      const { clientX, clientY } = e.touches[0];
      const dy = clientY - lastY;
      lastY = clientY;
      if (!pull) {
        if (Math.abs(clientX - startX) > Math.abs(clientY - startY)) {
          sideways = true;
          return;
        }
        if (!((dy > 0 && atTop(page)) || (dy < 0 && atBottom(page)))) return;
      }
      const next = pull + dy;
      // Pulled back past where it started: let the page scroll again.
      pull = pull && Math.sign(next) !== Math.sign(pull) ? 0 : next;
      if (pull && e.cancelable) e.preventDefault();
      draw();
    },
    { passive: false }
  );
  document.addEventListener("touchend", release);
  document.addEventListener("touchcancel", release);
}
