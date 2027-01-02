const { chromium } = require("playwright"),
  fs = require("fs");
const read = (f) => fs.readFileSync("admin/" + f, "utf8"),
  shared = read("js/admin.js");
const theme = shared.slice(
  shared.indexOf("function readableAdminColor"),
  shared.indexOf("async function loadAdminTheme"),
);
const modes = [
  "default",
  "hover",
  "focus",
  "selected",
  "selected-hover",
  "disabled",
];
const files = fs.readdirSync("admin").filter((f) => f.endsWith(".html"));
(async () => {
  const browser = await chromium.launch({
    channel:
      process.env.ADMIN_BROWSER_CHANNEL ||
      (fs.existsSync(chromium.executablePath()) ? undefined : "chrome"),
  });
  try {
    let results = [],
      redirects = [];
    const page = await browser.newPage();
    await page.route("**/*", (r) => r.abort());
    for (const f of files) {
      let html = read(f);
      if (/http-equiv="refresh"/.test(html)) {
        redirects.push(f);
        continue;
      }
      // Keep authentication, data requests and mutations out of the fixture.
      // Sample generated controls alongside the actual static page.
      let scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)]
        .map((m) => {
          let src = m[1].match(/src="(?:\/admin\/)?(js\/[\w-]+.js)/)?.[1];
          return src ? read(src) : m[2];
        })
        .join("\n");
      const template = [
        ...scripts.matchAll(/<(button|a)\b([^>]*?)>([\s\S]*?)<\/\1>/gi),
      ]
        .filter(
          (m) =>
            m[1] === "button" ||
            /class="[^"]*(btn|pill|tab|filter|action|back-link)/.test(m[2]),
        )
        .map((m) =>
          m[0].replace(/\$\{[^}]*\}/g, "sample").replace(/<script/gi, ""),
        )
        .join(" ");
      // State classes let us exercise hidden panels with the same CSS specificity.
      html = html
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(
          /<link[^>]+href="(?:\/admin\/)?(css\/[\w-]+.css)[^"]*"[^>]*>/gi,
          (_, src) => "<style>" + read(src) + "</style>",
        )
        .replace(
          /:(hover|focus-visible|focus)\b/g,
          (_, state) =>
            ":is(:" +
            state +
            ",.test" +
            (state === "hover" ? "hover" : "focus") +
            ")",
        )
        .replace(
          "</body>",
          '<div class="card" data-fixture>' + template + "</div></body>",
        );
      await page.setContent(html);
      await page.addStyleTag({
        content: "*{transition:none!important;animation:none!important}",
      });
      await page.addScriptTag({ content: theme });
      // Exercise the original regressions with real pointer and keyboard focus too.
      if (f === "dashboard.html" || f === "lead-dashboard.html") {
        const target = page
          .locator(
            f === "dashboard.html"
              ? ".quick-action-pill"
              : ".main-tab.is-active",
          )
          .first();
        await target.hover();
        await page.keyboard.press("Tab");
        await target.focus();
        const ok = await target.evaluate((el) => {
          const style = getComputedStyle(el);
          return (
            style.color === "rgb(255, 255, 255)" &&
            style.backgroundColor !== "rgb(255, 255, 255)" &&
            style.outlineStyle === "solid" &&
            parseFloat(style.outlineWidth) >= 3
          );
        });
        if (!ok) throw Error(f + " hover or keyboard focus failed");
        await page.mouse.move(0, 0);
        await target.evaluate((el) => el.blur());
      }
      for (const mobile of [false, true])
        for (const legacy of [false, true]) {
          await page.setViewportSize({
            width: mobile ? 390 : 1280,
            height: 860,
          });
          let records = await page.evaluate(
            ({ legacy, modes }) => {
              applyAdminTheme(
                legacy
                  ? {
                      admin_color_card: "#333333",
                      admin_color_text: "#eeeeee",
                      admin_color_muted: "#888888",
                      admin_color_accent: "#c7a96b",
                    }
                  : {},
              );
              const controls = [
                ...document.querySelectorAll(
                  "button,input[type=submit],input[type=button],a.btn,a.quick-action-pill,a.back-link,a.page-tab,a.dashboard-card,.admin-nav a,[role=button],.admin-tool-grid a, a.admin-tool, .btn-preview-toggle",
                ),
              ];
              const saved = controls.map((e) => [e.className, e.disabled]);
              const rgb = (x) => x.match(/[\d.]+/g).map(Number);
              const mix = (a, b, t = a[3] ?? 1) =>
                b.slice(0, 3).map((v, i) => a[i] * t + v * (1 - t));
              const lum = (a) =>
                a
                  .slice(0, 3)
                  .reduce(
                    (s, c, i) =>
                      s +
                      [0.2126, 0.7152, 0.0722][i] *
                        ((c /= 255) <= 0.04045
                          ? c / 12.92
                          : ((c + 0.055) / 1.055) ** 2.4),
                    0,
                  );
              const hex = (a) =>
                "#" +
                a
                  .slice(0, 3)
                  .map((v) => Math.round(v).toString(16).padStart(2, "0"))
                  .join("");
              const report = [];
              const fieldsets = [
                ...document.querySelectorAll("fieldset[disabled]"),
              ];
              fieldsets.forEach((e) => (e.disabled = false));
              for (const mode of modes) {
                controls.forEach((e, i) => {
                  e.className = saved[i][0];
                  if ("disabled" in e) e.disabled = mode === "disabled";
                  if (mode.includes("hover")) e.classList.add("testhover");
                  if (mode === "focus") e.classList.add("testfocus");
                  if (mode.startsWith("selected"))
                    e.classList.add(
                      e.matches(
                        ".page-tab,.settings-tab,.site-tab,.main-tab,.center-subtab,.email-subtab,.res-subtab,.dc-subtab",
                      )
                        ? "is-active"
                        : "active",
                    );
                });
                controls.forEach((e, i) => {
                  if (mode === "disabled" && !e.matches("button,input")) return;
                  if (
                    mode.startsWith("selected") &&
                    !e.matches(
                      ".page-tab,.settings-tab,.site-tab,.main-tab,.center-subtab,.email-subtab,.res-subtab,.dc-subtab,.cat-filter,.tab-btn,.btn-preview-toggle,.crop-ratio-btn,.admin-nav a,.studio-list button",
                    )
                  )
                    return;
                  const label = (
                    e.textContent.trim() ||
                    e.title ||
                    e.value ||
                    e.getAttribute("aria-label") ||
                    "icon"
                  )
                    .replace(/\s+/g, " ")
                    .slice(0, 44);
                  for (let node of [
                    e,
                    ...e.querySelectorAll("span,strong,svg,small"),
                  ]) {
                    if (
                      node !== e &&
                      node.tagName.toLowerCase() !== "svg" &&
                      !node.textContent.trim()
                    )
                      continue;
                    let stack = [];
                    for (let a = node; a; a = a.parentElement) stack.unshift(a);
                    // Composite translucent colors over ancestor surfaces. Use the light sidebar gradient stop.
                    let bg = [255, 255, 255],
                      alpha = 1,
                      layer = null;
                    for (const a of stack) {
                      const s = getComputedStyle(a);
                      if (s.opacity < 1) {
                        if (!layer) layer = bg;
                        alpha *= Number(s.opacity);
                      }
                      bg = mix(rgb(s.backgroundColor), bg);
                      if (
                        a.matches(".admin-nav") &&
                        s.backgroundImage.includes("gradient")
                      )
                        bg = [40, 55, 71];
                    }
                    let fg = mix(rgb(getComputedStyle(node).color), bg);
                    if (layer) {
                      fg = mix(fg, layer, alpha);
                      bg = mix(bg, layer, alpha);
                    }
                    const v = [lum(fg), lum(bg)].sort((a, b) => a - b),
                      ratio = (v[1] + 0.05) / (v[0] + 0.05);
                    report.push({
                      i,
                      label,
                      css: saved[i][0],
                      id: e.id,
                      mode,
                      part: node === e ? "" : node.tagName,
                      fixture: !!e.closest("[data-fixture]"),
                      fg: hex(fg),
                      bg: hex(bg),
                      ratio,
                    });
                  }
                });
              }
              controls.forEach((e, i) => {
                e.className = saved[i][0];
                if ("disabled" in e) e.disabled = saved[i][1];
              });
              fieldsets.forEach((e) => (e.disabled = true));
              return report;
            },
            { legacy, modes },
          );
          if (!records.length) throw Error("No controls tested in " + f);
          results.push(...records.map((r) => ({ f, mobile, legacy, ...r })));
        }
    }
    const failures = new Set(
      results
        .filter((x) => x.ratio < 4.5)
        .map((x) =>
          [x.f, x.label, x.mode, x.part, x.fg, x.bg, x.ratio.toFixed(3)].join(
            " ",
          ),
        ),
    );
    if (!results.length || failures.size)
      throw Error(
        "Admin contrast below 4.5:1 or missing coverage.\n" +
          [...failures].join("\n"),
      );
    console.log(
      "PASS",
      files.length - redirects.length,
      "admin layouts,",
      results.length,
      "control and label checks at 390 and 1280px with default and legacy settings",
    );
  } finally {
    await browser.close();
  }
})();
