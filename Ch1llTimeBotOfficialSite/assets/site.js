"use strict";

(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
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
    "image-demo": "guide.html#image-demo",
    "document-demo": "guide.html#document-demo",
    "question-studio": "guide.html#question-studio",
    composer: "guide.html#composer",
    "studio-topic": "guide.html#studio-topic",
    "studio-input-help": "guide.html#studio-input-help",
    "studio-options": "guide.html#studio-options",
    "studio-conditions": "guide.html#studio-conditions",
    "studio-format": "guide.html#studio-format",
    "studio-mode": "guide.html#studio-mode",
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
    updates: "updates.html#updates",
    "updates-title": "updates.html#updates",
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
    const id = hashId(window.location.hash);
    if (!isHome || !id || document.getElementById(id)) return false;
    if (!Object.hasOwn(legacyPages, id)) return false;
    window.location.replace(new URL(legacyPages[id], window.location.href).href);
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

  function initializeMobileMenu() {
    const container = $(".mobile-nav");
    if (!container) return;
    const mobile = container.tagName === "DETAILS" ? container : $("details", container);
    if (!mobile) return;
    const summary = $("summary", mobile);
    mobile.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest("a[href]")) mobile.open = false;
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !mobile.open) return;
      event.preventDefault();
      mobile.open = false;
      summary.focus({ preventScroll: true });
    });
    document.addEventListener("click", (event) => {
      if (mobile.open && !mobile.contains(event.target)) mobile.open = false;
    });
  }

  function initializeComposer(form) {
    const fields = {
      topic: $("#studio-topic", form),
      reference: $("#studio-reference", form),
      conditions: $("#studio-conditions", form),
      format: $("#studio-format", form),
      mode: $("#studio-mode", form),
      verify: $("#studio-verify", form)
    };
    const options = $("#studio-options", form);
    const initialOptionsOpen = options.open;
    const output = $("#studio-output", form);
    const copyGenerated = $("#copy-generated", form);
    const presetButtons = $$("[data-preset]", form);
    let prompt = "";
    const presets = {
      research: {
        topic: "最近のAIの話題を、公式情報を中心に調べて整理して",
        reference: "", conditions: "", format: "要点を3つ、箇条書きで",
        mode: "normal", verify: true
      },
      plan: {
        topic: "6人で30分ほど楽しめる交流イベントを3つ考えて",
        reference: "", conditions: "準備する道具は少なめ", format: "各案の内容と進め方を短く",
        mode: "normal", verify: false
      },
      write: {
        topic: "次のお知らせを、短く丁寧な文章に整えて",
        reference: "土曜日の21時から交流会を開きます。初めての方も気軽に参加してください。",
        conditions: "", format: "短く丁寧に", mode: "normal", verify: false
      },
      learn: {
        topic: "生成AIの仕組みを、身近なたとえで説明して",
        reference: "", conditions: "", format: "初心者向けに、専門用語には説明を添えて",
        mode: "normal", verify: false
      },
      image: {
        topic: "夜の喫茶店をイメージしたイラストを作って",
        reference: "", conditions: "あたたかなキャンドルの灯り、落ち着いた色合い",
        format: "横長の画像", mode: "normal", verify: false
      },
      document: {
        topic: "添付した資料の要点と、確認が必要な点を整理して",
        reference: "", conditions: "", format: "要点を箇条書きにして",
        mode: "normal", verify: false
      }
    };

    function currentValues() {
      return {
        topic: fields.topic.value.trim(), reference: fields.reference.value.trim(),
        conditions: fields.conditions.value.trim(), format: fields.format.value.trim(),
        mode: fields.mode.value, verify: fields.verify.checked
      };
    }

    function sentence(text) {
      const value = text.trim();
      return value && !/[。．.!！?？]$/u.test(value) ? value + "。" : value;
    }

    function buildPrompt() {
      const values = currentValues();
      const request = values.topic.replace(/^(?:(?:ちるたいむXH|ちるたいむX|ちるたいむH|ちるたいむ|ちる)[、,，:：\s]+)+/iu, "").trim();
      if (request) {
        const prefix = values.mode === "high" ? "ちるたいむH、" : "ちるたいむ、";
        const lines = [prefix + sentence(request)];
        if (values.conditions) lines.push("条件：" + sentence(values.conditions));
        if (values.format) lines.push("答え方：" + sentence(values.format));
        if (values.verify) lines.push("公式情報を優先し、確認できない点は分けて教えて。");
        prompt = lines.join("\n");
        if (values.reference) prompt += "\n\n参考にする文章：\n" + values.reference;
      } else {
        prompt = "";
      }
      output.textContent = prompt || "やってほしいことを入力すると、ここに依頼文が表示されます。";
      copyGenerated.disabled = !prompt;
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
      const defaultMode = Array.from(fields.mode.options).find((option) => option.defaultSelected)
        || fields.mode.options[0];
      return {
        topic: fields.topic.defaultValue,
        reference: fields.reference.defaultValue,
        conditions: fields.conditions.defaultValue,
        format: fields.format.defaultValue,
        mode: defaultMode ? defaultMode.value : "",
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
