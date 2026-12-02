"use strict";

const status = document.getElementById("copy-status");
for (const button of document.querySelectorAll("button[data-copy]")) {
  const field = document.getElementById(button.dataset.copy);
  if (!(field instanceof HTMLInputElement) || !status) continue;
  button.hidden = false;
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(field.value);
      status.textContent = "幻境コード " + field.value + " をコピーしました。";
    } catch {
      field.focus();
      field.select();
      field.setSelectionRange(0, field.value.length);
      status.textContent = "コードを選択しました。端末のコピー操作でコピーしてください。";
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
