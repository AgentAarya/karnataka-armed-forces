(() => {
  "use strict";
  const section = document.getElementById("remembrance");
  const intro = document.getElementById("intro");
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  if (!section) return;

  const dialog = document.createElement("dialog");
  dialog.id = "memorial-transition";
  dialog.setAttribute("aria-label", "Remembrance cinematic entrance");
  dialog.innerHTML = '<div class="memorial-black" aria-hidden="true"></div><div class="memorial-gold" aria-hidden="true"></div><div class="memorial-content"><div class="memorial-light" aria-hidden="true"></div><div class="memorial-base" aria-hidden="true"></div><div class="memorial-words"><strong>Some stories never end.</strong><p>For those who served, those who did not return, and the families who stood beside them.</p></div></div><button class="memorial-skip" type="button">SKIP TRANSITION</button>';
  document.body.append(dialog);

  let played = false;
  let pending, flameTimer, endTimer, prior;
  const cue = phase => section.dispatchEvent(
    new CustomEvent("sentinel:remembrance-cue", {detail: phase})
  );

  function finish(restoreFocus = true) {
    clearTimeout(pending);
    if (!root.classList.contains("memorial-lock")) return;
    clearTimeout(flameTimer);
    clearTimeout(endTimer);
    root.classList.remove("memorial-lock");
    dialog.close();
    cue("end");
    if (!restoreFocus) return;
    const heading = section.querySelector("h2");
    heading.tabIndex = -1;
    const next = section.contains(prior) ? prior : heading;
    next.focus({preventScroll: true});
  }

  function start() {
    if (played || reduce.matches || document.hidden || !intro.hidden ||
        typeof dialog.showModal !== "function" || document.querySelector("dialog[open]")) return;
    const bounds = section.getBoundingClientRect();
    if (bounds.top > innerHeight * .60 || bounds.bottom < innerHeight * .45) return;

    prior = document.activeElement;
    const header = document.querySelector(".topbar").offsetHeight;
    window.scrollTo({top: bounds.top + scrollY - header, behavior: "instant"});
    dialog.showModal();
    played = true;
    root.classList.add("memorial-lock");
    cue("black");
    flameTimer = setTimeout(() => cue("flame"), 2200);
    endTimer = setTimeout(() => finish(), 4200);
  }

  // A jump to a later chapter can briefly pass through the memorial.
  function schedule() {
    if (played || document.hidden) return;
    clearTimeout(pending);
    pending = setTimeout(start, 160);
  }

  dialog.querySelector("button").addEventListener("click", () => finish());
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    finish();
  });
  dialog.addEventListener("close", () => finish());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) finish(false);
    else schedule();
  });
  window.addEventListener("pagehide", () => finish(false));
  window.addEventListener("hashchange", () => {
    if (location.hash !== "#remembrance") finish(false);
    schedule();
  });
  reduce.addEventListener?.("change", () => {
    if (reduce.matches) finish();
    else schedule();
  });
  document.addEventListener("sentinel:reset", () => {
    finish(false);
    played = false;
  });
  document.addEventListener("sentinel:introclosed", schedule);
  document.addEventListener("close", schedule, true);
  window.addEventListener("scroll", schedule, {passive: true});
  window.addEventListener("resize", schedule);
  window.addEventListener("pageshow", schedule);
  schedule();
})();
