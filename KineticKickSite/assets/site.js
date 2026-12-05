"use strict";

const status = document.getElementById("copy-status");
for (const button of document.querySelectorAll("button[data-copy]")) {
  const field = document.getElementById(button.dataset.copy);
  if (!field || !status) continue;
  const getCode = () => field instanceof HTMLInputElement ? field.value : field.textContent.trim();
  const selectCode = () => {
    field.focus();
    if (field instanceof HTMLInputElement) {
      field.select();
      field.setSelectionRange(0, field.value.length);
    } else {
      const selection = window.getSelection();
      if (!selection) return;
      const range = document.createRange();
      range.selectNodeContents(field);
      selection.removeAllRanges();
      selection.addRange(range);
    }
  };
  button.hidden = false;
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(getCode());
      status.textContent = (status.dataset.copied || "コピーしました：") + getCode();
    } catch {
      selectCode();
      status.textContent = status.dataset.fallback || "コードを選択してコピーしてください。";
    } finally {
      button.disabled = false;
    }
  });
}

const roles = Array.from(document.querySelectorAll("details.role"));
const controls = document.getElementById("role-controls");
if (controls && roles.length) {
  const openButton = controls.querySelector('[data-role-action="open"]');
  const closeButton = controls.querySelector('[data-role-action="close"]');
  if (openButton && closeButton) {
    const updateControls = () => {
      openButton.disabled = roles.every(role => role.open);
      closeButton.disabled = roles.every(role => !role.open);
    };
    openButton.addEventListener("click", () => {
      for (const role of roles) role.open = true;
      updateControls();
    });
    closeButton.addEventListener("click", () => {
      for (const role of roles) role.open = false;
      updateControls();
    });
    for (const role of roles) role.addEventListener("toggle", updateControls);
    controls.hidden = false;
    updateControls();
  }
}
function revealLinkedRole() {
  let id;
  try {
    id = decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return;
  }
  const target = document.getElementById(id);
  const role = target?.closest("details.role");
  if (role) role.open = true;
}
revealLinkedRole();
window.addEventListener("hashchange", revealLinkedRole);
