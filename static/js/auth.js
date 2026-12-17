(() => {
  "use strict";
  const form = document.getElementById("authForm");
  const action = document.getElementById("authAction");
  const title = document.getElementById("formTitle");
  const switchButton = document.getElementById("modeSwitch");
  const submitText = document.getElementById("submitText");
  const submitButton = document.getElementById("submitButton");
  const password = document.getElementById("password");
  const togglePassword = document.getElementById("togglePassword");
  let registering = false;

  function setMode(next) {
    registering = Boolean(next);
    action.value = registering ? "register" : "login";
    title.textContent = registering ? "REGISTER" : "LOGIN";
    submitText.textContent = registering ? "JOIN!" : "PLAY!";
    switchButton.innerHTML = registering
      ? 'ALREADY A PLAYER? <span>LOG IN</span>'
      : 'NEW PLAYER? <span>CREATE ACCOUNT</span>';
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
})();