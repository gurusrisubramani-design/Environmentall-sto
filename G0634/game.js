(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const startOverlay = document.getElementById("startOverlay");
  const victoryOverlay = document.getElementById("victoryOverlay");
  const startBtn = document.getElementById("startBtn");
  const replayBtn = document.getElementById("replayBtn");
  const retryBtn = document.getElementById("retryBtn");
  const fragmentCounter = document.getElementById("fragmentCounter");

  const storyBox = document.getElementById("storyBox");
  const storyTag = document.getElementById("storyTag");
  const storyTitle = document.getElementById("storyTitle");
  const storyText = document.getElementById("storyText");
  const closeStoryBtn = document.getElementById("closeStoryBtn");

  const W = canvas.width;
  const H = canvas.height;

  const keys = new Set();
  let gameState = "title"; // "title" | "playing" | "reading" | "victory"
  let activeFragment = null;
  let firstInteractionDone = false;
  let lastTime = performance.now();
  let animClock = 0;

  const player = {
    x: W / 2,
    y: H / 2 + 50,
    radius: 14,
    speed: 195,
    facing: 0
  };

  // Interactable scenery with position, shape, state, and reset values
  const landmarks = [
    {
      id: "lantern",
      x: 190,
      y: 165,
      radius: 26,
      shape: "pillar",
      type: "lantern",
      state: "idle",
      discovered: false,
      resetValue: { x: 190, y: 165, state: "idle", discovered: false },
      title: "Rusted Lantern Post",
      tag: "Fragment I • The First Spark",
      text: "A brass lantern hangs crookedly from ironwork. Etched into its base: 'When the mist rises from the basin, keep the wick trimmed—light is the only map the vale remembers.'"
    },
    {
      id: "well",
      x: 750,
      y: 155,
      radius: 30,
      shape: "ring",
      type: "well",
      state: "idle",
      discovered: false,
      resetValue: { x: 750, y: 155, state: "idle", discovered: false },
      title: "Sunken Stone Well",
      tag: "Fragment II • Echoes Below",
      text: "Cool air drifts up from the mossy stones. A copper coin rests on the rim beside a note: 'We lowered the bells into the water so the storm could not ring them.'"
    },
    {
      id: "oak",
      x: 170,
      y: 395,
      radius: 34,
      shape: "canopy",
      type: "oak",
      state: "idle",
      discovered: false,
      resetValue: { x: 170, y: 395, state: "idle", discovered: false },
      title: "Hollow Elder Oak",
      tag: "Fragment III • Keeper's Ledger",
      text: "Inside the dry hollow sits a waxed-cloth journal. The final entry reads: 'Five embers scattered before the fog settled. Whoever finds them, relight the clearing.'"
    },
    {
      id: "sundial",
      x: 480,
      y: 140,
      radius: 26,
      shape: "disc",
      type: "sundial",
      state: "idle",
      discovered: false,
      resetValue: { x: 480, y: 140, state: "idle", discovered: false },
      title: "Broken Sundial",
      tag: "Fragment IV • Frozen Hour",
      text: "The bronze gnomon is snapped in half, yet its shadow still points toward the center of the glade. 'Time does not stop here; it merely waits for company.'"
    },
    {
      id: "shrine",
      x: 765,
      y: 390,
      radius: 28,
      shape: "obelisk",
      type: "shrine",
      state: "idle",
      discovered: false,
      resetValue: { x: 765, y: 390, state: "idle", discovered: false },
      title: "Mossy Waystone",
      tag: "Fragment V • The Return",
      text: "Warmth lingers in the carved runes. As your fingers trace the stone, the distant lanterns flicker in unison—the vale's memory is whole again."
    }
  ];

  // Ambient fireflies
  const fireflies = Array.from({ length: 24 }, (_, i) => ({
    x: (i * 97) % W,
    y: (i * 61) % H,
    phase: i * 0.7,
    speed: 0.6 + (i % 5) * 0.15
  }));

  function updateCounter() {
    const found = landmarks.filter((l) => l.discovered).length;
    fragmentCounter.textContent = `Fragments: ${found} / ${landmarks.length}`;
  }

  function startGame() {
    startOverlay.classList.add("hidden");
    victoryOverlay.classList.add("hidden");
    storyBox.classList.add("hidden");
    gameState = "playing";
  }

  function resetGame() {
    player.x = W / 2;
    player.y = H / 2 + 50;
    player.facing = 0;
    landmarks.forEach((l) => {
      l.x = l.resetValue.x;
      l.y = l.resetValue.y;
      l.state = l.resetValue.state;
      l.discovered = l.resetValue.discovered;
    });
    activeFragment = null;
    firstInteractionDone = false;
    updateCounter();
    startGame();
  }

  function inspectLandmark(landmark) {
    if (!landmark || landmark.discovered) return false;
    landmark.discovered = true;
    landmark.state = "completed";
    firstInteractionDone = true;
    activeFragment = landmark;
    storyTag.textContent = landmark.tag;
    storyTitle.textContent = landmark.title;
    storyText.textContent = landmark.text;
    storyBox.classList.remove("hidden");
    gameState = "reading";
    updateCounter();
    return true;
  }

  function closeFragment() {
    storyBox.classList.add("hidden");
    activeFragment = null;
    const allFound = landmarks.every((l) => l.discovered);
    if (allFound) {
      gameState = "victory";
      victoryOverlay.classList.remove("hidden");
    } else {
      gameState = "playing";
    }
  }

  function getNearestInteractable() {
    let best = null;
    let bestDist = Infinity;
    for (const l of landmarks) {
      const dx = l.x - player.x;
      const dy = l.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= l.radius + player.radius + 26 && dist < bestDist) {
        best = l;
        bestDist = dist;
      }
    }
    return best;
  }

  function handleInteract(targetLandmark = null) {
    if (gameState === "reading") {
      closeFragment();
      return;
    }
    if (gameState !== "playing") return;
    const target = targetLandmark || getNearestInteractable();
    if (target && !target.discovered) {
      inspectLandmark(target);
    }
  }

  // Input listeners
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
      e.preventDefault();
    }
    if (k === "e" || k === " ") {
      if (!e.repeat) handleInteract();
      return;
    }
    keys.add(k);
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.key.toLowerCase());
  });

  window.addEventListener("blur", () => {
    keys.clear();
  });

  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H
    };
  }

  canvas.addEventListener("click", (e) => {
    if (gameState === "reading") {
      handleInteract();
      return;
    }
    if (gameState !== "playing") return;
    const { x: cx, y: cy } = getCanvasCoords(e);
    for (const l of landmarks) {
      if (Math.hypot(cx - l.x, cy - l.y) <= l.radius + 14) {
        const distToPlayer = Math.hypot(player.x - l.x, player.y - l.y);
        if (distToPlayer <= l.radius + player.radius + 45) {
          handleInteract(l);
        }
        break;
      }
    }
  });

  startBtn.addEventListener("click", startGame);
  replayBtn.addEventListener("click", resetGame);
  retryBtn.addEventListener("click", resetGame);
  closeStoryBtn.addEventListener("click", closeFragment);

  function update(dt) {
    animClock += dt;

    for (const f of fireflies) {
      f.x += Math.cos(animClock * f.speed + f.phase) * 10 * dt;
      f.y += Math.sin(animClock * f.speed * 1.3 + f.phase) * 8 * dt;
    }

    if (gameState !== "playing") return;

    let vx = 0;
    let vy = 0;
    if (keys.has("w") || keys.has("arrowup")) vy -= 1;
    if (keys.has("s") || keys.has("arrowdown")) vy += 1;
    if (keys.has("a") || keys.has("arrowleft")) vx -= 1;
    if (keys.has("d") || keys.has("arrowright")) vx += 1;

    if (vx !== 0 || vy !== 0) {
      const len = Math.hypot(vx, vy);
      vx /= len;
      vy /= len;
      player.x += vx * player.speed * dt;
      player.y += vy * player.speed * dt;
      player.facing = Math.atan2(vy, vx);
    }

    // Keep player inside clearing bounds
    const pad = 28;
    player.x = Math.max(pad, Math.min(W - pad, player.x));
    player.y = Math.max(pad, Math.min(H - pad, player.y));

    // Sync interactive object states: completed > selected > idle
    const nearest = getNearestInteractable();
    for (const l of landmarks) {
      if (l.discovered) {
        l.state = "completed";
      } else if (nearest === l && gameState === "playing") {
        l.state = "selected";
      } else {
        l.state = "idle";
      }
    }
  }

  function drawBackground() {
    // Low-contrast muted background to separate from high-contrast usable objects
    const grad = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 540);
    grad.addColorStop(0, "#132228");
    grad.addColorStop(1, "#091115");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Distant muted tree silhouettes along the room perimeter
    ctx.fillStyle = "#0e1a1f";
    for (let x = 30; x < W; x += 90) {
      ctx.beginPath();
      ctx.arc(x, 22, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 40, H - 18, 34, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle stone path rings
    ctx.strokeStyle = "rgba(143, 166, 178, 0.07)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 150, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 265, 0, Math.PI * 2);
    ctx.stroke();

    // Dormant / inactive later hazards (low-hazard room)
    const dormantVents = [
      { x: 70, y: 70 },
      { x: W - 70, y: 70 },
      { x: 70, y: H - 70 },
      { x: W - 70, y: H - 70 }
    ];
    for (const v of dormantVents) {
      ctx.fillStyle = "#121d22";
      ctx.strokeStyle = "#1e2f36";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(v.x, v.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawLandmark(l, isNear) {
    ctx.save();
    ctx.translate(l.x, l.y);

    // High-contrast pedestal shadow for usable object separation
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.ellipse(0, 16, l.radius * 0.9, l.radius * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    // Distinct state visuals: idle, selected, completed
    if (l.state === "completed") {
      const glowRadius = l.radius + 18 + Math.sin(animClock * 3) * 3;
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, glowRadius);
      g.addColorStop(0, "rgba(243, 181, 98, 0.38)");
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(243, 181, 98, 0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, l.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (l.state === "selected") {
      const pulseR = l.radius + 10 + Math.sin(animClock * 5) * 2.5;
      ctx.strokeStyle = "#7ed6df";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Distinct silhouette per scenery type
    if (l.type === "lantern") {
      ctx.fillStyle = "#5c6b73";
      ctx.fillRect(-4, -22, 8, 42);
      ctx.fillStyle = l.discovered ? "#f3b562" : "#7fa1ad";
      ctx.beginPath();
      ctx.arc(0, -24, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (l.type === "well") {
      ctx.fillStyle = "#485b63";
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#11222b";
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
    } else if (l.type === "oak") {
      ctx.fillStyle = "#3f2e21";
      ctx.beginPath();
      ctx.arc(0, 6, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#264d3b";
      ctx.beginPath();
      ctx.arc(0, -10, 26, 0, Math.PI * 2);
      ctx.fill();
    } else if (l.type === "sundial") {
      ctx.fillStyle = "#6c7a82";
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f3b562";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(10, -12);
      ctx.stroke();
    } else if (l.type === "shrine") {
      ctx.fillStyle = "#536870";
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(18, 16);
      ctx.lineTo(-18, 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = l.discovered ? "#f3b562" : "#89b0ae";
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isNear && gameState === "playing") {
      ctx.fillStyle = "#e6eef2";
      ctx.font = "600 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("[E] Inspect", 0, -l.radius - 12);
    }

    // Short hint on the first interaction; removed after success
    if (!firstInteractionDone && l.id === "lantern" && gameState === "playing") {
      const pulse = 0.75 + 0.25 * Math.sin(animClock * 4);
      ctx.fillStyle = `rgba(243, 181, 98, ${pulse.toFixed(2)})`;
      ctx.font = "600 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Hint: Walk up & press E or Click", 0, l.radius + 26);
    }

    ctx.restore();
  }

  function drawPlayer() {
    ctx.save();
    ctx.translate(player.x, player.y);

    // Soft lantern aura around player
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 56);
    aura.addColorStop(0, "rgba(243, 181, 98, 0.22)");
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();

    // Cloak
    ctx.fillStyle = "#2b4c5e";
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.fill();

    // Hood / head
    ctx.fillStyle = "#f3b562";
    ctx.beginPath();
    ctx.arc(Math.cos(player.facing) * 4, Math.sin(player.facing) * 4, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawFireflies() {
    for (const f of fireflies) {
      const alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(animClock * 2.5 + f.phase));
      ctx.fillStyle = `rgba(243, 181, 98, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function render() {
    drawBackground();
    const nearest = getNearestInteractable();
    for (const l of landmarks) {
      drawLandmark(l, nearest === l);
    }
    drawPlayer();
    drawFireflies();
  }

  // Single requestAnimationFrame loop
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  updateCounter();
  requestAnimationFrame(loop);
})();
