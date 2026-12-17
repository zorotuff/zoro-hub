let THREE;
try {
  THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
} catch (error) {
  console.error("Three.js could not be loaded:", error);
}

const canvas = document.getElementById("nexusCanvas");
const hero = document.getElementById("heroScreen");
const menu = document.getElementById("menuScreen");
const gamesView = document.getElementById("gamesView");
const portalView = document.getElementById("portalView");
const socialView = document.getElementById("socialView");
const curtain = document.getElementById("transitionCurtain");
const portals = window.ZORO_PORTALS || [];
const games = window.ZORO_GAMES || [];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let renderer, scene, camera, raycaster, pointer;
let mode = "hero", focusedPortal = 1, focusedGame = 0;
let portalMeshes = [], hoverIndex = -1, frameId = 0, transitionToken = 0;
let touchStart = null, wheelLock = false, lastTime = 0;
const clock = new THREE.Clock();
const cameraTarget = new THREE.Vector3(0, 0, 0);
const cameraMove = { fromPosition: new THREE.Vector3(), toPosition: new THREE.Vector3(), fromTarget: new THREE.Vector3(), toTarget: new THREE.Vector3(), start: 0, duration: 1, active: false, done: null };
const heroLogo = new THREE.Group();
const portalGroup = new THREE.Group();
const tempVec = new THREE.Vector3();

function makeMetalTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#aaa";
  ctx.fillRect(0, 0, 256, 256);
  const image = ctx.getImageData(0, 0, 256, 256);
  for (let i = 0; i < image.data.length; i += 4) {
    const n = 105 + Math.random() * 110;
    image.data[i] = n; image.data[i + 1] = n; image.data[i + 2] = n; image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function extrudedPolygon(points, material, depth = 0.25) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) shape.lineTo(points[i][0], points[i][1]);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSegments: 3, steps: 1,
    bevelSize: 0.055, bevelThickness: 0.055, curveSegments: 2
  });
  geometry.center();
  return new THREE.Mesh(geometry, material);
}

function createHeroLogo() {
  const grain = makeMetalTexture();
  const metal = new THREE.MeshStandardMaterial({
    color: 0x9ca2a4, metalness: 0.72, roughness: 0.37,
    roughnessMap: grain, bumpMap: grain, bumpScale: 0.025
  });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x353b3e, metalness: 0.68, roughness: 0.42 });
  const red = new THREE.MeshStandardMaterial({ color: 0x8e1e22, metalness: 0.5, roughness: 0.3, emissive: 0x310508, emissiveIntensity: 0.35 });
  const z = [
    [-1.72, 1.18], [1.72, 1.18], [1.72, 0.52],
    [-0.38, 0.52], [1.72, -0.78], [1.72, -1.2],
    [-1.72, -1.2], [-1.72, -0.54], [0.43, -0.54], [-1.72, 0.78]
  ];
  const main = extrudedPolygon(z, metal, 0.28);
  main.rotation.y = -0.1;
  heroLogo.add(main);

  const sidePlate = extrudedPolygon([[-1.82, 1.17], [-1.36, 1.17], [-1.36, -1.17], [-1.82, -1.17]], darkMetal, 0.34);
  sidePlate.position.x = -0.12;
  sidePlate.position.z = -0.11;
  sidePlate.scale.set(0.21, 1, 1);
  heroLogo.add(sidePlate);

  const slash = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.045, 0.035), red);
  slash.position.set(0.12, -0.02, 0.23);
  slash.rotation.z = -0.55;
  heroLogo.add(slash);

  heroLogo.position.set(0, 0.15, 0);
  heroLogo.rotation.set(0.04, -0.24, 0);
  scene.add(heroLogo);
}

function drawPortalTexture(portal, index) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 768;
  const ctx = c.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 500, 760);
  gradient.addColorStop(0, "#394247");
  gradient.addColorStop(0.46, "#171e22");
  gradient.addColorStop(1, "#080b0d");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 768);
  const glow = ctx.createRadialGradient(300, 270, 5, 300, 270, 310);
  glow.addColorStop(0, "rgba(197,207,211,.24)");
  glow.addColorStop(1, "rgba(7,10,12,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 768);

  ctx.strokeStyle = "rgba(220,230,234,.16)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 86 - 80, 70);
    ctx.lineTo(i * 86 + 150, 560);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(220,230,234,.28)";
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, 468, 724);

  const symbols = { shop: "◇", games: "▶", multiplayer: "⌘", social: "◉", settings: "✳" };
  ctx.textAlign = "center";
  ctx.font = "300 190px Manrope,Arial,sans-serif";
  ctx.fillStyle = "rgba(234,240,242,.72)";
  ctx.shadowColor = "rgba(220,230,234,.18)";
  ctx.shadowBlur = 24;
  ctx.fillText(symbols[portal.key] || "◇", 256, 380);
  ctx.shadowBlur = 0;

  ctx.fillStyle = "rgba(230,237,239,.62)";
  ctx.font = "500 17px 'DM Mono',monospace";
  ctx.textAlign = "left";
  ctx.fillText("NX / " + String(index + 1).padStart(2, "0"), 42, 65);
  ctx.fillStyle = "#f0f3f4";
  ctx.font = "600 43px Manrope,Arial,sans-serif";
  ctx.fillText(portal.name.toUpperCase(), 42, 676);
  ctx.fillStyle = "rgba(224,232,235,.46)";
  ctx.font = "14px 'DM Mono',monospace";
  ctx.fillText("ZORO HUB", 44, 713);

  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  return texture;
}

function createPortalCard(portal, index, x, mobile) {
  const group = new THREE.Group();
  const width = mobile ? 1.42 : 2.12;
  const height = mobile ? 2.55 : 3.28;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x525b60, metalness: 0.64, roughness: 0.38 })
  );
  group.add(body);

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.11, height - 0.11),
    new THREE.MeshBasicMaterial({ map: drawPortalTexture(portal, index) })
  );
  face.position.z = 0.078;
  group.add(face);

  const edge = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(width, height, 0.14)),
    new THREE.LineBasicMaterial({ color: 0x9da8ad, transparent: true, opacity: 0.54 })
  );
  group.add(edge);

  const accent = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.42, 0.018, 0.018),
    new THREE.MeshBasicMaterial({ color: 0x943034 })
  );
  accent.position.set(-width * 0.28, height * 0.5 - 0.09, 0.09);
  group.add(accent);

  group.position.set(x, 0, -10.2);
  group.rotation.y = -x * 0.025;
  group.userData.portalIndex = index;
  group.userData.baseY = 0;
  portalGroup.add(group);
  portalMeshes.push(group);
}

function createParticles() {
  const count = 160;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 25;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 13;
    positions[i * 3 + 2] = -Math.random() * 25 - 2;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0x9ba6ab, size: 0.018, transparent: true, opacity: 0.5 }));
  scene.add(points);
}

function setupThree() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x08090b);
  camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 90);
  camera.position.set(0, 0, 7.8);
  camera.lookAt(0, 0, 0);
  renderer = new THREE.WebGLRenderer({ canvas, antialias: window.innerWidth > 900, alpha: false, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  scene.add(new THREE.HemisphereLight(0xbac4c8, 0x151a1d, 1.35));
  const key = new THREE.DirectionalLight(0xf2f4f4, 3.0);
  key.position.set(-3.5, 5, 7);
  scene.add(key);
  const fill = new THREE.PointLight(0x85939a, 22, 18, 2);
  fill.position.set(4, -1, 2);
  scene.add(fill);
  const redLight = new THREE.PointLight(0x6f1218, 7, 12, 2);
  redLight.position.set(-2, -1, -1);
  scene.add(redLight);

  createHeroLogo();
  createParticles();
  const mobile = window.innerWidth < 600;
  const spacing = mobile ? 1.78 : 2.58;
  portals.forEach((portal, index) => createPortalCard(portal, index, (index - 2) * spacing, mobile));
  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();
  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerleave", () => setHover(-1));
  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("touchstart", onTouchStart, { passive: true });
  renderer.domElement.addEventListener("touchend", onTouchEnd, { passive: true });
  window.addEventListener("resize", onResize);
  animate();
}

function onResize() {
  if (!camera || !renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
}

function setHover(index) {
  if (hoverIndex === index) return;
  hoverIndex = index;
  portalMeshes.forEach((group, i) => {
    group.userData.targetScale = i === index ? 1.055 : 1;
  });
  canvas.style.cursor = index >= 0 ? "pointer" : "default";
}

function getIntersectedPortal(clientX, clientY) {
  if (!renderer || !camera || mode !== "menu") return -1;
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(portalMeshes, true);
  for (const hit of hits) {
    let node = hit.object;
    while (node && node.parent !== portalGroup) node = node.parent;
    const group = node && node.parent === portalGroup ? node.parent : null;
    if (group && Number.isInteger(group.userData.portalIndex)) return group.userData.portalIndex;
  }
  return -1;
}

function onPointerMove(event) {
  const hit = getIntersectedPortal(event.clientX, event.clientY);
  if (hit >= 0) {
    focusedPortal = hit;
    setHover(hit);
  } else setHover(-1);
}

function onPointerDown(event) {
  if (mode !== "menu" || event.pointerType === "touch") return;
  const hit = getIntersectedPortal(event.clientX, event.clientY);
  if (hit >= 0) openPortal(hit);
}

function onTouchStart(event) {
  const t = event.changedTouches[0];
  touchStart = { x: t.clientX, y: t.clientY, time: Date.now() };
}
function onTouchEnd(event) {
  if (!touchStart) return;
  const t = event.changedTouches[0];
  const dx = t.clientX - touchStart.x;
  const dy = t.clientY - touchStart.y;
  if (mode === "hero") {
    if (dy < -36) enterMenu();
    touchStart = null;
    return;
  }
  if (mode !== "menu") { touchStart = null; return; }
  if (Math.max(Math.abs(dx), Math.abs(dy)) > 36) {
    focusPortal(focusedPortal + (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : -1) : (dy < 0 ? 1 : -1)));
  } else {
    const hit = getIntersectedPortal(t.clientX, t.clientY);
    if (hit >= 0) openPortal(hit);
  }
  touchStart = null;
}

function animateTo(position, target, duration = 1.15, done = null) {
  cameraMove.fromPosition.copy(camera.position);
  cameraMove.toPosition.copy(position);
  cameraMove.fromTarget.copy(cameraTarget);
  cameraMove.toTarget.copy(target);
  cameraMove.start = clock.elapsedTime;
  cameraMove.duration = reducedMotion ? 0.01 : duration;
  cameraMove.done = done;
  cameraMove.active = true;
}

function focusPortal(index) {
  if (!portals.length || mode !== "menu") return;
  focusedPortal = (index + portals.length) % portals.length;
  portalMeshes.forEach((group, i) => {
    group.userData.targetScale = i === focusedPortal ? 1.055 : 1;
    group.userData.targetY = i === focusedPortal ? 0.12 : 0;
  });
}

function enterMenu() {
  if (mode !== "hero") return;
  if (!camera) {
    hero.hidden = true;
    menu.hidden = false;
    mode = "menu";
    return;
  }
  mode = "entering-menu";
  hero.classList.add("leaving");
  curtain.classList.add("active");
  window.setTimeout(() => {
    hero.hidden = true;
    menu.hidden = false;
    curtain.classList.remove("active");
    mode = "menu";
    focusPortal(1);
    animateTo(new THREE.Vector3(0, 0, -1.9), new THREE.Vector3(0, 0, -10.2), 1.25);
  }, reducedMotion ? 10 : 250);
}

function fadeIn(element) {
  element.hidden = false;
  requestAnimationFrame(() => element.classList.add("visible"));
}
function fadeOut(element) {
  element.classList.remove("visible");
  window.setTimeout(() => { element.hidden = true; }, reducedMotion ? 10 : 420);
}

function openPortal(index) {
  if (mode !== "menu" || !portals[index]) return;
  focusedPortal = index;
  if (!camera) {
    window.location.assign(portals[index].key === "games" ? "/games" : portals[index].url);
    return;
  }
  const portal = portals[index];
  mode = "opening";
  const group = portalMeshes[index];
  const destination = new THREE.Vector3(group.position.x, group.position.y, group.position.z + 3.2);
  const target = new THREE.Vector3(group.position.x, group.position.y, group.position.z);
  animateTo(destination, target, 0.95, () => {
    menu.hidden = true;
    if (portal.key === "games") {
      mode = "games";
      setGame(0);
      fadeIn(gamesView);
    } else if (portal.key === "social") {
      mode = "social";
      fadeIn(socialView);
    } else {
      mode = "portal";
      document.getElementById("portalTitle").textContent = portal.name.toUpperCase();
      const frame = document.getElementById("portalFrame");
      frame.src = portal.url;
      fadeIn(portalView);
    }
  });
}

function backToMenu() {
  if (!["games", "portal", "social"].includes(mode)) return;
  const oldMode = mode;
  mode = "returning";
  if (oldMode === "games") fadeOut(gamesView);
  if (oldMode === "social") fadeOut(socialView);
  if (oldMode === "portal") {
    fadeOut(portalView);
    document.getElementById("portalFrame").src = "about:blank";
  }
  curtain.classList.add("active");
  window.setTimeout(() => {
    menu.hidden = false;
    curtain.classList.remove("active");
    const mobile = window.innerWidth < 600;
    const pos = new THREE.Vector3(0, 0, mobile ? -0.2 : -1.9);
    animateTo(pos, new THREE.Vector3(0, 0, -10.2), 0.9, () => {
      mode = "menu";
      focusPortal(focusedPortal);
    });
  }, reducedMotion ? 10 : 220);
}

function setGame(index) {
  if (!games.length) return;
  focusedGame = (index + games.length) % games.length;
  const game = games[focusedGame];
  document.getElementById("featureTitle").textContent = game.title;
  document.getElementById("featureGenre").textContent = game.genre;
  document.getElementById("featureDescription").textContent = game.description;
  document.getElementById("featureSymbol").textContent = game.symbol;
  document.getElementById("featureNumber").textContent = String(focusedGame + 1).padStart(2, "0");
  document.getElementById("featurePlay").href = game.url;
  const art = document.getElementById("gameFeatureArt");
  art.className = "game-feature-art art-" + game.art;
  document.querySelectorAll(".game-tile").forEach((tile, i) => tile.classList.toggle("selected", i === focusedGame));
  const selected = document.querySelector('.game-tile[data-game-index="' + focusedGame + '"]');
  selected?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest", inline: "nearest" });
}
document.getElementById("enterExperience").addEventListener("click", enterMenu);
document.querySelectorAll("[data-back]").forEach(button => button.addEventListener("click", backToMenu));
document.querySelectorAll(".game-tile").forEach(tile => tile.addEventListener("click", () => setGame(Number(tile.dataset.gameIndex))));
document.getElementById("gamePrev").addEventListener("click", () => setGame(focusedGame - 1));
document.getElementById("gameNext").addEventListener("click", () => setGame(focusedGame + 1));
document.querySelectorAll("[data-fallback-index]").forEach(button => button.addEventListener("click", () => openPortal(Number(button.dataset.fallbackIndex))));

document.addEventListener("keydown", event => {
  if (mode === "hero" && (event.key === "Enter" || event.key === "ArrowDown")) { event.preventDefault(); enterMenu(); return; }
  if (mode === "menu") {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") { event.preventDefault(); focusPortal(focusedPortal + 1); }
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") { event.preventDefault(); focusPortal(focusedPortal - 1); }
    if (event.key === "Enter") { event.preventDefault(); openPortal(focusedPortal); }
    if (event.key === "Escape") { mode = "hero"; menu.hidden = true; hero.hidden = false; animateTo(new THREE.Vector3(0,0,7.8), new THREE.Vector3(0,0,0), 1.0); }
  } else if (mode === "games") {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") { event.preventDefault(); setGame(focusedGame + 1); }
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") { event.preventDefault(); setGame(focusedGame - 1); }
    if (event.key === "Escape" || event.key === "Backspace") { event.preventDefault(); backToMenu(); }
  } else if (["portal", "social"].includes(mode) && (event.key === "Escape" || event.key === "Backspace")) { event.preventDefault(); backToMenu(); }
});

window.addEventListener("wheel", event => {
  if (wheelLock) return;
  if (mode === "hero" && event.deltaY > 6) {
    event.preventDefault(); enterMenu();
  } else if (mode === "menu" && Math.abs(event.deltaY) > 8) {
    event.preventDefault(); focusPortal(focusedPortal + (event.deltaY > 0 ? 1 : -1));
  } else if (mode === "games" && Math.abs(event.deltaY) > 6) {
    event.preventDefault(); setGame(focusedGame + (event.deltaY > 0 ? 1 : -1));
  }
  wheelLock = true;
  window.setTimeout(() => { wheelLock = false; }, 440);
}, { passive: false });

function animate() {
  frameId = requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.04);
  const elapsed = clock.elapsedTime;
  if (mode === "hero" || mode === "entering-menu") {
    heroLogo.rotation.y = -0.24 + Math.sin(elapsed * 0.23) * 0.055;
    heroLogo.rotation.x = 0.04 + Math.sin(elapsed * 0.19) * 0.018;
  }
  if (cameraMove.active) {
    const raw = Math.min(1, (elapsed - cameraMove.start) / cameraMove.duration);
    const eased = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
    camera.position.lerpVectors(cameraMove.fromPosition, cameraMove.toPosition, eased);
    cameraTarget.lerpVectors(cameraMove.fromTarget, cameraMove.toTarget, eased);
    camera.lookAt(cameraTarget);
    if (raw >= 1) {
      cameraMove.active = false;
      const done = cameraMove.done;
      cameraMove.done = null;
      if (done) done();
    }
  }
  portalMeshes.forEach((group, i) => {
    const targetScale = group.userData.targetScale ?? 1;
    const targetY = group.userData.targetY ?? 0;
    const currentScale = group.scale.x + (targetScale - group.scale.x) * Math.min(1, delta * 7);
    group.scale.setScalar(currentScale);
    group.position.y += (targetY + Math.sin(elapsed * 0.7 + i) * 0.025 - group.position.y) * Math.min(1, delta * 3);
  });
  if (mode === "menu") {
    const driftX = (pointer?.x || 0) * 0.12;
    camera.position.x += (driftX - camera.position.x) * Math.min(1, delta * 0.5);
    camera.lookAt(cameraTarget);
  }
  renderer.render(scene, camera);
}

function setupFallback() {
  document.getElementById("fallbackMenu").hidden = false;
  canvas.style.display = "none";
}
if (THREE) {
  try {
    setupThree();
    document.getElementById("fallbackMenu").hidden = true;
  } catch (error) {
    console.error("Nexus 3D scene unavailable:", error);
    setupFallback();
  }
} else {
  setupFallback();
}
