const root = document.documentElement;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const chapters = [...document.querySelectorAll("[data-chapter]")];
const chapterLinks = [...document.querySelectorAll("[data-chapter-link]")];
const state = { chapter: "intro", progress: 0, reel: 0, signal: 0, artwork: 0, step: 0, motion: !reducedMotion.matches, theme: "dark" };
let manuallyPaused = false;

function updateScene() {
  window.dispatchEvent(new CustomEvent("portfolio:scene", { detail: { ...state } }));
}

const themeButton = document.querySelector("[data-theme-toggle]");
const motionButton = document.querySelector("[data-motion-toggle]");

function setTheme(theme) {
  state.theme = theme === "light" ? "light" : "dark";
  root.dataset.theme = state.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", state.theme === "light" ? "#eceeeb" : "#080e15");
  if (themeButton) {
    themeButton.title = state.theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
    themeButton.setAttribute("aria-label", themeButton.title);
  }
  updateScene();
}

let savedTheme;
try { savedTheme = localStorage.getItem("fjord-theme"); } catch {}
setTheme(savedTheme);
if (themeButton) {
  themeButton.hidden = false;
  themeButton.addEventListener("click", () => {
    setTheme(state.theme === "dark" ? "light" : "dark");
    try { localStorage.setItem("fjord-theme", state.theme); } catch {}
  });
}

function setMotion() {
  state.motion = !manuallyPaused && !reducedMotion.matches;
  root.dataset.motion = state.motion ? "on" : "off";
  if (motionButton) {
    motionButton.disabled = reducedMotion.matches;
    motionButton.setAttribute("aria-pressed", String(!state.motion));
    const label = reducedMotion.matches ? "Scene motion reduced by system preference" :
      state.motion ? "Pause scene motion" : "Resume scene motion";
    motionButton.setAttribute("aria-label", label);
    motionButton.title = label;
  }
  updateScene();
}

if (motionButton) {
  motionButton.hidden = false;
  motionButton.addEventListener("click", () => {
    manuallyPaused = !manuallyPaused;
    setMotion();
  });
}
reducedMotion.addEventListener("change", setMotion);
setMotion();

if (chapters.length) {
  const reelBox = document.querySelector("[data-hero-reel]");
  const header = document.querySelector(".site-header");
  let scheduled = false;
  function findChapter() {
    scheduled = false;
    const focusLine = innerHeight * .43;
    let active = chapters[0];
    chapters.forEach((section) => {
      if (section.getBoundingClientRect().top <= focusLine) active = section;
    });
    // The mobile reel sits below the copy. It can still be in view when the
    // next chapter crosses the focus line, so let it leave the screen first.
    if (active.dataset.chapter === "case" && reelBox?.getBoundingClientRect().bottom > header.offsetHeight) {
      active = chapters[0];
    }
    const chapter = active.dataset.chapter;
    const bounds = active.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, -bounds.top / Math.max(1, bounds.height)));
    if (chapter === state.chapter && root.dataset.chapter === chapter) {
      if (chapter === "intro" && Math.abs(progress - state.progress) > .002) {
        state.progress = progress;
        updateScene();
      }
      return;
    }
    state.chapter = chapter;
    state.progress = progress;
    root.dataset.chapter = chapter;
    chapterLinks.forEach((link) => {
      if (link.dataset.chapterLink === chapter) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    updateScene();
  }

  function scheduleChapter() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(findChapter);
  }

  window.addEventListener("scroll", scheduleChapter, { passive: true });
  window.addEventListener("resize", scheduleChapter, { passive: true });
  window.addEventListener("hashchange", scheduleChapter);
  window.addEventListener("load", scheduleChapter);
  new ResizeObserver(scheduleChapter).observe(document.querySelector("main"));
  findChapter();
}

const tablist = document.querySelector("[data-tablist]");
if (tablist) {
  const tabs = [...tablist.querySelectorAll("[data-signal]")];
  tablist.hidden = false;
  tablist.setAttribute("role", "tablist");

  function selectSignal(index) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      const panel = document.getElementById(tab.dataset.panel);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      panel.hidden = !active;
    });
    state.signal = index;
    updateScene();
  }

  tabs.forEach((tab, index) => {
    const panel = document.getElementById(tab.dataset.panel);
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panel.id);
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    tab.addEventListener("click", () => selectSignal(index));
    tab.addEventListener("keydown", (event) => {
      let next;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % tabs.length;
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index + tabs.length - 1) % tabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabs.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      selectSignal(next);
      tabs[next].focus();
    });
  });
  selectSignal(0);
}

const hasModifier = (event) => event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
const features = [...document.querySelectorAll("[data-video]")];
function showFeature(active) {
  for (const item of features) {
    item.hidden = item !== active;
    if (item.hidden) {
      item.querySelector("iframe")?.remove();
      item.querySelector(".poster").hidden = false;
    }
  }
}

if (features.length) {
  const fromHash = () => features.find(item => "#" + item.id === location.hash);
  showFeature(fromHash() || features[0]);
  window.addEventListener("hashchange", () => {
    const next = fromHash();
    if (next) showFeature(next);
  });
  for (const item of features) {
    const poster = item.querySelector(".poster");
    item.querySelector(".switch-video").addEventListener("click", event => {
      if (hasModifier(event)) return;
      event.preventDefault();
      const next = document.querySelector(event.currentTarget.hash);
      showFeature(next);
      history.replaceState(null, "", "#" + next.id);
      next.querySelector("h3").focus({ preventScroll: true });
      next.scrollIntoView({ block: "start" });
    });
    poster.addEventListener("click", event => {
      if (hasModifier(event)) return;
      event.preventDefault();
      const frame = document.createElement("iframe");
      frame.title = item.querySelector("h3").textContent;
      frame.allow = "autoplay; encrypted-media; picture-in-picture; web-share";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.src = "https://www.youtube-nocookie.com/embed/" + item.dataset.video + "?autoplay=1&playsinline=1";
      poster.hidden = true;
      poster.after(frame);
      frame.focus({ preventScroll: true });
    });
  }
}

const reel = document.querySelector("[data-hero-reel]");
if (reel) {
  const shots = [...document.querySelectorAll("[data-shot]")];
  const frames = reel.dataset.reelFrames.split(" ").map(Number);
  const reelTitle = document.querySelector("[data-reel-title]");
  document.querySelector("[data-reel-caption]").hidden = reel.hidden;
  document.querySelector("[data-reel-link]").addEventListener("click", event => {
    if (!hasModifier(event)) shots[frames[state.reel]].click();
  });

  function selectFrame(index) {
    const selected = (index + frames.length) % frames.length;
    if (state.reel === selected) return;
    state.reel = selected;
    reelTitle.textContent = shots[frames[selected]].dataset.name;
    document.querySelector("[data-reel-index]").textContent = String(selected + 1).padStart(2, "0");
    updateScene();
  }

  reel.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    selectFrame(state.reel + (event.key === "ArrowRight" ? 1 : -1));
  });
  window.addEventListener("portfolio:reel-pick", ({ detail }) => selectFrame(detail));
  window.addEventListener("portfolio:reel-step", ({ detail }) => selectFrame(state.reel + detail));
}

const gallery = document.querySelector("[data-gallery]");
if (gallery) {
  const artBay = gallery.querySelector("[data-art-bay]");
  const artStage = gallery.querySelector("[data-art-stage]");
  const featured = gallery.querySelector("[data-featured-art]");
  const title = gallery.querySelector("[data-art-title]");
  const note = gallery.querySelector("[data-art-note]");
  const original = gallery.querySelector("[data-art-original]");
  const shots = [...document.querySelectorAll("[data-shot]")];
  const modes = [...gallery.querySelectorAll("[data-art-mode]")];
  const slider = gallery.querySelector("#art-width");
  const output = gallery.querySelector("output");
  let ratio = .81;
  function resizePreview() {
    const portrait = artStage.classList.contains("is-portrait");
    const max = Math.floor(artBay.clientWidth * (portrait ? (matchMedia("(max-width: 46rem)").matches ? .41 : .34) : 1));
    if (!max) return;
    slider.min = Math.min(144, Math.floor(max * .56));
    slider.max = max;
    slider.value = Math.round(max * ratio);
    artStage.style.setProperty("--preview", slider.value + "px");
    output.textContent = slider.disabled ? "Full composition" : slider.value + " px";
    slider.setAttribute("aria-valuetext", slider.value + " pixels");
  }
  slider.addEventListener("input", () => {
    ratio = slider.valueAsNumber / Number(slider.max);
    resizePreview();
  });
  new ResizeObserver(resizePreview).observe(artBay);
  let outgoingArt;

  function setRegion(region, coords) {
    const mark = gallery.querySelector(`[data-art-region="${region}"]`);
    const values = coords.split(" ");
    ["x", "y", "w", "h"].forEach((key, i) => mark.style.setProperty("--" + key, values[i] + "%"));
  }

  function selectArt(index) {
    const shot = shots[index];
    const image = shot.querySelector("img");
    outgoingArt?.remove();
    if (state.motion && index !== state.artwork && featured.complete && featured.naturalWidth) {
      const bayBounds = artBay.getBoundingClientRect();
      const bounds = featured.getBoundingClientRect();
      const ghost = new Image();
      ghost.src = featured.src;
      ghost.alt = "";
      ghost.setAttribute("aria-hidden", "true");
      ghost.className = "art-ghost";
      Object.assign(ghost.style, {
        left: `${bounds.left - bayBounds.left}px`, top: `${bounds.top - bayBounds.top}px`,
        width: `${bounds.width}px`, height: `${bounds.height}px`
      });
      artBay.append(ghost);
      outgoingArt = ghost;
      ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 430, easing: "ease-out", fill: "forwards" })
        .finished.then(() => ghost.remove(), () => ghost.remove());
      featured.getAnimations().forEach((animation) => animation.cancel());
      featured.animate([{ opacity: .4, transform: "scale(.985)" }, { opacity: 1, transform: "scale(1)" }],
        { duration: 480, easing: "cubic-bezier(.22,.76,.3,1)" });
    }
    shots.forEach((item, i) => {
      if (i === index) item.setAttribute("aria-current", "true");
      else item.removeAttribute("aria-current");
    });
    featured.src = image.src;
    artBay.style.setProperty("--light-source", 'url("' + image.src + '")');
    gallery.querySelector('[data-art-region="title"]').classList.toggle("top-label", Number(shot.dataset.type.split(" ")[1]) < 18);
    featured.alt = image.alt;
    featured.width = Number(image.getAttribute("width"));
    featured.height = Number(image.getAttribute("height"));
    artStage.classList.toggle("is-portrait", featured.height > featured.width);
    resizePreview();
    gallery.querySelector('[data-art-region="title"] span').textContent = shot.dataset.detail || "Headline";
    title.textContent = shot.dataset.name;
    note.textContent = shot.dataset.note;
    original.href = shot.href;
    original.dataset.preview = shot.dataset.name;
    setRegion("focal", shot.dataset.focal);
    setRegion("title", shot.dataset.type);
    state.artwork = index;
    updateScene();
  }

  function selectMode(mode) {
    artStage.classList.toggle("is-feed", mode === "feed");
    artStage.classList.toggle("is-composition", mode === "composition");
    slider.disabled = mode !== "feed";
    resizePreview();
    modes.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.artMode === mode)));
  }

  shots.forEach((shot, index) => {
    shot.addEventListener("keydown", event => {
      if (hasModifier(event) || !["ArrowRight", "ArrowLeft"].includes(event.key)) return;
      event.preventDefault();
      const next = (index + (event.key === "ArrowRight" ? 1 : -1) + shots.length) % shots.length;
      selectArt(next);
      shots[next].focus({ preventScroll: true });
    });
    shot.addEventListener("click", (event) => {
      if (hasModifier(event)) return;
      event.preventDefault();
      selectArt(index);
      if (event.isTrusted && artBay.getBoundingClientRect().top < 0) {
        artBay.scrollIntoView({ block: "start" });
      }
    });
  });
  modes.forEach((button) => button.addEventListener("click", () => selectMode(button.dataset.artMode)));
  gallery.hidden = false;
  selectMode("feed");
  selectArt(0);
}

const steps = document.querySelector("[data-steps]");
const readout = document.querySelector("[data-process-readout]");
if (steps && readout) {
  const items = [...steps.querySelectorAll("li")];

  function selectStep(index) {
    items.forEach((item, i) => {
      item.classList.toggle("is-current", i === index);
      item.querySelector("button").setAttribute("aria-pressed", String(i === index));
    });
    readout.querySelector("[data-step-title]").textContent = items[index].querySelector("button").textContent;
    readout.querySelector("[data-step-copy]").textContent = items[index].querySelector("p").textContent;
    if (state.motion && state.step !== index) {
      readout.animate([{ opacity: .35, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], { duration: 240, easing: "ease-out" });
    }
    state.step = index;
    updateScene();
  }

  steps.classList.add("is-interactive");
  readout.hidden = false;
  items.forEach((item, index) => item.querySelector("button").addEventListener("click", () => selectStep(index)));
  selectStep(0);
}

const printButton = document.querySelector("[data-print-cv]");
if (printButton) {
  printButton.hidden = false;
  printButton.addEventListener("click", () => window.print());
}

const dialog = document.querySelector("[data-dialog]");
if (dialog && typeof dialog.showModal === "function") {
  const title = dialog.querySelector("h2");
  const image = new Image();
  const originalLink = dialog.querySelector("[data-dialog-original]");
  let opener;

  dialog.querySelector("[data-dialog-media]").append(image);
  document.querySelectorAll("[data-preview]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.defaultPrevented || hasModifier(event)) return;
      event.preventDefault();
      opener = link;
      title.textContent = link.dataset.preview;
      image.alt = link.dataset.preview;
      image.src = link.href;
      originalLink.href = link.href;
      dialog.showModal();
    });
  });
  dialog.addEventListener("close", () => {
    image.removeAttribute("src");
    opener?.focus({ preventScroll: true });
  });
}
