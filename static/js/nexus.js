let THREE = null;
try {
  THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
} catch (error) {
  console.warn("Three.js unavailable; CSS launcher remains active.", error);
}

(() => {
  "use strict";

  const canvas = document.getElementById("nexusCanvas");
  const hero = document.getElementById("heroScreen");
  const menu = document.getElementById("menuScreen");
  const gamesView = document.getElementById("gamesView");
  const portalView = document.getElementById("portalView");
  const transition = document.getElementById("transitionScreen");
  const cards = Array.from(document.querySelectorAll(".portal-card"));
  const dots = Array.from(document.querySelectorAll("[data-select-portal]"));
  const portals = Array.isArray(window.ZORO_PORTALS) ? window.ZORO_PORTALS : [];
  const games = Array.isArray(window.ZORO_GAMES) ? window.ZORO_GAMES : [];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let mode = "hero";
  let selectedPortal = Math.min(1, Math.max(0, cards.length - 1));
  let selectedGame = 0;
  let wheelLocked = false;
  let renderer = null;
  let scene = null;
  let camera = null;
  let logo = null;
  let portalModels = [];
  let ambientObjects = [];
  let rafId = 0;
  let lastRender = 0;
  let pointerX = 0;
  let pointerY = 0;
  let openingStarted = 0;

  function setVisible(element, visible) {
    if (!element) return;
    if (visible) {
      element.hidden = false;
      requestAnimationFrame(() => element.classList.add("visible"));
    } else {
      element.classList.remove("visible");
      window.setTimeout(() => { element.hidden = true; }, reducedMotion ? 0 : 390);
    }
  }

  function lockWheel() {
    wheelLocked = true;
    window.setTimeout(() => { wheelLocked = false; }, 430);
  }

  function updateDeck() {
    const total = cards.length;
    cards.forEach((card, index) => {
      let offset = index - selectedPortal;
      if (offset > Math.floor(total / 2)) offset -= total;
      if (offset < -Math.floor(total / 2)) offset += total;
      card.dataset.position = String(offset);
      card.setAttribute("aria-pressed", String(offset === 0));
    });
    dots.forEach((dot, index) => dot.classList.toggle("active", index === selectedPortal));
    if (portalModels.length) {
      portalModels.forEach((model, index) => {
        let offset = index - selectedPortal;
        if (offset > Math.floor(total / 2)) offset -= total;
        if (offset < -Math.floor(total / 2)) offset += total;
        model.visible = mode === "menu" || mode === "opening" || mode === "returning";
        model.userData.targetX = offset * (window.innerWidth < 620 ? 1.65 : 2.45);
        model.userData.targetZ = offset === 0 ? -4.85 : -6.7 - Math.abs(offset) * .28;
        model.userData.targetScale = offset === 0 ? 1.13 : (Math.abs(offset) === 1 ? .83 : .67);
        model.userData.targetOpacity = offset === 0 ? 1 : .48;
      });
    }
  }

  function focusPortal(index) {
    if (mode !== "menu" || !cards.length) return;
    selectedPortal = (index + cards.length) % cards.length;
    updateDeck();
  }

  function enterMenu() {
    if (mode !== "hero") return;
    mode = "entering";
    hero.classList.add("leaving");
    transition.classList.add("active");
    if (logo) {
      logo.userData.targetScale = .12;
      logo.userData.targetY = 2.9;
      logo.userData.targetZ = -3.5;
    }
    window.setTimeout(() => {
      hero.hidden = true;
      menu.hidden = false;
      requestAnimationFrame(() => menu.classList.add("visible"));
      transition.classList.remove("active");
      mode = "menu";
      updateDeck();
    }, reducedMotion ? 0 : 460);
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
    const title = document.getElementById("portalTitle");
    const frame = document.getElementById("portalFrame");
    title.textContent = portal.name.toUpperCase();
    frame.src = portal.url;
    setVisible(portalView, true);
  }

  function openPortal(index) {
    if (mode !== "menu" || !portals[index]) return;
    selectedPortal = index;
    updateDeck();
    mode = "opening";
    openingStarted = performance.now();
    cards[index]?.classList.add("is-opening");
    const model = portalModels[index];
    if (model) {
      model.userData.targetScale = 2.75;
      model.userData.targetZ = -2.7;
    }
    transition.classList.add("active");
    window.setTimeout(() => {
      cards[index]?.classList.remove("is-opening");
      menu.hidden = true;
      transition.classList.remove("active");
      if (portals[index].key === "games") showGames();
      else showPortal(index);
      if (model) model.userData.targetScale = 1.13;
    }, reducedMotion ? 0 : 530);
  }

  function closeView() {
    if (mode !== "games" && mode !== "portal") return;
    if (mode === "games") setVisible(gamesView, false);
    if (mode === "portal") {
      setVisible(portalView, false);
      document.getElementById("portalFrame").src = "about:blank";
    }
    mode = "returning";
    transition.classList.add("active");
    window.setTimeout(() => {
      menu.hidden = false;
      requestAnimationFrame(() => menu.classList.add("visible"));
      transition.classList.remove("active");
      mode = "menu";
      updateDeck();
    }, reducedMotion ? 0 : 320);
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

  // Navigation is owned by real HTML buttons, never by fragile canvas raycasting.
  cards.forEach((card, index) => {
    card.addEventListener("click", () => {
      if (mode !== "menu") return;
      if (index === selectedPortal) openPortal(index);
      else focusPortal(index);
    });
    card.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse" && mode === "menu") focusPortal(index);
    });
  });
  dots.forEach((dot, index) => dot.addEventListener("click", () => focusPortal(index)));
  document.getElementById("portalPrev")?.addEventListener("click", () => focusPortal(selectedPortal - 1));
  document.getElementById("portalNext")?.addEventListener("click", () => focusPortal(selectedPortal + 1));
  document.getElementById("enterSelected")?.addEventListener("click", () => openPortal(selectedPortal));
  document.getElementById("enterExperience")?.addEventListener("click", enterMenu);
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
      event.preventDefault(); enterMenu(); return;
    }
    if (mode === "menu") {
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault(); focusPortal(selectedPortal + 1);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault(); focusPortal(selectedPortal - 1);
      } else if (event.key === "Enter") {
        event.preventDefault(); openPortal(selectedPortal);
      } else if (event.key === "Escape") {
        event.preventDefault();
        mode = "hero";
        menu.classList.remove("visible");
        window.setTimeout(() => {
          menu.hidden = true;
          hero.hidden = false;
          hero.classList.remove("leaving");
        }, 220);
        portalModels.forEach(model => { model.visible = false; });
        if (logo) {
          logo.userData.targetScale = 1.72;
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
    } else if (mode === "portal" && (event.key === "Escape" || event.key === "Backspace")) {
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
  let touchStart = null;
  stage?.addEventListener("touchstart", event => {
    const t = event.changedTouches[0];
    touchStart = { x: t.clientX, y: t.clientY };
  }, { passive: true });
  stage?.addEventListener("touchend", event => {
    if (!touchStart || mode !== "menu") { touchStart = null; return; }
    const t = event.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 38) {
      focusPortal(selectedPortal + (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : -1) : (dy < 0 ? 1 : -1)));
    }
    touchStart = null;
  }, { passive: true });

  function metalTexture() {
    const surface = document.createElement("canvas");
    surface.width = 128; surface.height = 128;
    const context = surface.getContext("2d");
    context.fillStyle = "#9da7aa";
    context.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 3) {
      context.fillStyle = y % 2 ? "rgba(255,255,255,.09)" : "rgba(0,0,0,.08)";
      context.fillRect(0, y, 128, 1);
    }
    for (let i = 0; i < 125; i++) {
      context.fillStyle = i % 2 ? "rgba(255,255,255,.12)" : "rgba(0,0,0,.09)";
      context.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 4, 1);
    }
    const texture = new THREE.CanvasTexture(surface);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 2);
    return texture;
  }

  function createLogo() {
    const shape = new THREE.Shape();
    shape.moveTo(-1.55, 1.13);
    shape.lineTo(1.55, 1.13);
    shape.lineTo(1.55, .48);
    shape.lineTo(-.35, .48);
    shape.lineTo(1.55, -.73);
    shape.lineTo(1.55, -1.13);
    shape.lineTo(-1.55, -1.13);
    shape.lineTo(-1.55, -.48);
    shape.lineTo(.35, -.48);
    shape.lineTo(-1.55, .73);
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: .38, bevelEnabled: true, bevelSegments: 4,
      steps: 1, bevelSize: .065, bevelThickness: .06, curveSegments: 2
    });
    geometry.center();
    const texture = metalTexture();
    const front = new THREE.MeshStandardMaterial({
      color: 0xcbd0d1, metalness: .72, roughness: .39,
      map: texture, bumpMap: texture, bumpScale: .024
    });
    const side = new THREE.MeshStandardMaterial({ color: 0x333d42, metalness: .62, roughness: .46 });
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geometry, [front, side]));
    const redSeam = new THREE.Mesh(
      new THREE.BoxGeometry(2.75, .052, .055),
      new THREE.MeshStandardMaterial({ color: 0x9f272b, emissive: 0x3b080b, emissiveIntensity: .3, metalness: .52, roughness: .32 })
    );
    redSeam.position.set(0, -.015, .27);
    redSeam.rotation.z = -.56;
    group.add(redSeam);

    const backRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, .012, 5, 110),
      new THREE.MeshBasicMaterial({ color: 0x75878e, transparent: true, opacity: .28 })
    );
    backRing.position.z = -1.15;
    group.add(backRing);

    group.position.set(0, .1, 0);
    group.rotation.set(.035, -.2, .02);
    group.scale.setScalar(1.72);
    group.userData.targetScale = 1.72;
    group.userData.targetY = .1;
    group.userData.targetZ = 0;
    scene.add(group);
    logo = group;
  }

  function portalTexture(index, key) {
    const surface = document.createElement("canvas");
    surface.width = 256; surface.height = 420;
    const ctx = surface.getContext("2d");
    const palettes = {
      shop:["#6e6650","#222923"], games:["#657b87","#17272f"],
      multiplayer:["#607c77","#152725"], social:["#6d6975","#24222c"],
      settings:["#758080","#1d292c"]
    };
    const colors = palettes[key] || palettes.games;
    const grad = ctx.createLinearGradient(0,0,256,420);
    grad.addColorStop(0,colors[0]); grad.addColorStop(1,colors[1]);
    ctx.fillStyle=grad; ctx.fillRect(0,0,256,420);
    const halo=ctx.createRadialGradient(128,175,4,128,175,180);
    halo.addColorStop(0,"rgba(232,240,240,.24)");halo.addColorStop(1,"rgba(0,0,0,0)");
    ctx.fillStyle=halo;ctx.fillRect(0,0,256,420);
    ctx.strokeStyle="rgba(235,243,242,.2)";ctx.lineWidth=2;
    for(let i=0;i<7;i++){ctx.beginPath();ctx.moveTo(i*46-60,0);ctx.lineTo(i*46+90,420);ctx.stroke();}
    ctx.strokeStyle="rgba(235,243,242,.26)";ctx.strokeRect(16,16,224,388);
    ctx.fillStyle="rgba(240,245,242,.2)";ctx.font="bold 95px Arial";ctx.textAlign="center";
    const symbols={shop:"◇",games:"▣",multiplayer:"◎",social:"◉",settings:"⚙"};
    ctx.fillText(symbols[key]||"◇",128,235);
    for(let i=0;i<36;i++){ctx.fillStyle=i%3?"rgba(255,255,255,.14)":"rgba(0,0,0,.13)";ctx.fillRect(Math.random()*256,Math.random()*420,1+Math.random()*3,1+Math.random()*3);}
    const texture=new THREE.CanvasTexture(surface);
    texture.colorSpace=THREE.SRGBColorSpace;
    return texture;
  }

  function createPortalModel(portal, index) {
    const group = new THREE.Group();
    const colorMap = {
      shop:0xb7a77e,games:0x9fb8c4,multiplayer:0x9bbab0,
      social:0xb6a9c1,settings:0xa9b8b6
    };
    const accent = colorMap[portal.key] || 0xa8b7bc;
    const metal = new THREE.MeshStandardMaterial({ color:0x5c686d, metalness:.72, roughness:.4 });
    const trim = new THREE.MeshStandardMaterial({ color:accent, metalness:.5, roughness:.36, emissive:accent, emissiveIntensity:.07 });
    const inner = new THREE.MeshBasicMaterial({ map:portalTexture(index,portal.key), transparent:false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.04,.045,8,64),trim);
    ring.scale.y=1.52;
    group.add(ring);

    const backing = new THREE.Mesh(new THREE.PlaneGeometry(1.92,3.05),inner);
    backing.position.z=-.08;
    group.add(backing);

    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(.13,3.16,.22),metal);
    leftPost.position.set(-1.03,0,0);
    const rightPost = leftPost.clone();
    rightPost.position.x=1.03;
    group.add(leftPost,rightPost);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.18,.15,.28),metal);
    cap.position.y=1.55;
    group.add(cap);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.35,1.5,.16,32),metal);
    base.position.y=-1.7;
    group.add(base);
    const baseLight = new THREE.Mesh(new THREE.TorusGeometry(1.15,.016,5,48),trim);
    baseLight.rotation.x=Math.PI/2;
    baseLight.position.y=-1.59;
    group.add(baseLight);

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(.12,0),
      new THREE.MeshStandardMaterial({color:accent,emissive:accent,emissiveIntensity:.65,metalness:.55,roughness:.28})
    );
    core.position.set(0,.1,.12);
    group.add(core);

    group.position.set((index-2)*2.4,-.05,-6.6);
    group.visible = false;
    group.userData.targetX=(index-2)*2.4;
    group.userData.targetZ=-6.6;
    group.userData.targetScale=.67;
    group.userData.core=core;
    scene.add(group);
    portalModels.push(group);
  }

  function createEnvironment() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x080b0e);
    scene.fog = new THREE.FogExp2(0x080b0e,.038);
    camera = new THREE.PerspectiveCamera(43,window.innerWidth/window.innerHeight,.1,80);
    camera.position.set(0,0,8.3);
    camera.lookAt(0,0,0);

    renderer = new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:"low-power",depth:true,stencil:false});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));
    renderer.setSize(window.innerWidth,window.innerHeight,false);
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.08;

    scene.add(new THREE.HemisphereLight(0xcbd5d7,0x11191d,1.12));
    const key=new THREE.DirectionalLight(0xe9eff0,2.7);
    key.position.set(-3.8,5.5,7);
    scene.add(key);
    const cool=new THREE.PointLight(0x819ca5,20,24,2);
    cool.position.set(4,1,1);
    scene.add(cool);
    const warm=new THREE.PointLight(0x713034,6,15,2);
    warm.position.set(-4,-1,-2);
    scene.add(warm);

    createLogo();

    const floor=new THREE.GridHelper(70,70,0x64767d,0x34454c);
    floor.position.y=-2.3;
    floor.material.transparent=true;
    floor.material.opacity=.14;
    scene.add(floor);

    for(let i=0;i<8;i++){
      const x=(i<4?-1:1)*(5.4+Math.random()*3);
      const z=-3.5-(i%4)*3.5;
      const pillar=new THREE.Mesh(
        new THREE.BoxGeometry(.18,3.4+Math.random()*2,.18),
        new THREE.MeshStandardMaterial({color:0x2e3a40,metalness:.55,roughness:.5})
      );
      pillar.position.set(x,-.2,z);
      scene.add(pillar);
      ambientObjects.push(pillar);
    }

    const particleCount=115;
    const positions=new Float32Array(particleCount*3);
    for(let i=0;i<particleCount;i++){
      positions[i*3]=(Math.random()-.5)*25;
      positions[i*3+1]=(Math.random()-.5)*12;
      positions[i*3+2]=-Math.random()*22-1;
    }
    const particleGeometry=new THREE.BufferGeometry();
    particleGeometry.setAttribute("position",new THREE.BufferAttribute(positions,3));
    const particles=new THREE.Points(
      particleGeometry,
      new THREE.PointsMaterial({color:0xa9b7bc,size:.025,transparent:true,opacity:.53,sizeAttenuation:true})
    );
    scene.add(particles);
    ambientObjects.push(particles);

    portals.forEach(createPortalModel);
    resizeScene();
    window.addEventListener("resize",resizeScene);
    window.addEventListener("pointermove",event=>{
      pointerX=(event.clientX/window.innerWidth-.5)*2;
      pointerY=(event.clientY/window.innerHeight-.5)*2;
    },{passive:true});
    canvas.addEventListener("webglcontextlost",event=>{
      event.preventDefault();
      document.body.classList.add("no-three");
      if(renderer)renderer.dispose();
      renderer=null;
    });
    animateScene();
  }

  function resizeScene() {
    if(!renderer||!camera)return;
    camera.aspect=window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));
    renderer.setSize(window.innerWidth,window.innerHeight,false);
    updateDeck();
  }

  function animateScene(timestamp=0) {
    rafId=requestAnimationFrame(animateScene);
    if(timestamp-lastRender<32)return;
    lastRender=timestamp;
    const t=timestamp*.001;
    if(logo){
      const scale=logo.scale.x;
      const targetScale=logo.userData.targetScale??1.72;
      logo.scale.setScalar(scale+(targetScale-scale)*.055);
      logo.position.y+=( (logo.userData.targetY??.1)-logo.position.y)*.05;
      logo.position.z+=( (logo.userData.targetZ??0)-logo.position.z)*.05;
      if(mode==="hero"){
        logo.rotation.y=-.2+Math.sin(t*.24)*.04+pointerX*.045;
        logo.rotation.x=.035+Math.sin(t*.19)*.018+pointerY*.025;
      }else{
        logo.rotation.y+=(.06-logo.rotation.y)*.025;
      }
    }
    portalModels.forEach((model,index)=>{
      const targetX=model.userData.targetX??model.position.x;
      const targetZ=model.userData.targetZ??model.position.z;
      const targetScale=model.userData.targetScale??.67;
      model.position.x+=(targetX-model.position.x)*.075;
      model.position.z+=(targetZ-model.position.z)*.075;
      model.position.y=-.04+Math.sin(t*.8+index*.7)*.035;
      model.scale.setScalar(model.scale.x+(targetScale-model.scale.x)*.07);
      model.rotation.y=Math.sin(t*.3+index)*.035;
      if(model.userData.core)model.userData.core.rotation.y=t*.5+index;
    });
    if(camera){
      const targetX=mode==="hero"?pointerX*.16:pointerX*.06;
      camera.position.x+=(targetX-camera.position.x)*.025;
      camera.position.y+=(mode==="hero"?pointerY*.08:0-camera.position.y)*.02;
      camera.lookAt(0,0,mode==="hero"?0:-6.4);
    }
    if(renderer&&["hero","entering","menu","opening"].includes(mode))renderer.render(scene,camera);
  }

  try{
    if(THREE)createEnvironment();
    else document.body.classList.add("no-three");
  }catch(error){
    console.warn("Three.js scene failed; using CSS cards.",error);
    document.body.classList.add("no-three");
    if(renderer)renderer.dispose();
    renderer=null;
  }

  updateDeck();

  window.addEventListener("pagehide",()=>{
    if(rafId)cancelAnimationFrame(rafId);
    if(renderer)renderer.dispose();
  });
})();