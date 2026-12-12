(() => {
  "use strict";

  const memorial = document.getElementById("remembrance");
  const curtain = memorial?.querySelector(".remembrance-entrance");
  const flame = memorial?.querySelector(".remembrance-flame");
  const intro = document.getElementById("intro");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  if (!curtain || !flame || reducedMotion.matches || !("IntersectionObserver" in window)) return;

  memorial.dataset.entrance = "waiting";
  let finished = false;
  let withinEntryBand = false;
  let flameVisible = false;
  let stopTimer;

  function cueMusic(phase) {
    memorial.dispatchEvent(new CustomEvent("sentinel:remembrance-cue", { detail: phase }));
  }

  function clearEntrance() {
    const wasPlaying = memorial.dataset.entrance === "playing";
    delete memorial.dataset.entrance;
    if (wasPlaying) cueMusic("end");
  }

  function onAnimationStart(event) {
    if (memorial.dataset.entrance !== "playing" || event.pseudoElement) return;
    if (event.target === curtain && event.animationName === "remembrance-matte") cueMusic("black");
    if (event.target === flame && event.animationName === "remembrance-appear") cueMusic("flame");
  }

  // Keep the final view available when focus or a motion preference changes.
  function finish() {
    finished = true;
    clearEntrance();
    clearTimeout(stopTimer);
    entryObserver.disconnect();
    visibilityObserver.disconnect();
    memorial.removeEventListener("focusin", finish);
    memorial.removeEventListener("animationstart", onAnimationStart);
    curtain.removeEventListener("animationend", onCurtainEnd);
    document.removeEventListener("sentinel:introclosed", start);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    reducedMotion.removeEventListener?.("change", onMotionPreferenceChange);
  }

  function start() {
    if (finished || memorial.dataset.entrance === "playing" || !withinEntryBand ||
        !flameVisible || intro?.hidden === false || document.hidden) return;
    memorial.dataset.entrance = "playing";
    entryObserver.disconnect();
    stopTimer = setTimeout(finish, 4100);
  }

  function resetAfterScroll() {
    clearTimeout(stopTimer);
    withinEntryBand = false;
    clearEntrance();
    entryObserver.observe(flame);
  }

  function onCurtainEnd(event) {
    if (event.target === curtain && event.animationName === "remembrance-matte") finish();
  }

  function onVisibilityChange() {
    if (document.hidden && memorial.dataset.entrance === "playing") finish();
    else if (!document.hidden) start();
  }

  function onMotionPreferenceChange(event) {
    if (event.matches) finish();
  }

  const entryObserver = new IntersectionObserver(([entry]) => {
    withinEntryBand = entry.isIntersecting && entry.intersectionRatio >= 0.35;
    start();
  }, { rootMargin: `0px 0px -${Math.round(window.innerHeight * 0.20)}px 0px`, threshold: 0.35 });

  const visibilityObserver = new IntersectionObserver(([entry]) => {
    flameVisible = entry.isIntersecting;
    if (!flameVisible && memorial.dataset.entrance === "playing") resetAfterScroll();
    else start();
  });

  memorial.addEventListener("focusin", finish);
  memorial.addEventListener("animationstart", onAnimationStart);
  curtain.addEventListener("animationend", onCurtainEnd);
  document.addEventListener("sentinel:introclosed", start);
  document.addEventListener("visibilitychange", onVisibilityChange);
  reducedMotion.addEventListener?.("change", onMotionPreferenceChange);
  entryObserver.observe(flame);
  visibilityObserver.observe(flame);
})();
