(() => {
  "use strict";

  const form = document.getElementById("authForm");
  const action = document.getElementById("authAction");
  const title = document.getElementById("formTitle");
  const switchButton = document.getElementById("modeSwitch");
  const switchText = document.getElementById("modeSwitchText");
  const submitText = document.getElementById("submitText");
  const submitButton = document.getElementById("submitButton");
  const password = document.getElementById("password");
  const togglePassword = document.getElementById("togglePassword");
  const backdrop = document.getElementById("pixelBackdrop");
  const ctx = backdrop?.getContext("2d", { alpha: false });
  let registering = false;

  function setMode(next) {
    registering = Boolean(next);
    action.value = registering ? "register" : "login";
    title.textContent = registering ? "REGISTER" : "LOGIN";
    submitText.textContent = registering ? "JOIN!" : "PLAY!";
    switchText.textContent = registering ? "BACK TO LOGIN" : "CREATE ACCOUNT";
    password.autocomplete = registering ? "new-password" : "current-password";
    password.type = "password";
    togglePassword.textContent = "◉";
    togglePassword.setAttribute("aria-pressed", "false");
    togglePassword.setAttribute("aria-label", "Show password");
  }

  switchButton?.addEventListener("click", () => setMode(!registering));
  togglePassword?.addEventListener("click", () => {
    const show = password.type === "password";
    password.type = show ? "text" : "password";
    togglePassword.textContent = show ? "◎" : "◉";
    togglePassword.setAttribute("aria-pressed", String(show));
    togglePassword.setAttribute("aria-label", show ? "Hide password" : "Show password");
  });

  if (document.body.dataset.initialMode === "register") setMode(true);

  form?.addEventListener("submit", () => {
    if (!form.reportValidity()) return;
    submitButton.disabled = true;
    submitText.textContent = registering ? "SAVING..." : "LOADING...";
  });

  function drawPixelBackdrop() {
    if (!ctx || !backdrop) return;
    const width = Math.max(240, Math.ceil(window.innerWidth / 3));
    const height = Math.max(160, Math.ceil(window.innerHeight / 3));
    backdrop.width = width;
    backdrop.height = height;
    const w = width, h = height;

    const rect = (x, y, rw, rh, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(rw), Math.ceil(rh));
    };

    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, "#dfe7f1");
    gradient.addColorStop(.58, "#c6d3e4");
    gradient.addColorStop(1, "#a7b9d1");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Soft pixel clouds and distant stars.
    const stars = [[.08,.17],[.19,.28],[.31,.12],[.72,.18],[.88,.27],[.94,.1],[.62,.08],[.42,.31]];
    stars.forEach(([x,y],i) => rect(w*x,h*y,i%3?2:3,i%3?2:3,"rgba(255,255,255,.8)"));

    function cloud(x,y,s) {
      const c="#edf2f8";
      rect(x+8*s,y,22*s,5*s,c);
      rect(x,y+5*s,42*s,8*s,c);
      rect(x+5*s,y+13*s,34*s,4*s,"rgba(145,164,190,.22)");
    }
    cloud(w*.11,h*.22,1);
    cloud(w*.72,h*.16,.8);

    // Layered pixel hills.
    rect(0,h*.61,w,h*.12,"#aabdd1");
    rect(0,h*.66,w*.17,h*.07,"#9aafc8");
    rect(w*.13,h*.58,w*.23,h*.14,"#9aafc8");
    rect(w*.39,h*.64,w*.2,h*.09,"#91a8c3");
    rect(w*.61,h*.57,w*.23,h*.16,"#9aafc8");
    rect(w*.83,h*.64,w*.17,h*.09,"#91a8c3");

    // Forest on both sides, leaving the centre quiet for the console.
    function pine(x,y,s,color,shade) {
      rect(x+4*s,y+17*s,5*s,17*s,"#58697b");
      rect(x+1*s,y+10*s,11*s,9*s,color);
      rect(x+3*s,y+4*s,8*s,9*s,color);
      rect(x+5*s,y,5*s,7*s,shade);
      rect(x+1*s,y+12*s,4*s,5*s,shade);
    }
    const treeRows=[
      [w*.03,h*.55,1.5],[w*.1,h*.59,1],[w*.2,h*.63,.8],
      [w*.8,h*.6,1],[w*.89,h*.55,1.45],[w*.96,h*.62,.9],
      [w*.04,h*.72,.9],[w*.92,h*.72,.85]
    ];
    treeRows.forEach(([x,y,s],i)=>pine(x,y,s,i%2?"#6c8790":"#5e7d82",i%2?"#89a0a1":"#7e9999"));

    // Quiet foreground with a path leading toward the centre.
    rect(0,h*.79,w,h*.21,"#879db5");
    rect(0,h*.79,w,h*.025,"#d9e2ec");
    rect(w*.39,h*.79,w*.22,h*.04,"#9eafc1");
    rect(w*.44,h*.83,w*.14,h*.035,"#adbdcd");
    rect(w*.47,h*.87,w*.08,h*.035,"#bac8d6");
    rect(0,h*.94,w,h*.06,"#798da7");

    // Tiny pixel flowers and little stone clusters.
    for (let i=0;i<16;i++) {
      const x=(i/16)*w+((i%3)*3), y=h*(.83+((i%4)*.025));
      rect(x,y,2,3,i%2?"#f0d6a1":"#e7edf1");
      rect(x+2,y+2,2,2,"#6b8a81");
    }
    for (let i=0;i<10;i++) rect(w*.08+i*w*.09,h*(.9+(i%2)*.018),5,2,"rgba(55,73,99,.24)");
  }

  drawPixelBackdrop();
  let resizeFrame = 0;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(drawPixelBackdrop);
  }, { passive: true });
})();