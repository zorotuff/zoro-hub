let THREE = null;
try {
  THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
} catch (error) {
  console.warn("Three.js unavailable; using the CSS scene fallback.", error);
}

(() => {
  "use strict";

  const canvas = document.getElementById("nexusCanvas");
  const hero = document.getElementById("heroScreen");
  const menu = document.getElementById("menuScreen");
  const gamesView = document.getElementById("gamesView");
  const portalView = document.getElementById("portalView");
  const transition = document.getElementById("transitionScreen");
  const portalCards = Array.from(document.querySelectorAll(".portal-card"));
  const dots = Array.from(document.querySelectorAll("[data-select-portal]"));
  const portals = Array.isArray(window.ZORO_PORTALS) ? window.ZORO_PORTALS : [];
  const games = Array.isArray(window.ZORO_GAMES) ? window.ZORO_GAMES : [];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let mode = "hero";
  let selectedPortal = 0;
  let selectedGame = 0;
  let wheelLocked = false;
  let touchStart = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let logo = null;
  let tunnel = [];
  let animationId = 0;
  let lastFrame = 0;
  let cameraFlight = null;

  function setVisible(element, visible) {
    if (!element) return;
    if (visible) {
      element.hidden = false;
      requestAnimationFrame(() => element.classList.add("visible"));
    } else {
      element.classList.remove("visible");
      window.setTimeout(() => { element.hidden = true; }, reducedMotion ? 0 : 420);
    }
  }

  function lockWheel() {
    wheelLocked = true;
    window.setTimeout(() => { wheelLocked = false; }, 440);
  }

  function updateDeck() {
    const total = portalCards.length;
    portalCards.forEach((card, index) => {
      let offset = index - selectedPortal;
      if (offset > Math.floor(total / 2)) offset -= total;
      if (offset < -Math.floor(total / 2)) offset += total;
      card.dataset.position = String(offset);
      card.setAttribute("aria-hidden", String(Math.abs(offset) > 1));
    });
    dots.forEach((dot, index) => dot.classList.toggle("active", index === selectedPortal));
    const count = document.getElementById("portalCount");
    if (count) count.textContent = String(selectedPortal + 1).padStart(2, "0") + " / " + String(total).padStart(2, "0");
  }

  function focusPortal(index) {
    if (!portalCards.length || mode !== "menu") return;
    selectedPortal = (index + portalCards.length) % portalCards.length;
    updateDeck();
  }

  function showGames() {
    mode = "games";
    setGame(0);
    setVisible(gamesView, true);
  }

  function showPortal(index) {
    const portal = portals[index];
    if (!portal) return;
    mode = "portal";
    document.getElementById("portalTitle").textContent = portal.name.toUpperCase();
    const frame = document.getElementById("portalFrame");
    frame.src = portal.url;
    setVisible(portalView, true);
  }

  function openPortal(index) {
    if (mode !== "menu" || !portals[index]) return;
    selectedPortal = index;
    updateDeck();
    mode = "opening";
    const card = portalCards[index];
    card?.classList.add("is-opening");
    transition.classList.add("active");
    if (renderer && logo) {
      logo.scale.setScalar(0.025);
      logo.position.set(0, 0, 0);
    }
    window.setTimeout(() => {
      card?.classList.remove("is-opening");
      menu.hidden = true;
      transition.classList.remove("active");
      if (portals[index].key === "games") showGames();
      else showPortal(index);
    }, reducedMotion ? 0 : 420);
  }

  function enterMenu() {
    if (mode !== "hero") return;
    mode = "entering";
    hero.classList.add("leaving");
    transition.classList.add("active");
    if (logo) {
      logo.userData.targetScale = 0.22;
      logo.userData.targetY = 2.4;
      logo.userData.targetZ = -2.2;
    }
    window.setTimeout(() => {
      hero.hidden = true;
      menu.hidden = false;
      requestAnimationFrame(() => menu.classList.add("visible"));
      transition.classList.remove("active");
      mode = "menu";
      selectedPortal = 0;
      updateDeck();
    }, reducedMotion ? 0 : 420);
  }

  function closeView() {
    if (mode === "games") setVisible(gamesView, false);
    else if (mode === "portal") {
      setVisible(portalView, false);
      document.getElementById("portalFrame").src = "about:blank";
    } else return;

    mode = "returning";
    transition.classList.add("active");
    window.setTimeout(() => {
      menu.hidden = false;
      requestAnimationFrame(() => menu.classList.add("visible"));
      transition.classList.remove("active");
      mode = "menu";
      updateDeck();
    }, reducedMotion ? 0 : 300);
  }

  function setGame(index) {
    if (!games.length) return;
    selectedGame = (index + games.length) % games.length;
    const game = games[selectedGame];
    document.getElementById("gameTitle").textContent = game.title;
    document.getElementById("gameGenre").textContent = game.genre;
    document.getElementById("gameDescription").textContent = game.description;
    document.getElementById("gamePlay").href = game.url;
    document.getElementById("gameIndex").textContent = String(selectedGame + 1).padStart(2, "0");
    document.getElementById("libraryArt").className = "library-art art-" + game.art;
    document.querySelectorAll(".game-tile").forEach((tile, i) => {
      tile.classList.toggle("selected", i === selectedGame);
      tile.setAttribute("aria-pressed", String(i === selectedGame));
    });
    document.querySelector('.game-tile[data-game-index="' + selectedGame + '"]')
      ?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest", inline: "nearest" });
  }

  document.getElementById("enterExperience")?.addEventListener("click", enterMenu);
  document.getElementById("portalPrev")?.addEventListener("click", () => focusPortal(selectedPortal - 1));
  document.getElementById("portalNext")?.addEventListener("click", () => focusPortal(selectedPortal + 1));
  portalCards.forEach((card, index) => {
    card.addEventListener("click", () => openPortal(index));
    card.addEventListener("pointerenter", () => {
      if (mode === "menu") focusPortal(index);
    });
  });
  dots.forEach((dot, index) => dot.addEventListener("click", () => focusPortal(index)));
  document.querySelectorAll("[data-back]").forEach(button => button.addEventListener("click", closeView));
  document.querySelectorAll(".game-tile").forEach(tile => {
    tile.addEventListener("click", () => setGame(Number(tile.dataset.gameIndex)));
  });
  document.getElementById("gamePrev")?.addEventListener("click", () => setGame(selectedGame - 1));
  document.getElementById("gameNext")?.addEventListener("click", () => setGame(selectedGame + 1));

  document.addEventListener("keydown", event => {
    const target = event.target;
    if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
    if (mode === "hero" && ["Enter", "ArrowDown", " "].includes(event.key)) {
      event.preventDefault();
      enterMenu();
      return;
    }
    if (mode === "menu") {
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault(); focusPortal(selectedPortal + 1);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault(); focusPortal(selectedPortal - 1);
      } else if (event.key === "Enter") {
        event.preventDefault(); openPortal(selectedPortal);
      } else if (event.key === "Escape") {
        event.preventDefault(); mode = "hero"; menu.classList.remove("visible");
        window.setTimeout(() => { menu.hidden = true; hero.hidden = false; hero.classList.remove("leaving"); }, 180);
        if (logo) {
          logo.userData.targetScale = 1;
          logo.userData.targetY = 0;
          logo.userData.targetZ = 0;
        }
      }
    } else if (mode === "games") {
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault(); setGame(selectedGame + 1);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault(); setGame(selectedGame - 1);
      } else if (event.key === "Escape" || event.key === "Backspace") {
        event.preventDefault(); closeView();
      }
    } else if ((mode === "portal") && (event.key === "Escape" || event.key === "Backspace")) {
      event.preventDefault(); closeView();
    }
  });

  document.addEventListener("wheel", event => {
    if (wheelLocked) return;
    if (mode === "hero" && event.deltaY > 8) {
      event.preventDefault(); enterMenu(); lockWheel();
    } else if (mode === "menu" && Math.abs(event.deltaY) > 8) {
      event.preventDefault(); focusPortal(selectedPortal + (event.deltaY > 0 ? 1 : -1)); lockWheel();
    } else if (mode === "games" && Math.abs(event.deltaY) > 8) {
      event.preventDefault(); setGame(selectedGame + (event.deltaY > 0 ? 1 : -1)); lockWheel();
    }
  }, { passive: false });

  const stage = document.getElementById("portalStage");
  let swipeStart = null;
  stage?.addEventListener("touchstart", event => {
    const touch = event.changedTouches[0];
    swipeStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  stage?.addEventListener("touchend", event => {
    if (!swipeStart || mode !== "menu") { swipeStart = null; return; }
    const touch = event.changedTouches[0];
    const dx = touch.clientX - swipeStart.x;
    const dy = touch.clientY - swipeStart.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 38) {
      focusPortal(selectedPortal + (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : -1) : (dy < 0 ? 1 : -1)));
    }
    swipeStart = null;
  }, { passive: true });
  stage?.addEventListener("touchstart", event => {
    const touch = event.changedTouches[0];
    touchStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  stage?.addEventListener("touchend", event => {
    if (!touchStart || mode !== "menu") { touchStart = null; return; }
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 36) {
      focusPortal(selectedPortal + (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : -1) : (dy < 0 ? 1 : -1)));
    }
    touchStart = null;
  }, { passive: true });

  function makeMetalTexture() {
    const surface = document.createElement("canvas");
    surface.width = 128; surface.height = 128;
    const context = surface.getContext("2d");
    context.fillStyle = "#aeb4b6"; context.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 3) {
      context.fillStyle = y % 2 ? "rgba(255,255,255,.08)" : "rgba(0,0,0,.07)";
      context.fillRect(0, y, 128, 1);
    }
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * 128, y = Math.random() * 128;
      context.fillStyle = i % 2 ? "rgba(255,255,255,.12)" : "rgba(0,0,0,.10)";
      context.fillRect(x, y, 1 + Math.random() * 4, 1);
    }
    const texture = new THREE.CanvasTexture(surface);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 2);
    return texture;
  }

  function createLogo() {
    const shape = new THREE.Shape();
    shape.moveTo(-1.45, 1.02);
    shape.lineTo(1.45, 1.02);
    shape.lineTo(1.45, 0.43);
    shape.lineTo(-0.32, 0.43);
    shape.lineTo(1.45, -0.68);
    shape.lineTo(1.45, -1.02);
    shape.lineTo(-1.45, -1.02);
    shape.lineTo(-1.45, -0.43);
    shape.lineTo(0.32, -0.43);
    shape.lineTo(-1.45, 0.68);
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.36, bevelEnabled: true, bevelSegments: 3,
      steps: 1, bevelSize: 0.055, bevelThickness: 0.055, curveSegments: 2
    });
    geometry.center();
    const texture = makeMetalTexture();
    const front = new THREE.MeshStandardMaterial({
      color: 0xc0c4c5, metalness: 0.64, roughness: 0.42,
      map: texture, bumpMap: texture, bumpScale: 0.018
    });
    const side = new THREE.MeshStandardMaterial({ color: 0x41494d, metalness: 0.48, roughness: 0.52 });
    const mesh = new THREE.Mesh(geometry, [front, side]);
    const group = new THREE.Group();
    group.add(mesh);

    const accent = new THREE.Mesh(
      new THREE.BoxGeometry(2.34, 0.045, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x9a3033, emissive: 0x35090b, emissiveIntensity: 0.18, metalness: 0.42, roughness: 0.36 })
    );
    accent.position.set(0.02, -0.01, 0.25);
    accent.rotation.z = -0.56;
    group.add(accent);

    group.position.set(0, 0.05, 0);
    group.rotation.set(0.02, -0.22, 0.015);
    group.userData.targetScale = 1;
    group.userData.targetY = 0;
    group.userData.targetZ = 0;
    scene.add(group);
    logo = group;
  }

  function createScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x080a0c);
    camera = new THREE.PerspectiveCamera(43, window.innerWidth / window.innerHeight, 0.1, 70);
    camera.position.set(0, 0, 8.6);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({
      canvas, antialias: false, alpha: false,
      powerPreference: "low-power", depth: true, stencil: false
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.15));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    scene.add(new THREE.HemisphereLight(0xc5d0d2, 0x11171a, 1.05));
    const keyLight = new THREE.DirectionalLight(0xe8edef, 2.5);
    keyLight.position.set(-3.5, 5, 7);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0x84959b, 16, 18, 2);
    rimLight.position.set(4, 0.5, 1);
    scene.add(rimLight);
    const redLight = new THREE.PointLight(0x54191c, 5, 12, 2);
    redLight.position.set(-3, -1, -2);
    scene.add(redLight);

    createLogo();

    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.55 + i * 0.7, 0.009, 5, 80),
        new THREE.MeshBasicMaterial({ color: 0x7b898e, transparent: true, opacity: 0.12 - i * 0.018 })
      );
      ring.position.set(0, 0, -2.8 - i * 1.5);
      ring.rotation.z = (i % 2 ? 1 : -1) * 0.14;
      scene.add(ring);
      tunnel.push(ring);
    }

    const count = 92;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 19;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 2] = -Math.random() * 18 - 1;
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const stars = new THREE.Points(
      starGeometry,
      new THREE.PointsMaterial({ color: 0xaab6ba, size: 0.025, transparent: true, opacity: 0.45, sizeAttenuation: true })
    );
    scene.add(stars);

    window.addEventListener("resize", resizeScene);
    canvas.addEventListener("webglcontextlost", event => {
      event.preventDefault();
      document.body.classList.add("no-three");
    });
    animateScene();
  }

  function resizeScene() {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.15));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  }

  function animateScene(timestamp) {
    animationId = requestAnimationFrame(animateScene);
    if (timestamp - lastFrame < 32) return;
    lastFrame = timestamp;

    const time = timestamp * 0.001;
    if (logo) {
      const s = logo.scale.x;
      const targetScale = logo.userData.targetScale ?? 1;
      const targetY = logo.userData.targetY ?? 0;
      const targetZ = logo.userData.targetZ ?? 0;
      const nextScale = s + (targetScale - s) * 0.055;
      logo.scale.setScalar(nextScale);
      logo.position.y += (targetY - logo.position.y) * 0.045;
      logo.position.z += (targetZ - logo.position.z) * 0.045;
      if (mode === "hero") {
        logo.rotation.y = -0.22 + Math.sin(time * 0.25) * 0.035;
        logo.rotation.x = 0.02 + Math.sin(time * 0.18) * 0.012;
      } else {
        logo.rotation.y += (0.06 - logo.rotation.y) * 0.025;
      }
    }
    tunnel.forEach((ring, index) => {
      ring.rotation.z = Math.sin(time * 0.09 + index) * 0.08;
    });
    renderer.render(scene, camera);
  }

  if (THREE) {
    try {
      createScene();
    } catch (error) {
      console.warn("Three.js scene could not start; keeping the interactive CSS launcher.", error);
      document.body.classList.add("no-three");
      if (renderer) renderer.dispose();
      renderer = null;
    }
  } else {
    document.body.classList.add("no-three");
  }

  updateDeck();

  window.addEventListener("pagehide", () => {
    if (animationId) cancelAnimationFrame(animationId);
    if (renderer) renderer.dispose();
  });
})();