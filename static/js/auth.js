(() => {
  "use strict";

  const canvas = document.getElementById("pixelWorld");
  const ctx = canvas?.getContext("2d");
  const form = document.getElementById("authForm");
  const actionInput = document.getElementById("authAction");
  const loginTab = document.getElementById("loginTab");
  const registerTab = document.getElementById("registerTab");
  const title = document.getElementById("formTitle");
  const subtitle = document.getElementById("formSubtitle");
  const submitText = document.getElementById("submitText");
  const footnote = document.getElementById("formFootnote");
  const username = document.getElementById("username");
  const password = document.getElementById("password");
  const togglePassword = document.getElementById("togglePassword");
  const submitButton = document.getElementById("authSubmit");

  function setMode(mode) {
    const registering = mode === "register";
    actionInput.value = registering ? "register" : "login";
    loginTab.classList.toggle("active", !registering);
    registerTab.classList.toggle("active", registering);
    loginTab.setAttribute("aria-selected", String(!registering));
    registerTab.setAttribute("aria-selected", String(registering));
    title.textContent = registering ? "A new journey." : "Welcome back.";
    subtitle.textContent = registering ? "Let's make a place for you." : "Pick up where you left off.";
    submitText.textContent = registering ? "CREATE ACCOUNT" : "CONTINUE";
    footnote.textContent = registering ? "Your adventure starts here." : "Your save data is right where you left it.";
    username.placeholder = registering ? "Choose a username" : "Your username";
    username.autocomplete = registering ? "username" : "username";
    password.autocomplete = registering ? "new-password" : "current-password";
    if (password.type === "text") {
      password.type = "password";
      togglePassword.textContent = "SHOW";
      togglePassword.setAttribute("aria-label", "Show password");
      togglePassword.setAttribute("aria-pressed", "false");
    }
  }

  loginTab?.addEventListener("click", () => setMode("login"));
  registerTab?.addEventListener("click", () => setMode("register"));

  togglePassword?.addEventListener("click", () => {
    const reveal = password.type === "password";
    password.type = reveal ? "text" : "password";
    togglePassword.textContent = reveal ? "HIDE" : "SHOW";
    togglePassword.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
    togglePassword.setAttribute("aria-pressed", String(reveal));
  });

  form?.addEventListener("submit", () => {
    if (!form.reportValidity()) return;
    submitButton.disabled = true;
    submitText.textContent = actionInput.value === "register" ? "MAKING SAVE..." : "LOADING...";
  });

  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  function tree(x, y, scale, colorA, colorB) {
    const s = scale;
    rect(x + 4*s, y + 18*s, 3*s, 13*s, "#493f35");
    rect(x + 1*s, y + 11*s, 9*s, 4*s, colorA);
    rect(x + 3*s, y + 6*s, 7*s, 5*s, colorA);
    rect(x + 5*s, y + 1*s, 4*s, 6*s, colorA);
    rect(x + 1*s, y + 12*s, 3*s, 3*s, colorB);
    rect(x + 6*s, y + 7*s, 3*s, 3*s, colorB);
    rect(x + 2*s, y + 18*s, 2*s, 12*s, "#2e3a32");
  }

  function drawWorld() {
    // Pixel sky and distant ridge.
    rect(0, 0, W, H, "#1b3540");
    rect(0, 0, W, 66, "#203d49");
    rect(0, 66, W, 25, "#2a4850");
    rect(0, 90, W, 30, "#304c4b");
    rect(0, 120, W, 60, "#162e34");

    // Stars.
    const stars = [[12,13],[27,27],[45,11],[67,24],[88,12],[111,31],[132,14],[152,23],[175,10],[199,28],[224,15],[36,48],[91,52],[187,47],[214,57]];
    stars.forEach(([x,y],i) => {
      rect(x,y,i%3===0?2:1,i%3===0?2:1,i%4===0?"#ecd39a":"#c9d5bb");
    });

    // Moon, square-edged and soft.
    rect(177, 22, 17, 17, "#e4d4a5");
    rect(174, 25, 23, 11, "#e4d4a5");
    rect(180, 19, 11, 23, "#e4d4a5");
    rect(184, 23, 5, 5, "#d3c396");
    rect(197, 24, 2, 2, "#e4d4a5");

    // Layered hills.
    rect(0, 76, 29, 20, "#34524c"); rect(12, 68, 38, 28, "#34524c");
    rect(25, 82, 42, 17, "#3c5a4e"); rect(59, 73, 38, 25, "#34524c");
    rect(86, 82, 44, 18, "#3d5b4e"); rect(119, 72, 46, 27, "#34524c");
    rect(161, 81, 35, 19, "#3c594d"); rect(190, 72, 50, 28, "#34524c");
    rect(0, 96, 240, 13, "#304a40");

    // Quiet lake and low bank.
    rect(0, 111, W, 42, "#24414a");
    rect(0, 110, W, 3, "#59705c");
    rect(10, 119, 44, 1, "#658071"); rect(21, 126, 21, 1, "#536f6a");
    rect(160, 116, 55, 1, "#607c75"); rect(185, 131, 28, 1, "#4d6a66");
    rect(113, 116, 31, 2, "#7a8060"); rect(121, 121, 18, 1, "#d0b77c");
    rect(0, 150, W, 30, "#172d31");
    rect(0, 149, W, 3, "#354a3c");

    // Cabin roof silhouette and timber walls.
    rect(76, 75, 70, 4, "#463e35");
    rect(70, 80, 82, 7, "#4c4538");
    rect(80, 87, 62, 34, "#916c4a");
    rect(75, 91, 72, 31, "#a47b51");
    rect(72, 95, 8, 26, "#72563f");
    rect(143, 95, 7, 26, "#72563f");
    rect(76, 121, 74, 5, "#473d31");
    rect(91, 94, 11, 14, "#e4bf79");
    rect(93, 96, 7, 10, "#ffe1a0");
    rect(118, 94, 11, 14, "#e4bf79");
    rect(120, 96, 7, 10, "#ffe1a0");
    rect(106, 106, 12, 20, "#4f4135");
    rect(110, 112, 3, 3, "#d6b36e");
    rect(105, 86, 14, 4, "#c18d57");
    rect(85, 84, 8, 3, "#d09b5f");
    rect(130, 84, 8, 3, "#d09b5f");
    // Chimney and warm smoke puffs.
    rect(128, 69, 8, 14, "#6b5844"); rect(126, 67, 12, 3, "#80684d");
    rect(131, 61, 5, 3, "#687d79"); rect(136, 56, 4, 3, "#617875");
    rect(139, 51, 4, 2, "#536d6c");

    // Small porch and steps.
    rect(99, 126, 31, 4, "#76563c");
    rect(94, 130, 40, 3, "#614b38");
    rect(101, 133, 26, 3, "#514331");

    // Pine trees framing the cabin.
    tree(22, 75, 2, "#29463c", "#49654b");
    tree(42, 88, 1, "#35533f", "#5c744e");
    tree(180, 79, 2, "#29463c", "#49654b");
    tree(204, 86, 1, "#36543e", "#5c744e");
    tree(5, 104, 2, "#203b34", "#405a43");
    tree(223, 103, 2, "#203b34", "#405a43");

    // Foreground grasses, stepping stones and lantern.
    rect(55, 139, 4, 3, "#71835a"); rect(66, 145, 3, 4, "#839261");
    rect(157, 139, 4, 3, "#71835a"); rect(169, 146, 3, 4, "#839261");
    rect(103, 139, 8, 3, "#9b8c68"); rect(111, 145, 10, 3, "#8a8063");
    rect(119, 151, 13, 3, "#746f59"); rect(129, 157, 18, 3, "#5b604d");
    rect(151, 162, 25, 3, "#4c5747");
    rect(154, 139, 4, 7, "#5d5139"); rect(152, 137, 8, 4, "#d4a45d");
    rect(154, 139, 4, 3, "#ffe0a0");

    // Fireflies and window warmth.
    [[18,134],[35,123],[58,157],[71,135],[165,126],[193,144],[214,133],[143,155]].forEach(([x,y],i) => {
      rect(x,y,2,2,i%2?"#eacb83":"#c6d49a");
    });
    // Reflected cabin light on the water.
    rect(92, 130, 35, 1, "#b58b5a");
    rect(100, 133, 25, 1, "#8b7b58");
    rect(108, 136, 17, 1, "#6a725b");
    rect(116, 140, 9, 1, "#586c5e");
    rect(122, 144, 5, 1, "#4c625a");

    // A tiny traveller on the path.
    rect(65, 143, 5, 5, "#c78f62");
    rect(64, 142, 7, 3, "#4a4036");
    rect(64, 149, 7, 8, "#637c68");
    rect(63, 157, 3, 5, "#3c3931"); rect(68, 157, 3, 5, "#3c3931");
    rect(72, 150, 2, 5, "#dbb16a");
  }

  drawWorld();
})();