// صفحة المنتج بالمكونات والقيمة الغذائية (تصميم «ب»: حلقة الطاقة + مجموعات ملونة).
// القيم لكل 100 جم (حجم الحبة يختلف). كل مرة يفتح المنتج: الحلقة ترسم نفسها والأرقام تعد والبطاقات تدخل بالتتابع.
(function () {
  // البيانات من الكتالوج: product.info = { ingAr, ingEn, originAr, originEn, per: "g"|"ml", perAmount?: رقم (افتراضي 100), n: {cal, fat, ...} }
  // (تنكتب من صفحة «بيانات المنتجات» بالإدارة). المنتج اللي له n تصير صفحته بهالتصميم.
  const KEYS = ["cal", "fat", "sat", "trans", "chol", "na", "carb", "fib", "sug", "pro"];
  const clean = v => { const x = Number(v); return Number.isFinite(x) && x >= 0 ? Math.round(x * 10) / 10 : 0; };
  // المنتجات اللي لها خيارات (مثل السمبوسة والفطاير) ما تاخذ هالصفحة حالياً
  function hasOptions(item) {
    const o = item && item.options;
    if (!o || o.enabled === false) return false;
    const named = list => Array.isArray(list) && list.some(x => x && (x.nameAr || x.nameEn || (Array.isArray(x.items) && x.items.length)));
    return named(o.items) || named(o.steps);
  }
  function dataOf(item) {
    if (hasOptions(item)) return null;
    const info = item && item.info;
    if (!info || !info.n || !Number.isFinite(Number(info.n.cal))) return null;
    const n = {};
    KEYS.forEach(k => { n[k] = clean(info.n[k]); });
    return { ingredients: { ar: info.ingAr || info.ingEn || "", en: info.ingEn || info.ingAr || "" }, n, per: info.per === "ml" ? "ml" : "g", amount: Number(info.perAmount) > 0 ? clean(info.perAmount) : 100 };
  }
  // بلد المنشأ: مبدئياً الكويت لكل المنتجات
  function originOf(item, L) {
    const info = (item && item.info) || {};
    return L === "en" ? (info.originEn || info.originAr || "Kuwait") : (info.originAr || "الكويت");
  }
  const DV = { fat: 78, sat: 20, chol: 300, na: 2300, carb: 275, fib: 28, pro: 50 };
  const COLORS = { carb: "#3f6b2a", fat: "#e0a23a", pro: "#c62828" };
  const ROWS = [
    ["fat", "الدهون الكلية", "Total fat", "g"], ["sat", "دهون مشبعة", "Saturated fat", "g", 1], ["trans", "دهون متحولة", "Trans fat", "g", 1],
    ["chol", "الكوليسترول", "Cholesterol", "mg"], ["na", "الصوديوم", "Sodium", "mg"], ["carb", "الكربوهيدرات", "Carbohydrates", "g"],
    ["fib", "ألياف غذائية", "Dietary fiber", "g", 1], ["sug", "السكريات", "Sugars", "g", 1], ["pro", "البروتين", "Protein", "g"]
  ];
  const T = {
    ar: { ing: "المكونات", origin: "بلد المنشأ", title: "القيمة الغذائية", per: "لكل 100 جم", cal: "سعرة", calL: "السعرات", carb: "كربوهيدرات", fat: "دهون", pro: "بروتين", sat: "مشبعة", trans: "متحولة", fib: "ألياف", sug: "سكريات", na: "صوديوم", chol: "كوليسترول", g: "جم", mg: "ملجم", hint: "اضغط لعرض الملصق الكامل", full: "المعلومات الغذائية", dvHead: "٪ القيمة اليومية*", note: "* القيم لكل 100 جم. النسبة من الاحتياج اليومي على أساس نظام غذائي من 2000 سعرة.", close: "إغلاق", help: "قرّب بإصبعين أو بعجلة الفأرة، واسحب للتنقل. اضغط مرتين للتكبير.", zin: "تكبير", zout: "تصغير", fit: "ملاءمة", pct: "٪" },
    en: { ing: "Ingredients", origin: "Country of origin", title: "Nutrition", per: "per 100 g", cal: "kcal", calL: "Calories", carb: "Carbs", fat: "Fat", pro: "Protein", sat: "Saturated", trans: "Trans", fib: "Fiber", sug: "Sugars", na: "Sodium", chol: "Cholesterol", g: "g", mg: "mg", hint: "Tap for the full label", full: "Nutrition Facts", dvHead: "% Daily Value*", note: "* Values per 100 g. % Daily Value based on a 2,000 calorie diet.", close: "Close", help: "Pinch or use the mouse wheel to zoom, drag to move. Double-tap to zoom.", zin: "Zoom in", zout: "Zoom out", fit: "Fit", pct: "%" }
  };
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lang = () => (window.state && state.lang === "en" ? "en" : "ar");
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dec = v => (String(v).split(".")[1] || "").length;
  // رقم يعدّ: data-to (القيمة) + data-d (عدد الخانات العشرية)
  const num = (v, extra = "") => `<b class="nfl-n" data-to="${v}" data-d="${dec(v)}"${extra}>${v}</b>`;

  // كل جزء يتداخل شوي مع اللي بعده (ويلف بعد نقطة البداية) عشان ما يبين أي فراغ بين الألوان
  const OVERLAP = 0.8;
  const dash = len => { const l = len > 0 ? Math.min(100, len + OVERLAP) : 0; return `${l} ${100 - l}`; };

  function energy(n) {
    const kc = { carb: n.carb * 4, fat: n.fat * 9, pro: n.pro * 4 };
    const total = kc.carb + kc.fat + kc.pro || 1;
    const p = { carb: Math.round(kc.carb / total * 100), fat: Math.round(kc.fat / total * 100) };
    p.pro = Math.max(0, 100 - p.carb - p.fat);
    return p;
  }

  // «لكل 100 مل» للمشروبات
  function perText(t, per, L, amount = 100) {
    if (per !== "ml" && amount === 100) return t;
    const from = L === "ar" ? "100 جم" : "100 g";
    const to = `${amount} ${per === "ml" ? (L === "ar" ? "مل" : "ml") : (L === "ar" ? "جم" : "g")}`;
    return { ...t, per: t.per.replace(from, to), note: t.note.replace(from, to) };
  }

  // المنتجات بدون قيم غذائية: نضيف المكونات (لو موجودة) وبلد المنشأ تحت الوصف
  function plainExtras(item, root) {
    const copy = root.querySelector(".product-detail-copy");
    if (!copy || copy.querySelector(".nfl-extra")) return;
    const L = lang(), t = T[L], info = (item && item.info) || {};
    const ing = hasOptions(item) ? "" : (L === "en" ? (info.ingEn || info.ingAr) : (info.ingAr || info.ingEn));
    const box = document.createElement("div");
    box.className = "nfl-extra";
    box.innerHTML = `${ing ? `<h2>${t.ing}</h2><p>${esc(ing)}</p>` : ""}<p class="nfl-origin"><span>${t.origin}</span> ${esc(originOf(item, L))}</p>`;
    copy.appendChild(box);
  }

  function enhance(item) {
    const root = document.getElementById("productDetail");
    const page = document.getElementById("productPage");
    const d = dataOf(item);
    page?.classList.toggle("nfl-mode", Boolean(d));
    if (!root) return;
    // زر الرجوع الأخضر لكل صفحات المنتجات (كان بس لصفحات السعرات، والباقي فيها زر أبيض زيادة).
    headerBack(item);
    if (!d) return plainExtras(item, root);
    const L = lang(), t = perText(T[L], d.per, L, d.amount), n = d.n, e = energy(n);
    const name = typeof productName === "function" ? productName(item) : item.name;
    const image = (typeof productImages === "function" ? productImages(item)[0] : item.image) || "logo.png";
    const price = typeof productPriceMarkup === "function" ? productPriceMarkup(item) : "";
    const grid = root.querySelector(".product-detail-grid");
    if (!grid) return;
    const order = ["carb", "fat", "pro"];
    let start = 0;
    const segs = order.map(k => { const s = { k, start, len: e[k] }; start += e[k]; return s; });
    grid.outerHTML = `
      <div class="nfl" dir="${L === "ar" ? "rtl" : "ltr"}">
        <figure class="nfl-media"><img src="${esc(image)}" alt="${esc(name)}"></figure>
        <div class="nfl-title"><h1>${esc(name)}</h1><div class="nfl-price">${price}</div></div>
        <div class="nfl-ing">${d.ingredients[L] ? `<h2>${t.ing}</h2><p>${esc(d.ingredients[L])}</p>` : ""}<p class="nfl-origin"><span>${t.origin}</span> ${esc(originOf(item, L))}</p></div>
        <button type="button" class="nfl-card" aria-label="${t.title} — ${t.hint}">
          <span class="nfl-ch"><span class="h">${t.title}</span><span class="per">${t.per}</span></span>
          <span class="nfl-ringrow">
            <span class="nfl-ring">
              <span class="glow"></span>
              <svg viewBox="0 0 36 36" aria-hidden="true">
                <circle cx="18" cy="18" r="15.9" class="trk"/>
                ${segs.map(s => `<circle cx="18" cy="18" r="15.9" class="seg" pathLength="100" stroke="${COLORS[s.k]}" data-start="${s.start}" data-len="${s.len}" stroke-dasharray="${dash(s.len)}" stroke-dashoffset="${-s.start}"/>`).join("")}
              </svg>
              <span class="mid">${num(n.cal, ' class="nfl-n big"')}<small>${t.cal}</small></span>
            </span>
            <span class="nfl-leg">${order.map((k, i) => `<span class="li" style="--i:${i}"><i style="background:${COLORS[k]}"></i>${t[k]}<span class="v">${num(e[k])}${t.pct}</span></span>`).join("")}</span>
          </span>
          <span class="nfl-groups">
            <span class="gc f" style="--i:0"><span class="gh">${t.fat}<span>${num(n.fat)} ${t.g}</span></span><span class="gs"><span>${t.sat}</span><span>${num(n.sat)} ${t.g}</span></span><span class="gs"><span>${t.trans}</span><span>${num(n.trans)} ${t.g}</span></span></span>
            <span class="gc c" style="--i:1"><span class="gh">${t.carb}<span>${num(n.carb)} ${t.g}</span></span><span class="gs"><span>${t.fib}</span><span>${num(n.fib)} ${t.g}</span></span><span class="gs"><span>${t.sug}</span><span>${num(n.sug)} ${t.g}</span></span></span>
            <span class="one" style="--i:2"><span><small>${t.pro}</small><span>${num(n.pro)} ${t.g}</span></span><span><small>${t.na}</small><span>${num(n.na)} ${t.mg}</span></span><span><small>${t.chol}</small><span>${num(n.chol)} ${t.mg}</span></span></span>
          </span>
          <span class="nfl-hint">⤢ ${t.hint}</span>
        </button>
      </div>`;
    const card = root.querySelector(".nfl-card");
    card.onclick = () => openZoom(d, L, name);
    play(root.querySelector(".nfl"));
  }

  // زر «رجوع» الأخضر في الهيدر (نفس زر الأغلفة) يقفل صفحة المنتج.
  function headerBack(item) {
    const inner = document.querySelector(".site-header .header-inner");
    if (!inner) return;
    let box = document.getElementById("nflHeaderBack");
    if (!box) {
      box = document.createElement("div");
      box.className = "header-cover nfl-hback";
      box.id = "nflHeaderBack";
      box.innerHTML = `<button type="button" class="cover-back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg><span></span></button><strong></strong>`;
      const anchor = document.getElementById("headerCover");
      anchor ? anchor.after(box) : inner.appendChild(box);
      box.querySelector("button").onclick = () => { if (typeof closeProductPage === "function") closeProductPage(); };
    }
    const L = lang();
    box.querySelector("button span").textContent = L === "ar" ? "رجوع" : "Back";
    const coverName = document.getElementById("headerCoverName")?.textContent || "";
    const category = window.state?.categories?.find(c => c.id === item.category);
    const catName = category && typeof categoryName === "function" ? categoryName(category) : "";
    box.querySelector("strong").textContent = coverName || catName;
  }

  // الموشن: الحلقة ترسم نفسها بالتتابع وهي تلف، الأرقام تعد، والبطاقات تدخل وحدة ورا الثانية.
  let raf = 0;
  function play(box) {
    cancelAnimationFrame(raf);
    if (!box || reduced()) { box?.classList.add("nfl-done"); return; }
    const segs = [...box.querySelectorAll(".seg")];
    const nums = [...box.querySelectorAll(".nfl-n")];
    const svg = box.querySelector(".nfl-ring svg");
    segs.forEach(s => s.setAttribute("stroke-dasharray", "0 100"));
    nums.forEach(el => { el.textContent = (0).toFixed(Number(el.dataset.d)); });
    box.classList.remove("nfl-done");
    box.classList.add("nfl-play");
    const easeOut = x => 1 - Math.pow(1 - x, 4);
    const easeBack = x => { const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
    const t0 = performance.now() + 180;
    const RING = 1300, COUNT = 1500;
    const frame = now => {
      const t = now - t0;
      if (t < 0) { raf = requestAnimationFrame(frame); return; }
      segs.forEach((s, i) => {
        const len = Number(s.dataset.len), st = Number(s.dataset.start);
        const local = Math.min(Math.max((t - i * 260) / (RING - 2 * 260), 0), 1);
        const shown = len * easeOut(local);
        s.setAttribute("stroke-dasharray", local >= 1 ? dash(len) : `${shown} ${100 - shown}`);
        s.setAttribute("stroke-dashoffset", `${-st}`);
      });
      const r = Math.min(t / RING, 1);
      svg.style.transform = `rotate(${-90 - 120 * (1 - easeBack(r))}deg)`;
      nums.forEach((el, i) => {
        const delay = el.classList.contains("big") ? 0 : 350 + (i % 12) * 45;
        const p = Math.min(Math.max((t - delay) / COUNT, 0), 1);
        el.textContent = (Number(el.dataset.to) * easeOut(p)).toFixed(Number(el.dataset.d));
      });
      if (t < COUNT + 900) raf = requestAnimationFrame(frame);
      else { box.classList.add("nfl-done"); svg.style.transform = ""; }
    };
    raf = requestAnimationFrame(frame);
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
    addEventListener("popstate", closeZoom);
  }

  function showViewer(html, L, label, kind) {
    if (!zv) buildViewer();
    const t = T[L];
    returnFocus = document.activeElement;
    zv.dir = L === "ar" ? "rtl" : "ltr";
    zv.setAttribute("aria-label", label);
    zv.querySelector('[data-z="close"]').textContent = t.close;
    zv.querySelector('[data-z="in"]').setAttribute("aria-label", t.zin);
    zv.querySelector('[data-z="out"]').setAttribute("aria-label", t.zout);
    zv.querySelector('[data-z="fit"]').setAttribute("aria-label", t.fit);
    zv.querySelector(".nfl-zhelp").textContent = t.help;
    big.className = "nfl-big" + (kind === "img" ? " is-img" : "");
    big.innerHTML = html;
    zv.hidden = false; zv.classList.add("nomo");
    const place = () => requestAnimationFrame(() => {
      fitView();
      if (kind !== "img") {
        const W = stage.clientWidth, w = big.offsetWidth, ws = Math.min((W - 24) / w, 2.2);
        if (ws > s) { s = ws; x = (W - w * s) / 2; y = 12; apply(); }
      }
      requestAnimationFrame(() => zv.classList.remove("nomo"));
    });
    const img = big.querySelector("img");
    if (img && !img.complete) { img.onload = place; img.onerror = place; } else place();
    zv.querySelector('[data-z="close"]').focus();
  }

  // صورة المنتج: الضغط عليها يفتحها بالشاشة كاملة مع التكبير.
  function openImage(src, alt) {
    const L = lang();
    showViewer(`<img src="${esc(src)}" alt="${esc(alt || "")}" draggable="false">`, L, alt || "", "img");
  }

  function openZoom(d, L, name) {
    if (!zv) buildViewer();
    const t = perText(T[L], d.per, L, d.amount), n = d.n;
    returnFocus = document.activeElement;
    zv.dir = L === "ar" ? "rtl" : "ltr";
    zv.setAttribute("aria-label", t.full);
    zv.querySelector('[data-z="close"]').textContent = t.close;
    zv.querySelector('[data-z="in"]').setAttribute("aria-label", t.zin);
    zv.querySelector('[data-z="out"]').setAttribute("aria-label", t.zout);
    zv.querySelector('[data-z="fit"]').setAttribute("aria-label", t.fit);
    zv.querySelector(".nfl-zhelp").textContent = t.help;
    const rows = ROWS.map(([k, ar, en, u, sub]) => {
      const dv = DV[k] ? `${Math.round(n[k] / DV[k] * 100)}${t.pct}` : "";
      return `<div class="r${sub ? " s" : ""}"><span>${L === "ar" ? ar : en} <b>${n[k]} ${t[u]}</b></span><span>${dv}</span></div>`;
    }).join("");
    showViewer(`<h2>${t.full}</h2><div class="sv">${esc(name)} — ${t.per}</div><div class="cl"><span>${t.calL}</span><b>${n.cal}</b></div><div class="dvh">${t.dvHead}</div>${rows}<div class="nt">${t.note}</div>`, L, t.full, "label");
  }

  // كل صفحات المنتجات:
  // ١) الضغط على صورة المنتج يكبرها.
  // ٢) السحب داخل صفحة المنتج ما يوصل للصفحة اللي وراها (كان يسوي تحديث للصفحة بالجوال، ويحرك الرئيسية لتحت من غير ما تشوف).
  function initProductPage() {
    const page = document.getElementById("productPage");
    const detail = document.getElementById("productDetail");
    if (!page || !detail || page.dataset.nflInit) return;
    page.dataset.nflInit = "1";
    detail.addEventListener("click", e => {
      const img = e.target.closest(".nfl-media img, .product-gallery-main img");
      if (!img) return;
      e.preventDefault();
      openImage(img.currentSrc || img.src, img.alt);
    });
    let y0 = 0, x0 = 0;
    page.addEventListener("touchstart", e => { if (e.touches.length === 1) { y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; } }, { passive: true });
    page.addEventListener("touchmove", e => {
      if (e.touches.length !== 1 || !e.cancelable) return;
      const dy = e.touches[0].clientY - y0, dx = e.touches[0].clientX - x0;
      if (Math.abs(dx) > Math.abs(dy) && e.target.closest(".product-thumbs")) return;
      const maxScroll = page.scrollHeight - page.clientHeight;
      if (maxScroll <= 1 || (dy > 0 && page.scrollTop <= 0) || (dy < 0 && page.scrollTop >= maxScroll - 1)) e.preventDefault();
    }, { passive: false });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initProductPage); else initProductPage();

  window.FigsNutrition = { enhance, has: item => Boolean(dataOf(item)) };
})();
