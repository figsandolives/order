// مشهد «جديد رمضان»: يشتغل بس داخل غلاف عنده cover.showcase = "ramadan" (بياناته في cover.showcaseData).
// الملف ما يتحمّل أصلاً إلا لما السيرفر يرسل هالغلاف لهذا العميل (شوف loadShowcase في script.js).
// الترتيب: الهلال ينرسم ← الكلمة تنكتب بالقلم ← المسجد يطلع ← الفوانيس تنزل ← «جديد» ← الأصناف.
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const GREEN = "#5a7263", GOLD = "#e9b053";
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = value => Math.min(1, Math.max(0, value));
  const span = (t, from, length) => clamp((t - from) / length);
  const out = p => 1 - Math.pow(1 - p, 4);
  const pen = p => (p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
  const back = p => { const c = 1.35; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
  // أماكن الرسمتين في اللوحة: الهلال يسار والكلمة يمين، مثل ملف الشعار.
  const MOON = { x: -87, y: 12, s: .92 }, WORD = { x: 288, y: 0, s: 1 };
  const place = p => `translate(${p.x} ${p.y}) scale(${p.s})`;
  let run = 0;

  function buildArt(art) {
    const id = `rm${++run}`;
    const defs = [];
    const written = (shape, key, fill) => {
      const mask = `${id}-${key}`;
      defs.push(`<mask id="${mask}" maskUnits="userSpaceOnUse" x="0" y="60" width="567" height="507">${shape.s.map(([d, length, width]) => `<path class="rm-pen" data-key="${key}" data-l="${length}" d="${d}" stroke-width="${width}"/>`).join("")}</mask>`);
      return `<path class="rm-written" fill="${fill}" fill-rule="evenodd" d="${shape.d}" mask="url(#${mask})"/>`;
    };
    const lampX = [177.3, 273.9, 371.8], lampTop = [396, 432, 398];
    const lamp = (parts, i) => `<g class="rm-lamp" data-lamp="${i}"><line x1="${lampX[i]}" x2="${lampX[i]}" y1="${lampTop[i]}" y2="${i === 1 ? 447 : 418}" stroke="${GOLD}" stroke-width="1.8"/>${parts.map(([d, c]) => `<path fill="${c === "g" ? GREEN : GOLD}" fill-rule="evenodd" d="${d}"/>`).join("")}</g>`;
    const moon = written(art.moon, "moon", GOLD);
    const word = art.word.map((shape, i) => written(shape, `w${i}`, GREEN)).join("");
    const badge = art.badge.map((part, i) => i === 1 ? `<path d="${part.d}Z" fill="none" stroke="#fff" stroke-width="1.6"/>` : `<path d="${part.d}Z" fill="${part.f}" fill-rule="evenodd"/>`);
    return `<svg class="rm-art" viewBox="8 96 814 600" role="img" aria-label="جديد رمضان ٢٠٢٧">
      <defs>${defs.join("")}<radialGradient id="${id}-glow"><stop offset="0" stop-color="#f3c878" stop-opacity=".55"/><stop offset="1" stop-color="#f3c878" stop-opacity="0"/></radialGradient></defs>
      <g transform="${place(MOON)}">
        <circle class="rm-halo" cx="272" cy="272" r="170" fill="url(#${id}-glow)"/>
        <g class="rm-lamps">${art.lamps.map(lamp).join("")}</g>
        <g class="rm-city">${art.city.map(([d, r]) => `<path class="rm-city-part" data-x="${(r[0] + r[2]) / 2}" data-b="${r[3]}" pathLength="1" fill="${GOLD}" stroke="${GOLD}" stroke-width="1.6" fill-rule="evenodd" d="${d}"/>`).join("")}</g>
        ${moon}
      </g>
      <g transform="${place(WORD)}">
        ${word}
        <g class="rm-year">${art.year.map(d => `<path fill="${GREEN}" d="${d}"/>`).join("")}</g>
        <g class="rm-seal"><g class="rm-seal-plate">${badge.slice(0, 2).join("")}</g><g class="rm-seal-text">${badge.slice(2).join("")}</g></g>
      </g></svg>`;
  }

  // خط الزمن (بالثواني) لكل ضربة قلم: [البداية، المدة]
  function schedule(svg) {
    const strokes = [];
    const add = (key, at, speed, gap, origin) => {
      let t = at;
      svg.querySelectorAll(`.rm-pen[data-key="${key}"]`).forEach(path => {
        const length = Number(path.dataset.l) + 12, duration = Math.max(.12, length / speed);
        path.style.strokeDasharray = `${length + 4} ${length + 60}`;
        strokes.push({ path, length: length + 4, at: t, duration, origin });
        t += duration * gap;
      });
      return t;
    };
    add("moon", 0, 620, 1, MOON);
    // «رمضان» من اليمين لليسار: الراء والميم، الضاد، ثم الألف والنون، وبعدها النقط.
    add("w3", .55, 640, .8, WORD); add("w2", .8, 640, .72, WORD); add("w4", 1.45, 640, .8, WORD);
    add("w0", 1.95, 330, 1, WORD); add("w1", 2.2, 330, 1, WORD);
    return strokes;
  }

  function createScene(host, art, hero) {
    // السمبوسة المفتوحة يمين تحت الكلمة، بنفس حركة الأصناف (مثلث ينرسم ثم ينفتح).
    const photo = hero ? `<div class="rm-hero"><span class="rm-reveal"><img src="${hero}" alt="" width="1100" height="702"></span>${TRIANGLE}</div>` : "";
    host.innerHTML = `${photo}${buildArt(art)}<canvas class="rm-dust" aria-hidden="true"></canvas>`;
    const svg = host.querySelector(".rm-art"), canvas = host.querySelector("canvas"), context = canvas.getContext("2d");
    const strokes = schedule(svg);
    const all = selector => [...svg.querySelectorAll(selector)];
    const city = all(".rm-city-part"), lamps = all(".rm-lamp"), year = all(".rm-year path");
    const plate = svg.querySelector(".rm-seal-plate"), sealText = svg.querySelector(".rm-seal-text"), halo = svg.querySelector(".rm-halo");
    const END = 4.2, HERO_AT = 2.5;
    const opening = host.querySelector(".rm-hero");
    let frame = 0, started = 0, finished = false, dust = [], ratio = 1, scale = 1, lastDust = 0;

    function size() {
      const box = svg.getBoundingClientRect();
      ratio = Math.min(2, devicePixelRatio || 1); scale = box.width / 814;
      canvas.width = Math.round(box.width * ratio); canvas.height = Math.round(box.height * ratio);
    }
    // كل المشهد دالة بالوقت: نفس الثانية تعطي نفس الصورة.
    function render(t) {
      for (const stroke of strokes) {
        const p = pen(span(t, stroke.at, stroke.duration));
        stroke.path.style.strokeDashoffset = (stroke.length * (1 - p)).toFixed(1);
        stroke.path.style.visibility = p > 0 ? "visible" : "hidden";
      }
      halo.style.opacity = out(span(t, .7, 1.6)) * .9;
      for (const part of city) {
        // المسجد يطلع من بطن الهلال: الخط أول، ثم يمتلي.
        const at = 1.05 + Math.abs(Number(part.dataset.x) - 272) / 260;
        const line = pen(span(t, at, .75)), fill = span(t, at + .5, .45);
        part.style.strokeDasharray = "1 1"; part.style.strokeDashoffset = 1 - line;
        part.style.strokeOpacity = line > 0 ? 1 - fill : 0; part.style.fillOpacity = fill;
        part.style.transform = `translateY(${((1 - out(span(t, at, .95))) * 16).toFixed(2)}px)`;
      }
      lamps.forEach((lamp, i) => {
        const p = span(t, 1.75 + i * .16, .85), swing = Math.sin(Math.max(0, t - 2 - i * .16) * 3.1) * 7 * Math.exp(-Math.max(0, t - 2) * 1.1);
        lamp.style.opacity = clamp(p * 4);
        lamp.style.transform = `translateY(${((out(p) - 1) * 70).toFixed(2)}px) rotate(${p < 1 && t < 1.75 ? 0 : swing.toFixed(2)}deg)`;
      });
      year.forEach((digit, i) => { const p = out(span(t, 2.35 + (3 - i) * .1, .5)); digit.style.opacity = p; digit.style.transform = `translateY(${((1 - p) * 22).toFixed(2)}px)`; });
      const open = span(t, 2.75, .55);
      plate.style.transform = `scaleX(${open ? Math.max(0, back(open)).toFixed(4) : 0})`;
      const word = out(span(t, 3.05, .4));
      sealText.style.opacity = word; sealText.style.transform = `translateY(${((1 - word) * 10).toFixed(2)}px)`;
    }
    // غبار ذهبي يتساقط من طرف القلم.
    function sprinkle(t, now) {
      const step = Math.min(.05, (now - lastDust) / 1000 || 0); lastDust = now;
      for (const stroke of strokes) {
        const p = span(t, stroke.at, stroke.duration);
        if (p <= 0 || p >= 1 || dust.length > 170) continue;
        const point = stroke.path.getPointAtLength(stroke.length * pen(p));
        const x = point.x * stroke.origin.s + stroke.origin.x - 8, y = point.y * stroke.origin.s + stroke.origin.y - 96;
        for (let i = 0; i < 2; i += 1) dust.push({ x: x + (Math.random() - .5) * 14, y: y + (Math.random() - .5) * 14, vx: (Math.random() - .5) * 40, vy: 8 + Math.random() * 46, r: 1.6 + Math.random() * 4.2, life: 0, max: .6 + Math.random() * .8, turn: Math.random() * 3 });
      }
      context.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0);
      context.clearRect(0, 0, 814, 600);
      dust = dust.filter(bit => (bit.life += step) < bit.max);
      for (const bit of dust) {
        bit.x += bit.vx * step; bit.y += bit.vy * step;
        const left = 1 - bit.life / bit.max, r = bit.r * (.45 + left * .55) * (.6 + .4 * Math.abs(Math.sin(bit.turn + bit.life * 9)));
        context.globalAlpha = left; context.fillStyle = "#eec06f";
        context.beginPath(); context.moveTo(bit.x, bit.y - r * 1.5); context.lineTo(bit.x + r, bit.y); context.lineTo(bit.x, bit.y + r * 1.5); context.lineTo(bit.x - r, bit.y); context.fill();
      }
    }
    // نهاية الرسم: نشيل الأقنعة عشان ما يبقى أي حمل على الجوال، والفوانيس تتمايل بهدوء من CSS.
    function finish() {
      if (finished) return;
      finished = true; cancelAnimationFrame(frame); render(99); opening?.classList.add("is-in");
      svg.querySelectorAll(".rm-written").forEach(path => path.removeAttribute("mask"));
      svg.querySelector("defs").querySelectorAll("mask").forEach(mask => mask.remove());
      lamps.forEach(lamp => { lamp.style.transform = ""; });
      canvas.remove(); host.classList.add("is-done");
    }
    function tick(now) {
      if (!host.isConnected) return;
      if (!started) { started = now; lastDust = now; size(); }
      const t = (now - started) / 1000;
      if (t >= END) return finish();
      if (t >= HERO_AT) opening?.classList.add("is-in");
      render(t); sprinkle(t, now);
      frame = requestAnimationFrame(tick);
    }
    render(0);
    return { play() { if (reduced()) finish(); else frame = requestAnimationFrame(tick); }, finish, render, stop() { cancelAnimationFrame(frame); } };
  }

  // ---- الأصناف ----
  const TEXT = {
    ar: { kinds: n => `${n} نوع جديد من السمبوسة`, dough: "بالقمح الكامل والخميرة الطبيعية", isNew: "جديد", prep: "يحتاج تحضير من يوم إلى يومين", order: "وقت الطلب", day: "بعد يوم", days: "بعد يومين", add: "أضف", currency: "د.ك", inCart: "في السلة" },
    en: { kinds: n => `${n} new samosa fillings`, dough: "Whole wheat & natural sourdough", isNew: "New", prep: "Needs 1 to 2 days to prepare", order: "You order", day: "1 day", days: "2 days", add: "Add", currency: "KD", inCart: "in cart" }
  };
  const TRIANGLE = `<svg class="rm-fold" viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M50 12 L84 70 L16 70 Z"/></svg>`;
  function prepMarkup(text) {
    return `<div class="rm-prep"><strong>${text.prep}</strong>
      <div class="rm-days" aria-hidden="true"><i class="rm-rail"></i><i class="rm-window"></i>
        <span class="rm-stop"><b></b><small>${text.order}</small></span><span class="rm-stop"><b></b><small>${text.day}</small></span><span class="rm-stop"><b></b><small>${text.days}</small></span>
        <i class="rm-moon"><svg viewBox="0 0 24 24"><path d="M16.8 3.2A9.6 9.6 0 1 0 21 17.6 8.2 8.2 0 0 1 16.8 3.2Z"/></svg></i></div></div>`;
  }
  function itemMarkup(item, text, context) {
    const { escapeHtml: safe, lang } = context;
    const price = value => Number(value) % 1 ? Number(value).toFixed(3) : String(Number(value));
    return `<article class="rm-item is-${item.side === "left" ? "left" : "right"}" data-rm-item="${safe(item.id)}">
      <button type="button" class="rm-photo" data-rm-open="${safe(item.id)}" aria-label="${safe(item.name)}"><span class="rm-reveal"><img src="${safe(item.image)}" alt="" width="1200" height="966" decoding="async"></span>${TRIANGLE}</button>
      <div class="rm-copy">
        <span class="rm-new">${text.isNew}</span>
        <h3><span>${safe(item.name)}</span></h3>${lang === "ar" && item.nameOther ? `<p lang="en" dir="ltr">${safe(item.nameOther)}</p>` : ""}
        <div class="rm-prices">${item.options.map((option, i) => `<button type="button" class="rm-price ${i ? "is-gold" : "is-green"}" data-rm-add="${safe(item.id)}" data-rm-option="${safe(option.id)}" aria-label="${safe(`${text.add} ${item.name}، ${option.name}، ${price(option.price)} ${text.currency}`)}"><span>${safe(option.name)}</span><b>${price(option.price)}</b><em>${text.currency}</em><i data-rm-count></i></button>`).join("")}</div>
      </div></article>`;
  }

  function mount(stage, context) {
    const text = TEXT[context.lang] || TEXT.ar;
    const count = context.groups.reduce((sum, group) => sum + group.items.length, 0);
    const number = context.lang === "ar" ? new Intl.NumberFormat("ar-KW").format(count) : count;
    stage.innerHTML = `<div class="rm" dir="${context.lang === "ar" ? "rtl" : "ltr"}">
      <div class="rm-scene"></div>
      <header class="rm-intro"><h2>${text.kinds(number)}</h2><p>${text.dough}</p></header>
      ${prepMarkup(text)}
      ${context.groups.map(group => `<section class="rm-group"><h2 class="rm-group-title"><span>${context.escapeHtml(group.name)}</span></h2><div class="rm-list">${group.items.map(item => itemMarkup(item, text, context)).join("")}</div></section>`).join("")}
    </div>`;
    const root = stage.firstElementChild, holder = root.querySelector(".rm-scene");
    const scene = createScene(holder, context.art, context.hero);
    const began = performance.now();
    let scrolled = !context.intro;
    const revealables = [...root.querySelectorAll(".rm-intro,.rm-prep,.rm-group-title,.rm-item")];
    const waiting = new Set();
    const show = element => { element.classList.add("is-in"); waiting.delete(element); };
    const release = () => { let i = 0; for (const element of [...waiting]) setTimeout(show, 140 * i++, element); };
    const onScroll = () => { if (!scrolled && window.scrollY > 24) { scrolled = true; release(); } };
    window.addEventListener("scroll", onScroll, { passive: true });
    let observer = null, timer = 0;
    if (reduced() || !("IntersectionObserver" in window)) revealables.forEach(show);
    else {
      observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target); waiting.add(entry.target);
        // الأصناف اللي ظاهرة من أول الصفحة تنتظر الشعار يخلص، إلا لو العميل نزل بنفسه.
        if (scrolled || performance.now() - began > 3300) show(entry.target);
      }), { threshold: .22 });
      revealables.forEach(element => observer.observe(element));
      timer = setTimeout(() => { scrolled = true; release(); }, 3300);
    }
    if (context.intro) scene.play(); else scene.finish();
    holder.addEventListener("click", () => { scene.finish(); scrolled = true; release(); });
    function syncCart() {
      root.querySelectorAll("[data-rm-add]").forEach(button => {
        const quantity = context.quantity(button.dataset.rmAdd, button.dataset.rmOption);
        button.querySelector("[data-rm-count]").textContent = quantity ? String(quantity) : "";
        button.classList.toggle("has-count", quantity > 0);
      });
    }
    root.addEventListener("click", event => {
      const add = event.target.closest("[data-rm-add]");
      if (add) { context.add(add.dataset.rmAdd, add.dataset.rmOption); syncCart(); return; }
      const open = event.target.closest("[data-rm-open]");
      if (open) context.open(open.dataset.rmOpen);
    });
    syncCart();
    return { syncCart, scene, destroy() { observer?.disconnect(); clearTimeout(timer); scene.stop(); window.removeEventListener("scroll", onScroll); stage.innerHTML = ""; } };
  }
  window.RamadanShowcase = { mount };
})();
