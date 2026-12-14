import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const version = process.argv[2];
if (!/^V\d{2}\.\d{2}\.\d{2}\.\d{4}$/.test(version || "")) {
  throw new Error("Usage: node tools/build-i18n.mjs Vyy.mm.dd.hhmm");
}
const spec = JSON.parse(readFileSync(resolve(root, "tools/site-data.json"), "utf8"));
const pages = ["index.html", "roles.html", "guide.html", "codes.html"];
const japanesePages = Object.fromEntries(pages.map((name) => [name, readFileSync(resolve(root, name), "utf8")]));
const modifiedDate = `20${version.slice(1, 3)}-${version.slice(4, 6)}-${version.slice(7, 9)}`;

function build() {
  const { base, locales, regions, ct, classes } = spec;
  const languages = Object.keys(locales);
  const escape = (value) => String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const labels = (lang) => locales[lang].labels;
  const url = (lang, page) => base + (lang === "ja" ? "" : `${lang}/`) + (page === "index.html" ? "" : page);
  const local = (page) => page === "index.html" ? "./" : page;
  const outputPath = (lang, page) => (lang === "ja" ? "" : `${lang}/`) + page;
  const database = (region, guid) => `https://miliastra.world/levels/${guid}?region=${region}`;
  for (const lang of languages) {
    if (!locales[lang].backToTop?.trim()) throw new Error(`Missing backToTop label: ${lang}`);
  }

  // Navigation icons do not depend on a font's arrow glyphs.
  const arrowPaths = {
    next: "M2 8h12M9 3l5 5-5 5", external: "M4 3h9v9M13 3 3 13",
    down: "M8 2v12M3 9l5 5 5-5", up: "M8 14V2M3 7l5-5 5 5",
  };
  const icon = (direction) => `<svg class="link-icon link-icon--${direction}" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="${arrowPaths[direction]}"></path></svg>`;
  const alternates = (page) => languages.map((lang) => `<link rel="alternate" hreflang="${lang}" href="${url(lang, page)}">`).join("\n") + `\n<link rel="alternate" hreflang="x-default" href="${url("ja", page)}">`;
  const chooser = (lang, page) => `<details class="locale-menu wrap"><summary>◎ ${escape(labels(lang)[6])} / ${escape(labels(lang)[0])}<span class="locale-count">${languages.length}</span></summary><nav class="locale-options" aria-label="${escape(labels(lang)[27])}">${languages.map((other) => `<a href="${url(other, page)}" hreflang="${other}" lang="${other}"${other === lang ? ' aria-current="page"' : ""}>${escape(labels(other)[0])}</a>`).join("")}</nav></details>`;

  // Japanese pages remain complete sources; only these owned blocks are generated.
  function replaceBlock(source, name, content) {
    const pattern = new RegExp(`<!-- i18n:${name}:start -->[\\s\\S]*?<!-- i18n:${name}:end -->`);
    if (!pattern.test(source)) throw new Error(`Missing Japanese source block: ${name}`);
    return source.replace(pattern, () => `<!-- i18n:${name}:start -->\n${content}\n<!-- i18n:${name}:end -->`);
  }
  const normal = {
    ja: "通常攻撃", en: "Normal attack", "zh-Hans": "普通攻击", "zh-Hant": "普通攻擊", ko: "일반 공격",
    es: "Ataque normal", fr: "Attaque normale", de: "Standardangriff", it: "Attacco normale", pt: "Ataque normal",
    ru: "Обычная атака", tr: "Normal saldırı", id: "Serangan normal", vi: "Tấn công thường", th: "โจมตีปกติ",
  };
  const third = {
    ja: "3溜め", en: "Level 3 charged slash", "zh-Hans": "三段蓄力斩", "zh-Hant": "三段蓄力斬", ko: "3단계 차지 베기",
    es: "Tajo cargado de nivel 3", fr: "Entaille chargée niveau 3", de: "Aufgeladener Hieb Stufe 3",
    it: "Fendente caricato livello 3", pt: "Corte carregado nível 3", ru: "Заряженный удар 3-го уровня",
    tr: "3. seviye şarjlı kesiş", id: "Tebasan charge tingkat 3", vi: "Chém tụ lực cấp 3", th: "ฟันชาร์จระดับ 3",
  };
  function combos(lang) {
    const roles = locales[lang].roles;
    const attack = normal[lang];
    return [
      [roles[0][2], roles[0][3]], [third[lang], attack],
      [roles[2][3], attack, roles[2][1], roles[2][2], attack],
      [roles[3][2], attack, roles[3][1]], [roles[4][1], roles[4][3]],
      [roles[5][1], roles[5][2], roles[5][3]], [roles[6][1], roles[6][2], roles[6][3]],
    ].map((items) => items.join(" → "));
  }

  function guidGrid(lang) {
    const translation = locales[lang];
    const text = labels(lang);
    function cell(region, kind) {
      const label = text[kind === "match" ? 8 : 9];
      const guid = region[kind];
      const id = region.key === "asia" ? (kind === "match" ? "match-code" : "train-code") : `guid-${region.key}-${kind}`;
      const value = guid
        ? `<div class="guid-value"><code id="${id}" tabindex="0">${guid}</code><button type="button" data-copy="${id}" aria-label="${escape(`${text[11]} ${region.region} ${label} ${guid}`)}" hidden>${escape(text[11])}</button></div><a class="guid-source" href="${database(region.key, guid)}">${escape(text[14])} ${icon("external")}</a>`
        : `<p class="guid-unknown">${escape(text[10])}</p>`;
      return `<div class="guid-cell"><p class="guid-label">${escape(label)} · ${kind === "match" ? "Kinetic Kick" : "Kinetic Kick Train"}</p>${value}</div>`;
    }
    return `<div class="guid-grid">${regions.map((region) => `<article class="guid-region"><h3>${escape(region.region)}</h3><div class="guid-pair">${cell(region, "match")}${cell(region, "train")}</div></article>`).join("")}</div><p id="copy-status" class="copy-status" role="status" aria-live="polite" data-copied="${escape(text[12])}" data-fallback="${escape(text[13])}"></p><p class="guid-note">${escape(translation.guidNote)}</p>`;
  }

  const simulator = "https://github.com/Doncha6010/kinetic-kick-sim/blob/98f93add4e315217636a017c33dccd294ae51266/docs/";
  const source = (lang) => `<p class="source-note">${escape(labels(lang)[16])}: ${["GAME_SPEC", "FIELD_RESEARCH", "GK_GROWTH"].map((name) => `<a class="guide-link" href="${simulator}${name}.md">${name}</a>`).join(" · ")}</p>`;
  const section = (id, heading, body) => `<section class="wrap section" id="${id}" aria-labelledby="${id}-title"><div class="section-heading"><h2 id="${id}-title">${escape(heading)}</h2></div><div class="section-body prose guide-body">${body}</div></section>`;
  const paragraph = (text) => `<p>${escape(text)}</p>`;

  // The approved external image is unavailable. Show verified stage data and its
  // existing source, without a failed-image box or invented replacement art.
  function stageInfo(lang) {
    const text = labels(lang);
    const region = regions.find((item) => item.key === "asia");
    return `<aside class="stage-info" aria-label="${escape(text[14])}"><p class="category">${escape(text[14])}</p><p class="stage-name">Kinetic Kick</p><p class="stage-author">Arya</p><dl class="stage-details"><div><dt>${escape(text[7])}</dt><dd>${escape(region.region)}</dd></div><div><dt>GUID</dt><dd>${region.match}</dd></div></dl><a class="related-action" href="${database(region.key, region.match)}">miliastra.world ${icon("external")}</a></aside>`;
  }

  function resources(lang, page) {
    const text = labels(lang);
    return section("resources", text[24], `<div class="resource-list">${pages.filter((item) => item !== page).map((item) => `<a href="${local(item)}"><h3>${escape(text[pages.indexOf(item) + 2])} ${icon("next")}</h3></a>`).join("")}</div>`);
  }
  const positions = (translation) => `<dl class="positions">${translation.positions.map((text, index) => `<div><dt>${["GK", "MF", "FW"][index]}</dt><dd>${escape(text.replace(/^(GK|MF|FW)\s*[:：]\s*/, ""))}</dd></div>`).join("")}</dl>`;

  function roleTable(lang) {
    const translation = locales[lang];
    const text = labels(lang);
    return `<div class="ct-scroll" tabindex="0" role="region" aria-label="${escape(text[3])}"><table class="ct-table"><caption>${escape(text[3])} (${escape(text[25])})</caption><thead><tr>${[text[17], text[18], text[19], text[20]].map((heading) => `<th scope="col">${escape(heading)}</th>`).join("")}</tr></thead><tbody>${translation.roles.map((role, index) => `<tr><th scope="row"><a class="guide-link" href="#class-${classes[index]}">${escape(role[0])}</a></th><td>${escape(role[1])} · ${ct[index][0]}</td><td>${escape(role[2])} · ${ct[index][1]}</td><td>${ct[index][2]}</td></tr>`).join("")}</tbody></table></div>`;
  }

  function roleDetails(lang) {
    const translation = locales[lang];
    const text = labels(lang);
    const sequences = combos(lang);
    return `<div class="localized-role-list">${translation.roles.map((role, index) => `<article id="class-${classes[index]}" class="localized-role"><h3>${escape(role[0])}</h3><p>${escape(role[4])}</p><p class="role-ct">${escape(role[1])} · ${ct[index][0]} ${escape(text[25])} / ${escape(role[2])} · ${ct[index][1]} ${escape(text[25])} / ${escape(role[3])} · ${ct[index][2]} ${escape(text[25])}</p><div class="role-combo"><h4>${escape(text[21])}</h4><p>${escape(sequences[index])}</p></div></article>`).join("")}</div>`;
  }

  // Metadata summarizes the page; the visible introduction navigates its sections.
  // Existing translated instructions appear once in the body, without retranslation.
  function guideNavigation(lang, index) {
    const text = labels(lang);
    const links = {
      1: [["ct", text[3]], ["classes", text[17]], ["positions", text[22]]],
      2: [["start", text[4]], ["combos", text[21]], ["positions", text[22]]],
      3: [["codes", text[5]], ["search", text[14]], ["rules", text[23]]],
    }[index];
    return `<nav class="guide-nav" aria-label="${escape(text[index + 2])}">${links.map(([id, label]) => `<a href="#${id}">${escape(label)} ${icon("down")}</a>`).join("")}</nav>`;
  }

  function international(lang, page) {
    const translation = locales[lang];
    const text = labels(lang);
    const index = pages.indexOf(page);
    const heading = text[index + 2];
    const pageUrl = url(lang, page);
    const title = `Kinetic Kick — ${heading} | ${text[1]}`;
    const description = [
      translation.intro, `${translation.cooldown} ${translation.roles.map((role) => role[0]).join(" · ")}`,
      `${translation.practice[0]} ${translation.practice[1]}`, `${translation.search} ${translation.guidNote}`,
    ][index];
    const breadcrumb = {
      "@type": "BreadcrumbList", "@id": `${pageUrl}#breadcrumb`, itemListElement: [
        { "@type": "ListItem", position: 1, name: "Kinetic Kick", item: url(lang, "index.html") },
        { "@type": "ListItem", position: 2, name: heading, item: pageUrl },
      ],
    };
    const json = {
      "@context": "https://schema.org", "@graph": [{
        "@type": "WebPage", "@id": `${pageUrl}#webpage`, name: title, description, url: pageUrl, inLanguage: lang,
        about: { "@type": "VideoGame", name: "Kinetic Kick" },
        ...(index ? { breadcrumb: { "@id": breadcrumb["@id"] } } : {}),
      }, ...(index ? [breadcrumb] : [])],
    };

    let body;
    if (index === 0) {
      body = `<section class="hero wrap" aria-labelledby="hero-title"><div class="hero-kicker"><span>Genshin Impact</span><span>${escape(text[1])}</span></div><div class="hero-layout"><div class="hero-copy"><h1 id="hero-title">Kinetic<br> Kick<span>.</span></h1><p class="hero-lead">${escape(translation.intro)}</p><div class="hero-actions"><a class="button solid" href="codes.html#codes">GUID ${icon("next")}</a><a class="button text-button" href="roles.html">${escape(text[3])} ${icon("next")}</a></div></div>${stageInfo(lang)}</div></section>`
        + resources(lang, page)
        + section("about", text[23], paragraph(translation.rules) + paragraph(translation.cooldown) + paragraph(translation.roleNote) + source(lang))
        + section("positions", text[22], positions(translation))
        + section("play", text[5], guidGrid(lang) + paragraph(translation.search) + `<p><a class="related-action" href="codes.html">${escape(text[5])} ${icon("next")}</a></p>`);
    } else {
      body = `<div class="wrap guide-hero"><nav class="guide-breadcrumb" aria-label="${escape(text[2])}"><a href="./">Kinetic Kick</a> / <span aria-current="page">${escape(heading)}</span></nav><p class="category">${escape(text[1])}</p><h1>Kinetic Kick — ${escape(heading)}</h1>${guideNavigation(lang, index)}</div>`;
      if (index === 1) {
        body += section("ct", text[3], paragraph(translation.cooldown) + roleTable(lang) + paragraph(translation.roleNote))
          + section("classes", text[17], roleDetails(lang))
          + section("positions", text[22], positions(translation) + source(lang));
      }
      if (index === 2) {
        body += section("start", text[4], `<ol class="steps">${translation.practice.map((item) => `<li><div>${paragraph(item)}</div></li>`).join("")}</ol><p><a class="guide-link" href="codes.html#codes">${escape(text[5])} ${icon("next")}</a></p>`)
          + section("combos", text[21], `<dl class="rule-list">${combos(lang).map((combo, role) => `<div><dt>${escape(translation.roles[role][0])}</dt><dd>${escape(combo)}</dd></div>`).join("")}</dl>` + paragraph(translation.roleNote))
          + section("positions", text[22], positions(translation) + source(lang));
      }
      if (index === 3) {
        body += section("codes", text[5], guidGrid(lang))
          + section("search", text[14], paragraph(translation.search))
          + section("rules", text[23], paragraph(translation.rules) + paragraph(translation.cooldown) + paragraph(translation.roleNote) + source(lang));
      }
      body += resources(lang, page);
    }

    return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#ffffff"><meta name="color-scheme" content="light"><title>${escape(title)}</title><meta name="description" content="${escape(description)}"><meta name="robots" content="index,follow"><link rel="canonical" href="${pageUrl}">
${alternates(page)}
<meta property="og:type" content="website"><meta property="og:site_name" content="Kinetic Kick"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${pageUrl}"><meta name="twitter:card" content="summary"><meta name="twitter:title" content="${escape(title)}"><meta name="twitter:description" content="${escape(description)}"><link rel="icon" type="image/svg+xml" href="../assets/icon.svg"><link rel="stylesheet" href="../assets/site.css?v=${version}"><script type="application/ld+json">${JSON.stringify(json).replace(/</g, "\\u003c")}</script><script src="../assets/site.js?v=${version}" defer></script></head><body class="localized" id="top"><a class="skip" href="#main">${escape(text[15])}</a><header class="header"><div class="wrap header-inner"><a class="brand" href="./"><span>Kinetic Kick</span><small>${escape(text[1])}</small></a><nav class="nav" aria-label="${escape(text[2])}">${pages.map((item, pageIndex) => `<a href="${local(item)}"${item === page ? ' aria-current="page"' : ""}>${escape(text[pageIndex + 2])}</a>`).join("")}</nav><a class="header-play" href="codes.html#codes">GUID ${icon("next")}</a></div></header>${chooser(lang, page)}<main id="main">${body}</main><footer class="footer"><div class="wrap footer-inner"><div><a class="footer-brand" href="./">Kinetic Kick</a><p>${escape(text[1])}</p><p><a class="guide-link" href="${url("ja", page)}" hreflang="ja">${escape(text[26])} ${icon("next")}</a></p></div><div class="legal"><p>${escape(translation.disclaimer)}</p><p><a href="https://doncha6010.github.io/kinetic-kick-sim/">Kinetic Kick Simulator</a> · <a href="https://1chigomilk.github.io/TeaPartyDiscordServer/">みんなでお茶会</a></p></div><a class="back" href="#top">${escape(translation.backToTop)} ${icon("up")}</a></div></footer></body></html>
`;
  }

  function japanese(page, sourceHtml) {
    let html = replaceBlock(sourceHtml, "alternates", alternates(page));
    html = replaceBlock(html, "language", chooser("ja", page));
    html = html.replace(/assets\/site\.css\?v=[^"]+/g, `assets/site.css?v=${version}`)
      .replace(/assets\/site\.js\?v=[^"]+/g, `assets/site.js?v=${version}`);
    if (page === "index.html") {
      html = replaceBlock(html, "stage", stageInfo("ja"));
      html = replaceBlock(html, "home-guid", `<section class="play" id="play" aria-labelledby="play-title"><div class="wrap play-inner"><div class="play-heading"><div><p class="region">Asia / America / Europe / TW · HK · MO</p><h2 id="play-title">GUID・幻境コード</h2></div><p>${escape(locales.ja.search)}</p></div>${guidGrid("ja")}<p class="play-note"><a href="codes.html" class="play-inline">地域別GUID・検索方法・試合ルール</a></p></div></section>`);
    }
    if (page === "codes.html") html = replaceBlock(html, "codes-guid", section("codes", "地域別GUID・幻境コード", guidGrid("ja")));
    return html;
  }

  const files = {};
  for (const lang of languages) {
    for (const page of pages) files[outputPath(lang, page)] = lang === "ja" ? japanese(page, japanesePages[page]) : international(lang, page);
  }
  files["sitemap.xml"] = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${languages.flatMap((lang) => pages.map((page) => `  <url><loc>${url(lang, page)}</loc><lastmod>${modifiedDate}</lastmod></url>`)).join("\n")}
</urlset>
`;
  return files;
}

const files = build();
for (const [name, content] of Object.entries(files)) {
  const destination = resolve(root, name);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, content, "utf8");
}
console.log("Generated", Object.keys(files).length, "files.");
