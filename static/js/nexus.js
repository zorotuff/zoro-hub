(() => {
  const stage = document.getElementById("portalStage");
  const cards = Array.from(document.querySelectorAll(".portal-card"));
  const currentLabel = document.getElementById("currentCount");
  const total = cards.length;
  let active = 0, wheelLocked = false, touchStart = null;

  function render() {
    cards.forEach((card, index) => {
      const delta = (index - active + total) % total;
      card.classList.remove("is-active", "is-before", "is-after", "is-hidden");
      if (delta === 0) card.classList.add("is-active");
      else if (delta === 1) card.classList.add("is-after");
      else if (delta === total - 1) card.classList.add("is-before");
      else card.classList.add("is-hidden");
      card.setAttribute("aria-hidden", delta === 0 ? "false" : "true");
    });
    if (currentLabel) currentLabel.textContent = String(active + 1).padStart(2, "0");
  }
  function move(step) {
    active = (active + step + total) % total;
    render();
  }
  document.getElementById("portalPrev")?.addEventListener("click", () => move(-1));
  document.getElementById("portalNext")?.addEventListener("click", () => move(1));
  stage?.addEventListener("wheel", event => {
    if (Math.abs(event.deltaY) < 12 || wheelLocked) return;
    event.preventDefault();
    move(event.deltaY > 0 ? 1 : -1);
    wheelLocked = true;
    window.setTimeout(() => { wheelLocked = false; }, 620);
  }, { passive: false });
  document.addEventListener("keydown", event => {
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    if (event.key === "ArrowDown" || event.key === "ArrowRight" || event.key === "PageDown") { event.preventDefault(); move(1); }
    if (event.key === "ArrowUp" || event.key === "ArrowLeft" || event.key === "PageUp") { event.preventDefault(); move(-1); }
  });
  stage?.addEventListener("touchstart", event => { touchStart = { x: event.changedTouches[0].clientX, y: event.changedTouches[0].clientY }; }, { passive: true });
  stage?.addEventListener("touchend", event => {
    if (!touchStart) return;
    const dx = event.changedTouches[0].clientX - touchStart.x;
    const dy = event.changedTouches[0].clientY - touchStart.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 42) move((Math.abs(dx) > Math.abs(dy) ? dx : dy) < 0 ? 1 : -1);
    touchStart = null;
  }, { passive: true });

  const menuButton = document.getElementById("menuButton");
  const menu = document.getElementById("mobileMenu");
  menuButton?.addEventListener("click", () => {
    const open = menu.hidden;
    menu.hidden = !open;
    menuButton.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", event => {
    if (menu && !menu.hidden && !menu.contains(event.target) && !menuButton?.contains(event.target)) {
      menu.hidden = true;
      menuButton?.setAttribute("aria-expanded", "false");
    }
  });
  render();
})();