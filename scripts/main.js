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
    themeButton.setAttribute("aria-label", state.theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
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
    motionButton.querySelector("[data-motion-mark]").textContent = state.motion ? "Ⅱ" : "▷";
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
  let scheduled = false;
  function findChapter() {
    scheduled = false;
    const focusLine = innerHeight * .43;
    let active = chapters[0];
    chapters.forEach((section) => {
      if (section.getBoundingClientRect().top <= focusLine) active = section;
    });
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
    const notes = item.querySelector(".feature-notes");
    if (item.hidden) notes.removeAttribute("id");
    else notes.id = "recent-cases";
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
      next.querySelector(".screen").scrollIntoView({ block: "start" });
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
  const reelTitle = reel.querySelector("[data-reel-title]");

  function selectFrame(index) {
    const selected = (index + frames.length) % frames.length;
    if (state.reel === selected) return;
    state.reel = selected;
    reelTitle.textContent = `${shots[frames[selected]].dataset.name}, ${selected + 1} of ${frames.length}`;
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
  const template = gallery.querySelector("[data-art-template]");
  const title = gallery.querySelector("[data-art-title]");
  const note = gallery.querySelector("[data-art-note]");
  const original = gallery.querySelector("[data-art-original]");
  const shots = [...document.querySelectorAll("[data-shot]")];
  const modes = [...gallery.querySelectorAll("[data-art-mode]")];
  const wrap = index => (index + shots.length) % shots.length;

  // Move the actual previews between the foreground and the wings.
  const covers = shots.map((shot, index) => {
    const source = shot.querySelector("img");
    const cover = template.content.firstElementChild.cloneNode(true);
    const image = cover.querySelector("img");
    image.src = source.src;
    image.width = Number(source.getAttribute("width"));
    image.height = Number(source.getAttribute("height"));
    cover.classList.toggle("is-portrait", image.height > image.width);
    cover.style.setProperty("--artwork", 'url("' + source.src + '")');
    for (const region of cover.querySelectorAll("[data-art-region]")) {
      const coords = region.dataset.artRegion === "title" ? shot.dataset.type : shot.dataset.focal;
      coords.split(" ").forEach((value, i) => {
        region.style.setProperty(["--x", "--y", "--w", "--h"][i], value + "%");
      });
    }
    cover.addEventListener("click", event => {
      if (event.detail && dragged) return;
      if (index === state.artwork) original.click();
      else selectArt(index);
    });
    artBay.append(cover);
    return cover;
  });

  function selectArt(index) {
    const shot = shots[index];
    const selected = covers[index];
    const focusInBay = artBay.contains(document.activeElement);
    covers.forEach((cover, i) => {
      const offset = wrap(i - index);
      const slot = offset === 0 ? "center" : offset === 1 ? "right" : offset === shots.length - 1 ? "left" : "back";
      cover.dataset.slot = slot;
      cover.tabIndex = offset === 0 ? 0 : -1;
      cover.inert = slot === "back" || (offset !== 0 && artBay.classList.contains("is-composition"));
      cover.setAttribute("aria-label", (offset === 0 ? "Enlarge " : "Show ") + shots[i].dataset.name);
      if (offset === 0) shots[i].setAttribute("aria-current", "true");
      else shots[i].removeAttribute("aria-current");
    });
    if (focusInBay) selected.focus({ preventScroll: true });
    artBay.classList.toggle("has-portrait", selected.classList.contains("is-portrait"));
    title.textContent = shot.dataset.name;
    note.textContent = shot.dataset.note;
    original.href = shot.href;
    original.dataset.preview = shot.dataset.name;
    state.artwork = index;
    updateScene();
  }

  function selectMode(mode) {
    artBay.classList.toggle("is-composition", mode === "composition");
    modes.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.artMode === mode)));
    selectArt(state.artwork);
  }

  function navigate(event) {
    if (hasModifier(event) || !["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const index = event.key === "Home" ? 0 : event.key === "End" ? shots.length - 1 :
      wrap(state.artwork + (event.key === "ArrowRight" ? 1 : -1));
    selectArt(index);
    if (!artBay.contains(event.target)) shots[index].focus({ preventScroll: true });
  }

  let drag;
  let dragged = false;
  artBay.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { x: event.clientX, y: event.clientY, id: event.pointerId };
    dragged = false;
    event.target.setPointerCapture(event.pointerId);
  });
  artBay.addEventListener("pointermove", event => {
    if (drag && drag.id === event.pointerId) {
      const dx = event.clientX - drag.x;
      if (Math.abs(dx) > 9) dragged = true;
      if (dragged && state.motion) artBay.style.setProperty("--drag", Math.max(-60, Math.min(dx * .45, 60)) + "px");
    } else if (state.motion && event.pointerType === "mouse") {
      const box = artBay.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      artBay.style.setProperty("--yaw", (x - .5) * 9 + "deg");
      artBay.style.setProperty("--pitch", (.5 - y) * 7 + "deg");
      artBay.style.setProperty("--spot", x * 100 + "% " + y * 100 + "%");
    }
  });
  function finishDrag(event) {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag = undefined;
    artBay.style.removeProperty("--drag");
    if (event.type === "pointerup" && Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      dragged = true;
      selectArt(wrap(state.artwork + (dx < 0 ? 1 : -1)));
    }
  }
  artBay.addEventListener("pointerup", finishDrag);
  artBay.addEventListener("pointercancel", finishDrag);
  artBay.addEventListener("lostpointercapture", finishDrag);
  artBay.addEventListener("pointerleave", () => {
    for (const key of ["--yaw", "--pitch", "--spot"]) artBay.style.removeProperty(key);
  });
  artBay.addEventListener("keydown", navigate);
  shots.forEach((shot, index) => {
    shot.addEventListener("keydown", navigate);
    shot.addEventListener("click", event => {
      if (hasModifier(event)) return;
      event.preventDefault();
      selectArt(index);
      if (artBay.getBoundingClientRect().top < 0) artBay.scrollIntoView({ block: "start" });
    });
  });
  modes.forEach(button => {
    const activate = () => {
      if (button.getAttribute("aria-pressed") !== "true") selectMode(button.dataset.artMode);
    };
    // Touch browsers may suppress the click immediately after a swipe.
    button.addEventListener("pointerup", event => {
      if (event.pointerType === "touch" && event.isPrimary &&
          button.contains(document.elementFromPoint(event.clientX, event.clientY))) activate();
    });
    button.addEventListener("click", activate);
  });
  gallery.hidden = false;
  selectMode("feed");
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
    state.step = index;
    updateScene();
  }

  steps.classList.add("is-interactive");
  readout.hidden = false;
  const controls = items.map(item => item.querySelector("button"));
  controls.forEach((control, index) => {
    control.addEventListener("click", () => selectStep(index));
    control.addEventListener("keydown", event => {
      if (hasModifier(event)) return;
      let next;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % controls.length;
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index + controls.length - 1) % controls.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = controls.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      controls[next].focus();
      selectStep(next);
    });
  });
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
