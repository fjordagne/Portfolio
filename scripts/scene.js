(() => {
  const canvas = document.getElementById("portfolio-stage");
  const ctx = canvas?.getContext("2d", { alpha: true });
  if (!ctx) return;

  const tau = Math.PI * 2;
  const pointCount = 1250;
  const ambientPointStart = pointCount * .88;
  const artworks = Array.from(document.querySelectorAll("[data-shot] img"));

  const state = { chapter: "intro", progress: 0, reel: 0, signal: 0, artwork: 0, step: 0, motion: true, theme: "dark" };
  const geometry = new Map();
  const layers = new Map();
  const sceneWindows = new Map(Array.from(document.querySelectorAll("[data-scene-window]"), (el) => [el.dataset.sceneWindow, el]));
  const reel = sceneWindows.get("intro");
  const processChapter = sceneWindows.get("process").closest("[data-chapter]");
  const stepControls = [...processChapter.querySelectorAll("[data-steps] button")];
  const stackedSteps = matchMedia("(max-width: 46rem)");
  const reelFrames = reel.dataset.reelFrames.split(" ").map(Number);
  const reelMotion = { phase: 0, target: 0, speed: 0 };
  const reelGlow = reelFrames.map(() => 0);
  const pointer = { x: 0, y: 0, liveX: 0, liveY: 0, engaged: false, heldUntil: 0 };
  const lamp = { x: .73, y: .43, strength: 0 };
  let hitFrames = [];
  let hoveredFrame = -1;
  const stepIconPositions = [];
  let swipeOrigin;
  let dragOrigin;
  let swipeFinished = -Infinity;
  let width = 1;
  let height = 1;
  let pixelRatio = 1;
  let frame = 0;
  let lastPaint = 0;
  let sceneStarted = performance.now();
  let blend = 0;
  let selectionStarted = sceneStarted;
  let cameraFocus;
  let cameraTravel = 0;
  let particleInk;
  let particlePresence = 1;

  const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => 1 - (1 - t) ** 3;
  const smooth = (t) => t * t * (3 - 2 * t);
  const catchUp = (elapsed, duration) => 1 - Math.exp(-elapsed / duration);
  const noise = (n) => {
    const r = Math.sin(n * 91.795 + 46.31) * 43758.5453;
    return r - Math.floor(r);
  };
  const channelEnds = [[2.85, -1.38, .08], [2.85, 0, -.17], [2.85, 1.38, .05]];
  const stepIcons = [
    "M2 12Q12-1 22 12Q12 25 2 12Z M15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z", // Observe
    "M16 10a6 6 0 1 0-12 0 6 6 0 0 0 12 0Z M14.3 14.3 21 21", // Diagnose
    "M9 3h6 M10 3v6l-5.5 9a2 2 0 0 0 1.7 3h11.6a2 2 0 0 0 1.7-3L14 9V3 M7.5 14h9", // Test
    "M4 4v16h17 M9 16v-4 M14 16V8 M19 16V5", // Measure
    "M12 3v3 M12 14v7 M4 6h13l4 4-4 4H4Z" // Recommend
  ].map((data) => new Path2D(data));
  const palette = {
    dark: { blue: [140, 237, 240], gold: [225, 202, 136] },
    light: { blue: [8, 101, 121], gold: [115, 83, 25] }
  };

  function sceneInk(chapter, theme) {
    const tone = chapter === "process" ? "gold" : "blue";
    return palette[theme][tone];
  }

  function rgb(color) {
    return `rgb(${color.map(Math.round).join(", ")})`;
  }

  function alphaColor(color, alpha) {
    return `rgba(${color.map(Math.round).join(", ")}, ${alpha})`;
  }

  function signalPoint(branch, u) {
    const startX = -2.8;
    const end = channelEnds[branch];
    const turn = u * u * (3 - 2 * u);
    return [mix(startX, end[0], u), end[1] * turn, end[2] * u + Math.sin(Math.PI * u) * .58];
  }

  function positionFor(chapter, i) {
    if (i >= ambientPointStart) {
      return [(noise(i + 30) - .5) * 13, (noise(i + 50) - .5) * 7.2, (noise(i + 70) - .5) * 5];
    }

    const u = (i % 52) / 51;
    const angle = noise(i + 1) * tau;
    const radial = noise(i + 13);
    if (chapter === "intro") {
      const spin = Math.floor(i / 52) * .286 + u * 5.85;
      const opening = .48 + Math.sin(Math.PI * u) * .97;
      return [(u - .5) * 7.6, Math.cos(spin) * opening + Math.sin(u * 5.1) * .6, Math.sin(spin) * opening];
    }
    if (chapter === "case") {
      const tier = i % 2 ? 1 : -1;
      return [tier * 1.58 + Math.cos(angle) * (1.3 + radial * .55), Math.sin(angle) * (1 + radial * .47), tier * .35 + Math.cos(angle * 2) * .56];
    }
    if (chapter === "analysis") {
      const branch = i % 3;
      const [x, y, z] = signalPoint(branch, u);
      const spread = .07 + Math.sin(Math.PI * u) * .09 + (u > .78 ? .17 : 0);
      return [x, y + Math.cos(angle) * spread * radial, z + Math.sin(angle) * spread * radial];
    }
    if (chapter === "packaging") {
      const layer = (i % 6) - 2.5;
      const p = noise(i + 21) * 4;
      const sides = [[-1.78, -.96], [1.78, -.96], [1.78, .96], [-1.78, .96]];
      const at = sides[Math.floor(p)];
      const next = sides[(Math.floor(p) + 1) % 4];
      return [mix(at[0], next[0], p % 1) + layer * .43, mix(at[1], next[1], p % 1) - layer * .16, layer * .57];
    }

    return [(noise(i + 81) - .5) * 10, (noise(i + 91) - .5) * 5.8, (noise(i + 101) - .5) * 4.5];
  }

  function shape(chapter) {
    if (!geometry.has(chapter)) {
      const coords = new Float32Array(pointCount * 3);
      for (let i = 0; i < pointCount; i++) coords.set(positionFor(chapter, i), i * 3);
      geometry.set(chapter, coords);
    }
    return geometry.get(chapter);
  }

  let target = shape("intro");
  let origin = new Float32Array(target.length);
  for (let i = 0; i < pointCount; i++) {
    origin[i * 3] = (noise(i + 61) - .5) * 13;
    origin[i * 3 + 1] = (noise(i + 72) - .5) * 7.8;
    origin[i * 3 + 2] = (noise(i + 83) - .5) * 9.2;
  }

  function moveReel(elapsed) {
    const hoverSettle = state.motion ? catchUp(elapsed, 105) : 1;
    for (let i = 0; i < reelGlow.length; i++) {
      reelGlow[i] = mix(reelGlow[i], Number(i === hoveredFrame && state.chapter === "intro"), hoverSettle);
    }
    if (!state.motion) {
      reelMotion.phase = reelMotion.target;
      reelMotion.speed = 0;
      return;
    }
    const dt = elapsed / 1000;
    const spring = 9.6;
    const offset = reelMotion.phase - reelMotion.target;
    const impulse = reelMotion.speed + spring * offset;
    const release = Math.exp(-spring * dt);
    reelMotion.phase = reelMotion.target + (offset + impulse * dt) * release;
    reelMotion.speed = (reelMotion.speed - spring * impulse * dt) * release;
  }

  function followsLight(elapsed) {
    const moving = state.motion && (pointer.engaged || lastPaint < pointer.heldUntil);
    const neutralX = width < 770 ? .6 : .735;
    const neutralY = width < 770 ? .58 : .39;
    const settle = state.motion ? catchUp(elapsed, 142) : 1;
    lamp.x = mix(lamp.x, moving ? (pointer.x + 1) / 2 : neutralX, settle);
    lamp.y = mix(lamp.y, moving ? (pointer.y + 1) / 2 : neutralY, settle);
    lamp.strength = mix(lamp.strength, moving ? 1 : 0, state.motion ? catchUp(elapsed, 220) : 1);
    return {
      x: lamp.x * width,
      y: lamp.y * height,
      radius: clamp(Math.min(width, height) * .22, 70, 190),
      strength: lamp.strength
    };
  }

  function illuminationAt(x, y, light) {
    const dx = (x - light.x) / light.radius;
    const dy = (y - light.y) / light.radius;
    return Math.max(0, 1 - dx * dx - dy * dy) ** 2;
  }

  function lightWash(light, color, paleMode) {
    const strength = (.48 + particlePresence * .52) * (paleMode ? .65 : 1);
    ctx.globalAlpha = 1;
    if (!paleMode && light.strength > .035) {
      const bounceX = mix(light.x, width * .61, .46);
      const bounceY = mix(light.y, height * .75, .38);
      const bounceRadius = light.radius * 1.25;
      const bounce = ctx.createRadialGradient(bounceX, bounceY, 0, bounceX, bounceY, bounceRadius);
      bounce.addColorStop(0, alphaColor([98, 112, 213], strength * light.strength * .075));
      bounce.addColorStop(1, "#0000");
      ctx.fillStyle = bounce;
      ctx.fillRect(bounceX - bounceRadius, bounceY - bounceRadius, bounceRadius * 2, bounceRadius * 2);
    }
    const radius = light.radius * 1.2;
    const wash = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, radius);
    wash.addColorStop(0, alphaColor(color, strength * (.065 + light.strength * .12)));
    wash.addColorStop(.4, alphaColor(color, strength * (.03 + light.strength * .048)));
    wash.addColorStop(1, alphaColor(color, 0));
    ctx.fillStyle = wash;
    ctx.fillRect(light.x - radius, light.y - radius, radius * 2, radius * 2);
  }

  // Camera-space projection used by the points, lines, and textured planes.
  function makeCamera(time, elapsed) {
    const compact = stackedSteps.matches;
    const composition = {
      intro: [.735, .455], case: [.72, .43], analysis: [.49, .47],
      packaging: [.69, .47], process: [.51, .67], contact: [.765, .48]
    }[state.chapter];
    const bounds = sceneWindows.get(state.chapter)?.getBoundingClientRect();
    const anchored = bounds?.width > 0 && bounds.height > 0;
    const desiredX = anchored ? (bounds.left + bounds.width / 2) / width : compact ? .52 : composition[0];
    const desiredY = anchored ? (bounds.top + bounds.height * .5) / height : compact ? (state.chapter === "intro" ? .635 : .57) : composition[1];
    let desiredFocal = Math.min(height * .96, width * (compact ? .73 : .72));
    if (anchored) {
      const ratio = state.chapter === "intro" ? (compact ? .98 : 1.05) : state.chapter === "analysis" ? 1.07 : .84;
      const heightLimit = state.chapter === "intro" ? 1.92 : 5.3;
      desiredFocal = Math.min(bounds.width * ratio, bounds.height * heightLimit);
    }
    const desiredEntry = state.chapter === "intro" && state.motion ? (1 - blend) * .47 : 0;
    const settle = state.motion && !anchored ? catchUp(elapsed, 245) : 1;
    cameraFocus ||= { x: desiredX, y: desiredY, focal: desiredFocal, entry: desiredEntry };
    cameraFocus.x = mix(cameraFocus.x, desiredX, settle);
    cameraFocus.y = mix(cameraFocus.y, desiredY, settle);
    cameraFocus.focal = mix(cameraFocus.focal, desiredFocal, settle);
    cameraFocus.entry = mix(cameraFocus.entry, desiredEntry, settle);
    const focusX = cameraFocus.x * width;
    const focusY = cameraFocus.y * height;
    const { focal, entry: entering } = cameraFocus;
    const yaw = .13 + pointer.liveX * (compact ? .08 : .14) + Math.sin(time * .41) * (state.motion ? .08 : 0) + entering;
    const pitch = -.12 + pointer.liveY * (compact ? .10 : .17) + Math.sin(time * .32) * (state.motion ? .05 : 0);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);

    return (x, y, z) => {
      const turnX = x * cy - z * sy;
      const turnZ = x * sy + z * cy;
      const turnY = y * cp - turnZ * sp;
      const depth = Math.max(1.2, 6.8 + y * sp + turnZ * cp + entering * 1.9);
      const scale = focal / depth;
      return [focusX + turnX * scale, focusY + turnY * scale, scale];
    };
  }

  function path(points, color, opacity, stroke = 1) {
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const [x, y] = points[i];
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = color;
    ctx.lineWidth = stroke;
    ctx.stroke();
  }

  function grid(project, ink, alpha) {
    const near = project(0, 2.17, -1.5);
    const far = project(0, 2.17, 7);
    // Fade the grid before its lines stack into a band at shallow viewing angles.
    const spacing = Math.abs(near[1] - far[1]);
    const visibility = alpha * smooth(clamp(spacing / clamp(width * .038, 15, 40)));
    if (visibility < .004) return;
    for (let i = -7; i <= 7; i++) path([project(i, 2.17, -1.5), project(i, 2.17, 7)], ink, visibility);
    for (let j = -1; j <= 7; j++) path([project(-7, 2.17, j), project(7, 2.17, j)], ink, visibility);
  }

  // Tie the diagram to its controls, even during a fast scroll or a camera transition.
  const stepGlow = stepControls.map((_, index) => Number(index === 0));
  function drawProcess(time, elapsed) {
    const compact = stackedSteps.matches;
    const field = sceneWindows.get("process").getBoundingClientRect();
    const bounds = stepControls.map(control => control.getBoundingClientRect());
    stepIconPositions.length = 0;
    if (bounds[0].top - field.height > height || bounds.at(-1).bottom < 0) return;
    const gold = sceneInk("process", state.theme);
    const radius = compact ? 19 : Math.min(field.height * .29, bounds[0].width * .3, 52);
    const positions = bounds.map((box, i) => {
      const x = box.left + (compact ? 25 : box.width / 2);
      const y = compact ? box.top + box.height / 2 :
        field.top + field.height * (.48 + .105 * Math.sin(i * 1.45));
      stepGlow[i] = mix(stepGlow[i], Number(i === state.step), state.motion ? catchUp(elapsed, 130) : 1);
      return [x, y, compact ? 48 : 65];
    });

    // Break the connecting line around each orbit to keep the symbols legible.
    positions.forEach(([x, y], i) => {
      const emphasis = stepGlow[i];
      if (i) {
        const [px, py] = positions[i - 1];
        const gap = radius * 1.13 / Math.hypot(x - px, y - py);
        path([[mix(px, x, gap), mix(py, y, gap)], [mix(x, px, gap), mix(y, py, gap)]],
          rgb(gold), i <= state.step ? .9 : .31, i <= state.step ? 1.6 : 1);
      }
      ctx.strokeStyle = ctx.fillStyle = rgb(gold);
      ctx.lineWidth = 1;
      ctx.globalAlpha = .15 + .42 * emphasis;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, tau);
      ctx.stroke();
      const count = compact ? 65 : 180;
      for (let n = 0; n < count; n++) {
        const angle = n * 2.4 + time * (.17 + (n % 5) * .015) + i;
        const r = radius * (1 + .13 * Math.sin(n * 53 + time + i) + .04 * Math.cos(3 * angle));
        const size = (n % 17 ? 1.15 : 2.1) * (compact ? .78 : 1) * (1 + emphasis * .32);
        ctx.globalAlpha = (.27 + emphasis * .68) * (.7 + .3 * Math.sin(n + time));
        ctx.fillRect(x + Math.cos(angle) * r - size / 2, y + Math.sin(angle) * r - size / 2, size, size);
      }
    });
    drawStepIcons(positions, { theme: state.theme, stepGlow, opacity: 1 });
  }

  function wire(project, ink, time, layer) {
    const strength = layer.opacity * (layer.chapter === "intro"
      ? smooth(clamp(reel.getBoundingClientRect().bottom / reel.clientHeight)) : 1);
    if (layer.chapter === "intro") {
      for (let j = 0; j < 12; j++) {
        const strand = Array.from({ length: 37 }, (_, k) => {
          const u = k / 36;
          const spin = j * .50 + u * 5.85;
          const radius = .48 + Math.sin(Math.PI * u) * .97;
          return project((u - .5) * 7.6, Math.cos(spin) * radius + Math.sin(u * 5.1) * .6, Math.sin(spin) * radius);
        });
        path(strand, ink, strength * (j % 3 ? .17 : .28));
      }
    } else if (layer.chapter === "analysis") {
      const travel = state.motion ? ease(clamp((time - layer.selectedAt / 1000) / .95)) : 1;
      for (let j = 0; j < 3; j++) {
        const active = j === layer.signal;
        const trace = Array.from({ length: 26 }, (_, i) => project(...signalPoint(j, i / 25)));
        path(trace, ink, strength * (active ? .74 : .20), active ? 1.65 : 1);
        const [x, y] = project(...signalPoint(j, active ? travel : 1));
        ctx.globalAlpha = strength * (active ? .92 : .45);
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(x, y, active ? 5 : 2.8, 0, tau);
        ctx.fill();
      }
    }
  }

  function drawStepIcons(positions, layer) {
    const paleMode = layer.theme === "light";
    const gold = sceneInk("process", layer.theme);
    const brightGold = paleMode ? gold : [255, 230, 164];
    const compact = stackedSteps.matches;
    const idleOpacity = paleMode ? (compact ? .78 : .58) : (compact ? .63 : .43);
    positions.forEach(([x, y, scale], i) => {
      stepIconPositions[i] = [x, y];
      const emphasis = layer.stepGlow[i];
      const size = clamp(scale * .42, compact ? 22 : 15, 28) * (1 + emphasis * .12) / 24;
      const icon = stepIcons[i];

      ctx.save();
      ctx.translate(x - size * 12, y - size * 12);
      ctx.scale(size, size);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.globalAlpha = layer.opacity * mix(.65, .85, emphasis);
      ctx.strokeStyle = paleMode ? "#eceeeb" : "#080e15";
      ctx.lineWidth = 4.1;
      ctx.stroke(icon);
      ctx.globalAlpha = layer.opacity * mix(idleOpacity, 1, emphasis);
      ctx.strokeStyle = rgb(gold.map((channel, j) => mix(channel, brightGold[j], emphasis)));
      if (!paleMode && emphasis > .04) {
        ctx.shadowColor = alphaColor(palette.dark.gold, emphasis * .75);
        ctx.shadowBlur = 10 * pixelRatio;
      }
      ctx.lineWidth = mix(1.65, 1.95, emphasis);
      ctx.stroke(icon);
      ctx.restore();
    });
  }

  // Project each cover as one surface. Using the inverse scales as homogeneous
  // weights keeps all four corners aligned without seams between triangles.
  const covers = reelFrames.map(index => {
    const surface = document.createElement("div");
    surface.className = "reel-surface";
    surface.hidden = true;
    const img = new Image();
    img.alt = "";
    img.src = artworks[index].src;
    surface.append(img);
    canvas.after(surface);
    return surface;
  });

  function plane(project, data, ink, reveal, light, i) {
    const [index, x, y, z, w, tilt, flip, opacity] = data;
    const surface = covers[i];
    const ratio = Number(artworks[index].getAttribute("width")) / Number(artworks[index].getAttribute("height"));
    const c = Math.cos(tilt), s = Math.sin(tilt), roll = flip * .105;
    const getPoint = (u, v) => {
      const xx = (u - .5) * w;
      const yy = (v - .5) * w / ratio;
      return project(x + xx * c + yy * roll, y + yy - xx * roll, z + xx * s + (1 - reveal) * 3);
    };
    const a = getPoint(0, 0), b = getPoint(1, 0), d = getPoint(0, 1);
    const axis = (p, size) => {
      const k = a[2] / p[2];
      return [(p[0] * k - a[0]) / size, (p[1] * k - a[1]) / size, 0, (k - 1) / size];
    };
    const matrix = [...axis(b, 640), ...axis(d, 360), 0, 0, 1, 0, a[0], a[1], 0, 1];
    const center = getPoint(.5, .5);
    const shine = illuminationAt(center[0], center[1], light) * light.strength;
    surface.style.transform = "matrix3d(" + matrix.join(",") + ")";
    surface.style.opacity = reveal * opacity;
    surface.style.color = ink;
    surface.style.setProperty("--sheen", .05 + reelGlow[i] * .12 + shine * .14);
    surface.style.setProperty("--shine-x", (50 + 55 * pointer.liveX) + "%");
    return [a, b, getPoint(1, 1), d];
  }

  function blendLayers(elapsed) {
    if (!layers.has(state.chapter)) layers.set(state.chapter, { opacity: 0 });
    const active = layers.get(state.chapter);
    Object.assign(active, state, { travel: cameraTravel, phase: reelMotion.phase, selectedAt: selectionStarted });
    const settle = state.motion ? catchUp(elapsed, 325) : 1;

    for (const [chapter, layer] of layers) {
      const targetOpacity = chapter === state.chapter ? 1 : 0;
      layer.opacity = mix(layer.opacity, targetOpacity, settle);
      if (!targetOpacity && layer.opacity < .008) layers.delete(chapter);
    }
  }

  function drawPlanes(project, layer, light) {
    const ink = rgb(sceneInk(layer.chapter, layer.theme));
    const visible = layer.chapter === "intro" && reel.getBoundingClientRect().bottom > 45;
    for (const cover of covers) {
      if (cover.hidden !== !visible) cover.hidden = !visible;
    }
    if (visible) {
      const travel = layer.travel * .5;
      const bounds = reel.getBoundingClientRect();
      const strength = smooth(clamp((bounds.bottom - 45) / Math.max(1, bounds.height * .8)));

      const compact = stackedSteps.matches;
      const panels = reelFrames.map((artwork, i) => {
        const angle = (i - layer.phase) * tau / reelFrames.length;
        const facing = Math.cos(angle);
        const front = (facing + 1) / 2;
        const swing = Math.sin(angle);
        const center = .04 + swing * (compact ? 2.48 : 2.53);
        return {
          i,
          pose: [
            artwork, center + travel * center * .38, -.48 + front * .48 + swing * .34 - travel * front * .52,
            1.69 - front * 2.08 - swing * .37 - travel * (1 + front * 1.2),
            artwork >= 5 ? mix(1.34, 1.72, front) : mix(2.45, 3.95, front),
            -.30 - swing * .22 - travel * front * .2, facing * .54 + swing * .46,
            clamp(.68 + front * .30 + reelGlow[i] * .17) * (1 - travel * front * .46)
          ]
        };
      }).sort((a, b) => b.pose[3] - a.pose[3]);
      panels.forEach(({ i, pose }, depth) => {
        covers[i].style.zIndex = depth + 1;
        const polygon = plane(project, pose, ink, layer.opacity * strength, light, i);
        if (state.chapter === "intro" && layer.opacity > .24) hitFrames.push({ index: i, polygon });
      });
    }
  }

  function draw(timestamp) {
    frame = 0;
    if (document.hidden) return;
    const interval = 1000 / (width < 720 ? 30 : 60) - 1;
    if (state.motion && timestamp - lastPaint < interval) {
      requestPaint();
      return;
    }
    const elapsed = lastPaint ? Math.min(timestamp - lastPaint, 80) : interval;
    lastPaint = timestamp;
    if (!document.documentElement.classList.contains("scene-ready")) document.documentElement.classList.add("scene-ready");
    blend = state.motion ? smooth(clamp((timestamp - sceneStarted) / 1480)) : 1;
    cameraTravel = mix(cameraTravel, state.motion && state.chapter === "intro" ? ease(clamp(state.progress * 1.52)) : 0, state.motion ? catchUp(elapsed, 175) : 1);
    const pointerSettle = state.motion ? catchUp(elapsed, 145) : 1;
    const parallax = state.motion && pointer.engaged;
    pointer.liveX = mix(pointer.liveX, parallax ? pointer.x : 0, pointerSettle);
    pointer.liveY = mix(pointer.liveY, parallax ? pointer.y : 0, pointerSettle);
    const time = state.motion ? timestamp / 1000 : 0;
    const project = makeCamera(time, elapsed);
    moveReel(elapsed);
    blendLayers(elapsed);
    const light = followsLight(elapsed);
    const paleMode = state.theme === "light";
    const colorTarget = sceneInk(state.chapter, state.theme);
    const settle = state.motion ? catchUp(elapsed, 320) : 1;
    particleInk = particleInk ? particleInk.map((channel, i) => mix(channel, colorTarget[i], settle)) : colorTarget;
    particlePresence = mix(particlePresence, state.chapter === "contact" ? .44 : state.chapter === "process" ? .2 : 1, settle);
    const ink = rgb(particleInk);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = .48 + particlePresence * .52;
    const glow = ctx.createRadialGradient(width * .75, height * .47, 0, width * .75, height * .47, width * .58);
    glow.addColorStop(0, paleMode ? "#375e6719" : "#183e5140");
    glow.addColorStop(1, "#0000");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    lightWash(light, particleInk, paleMode);
    grid(project, ink, (paleMode ? .09 : .12) * (.25 + .75 * particlePresence));
    wire(project, ink, time, layers.get(state.chapter));

    ctx.fillStyle = ink;
    const count = width < 600 ? 820 : pointCount;
    for (let n = 0; n < count; n++) {
      const i = Math.floor(n * pointCount / count), p = i * 3;
      const [x, y, scale] = project(
        mix(origin[p], target[p], blend),
        mix(origin[p + 1], target[p + 1], blend) + Math.sin(time * .68 + i * .31) * (state.motion ? .042 : 0),
        mix(origin[p + 2], target[p + 2], blend)
      );
      const emphasis = Number(state.chapter === "analysis" && i % 3 === state.signal);
      const star = i % 31 === 0;
      const lighting = illuminationAt(x, y, light) * (.4 + .6 * light.strength);
      const dot = clamp(scale / 94, .65, 1.65) * (star ? 2.1 : mix(1.06, 1.62, emphasis)) * (1 + .48 * lighting);
      ctx.globalAlpha = clamp((mix(.33, .68, emphasis) + (star ? .37 : 0) + .34 * lighting) * particlePresence);
      ctx.fillRect(x - dot / 2, y - dot / 2, dot, dot);
    }

    drawProcess(time, elapsed);
    hitFrames = [];
    drawPlanes(project, layers.get(state.chapter), light);

    ctx.globalAlpha = 1;
    if (state.motion) requestPaint();
  }

  function requestPaint() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function resize() {
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, width < 700 ? 1.35 : 1.65);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    requestPaint();
  }

  window.addEventListener("portfolio:scene", ({ detail }) => {
    if (state.chapter !== detail.chapter) {
      const nextOrigin = new Float32Array(target.length);
      for (let i = 0; i < target.length; i++) nextOrigin[i] = mix(origin[i], target[i], blend);
      origin = nextOrigin;
      target = shape(detail.chapter);
      sceneStarted = performance.now();
      blend = 0;
    }
    if (state.signal !== detail.signal || detail.chapter !== state.chapter) selectionStarted = performance.now();
    if (state.reel !== detail.reel) {
      const count = reelFrames.length;
      const forward = (detail.reel - state.reel + count) % count;
      reelMotion.target += forward > count / 2 ? forward - count : forward;
    }
    Object.assign(state, detail);
    requestPaint();
  });

  function containsPoint(polygon, x, y) {
    let inside = false;
    for (let i = 0, previous = polygon.length - 1; i < polygon.length; previous = i++) {
      const [ax, ay] = polygon[previous];
      const [bx, by] = polygon[i];
      if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
    }
    return inside;
  }

  function pickFrame(x, y) {
    if (state.chapter !== "intro") return;
    return hitFrames.findLast(({ polygon }) => containsPoint(polygon, x, y));
  }

  function pickStep(event) {
    if (!processChapter.contains(event.target) || event.target.closest("a, button")) return;
    const field = sceneWindows.get("process").getBoundingClientRect();
    let closest = clamp(field.height * .34, 26, 58) ** 2;
    let selected;
    stepIconPositions.forEach(([x, y], i) => {
      const distance = (event.clientX - x) ** 2 + (event.clientY - y) ** 2;
      if (distance >= closest) return;
      closest = distance;
      selected = i;
    });
    return selected;
  }

  function positionPointer(x, y) {
    pointer.engaged = true;
    pointer.x = clamp(x / width) * 2 - 1;
    pointer.y = clamp(y / height) * 2 - 1;
  }

  function releasePointer() {
    pointer.engaged = false;
    setHoveredFrame(-1);
    reel.classList.remove("is-over-frame");
    processChapter.classList.remove("is-over-step-icon");
  }

  function setHoveredFrame(index) {
    if (hoveredFrame === index) return;
    hoveredFrame = index;
    requestPaint();
  }

  processChapter.addEventListener("click", (event) => {
    stepControls[pickStep(event)]?.click();
  });

  reel.addEventListener("pointerdown", event => {
    if (event.pointerType === "touch" || event.button !== 0) return;
    dragOrigin = event.clientX;
    reel.setPointerCapture(event.pointerId);
  });
  reel.addEventListener("pointercancel", () => { dragOrigin = undefined; });
  reel.addEventListener("pointerup", event => {
    if (dragOrigin === undefined) return;
    const distance = event.clientX - dragOrigin;
    dragOrigin = undefined;
    if (Math.abs(distance) < 34) return;
    swipeFinished = performance.now();
    window.dispatchEvent(new CustomEvent("portfolio:reel-step", { detail: distance < 0 ? 1 : -1 }));
  });
  reel.addEventListener("click", (event) => {
    if (performance.now() - swipeFinished < 280) return;
    const picked = pickFrame(event.clientX, event.clientY);
    if (!picked) return;
    if (picked.index === state.reel) window.dispatchEvent(new CustomEvent("portfolio:reel-step", { detail: 1 }));
    else window.dispatchEvent(new CustomEvent("portfolio:reel-pick", { detail: picked.index }));
  });

  reel.addEventListener("touchstart", (event) => {
    const touch = event.touches[0];
    swipeOrigin = event.touches.length === 1 && state.chapter === "intro"
      ? { x: touch.clientX, y: touch.clientY }
      : undefined;
  }, { passive: true });
  reel.addEventListener("touchend", (event) => {
    if (!swipeOrigin) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - swipeOrigin.x;
    const dy = touch.clientY - swipeOrigin.y;
    swipeOrigin = undefined;
    if (Math.abs(dx) < 45 || Math.abs(dx) < 1.3 * Math.abs(dy)) return;
    swipeFinished = performance.now();
    window.dispatchEvent(new CustomEvent("portfolio:reel-step", { detail: dx < 0 ? 1 : -1 }));
  }, { passive: true });
  reel.addEventListener("touchcancel", () => { swipeOrigin = undefined; }, { passive: true });

  window.addEventListener("pointermove", (event) => {
    positionPointer(event.clientX, event.clientY);
    if (event.pointerType === "touch") return;
    const picked = reel.contains(event.target) && pickFrame(event.clientX, event.clientY);
    setHoveredFrame(picked?.index ?? -1);
    reel.classList.toggle("is-over-frame", Boolean(picked));
    processChapter.classList.toggle("is-over-step-icon", pickStep(event) !== undefined);
  }, { passive: true });
  window.addEventListener("pointerdown", ({ pointerType, clientX, clientY }) => {
    if (pointerType === "touch") positionPointer(clientX, clientY);
  }, { passive: true });
  window.addEventListener("pointerup", ({ pointerType, clientX, clientY }) => {
    if (pointerType !== "touch") return;
    positionPointer(clientX, clientY);
    pointer.heldUntil = performance.now() + 260;
    releasePointer();
  }, { passive: true });
  window.addEventListener("pointercancel", releasePointer);
  document.documentElement.addEventListener("pointerleave", releasePointer);
  window.addEventListener("resize", resize, { passive: true });
  new ResizeObserver(requestPaint).observe(document.querySelector("main"));
  document.fonts.ready.then(requestPaint);
  window.addEventListener("scroll", () => {
    if (!state.motion) requestPaint();
  }, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else requestPaint();
  });

  reel.hidden = false;
  resize();
})();
