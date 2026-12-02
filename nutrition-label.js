// صفحة المنتج بالمكونات والمعلومات الغذائية (تجربة على قراقيش الزعتر).
// المنتجات اللي لها بيانات هنا تنعرض بتصميم الشاشة الواحدة: الصورة + الاسم + المكونات بالأحمر + الملصق الغذائي (يكبر عند الضغط).
(function () {
  const DATA = {
    "15538": {
      serving: { ar: "حبة واحدة (10 جم)", en: "1 piece (10 g)" },
      unit: { ar: "لكل حبة", en: "per piece" },
      tags: { ar: ["قمح كامل", "خميرة طبيعية", "محلّى بالتمر"], en: ["Whole wheat", "Natural sourdough", "Date-sweetened"] },
      ingredients: {
        ar: "طحين القمح الكامل، ماء، روب كامل الدسم، زبدة حيوانية، تمر، زعتر، زيت زيتون، ملح، خميرة طبيعية.",
        en: "Whole wheat flour, water, full-fat yogurt, butter, dates, zaatar, olive oil, salt, natural sourdough."
      },
      allergens: { ar: "القمح (جلوتين)، الحليب", en: "Wheat (gluten), milk" },
      n: { cal: 46, fat: 2.5, sat: 1, trans: 0, chol: 3.6, na: 19, carb: 5.8, fib: 0.7, sug: 1, pro: 1 }
    }
  };
  const DV = { fat: 78, sat: 20, chol: 300, na: 2300, carb: 275, fib: 28, pro: 50 };
  const ROWS = [
    ["fat", "الدهون الكلية", "Total fat", "g"], ["sat", "دهون مشبعة", "Saturated fat", "g", 1], ["trans", "دهون متحولة", "Trans fat", "g", 1],
    ["chol", "الكوليسترول", "Cholesterol", "mg"], ["na", "الصوديوم", "Sodium", "mg"], ["carb", "الكربوهيدرات", "Carbohydrates", "g"],
    ["fib", "ألياف غذائية", "Dietary fiber", "g", 1], ["sug", "السكريات", "Sugars", "g", 1], ["pro", "البروتين", "Protein", "g"]
  ];
  const T = {
    ar: { ing: "المكونات", contains: "يحتوي على:", title: "المعلومات الغذائية", serving: "حجم الحصة:", cal: "السعرات", dvNote: "٪ من القيمة اليومية على أساس 2000 سعرة", zoom: "اضغط للتكبير", dvHead: "٪ القيمة اليومية*", note: "* نسبة ما تقدمه الحصة من الاحتياج اليومي على أساس نظام غذائي من 2000 سعرة.", close: "إغلاق", help: "قرّب بإصبعين أو بعجلة الفأرة، واسحب للتنقل. اضغط مرتين للتكبير.", g: "جم", mg: "ملجم", zin: "تكبير", zout: "تصغير", fit: "ملاءمة" },
    en: { ing: "Ingredients", contains: "Contains:", title: "Nutrition Facts", serving: "Serving size:", cal: "Calories", dvNote: "% Daily Value based on a 2,000 calorie diet", zoom: "Tap to enlarge", dvHead: "% Daily Value*", note: "* The % Daily Value tells you how much a nutrient in a serving contributes to a 2,000 calorie daily diet.", close: "Close", help: "Pinch or use the mouse wheel to zoom, drag to move. Double-tap to zoom.", g: "g", mg: "mg", zin: "Zoom in", zout: "Zoom out", fit: "Fit" }
  };
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lang = () => (window.state && state.lang === "en" ? "en" : "ar");

  function rowsMarkup(d, L) {
    const t = T[L];
    return ROWS.map(([k, ar, en, u, sub]) => {
      const dv = DV[k] ? `${Math.round(d.n[k] / DV[k] * 100)}${L === "ar" ? "٪" : "%"}` : "";
      return `<div class="nfl-r${sub ? " sub" : ""}"><span><span class="k">${L === "ar" ? ar : en}</span> ${d.n[k]} ${t[u]}</span><span class="dv">${dv}</span></div>`;
    }).join("");
  }

  function enhance(item) {
    const root = document.getElementById("productDetail");
    const page = document.getElementById("productPage");
    const d = item && DATA[String(item.id)];
    page?.classList.toggle("nfl-mode", Boolean(d));
    if (!root || !d) return;
    const L = lang(), t = T[L];
    const name = typeof productName === "function" ? productName(item) : item.name;
    const image = (typeof productImages === "function" ? productImages(item)[0] : item.image) || "logo.png";
    const grid = root.querySelector(".product-detail-grid");
    if (!grid) return;
    grid.outerHTML = `
      <div class="nfl">
        <div class="nfl-top">
          <figure class="nfl-photo"><img src="${esc(image)}" alt="${esc(name)}"></figure>
          <div class="nfl-title">
            <h1>${esc(name)}</h1>
            <div class="nfl-tags">${d.tags[L].map(tag => `<span>${esc(tag)}</span>`).join("")}</div>
          </div>
          <div class="nfl-ingbox">
            <h2>${t.ing}</h2>
            <p class="nfl-ing">${esc(d.ingredients[L])}</p>
            <p class="nfl-allergy">${t.contains} <b>${esc(d.allergens[L])}</b></p>
          </div>
        </div>
        <button type="button" class="nfl-panel" aria-label="${t.title} — ${t.zoom}">
          <div class="nfl-head"><h2>${t.title}</h2><span>${t.serving} ${esc(d.serving[L])}</span></div>
          <div class="nfl-cal"><span>${t.cal}</span><b>${d.n.cal}</b><small>${esc(d.unit[L])}</small></div>
          <div class="nfl-rows">${rowsMarkup(d, L)}</div>
          <div class="nfl-foot"><span>${t.dvNote}</span><span class="nfl-hint">⤢ ${t.zoom}</span></div>
        </button>
      </div>`;
    root.querySelector(".nfl-panel").onclick = () => openZoom(d, L, name);
  }

  // عارض التكبير
  let zv, stage, big, s = 1, x = 0, y = 0, fit = 1, returnFocus = null;
  const apply = () => { big.style.transform = `translate(${x}px,${y}px) scale(${s})`; };
  const fitView = () => { const W = stage.clientWidth, H = stage.clientHeight, w = big.offsetWidth, h = big.offsetHeight; fit = Math.min((W - 24) / w, (H - 24) / h); s = fit; x = (W - w * s) / 2; y = (H - h * s) / 2; apply(); };
  const zoomAt = (f, cx, cy) => { const ns = Math.min(Math.max(s * f, fit * 0.6), fit * 6); x = cx - (cx - x) * ns / s; y = cy - (cy - y) * ns / s; s = ns; apply(); };
  const center = () => [stage.clientWidth / 2, stage.clientHeight / 2];
  function closeZoom() { if (!zv || zv.hidden) return; zv.hidden = true; returnFocus?.focus?.({ preventScroll: true }); }

  function buildViewer() {
    zv = document.createElement("div");
    zv.className = "nfl-zv"; zv.hidden = true; zv.setAttribute("role", "dialog"); zv.setAttribute("aria-modal", "true");
    zv.innerHTML = `<div class="nfl-zbar"><button type="button" class="nfl-zb close" data-z="close"></button><div class="g"><button type="button" class="nfl-zb" data-z="out">−</button><button type="button" class="nfl-zb" data-z="fit">⤢</button><button type="button" class="nfl-zb" data-z="in">+</button></div></div><div class="nfl-stage"><div class="nfl-big"></div></div><p class="nfl-zhelp"></p>`;
    document.body.appendChild(zv);
    stage = zv.querySelector(".nfl-stage"); big = zv.querySelector(".nfl-big");
    zv.querySelector('[data-z="close"]').onclick = closeZoom;
    zv.querySelector('[data-z="in"]').onclick = () => zoomAt(1.4, ...center());
    zv.querySelector('[data-z="out"]').onclick = () => zoomAt(1 / 1.4, ...center());
    zv.querySelector('[data-z="fit"]').onclick = fitView;
    document.addEventListener("keydown", e => { if (zv.hidden) return; if (e.key === "Escape") { e.stopPropagation(); closeZoom(); } if (e.key === "+" || e.key === "=") zoomAt(1.25, ...center()); if (e.key === "-") zoomAt(0.8, ...center()); }, true);
    stage.addEventListener("wheel", e => { e.preventDefault(); const r = stage.getBoundingClientRect(); zv.classList.add("nomo"); zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    const pts = new Map(); let lastTap = 0;
    stage.addEventListener("pointerdown", e => {
      stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); zv.classList.add("nomo"); stage.classList.add("drag");
      const now = Date.now();
      if (pts.size === 1 && now - lastTap < 300) { const r = stage.getBoundingClientRect(); zv.classList.remove("nomo"); zoomAt(s < fit * 2 ? 2 : fit / s, e.clientX - r.left, e.clientY - r.top); }
      lastTap = now;
    });
    stage.addEventListener("pointermove", e => {
      if (!pts.has(e.pointerId)) return;
      const p = pts.get(e.pointerId), r = stage.getBoundingClientRect();
      if (pts.size === 1) { x += e.clientX - p.x; y += e.clientY - p.y; apply(); }
      else if (pts.size === 2) {
        const [a, b] = [...pts.values()]; const d0 = Math.hypot(a.x - b.x, a.y - b.y);
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const [c, dd] = [...pts.values()]; const d1 = Math.hypot(c.x - dd.x, c.y - dd.y);
        if (d0 > 0) zoomAt(d1 / d0, (c.x + dd.x) / 2 - r.left, (c.y + dd.y) / 2 - r.top);
        return;
      }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    const up = e => { pts.delete(e.pointerId); if (!pts.size) stage.classList.remove("drag"); };
    stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
    addEventListener("resize", () => { if (!zv.hidden) fitView(); });
    // زر الرجوع في المتصفح يقفل التكبير مع الصفحة
    addEventListener("popstate", closeZoom);
  }

  function openZoom(d, L, name) {
    if (!zv) buildViewer();
    const t = T[L];
    returnFocus = document.activeElement;
    zv.dir = L === "ar" ? "rtl" : "ltr";
    zv.setAttribute("aria-label", t.title);
    zv.querySelector('[data-z="close"]').textContent = t.close;
    zv.querySelector('[data-z="in"]').setAttribute("aria-label", t.zin);
    zv.querySelector('[data-z="out"]').setAttribute("aria-label", t.zout);
    zv.querySelector('[data-z="fit"]').setAttribute("aria-label", t.fit);
    zv.querySelector(".nfl-zhelp").textContent = t.help;
    big.innerHTML = `<h2>${t.title}</h2><div class="s">${t.serving} ${esc(d.serving[L])}</div><div class="calrow"><span><b class="lbl">${t.cal}</b><br><small>${esc(d.unit[L])}</small></span><b>${d.n.cal}</b></div><div class="dvh">${t.dvHead}</div>${rowsMarkup(d, L)}<div class="note">${t.note} ${esc(name)}</div>`;
    zv.hidden = false; zv.classList.add("nomo");
    requestAnimationFrame(() => {
      fitView();
      const W = stage.clientWidth, w = big.offsetWidth, ws = Math.min((W - 24) / w, 2.2);
      if (ws > s) { s = ws; x = (W - w * s) / 2; y = 12; apply(); }
      requestAnimationFrame(() => zv.classList.remove("nomo"));
    });
    zv.querySelector('[data-z="close"]').focus();
  }

  window.FigsNutrition = { enhance, has: id => Boolean(DATA[String(id)]) };
})();
