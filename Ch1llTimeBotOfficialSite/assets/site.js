import { createPromptBundle, MESSAGE_LIMIT } from "./prompt-composer.mjs?v=V26.12.14.2325";

(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const installGateConfig = Object.freeze({
    passwordDigest: "c35e9f6f37b9131af68ab0d3a297e5314ab26e90a688eab3bf8ffc80a5f96529",
    invite: "aHR0cHM6Ly9kaXNjb3JkLmNvbS9vYXV0aDIvYXV0aG9yaXplP2NsaWVudF9pZD0xNTA0MDQzMDExODg0MTg3NjU5JnBlcm1pc3Npb25zPTgmaW50ZWdyYXRpb25fdHlwZT0wJnNjb3BlPWJvdCthcHBsaWNhdGlvbnMuY29tbWFuZHM="
  });
  const legacyPages = {
    overview: "guide.html",
    strengths: "features.html#features",
    "strengths-title": "features.html#features",
    features: "features.html#features",
    "features-title": "features.html#features",
    "feature-chat": "features.html#feature-chat",
    "feature-search": "features.html#feature-search",
    "feature-context": "features.html#feature-context",
    "feature-memory": "features.html#feature-memory",
    "feature-files": "features.html#feature-files",
    "feature-other": "features.html#feature-other",
    examples: "guide.html#examples",
    "examples-title": "guide.html#examples",
    "document-demo": "guide.html#document-demo",
    "question-studio": "guide.html#question-studio",
    composer: "guide.html#composer",
    "studio-topic": "guide.html#studio-topic",
    "studio-input-help": "guide.html#studio-input-help",
    "studio-options": "guide.html#studio-options",
    "studio-conditions": "guide.html#studio-conditions",
    "studio-format": "guide.html#studio-format",
    "studio-mode": "guide.html#question-studio",
    modes: "guide.html#tips",
    "studio-verify": "guide.html#studio-verify",
    "studio-reference": "guide.html#studio-reference",
    "studio-output": "guide.html#studio-output",
    "copy-generated": "guide.html#copy-generated",
    "studio-fallback": "guide.html#question-studio",
    system: "features.html#system",
    "system-title": "features.html#system",
    "how-to": "setup.html#install",
    "how-title": "setup.html#install",
    install: "setup.html#install",
    "install-notice": "setup.html#install",
    trust: "faq.html#troubleshooting",
    "trust-title": "faq.html#troubleshooting",
    tips: "guide.html#tips",
    troubleshooting: "faq.html#troubleshooting",
    faq: "faq.html#faq",
    "faq-title": "faq.html#faq",
    "faq-search": "faq.html#faq-search",
    "faq-status": "faq.html#faq",
    "faq-list": "faq.html#faq-list",
    "faq-start": "faq.html#faq-start",
    "faq-memory": "faq.html#faq-memory",
    "faq-setup": "faq.html#faq-setup",
    "faq-empty": "faq.html#faq-search",
    legal: "legal.html#legal",
    "legal-title": "legal.html#legal",
    terms: "legal.html#terms",
    privacy: "legal.html#privacy",
    disclaimer: "legal.html#disclaimer",
    "service-info": "legal.html#service-info",
    operator: "legal.html#operator",
    ip: "legal.html#ip"
  };

  function hashId(hash) {
    if (!hash || hash === "#") return "";
    try {
      return decodeURIComponent(hash.slice(1));
    } catch (_) {
      return hash.slice(1);
    }
  }

  function redirectLegacyLink() {
    const isHome = /(?:\/|\/index\.html)$/u.test(window.location.pathname);
    const isGuide = /\/guide\.html$/u.test(window.location.pathname);
    const id = hashId(window.location.hash);
    if ((!isHome && !isGuide) || !id || document.getElementById(id)) return false;
    if (!Object.hasOwn(legacyPages, id)) return false;
    const destination = new URL(legacyPages[id], window.location.href);
    if (isGuide) {
      if (destination.pathname !== window.location.pathname) return false;
      window.history.replaceState(window.history.state, "", destination.href);
      return false;
    }
    window.location.replace(destination.href);
    return true;
  }

  if (redirectLegacyLink()) return;

  const toast = $("#toast");
  let toastTimer;

  function announce(message, failed) {
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.hidden = true;
    }, failed ? 8000 : 3500);
  }

  function copyWithSelection(text) {
    const previousFocus = document.activeElement;
    const selection = window.getSelection();
    const ranges = selection
      ? Array.from({ length: selection.rangeCount }, (_, index) => selection.getRangeAt(index).cloneRange())
      : [];
    const field = document.createElement("textarea");
    field.value = text;
    field.readOnly = true;
    field.tabIndex = -1;
    field.setAttribute("aria-hidden", "true");
    Object.assign(field.style, {
      position: "fixed", top: "0", left: "0", opacity: "0",
      pointerEvents: "none", fontSize: "16px"
    });
    document.body.append(field);
    try {
      field.focus({ preventScroll: true });
      field.select();
      field.setSelectionRange(0, field.value.length);
      return document.execCommand("copy");
    } finally {
      field.remove();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
      if (selection) {
        selection.removeAllRanges();
        for (const range of ranges) selection.addRange(range);
      }
    }
  }

  async function copyText(text) {
    if (!text) return;
    let copied = false;
    if (window.isSecureContext && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch (_) {
        // Try the selection method when clipboard permission is unavailable.
      }
    }
    if (!copied) {
      try {
        copied = copyWithSelection(text);
      } catch (_) {
        copied = false;
      }
    }
    announce(
      copied
        ? "コピーしました。Discordに貼り付けて使えます。"
        : "コピーできませんでした。表示された文章を選択してコピーしてください。",
      !copied
    );
  }

  function initializeInstallGate() {
    /*
     * おめでとうございます。
     * 隠し実績「ちるたいむの裏側」を解除しました。
     *
     * ここは鉄壁の金庫ではなく、開発中につき「ちょっと待ってね」の扉です。
     * なお、実績解除による導入権限の付与はありません。
     * 気になったら、扉をすり抜ける前に開発者へひと声どうぞ。
     * お茶を用意して、お待ちしています。
     *
     * — Ch1llTime / いちごみるく
     */
    const triggers = $$("[data-install-gate]");
    if (!triggers.length) return;
    const dialog = document.createElement("dialog");
    if (typeof dialog.showModal !== "function") return;
    dialog.id = "install-dialog";
    dialog.className = "install-dialog";
    dialog.setAttribute("aria-labelledby", "install-dialog-title");
    dialog.setAttribute("aria-describedby", "install-description");
    dialog.innerHTML = `
      <div class="install-dialog-content">
        <div class="install-dialog-heading">
          <div><p class="small">現在開発中</p><h2 id="install-dialog-title">ちるたいむの導入</h2></div>
          <button type="button" class="install-close" data-install-close aria-label="閉じる">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
          </button>
        </div>
        <p id="install-description">開発者から案内された導入パスワードを入力してください。</p>
        <form id="install-form" novalidate>
          <div class="field">
            <label for="install-password">導入パスワード</label>
            <div class="install-password-row">
              <input id="install-password" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="256" required autofocus aria-describedby="install-help" placeholder="パスワードを入力">
              <button type="button" class="reset" id="install-password-toggle" aria-controls="install-password" aria-pressed="false" aria-label="パスワードを表示">表示</button>
            </div>
          </div>
          <p class="install-error" id="install-error" role="alert" aria-atomic="true" hidden></p>
          <button class="button" type="submit" id="install-submit">認証して導入する</button>
          <p class="install-help" id="install-help">パスワードがわからない場合は、開発者にお問い合わせください。</p>
        </form>
        <div class="install-dialog-details">
          <p>Discordの導入画面では「管理者」権限を要求します。<a href="legal.html#terms">利用規約</a>と<a href="legal.html#privacy">プライバシーポリシー</a>をご確認ください。</p>
          <a href="setup.html#how-to">導入手順と設定を確認する</a>
        </div>
      </div>`;
    document.body.append(dialog);
    const form = $("#install-form", dialog);
    const password = $("#install-password", dialog);
    const toggle = $("#install-password-toggle", dialog);
    const submit = $("#install-submit", dialog);
    const error = $("#install-error", dialog);
    let returnFocus = null;
    let operation = 0;
    let busy = false;

    function setBusy(value) {
      busy = value;
      form.setAttribute("aria-busy", String(value));
      password.readOnly = value;
      toggle.disabled = value;
      submit.disabled = value;
      submit.textContent = value ? "確認しています…" : "認証して導入する";
    }

    function clearError() {
      error.textContent = "";
      error.hidden = true;
      password.removeAttribute("aria-invalid");
      password.setAttribute("aria-describedby", "install-help");
    }

    function showError(message, invalidInput = false) {
      error.textContent = message;
      error.hidden = false;
      password.setAttribute("aria-describedby", "install-help install-error");
      if (invalidInput) password.setAttribute("aria-invalid", "true");
    }

    function resetForm() {
      form.reset();
      password.value = "";
      password.type = "password";
      toggle.textContent = "表示";
      toggle.setAttribute("aria-pressed", "false");
      toggle.setAttribute("aria-label", "パスワードを表示");
      clearError();
      setBusy(false);
    }

    function closeGate() {
      operation += 1;
      dialog.close();
      resetForm();
      document.body.classList.remove("install-dialog-open");
      if (returnFocus instanceof HTMLElement && returnFocus.isConnected) {
        returnFocus.focus({ preventScroll: true });
      }
    }

    function openGate(trigger) {
      if (dialog.open) return;
      operation += 1;
      const mobileMenu = trigger.closest(".mobile-nav");
      if (mobileMenu) mobileMenu.open = false;
      returnFocus = mobileMenu ? $("summary", mobileMenu) : trigger;
      resetForm();
      dialog.showModal();
      document.body.classList.add("install-dialog-open");
      password.focus({ preventScroll: true });
    }

    for (const trigger of triggers) {
      trigger.setAttribute("aria-haspopup", "dialog");
      trigger.setAttribute("aria-controls", dialog.id);
      if (trigger instanceof HTMLButtonElement) trigger.disabled = false;
      trigger.addEventListener("click", (event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openGate(trigger);
      });
    }
    const fallback = $("#install-fallback");
    if (fallback) fallback.hidden = true;

    $("[data-install-close]", dialog).addEventListener("click", closeGate);
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeGate();
    });
    let backdropPressed = false;
    function isBackdrop(event) {
      if (event.target !== dialog) return false;
      const bounds = dialog.getBoundingClientRect();
      return event.clientX < bounds.left || event.clientX > bounds.right
        || event.clientY < bounds.top || event.clientY > bounds.bottom;
    }
    dialog.addEventListener("pointerdown", (event) => { backdropPressed = isBackdrop(event); });
    dialog.addEventListener("click", (event) => {
      if (backdropPressed && isBackdrop(event)) closeGate();
      backdropPressed = false;
    });
    // Navigating to details on the current setup page should also dismiss the dialog.
    dialog.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest("a[href]")) closeGate();
    });
    password.addEventListener("input", clearError);
    toggle.addEventListener("click", () => {
      const visible = password.type === "password";
      password.type = visible ? "text" : "password";
      toggle.textContent = visible ? "隠す" : "表示";
      toggle.setAttribute("aria-pressed", String(visible));
      toggle.setAttribute("aria-label", visible ? "パスワードを隠す" : "パスワードを表示");
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (busy || !dialog.open) return;
      clearError();
      if (!password.value) {
        showError("パスワードを入力してください。", true);
        password.focus();
        return;
      }
      if (!/^[a-f0-9]{64}$/u.test(installGateConfig.passwordDigest)) {
        showError("現在、導入を準備しています。開発者にお問い合わせください。");
        return;
      }
      if (!window.crypto?.subtle) {
        showError("この環境では確認できません。公式サイトを最新のブラウザで開き直してください。");
        return;
      }
      const currentOperation = ++operation;
      setBusy(true);
      try {
        const bytes = new TextEncoder().encode(password.value);
        const hash = await window.crypto.subtle.digest("SHA-256", bytes);
        if (currentOperation !== operation || !dialog.open) return;
        const digest = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
        if (digest !== installGateConfig.passwordDigest) {
          showError("パスワードが正しくありません。", true);
          password.focus();
          password.select();
          return;
        }
        password.value = "";
        window.location.assign(window.atob(installGateConfig.invite));
      } catch (_) {
        if (currentOperation === operation && dialog.open) {
          showError("確認できませんでした。もう一度お試しください。");
        }
      } finally {
        if (currentOperation === operation) setBusy(false);
      }
    });
    window.addEventListener("pagehide", () => {
      if (dialog.open) closeGate();
      else resetForm();
    });
  }

  function initializeMobileMenu() {
    const container = $(".mobile-nav");
    if (!container) return;
    const mobile = container.tagName === "DETAILS" ? container : $("details", container);
    if (!mobile) return;
    const summary = $("summary", mobile);
    const mobileViewport = window.matchMedia("(max-width: 960px)");

    function closeMenu() {
      const active = document.activeElement;
      const desktop = !mobileViewport.matches;
      const focusWillBeHidden = mobile.contains(active) && (desktop || !summary.contains(active));
      mobile.open = false;
      if (!focusWillBeHidden) return;
      const activeLink = active.closest("a[href]");
      const desktopLink = activeLink && $$(".nav a[href]").find((link) => link.href === activeLink.href);
      const target = desktop ? desktopLink || $(".header .brand") : summary;
      target?.focus({ preventScroll: true });
    }

    mobile.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest("a[href]")) closeMenu();
    });
    mobile.addEventListener("focusout", () => {
      window.requestAnimationFrame(() => {
        if (mobile.open && !mobile.contains(document.activeElement)) closeMenu();
      });
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !mobile.open) return;
      event.preventDefault();
      closeMenu();
    });
    document.addEventListener("click", (event) => {
      if (mobile.open && !mobile.contains(event.target)) closeMenu();
    });
    const syncViewport = () => {
      if (!mobileViewport.matches) closeMenu();
    };
    mobileViewport.addEventListener("change", syncViewport);
    syncViewport();
  }

  function initializeComposer(form) {
    const fields = {
      topic: $("#studio-topic", form),
      reference: $("#studio-reference", form),
      conditions: $("#studio-conditions", form),
      format: $("#studio-format", form),
      verify: $("#studio-verify", form)
    };
    const options = $("#studio-options", form);
    const initialOptionsOpen = options.open;
    const output = $("#studio-output", form);
    const count = $("#studio-count", form);
    const deliveryNote = $("#studio-delivery-note", form);
    const attachmentInfo = $("#studio-attachment-info", form);
    const download = $("#studio-download", form);
    const copyGenerated = $("#copy-generated", form);
    const presetButtons = $$("[data-preset]", form);
    const number = new Intl.NumberFormat("ja-JP");
    let prompt = "";
    let downloadUrl = "";
    const presets = {
      research: {
        topic: "最近のAIの話題を、公式情報を中心に調べて整理して",
        reference: "", conditions: "", format: "要点を3つ、箇条書きで",
        verify: true
      },
      plan: {
        topic: "6人で30分ほど楽しめる交流イベントを3つ考えて",
        reference: "", conditions: "準備する道具は少なめ", format: "各案の内容と進め方を短く",
        verify: false
      },
      write: {
        topic: "次のお知らせを、短く丁寧な文章に整えて",
        reference: "土曜日の21時から交流会を開きます。初めての方も気軽に参加してください。",
        conditions: "", format: "短く丁寧に", verify: false
      },
      learn: {
        topic: "生成AIの仕組みを、身近なたとえで説明して",
        reference: "", conditions: "", format: "初心者向けに、専門用語には説明を添えて",
        verify: false
      },
      document: {
        topic: "添付した資料の要点と、確認が必要な点を整理して",
        reference: "", conditions: "", format: "要点を箇条書きにして",
        verify: false
      }
    };

    function currentValues() {
      return {
        topic: fields.topic.value, reference: fields.reference.value,
        conditions: fields.conditions.value, format: fields.format.value,
        verify: fields.verify.checked
      };
    }

    function updateDownload(attachment, mode) {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      downloadUrl = "";
      download.hidden = !attachment;
      attachmentInfo.hidden = !attachment;
      download.removeAttribute("href");
      download.removeAttribute("download");
      if (!attachment) {
        attachmentInfo.textContent = "";
        return;
      }
      downloadUrl = URL.createObjectURL(new Blob([attachment.text], { type: "text/plain;charset=utf-8" }));
      download.href = downloadUrl;
      download.download = attachment.filename;
      download.textContent = mode === "reference-file" ? "参考資料を保存（TXT）" : "依頼全文を保存（TXT）";
      attachmentInfo.textContent = attachment.filename + " · " + number.format(attachment.characterCount) + "文字。内容を省略せず保存します。";
    }

    function buildPrompt() {
      const values = currentValues();
      const result = createPromptBundle(values);
      prompt = result.message;
      output.textContent = prompt || "やってほしいことを入力すると、ここに依頼文が表示されます。";
      count.textContent = number.format(result.characterCount) + " / " + number.format(MESSAGE_LIMIT) + "文字";
      copyGenerated.disabled = !prompt;
      updateDownload(result.attachment, result.mode);
      const notes = {
        empty: "通常のDiscordメッセージは2,000文字まで。長い内容はTXTにまとめ、短い依頼文と一緒に送れる形にします。",
        inline: "2,000文字以内です。この依頼文をコピーして、Discordに貼り付けて送れます。",
        "reference-file": "参考文章はTXTに分けました。依頼文をコピーし、保存したTXTを同じDiscordの投稿に添付してください。",
        "request-file": "依頼の全文をTXTにまとめました。表示された短い依頼文をコピーし、保存したTXTを同じDiscordの投稿に添付してください。"
      };
      if (deliveryNote.textContent !== notes[result.mode]) deliveryNote.textContent = notes[result.mode];
      for (const button of presetButtons) {
        const preset = presets[button.dataset.preset];
        const selected = Boolean(preset) && Object.keys(values).every((key) => values[key] === preset[key]);
        button.setAttribute("aria-pressed", String(selected));
      }
    }

    function applyValues(values, optionsOpen) {
      for (const [key, field] of Object.entries(fields)) {
        if (key === "verify") field.checked = values.verify;
        else field.value = values[key];
      }
      options.open = optionsOpen;
      buildPrompt();
    }

    function defaultValues() {
      return {
        topic: fields.topic.defaultValue,
        reference: fields.reference.defaultValue,
        conditions: fields.conditions.defaultValue,
        format: fields.format.defaultValue,
        verify: fields.verify.defaultChecked
      };
    }

    for (const button of presetButtons) {
      button.addEventListener("click", () => {
        const preset = presets[button.dataset.preset];
        if (preset) applyValues(preset, Boolean(preset.reference));
      });
    }
    form.addEventListener("input", buildPrompt);
    form.addEventListener("change", buildPrompt);
    form.addEventListener("submit", (event) => event.preventDefault());
    form.addEventListener("reset", (event) => {
      event.preventDefault();
      // Restore inputs and derived output together, without relying on browser reset timing.
      applyValues(defaultValues(), initialOptionsOpen);
    });
    copyGenerated.addEventListener("click", () => copyText(prompt));
    const fallback = $("#studio-fallback");
    if (fallback) fallback.hidden = true;
    buildPrompt();
  }

  function initializeFaq(form) {
    const input = $("#faq-search", form);
    const status = $("#faq-status");
    const empty = $("#faq-empty");
    const items = $$(".faq-item");
    const groups = $$(".faq-group");
    const normalize = (text) => text.normalize("NFKC").toLowerCase();
    const searchText = new Map(items.map((item) => [item, normalize(item.textContent)]));
    let beforeSearch = null;

    function filter() {
      const terms = normalize(input.value).trim().split(/\s+/u).filter(Boolean);
      const searching = terms.length > 0;
      if (searching && beforeSearch === null) {
        beforeSearch = new Map(items.map((item) => [item, item.open]));
      } else if (!searching && beforeSearch !== null) {
        for (const [item, wasOpen] of beforeSearch) item.open = wasOpen;
        beforeSearch = null;
      }
      let matches = 0;
      for (const item of items) {
        const visible = terms.every((term) => searchText.get(item).includes(term));
        item.hidden = !visible;
        if (visible) {
          matches += 1;
          if (searching) item.open = true;
        }
      }
      for (const group of groups) group.hidden = !$$(".faq-item", group).some((item) => !item.hidden);
      status.textContent = searching
        ? matches + "件の質問が見つかりました（全" + items.length + "件）"
        : items.length + "件の質問";
      empty.hidden = matches !== 0;
    }

    function clear() {
      input.value = "";
      filter();
    }

    input.addEventListener("input", filter);
    form.addEventListener("submit", (event) => event.preventDefault());
    form.addEventListener("reset", (event) => {
      event.preventDefault();
      clear();
    });
    filter();
    return { clear, input, status, empty, count: items.length };
  }

  initializeMobileMenu();
  initializeInstallGate();
  $$("[data-copy]").forEach((button) => {
    button.addEventListener("click", () => copyText(button.dataset.copy || ""));
  });
  const composer = $("#composer");
  if (composer) initializeComposer(composer);
  const faqForm = $(".faq-search");
  const faq = faqForm ? initializeFaq(faqForm) : null;
  $$("[data-js]").forEach((element) => { element.hidden = false; });

  function revealTarget(target) {
    if (!target) return;
    if (faq && (target.closest(".faq-group")?.hidden || target.closest(".faq-item")?.hidden)) faq.clear();
    for (let ancestor = target; ancestor; ancestor = ancestor.parentElement) {
      if (ancestor.tagName === "DETAILS") ancestor.open = true;
    }
  }

  function revealHash() {
    if (redirectLegacyLink()) return;
    const target = document.getElementById(hashId(window.location.hash));
    if (!target) return;
    revealTarget(target);
    window.requestAnimationFrame(() => target.scrollIntoView({ block: "start", behavior: "auto" }));
  }

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || event.defaultPrevented || event.button !== 0
      || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href]");
    if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin || url.pathname !== window.location.pathname
      || url.search !== window.location.search || !url.hash) return;
    const id = hashId(url.hash);
    if (faq && ["faq-start", "faq-memory", "faq-setup"].includes(id)) faq.clear();
    const target = document.getElementById(id);
    revealTarget(target);
    if (url.hash === window.location.hash && target) {
      event.preventDefault();
      target.scrollIntoView({ block: "start", behavior: "auto" });
    }
  });
  window.addEventListener("hashchange", revealHash);

  let printState = null;
  window.addEventListener("beforeprint", () => {
    if (printState) return;
    printState = {
      nodes: $$("details, .faq-group").map((element) => ({ element, open: element.open, hidden: element.hidden })),
      faqStatus: faq?.status.textContent,
      faqEmptyHidden: faq?.empty.hidden
    };
    for (const { element } of printState.nodes) {
      if (element.matches(".mobile-nav") || element.closest(".mobile-nav")) continue;
      if (element.tagName === "DETAILS") element.open = true;
      element.hidden = false;
    }
    if (faq) {
      faq.empty.hidden = true;
      faq.status.textContent = faq.count + "件の質問";
    }
  });
  window.addEventListener("afterprint", () => {
    if (!printState) return;
    for (const { element, open, hidden } of printState.nodes) {
      if (element.tagName === "DETAILS") element.open = open;
      element.hidden = hidden;
    }
    if (faq) {
      faq.empty.hidden = printState.faqEmptyHidden;
      faq.status.textContent = printState.faqStatus;
    }
    printState = null;
  });

  revealHash();
})();
