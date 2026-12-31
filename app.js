// Segema Auto Spa — interactions.

/* ============ EDIT HERE ============ */

const WHATSAPP_NUMBER = "527771801812";

// Price list (MXN), from Segema's menu. null = "Cotizar" (no fixed price for that size).
// If you change a price here, change it too in the "lista completa" table in index.html.
const PRICES = {
  chico:   { expres: 90,  interiores: 500,  pulido: 700,  motor: 250,  cristales: 200,  grafeno: 300 },
  mediano: { expres: 100, interiores: 700,  pulido: 900,  motor: 350,  cristales: 300,  grafeno: 400 },
  grande:  { expres: 110, interiores: 900,  pulido: 1100, motor: 450,  cristales: 400,  grafeno: 500 },
  pickup:  { expres: 130, interiores: null, pulido: null, motor: null, cristales: null, grafeno: null },
};

// Photos. Put the files in assets/fotos/ with these names. Missing files are skipped.
//   hero.mp4 or hero.jpg      -> background of the first screen
//   antes-1.jpg + despues-1.jpg -> before / after slider
//   trabajo-1.jpg ... trabajo-12.jpg -> gallery
//   servicio-expres.jpg, servicio-interiores.jpg, servicio-pulido.jpg,
//   servicio-motor.jpg, servicio-cristales.jpg, servicio-grafeno.jpg -> price list cards
const GALLERY = Array.from({ length: 12 }, (_, i) => `assets/fotos/trabajo-${i + 1}.jpg`);

/* =================================== */

const VEHICLE_NAMES = { chico: "auto chico", mediano: "auto mediano", grande: "auto grande", pickup: "pick up" };
const SIZE_TAGS = { chico: "Auto chico", mediano: "Auto mediano", grande: "Auto grande", pickup: "Pick up" };
// Size label on each service photo (updated by renderPrices)
document.querySelectorAll(".svc").forEach((card) => {
  const tag = document.createElement("span");
  tag.className = "svc__tag";
  tag.setAttribute("aria-hidden", "true");
  card.prepend(tag);
});
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const money = (n) => "$" + n.toLocaleString("es-MX");
const $ = (s) => document.querySelector(s);
const loadImage = (src) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

let vehicle = "chico";

function waLink(service) {
  const text = `Hola, Segema. Quiero agendar ${service} para mi ${VEHICLE_NAMES[vehicle]}. ¿Qué horarios tienen?`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

function renderPrices(animate) {
  const p = PRICES[vehicle];
  document.querySelectorAll(".svc__tag").forEach((t) => (t.textContent = SIZE_TAGS[vehicle]));
  document.querySelectorAll("span[data-price]").forEach((el) => {
    const v = p[el.dataset.price];
    el.textContent = v == null ? "Cotizar" : money(v);
    el.closest(".svc__price")?.classList.toggle("is-quote", v == null);
    if (animate && !reduceMotion) {
      el.classList.remove("bump");
      void el.offsetWidth;
      el.classList.add("bump");
    }
  });
  const col = Object.keys(PRICES).indexOf(vehicle) + 1;
  document.querySelectorAll(".pricelist tr").forEach((tr) =>
    [...tr.children].forEach((cell, i) => cell.classList.toggle("is-on", i === col))
  );
  document.querySelectorAll(".js-wa").forEach((a) => {
    a.href = a.dataset.text
      ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(a.dataset.text)}`
      : waLink(a.dataset.service);
    a.target = "_blank";
    a.rel = "noopener";
  });
}

$("#vehicle").addEventListener("change", (e) => {
  if (e.target.name !== "vehicle") return;
  vehicle = e.target.value;
  renderPrices(true);
});

/* Top bar turns solid after scrolling */
const topbar = $("#topbar");
const onScroll = () => topbar.classList.toggle("is-solid", window.scrollY > 40);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* Hero media: video, then photo, otherwise the animated logo stays */
const hero = $(".hero");
const heroVideo = $("#hero-video");
heroVideo.addEventListener("loadeddata", () => hero.classList.add("has-video"));
heroVideo.querySelector("source").addEventListener("error", async () => {
  heroVideo.remove();
  const img = await loadImage("assets/fotos/hero.jpg");
  if (img) {
    $("#hero-photo").style.backgroundImage = `url("${img.src}")`;
    hero.classList.add("has-photo");
  }
});
if (reduceMotion) heroVideo.removeAttribute("autoplay");

/* Count-up stats */
function countUp(el) {
  const to = Number(el.dataset.to);
  const fmt = (v) => (el.dataset.sep ? v.toLocaleString("es-MX") : String(v));
  if (reduceMotion) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), dur = 1400;
  const tick = (t) => {
    const k = Math.min(1, (t - t0) / dur);
    el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3))));
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
setTimeout(() => document.querySelectorAll(".count").forEach(countUp), 400);

/* Reveal sections on scroll */
const revealTargets = document.querySelectorAll(".section-head, .compare, .gallery-head, .svc, .pricelist, .cabin, .sizes, .services li, .p-card, .steps li, .faq details, .hours, .map");
if ("IntersectionObserver" in window && !reduceMotion) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  revealTargets.forEach((el, i) => {
    el.classList.add("reveal");
    el.style.transitionDelay = `${(i % 4) * 70}ms`;
    io.observe(el);
  });
}

/* Before / after slider */
const compare = $("#compare");
const range = $("#compare-range");
const setCut = (v) => compare.style.setProperty("--cut", v + "%");
range.addEventListener("input", () => setCut(range.value));

Promise.all([loadImage("assets/fotos/antes-1.jpg"), loadImage("assets/fotos/despues-1.jpg")]).then(([a, b]) => {
  if (!a || !b) return;
  $("#cmp-before").src = a.src;
  $("#cmp-after").src = b.src;
  $("#cmp-before").alt = "Auto antes del servicio";
  $("#cmp-after").alt = "Auto después del servicio";
  compare.classList.add("has-photos");
});

// One wash pass when the slider first comes into view
if (!reduceMotion && "IntersectionObserver" in window) {
  let touched = false;
  range.addEventListener("pointerdown", () => (touched = true), { once: true });
  range.addEventListener("keydown", () => (touched = true), { once: true });
  const io = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting) return;
    io.disconnect();
    const from = 95, to = 50, dur = 1500;
    let t0 = null;
    const step = (t) => {
      if (touched) return;
      if (t0 === null) t0 = t;
      const k = Math.min(1, (t - t0) / dur);
      const v = from + (to - from) * (1 - Math.pow(1 - k, 3));
      setCut(v); range.value = v; spawnBubble(v);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, { threshold: 0.6 });
  io.observe(compare);
}

// Foam bubbles behind the handle
const foam = $("#foam");
let lastBubble = 0;
function spawnBubble(pos) {
  if (reduceMotion) return;
  const now = performance.now();
  if (now - lastBubble < 45 || foam.childElementCount > 18) return;
  lastBubble = now;
  const b = document.createElement("span");
  const size = 8 + Math.random() * 16;
  b.className = "bubble";
  b.style.cssText = `left:${pos}%;top:${30 + Math.random() * 50}%;width:${size}px;height:${size}px;--dx:${(Math.random() - 0.5) * 40}px`;
  foam.appendChild(b);
  b.addEventListener("animationend", () => b.remove());
}
range.addEventListener("input", () => spawnBubble(range.value));

/* Optional photos on the price cards */
document.querySelectorAll(".svc").forEach(async (card) => {
  const img = await loadImage(`assets/fotos/servicio-${card.dataset.key}.jpg`);
  if (!img) return;
  const box = card.querySelector(".svc__photo");
  box.style.backgroundImage = `url("${img.src}")`;
  card.classList.add("has-photo");
});

/* Gallery */
const gallery = $("#gallery");
const viewer = $("#viewer");
const viewerImg = $("#viewer-img");
Promise.all(GALLERY.map(loadImage)).then((imgs) => {
  const found = imgs.filter(Boolean);
  if (!found.length) return;
  $("#gallery-head").hidden = false;
  found.forEach((img, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("aria-label", `Ver foto ${i + 1} en grande`);
    const thumb = document.createElement("img");
    thumb.src = img.src;
    thumb.alt = `Trabajo de Segema ${i + 1}`;
    thumb.loading = "lazy";
    btn.appendChild(thumb);
    btn.addEventListener("click", () => {
      viewerImg.src = img.src;
      viewerImg.alt = thumb.alt;
      viewer.showModal();
    });
    gallery.appendChild(btn);
  });
});
viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });

/* Interior detailing: highlight the zone for each service */
const cabin = $("#cabin");
const cabinButtons = [...document.querySelectorAll("#cabin-list button")];
let cabinTimer = null;
function showZone(zone) {
  cabin.dataset.on = zone;
  cabinButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.zone === zone)));
}
cabinButtons.forEach((b) =>
  b.addEventListener("click", () => {
    clearInterval(cabinTimer);
    cabinTimer = "stopped";
    showZone(b.dataset.zone);
  })
);
if (!reduceMotion && "IntersectionObserver" in window) {
  let i = 0;
  new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (cabinTimer === "stopped") return;
      if (e.isIntersecting && !cabinTimer) {
        cabinTimer = setInterval(() => {
          i = (i + 1) % cabinButtons.length;
          showZone(cabinButtons[i].dataset.zone);
        }, 1700);
      } else if (!e.isIntersecting && cabinTimer) {
        clearInterval(cabinTimer);
        cabinTimer = null;
      }
    });
  }, { threshold: 0.5 }).observe(cabin);
}

/* Interior detailing: size picker with real car photos and real prices */
const garage = $("#garage");
const carBox = $("#garage-car");
const carImg = $("#car-img");
const carRefl = $("#car-refl");
const carModel = $("#car-model");
const sizeName = $("#size-name");
const sizePrice = $("#size-price");
const interiorCta = $(".js-wa-interior");
const MAX_LEN = 5.7; // Suburban length in meters = full width
let shownPrice = 1000;
let swapTimer = null;

// Preload every car so switching is instant
document.querySelectorAll('#size-pick input').forEach((i) => loadImage(`assets/autos/${i.dataset.car}.webp`));

function setCarWidth(len) {
  garage.style.setProperty("--w", `${(Number(len) / MAX_LEN) * 96}%`);
}
function setInteriorLink(label, model) {
  const text = `Hola, Segema. Quiero agendar el Detallado interior completo para mi unidad (${label}, tipo ${model}). ¿Qué horarios tienen?`;
  interiorCta.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  interiorCta.target = "_blank";
  interiorCta.rel = "noopener";
}
function countTo(target) {
  if (reduceMotion) { sizePrice.textContent = money(target); shownPrice = target; return; }
  const from = shownPrice, t0 = performance.now(), dur = 450;
  const tick = (t) => {
    const k = Math.min(1, (t - t0) / dur);
    sizePrice.textContent = money(Math.round(from + (target - from) * (1 - Math.pow(1 - k, 3))));
    if (k < 1) requestAnimationFrame(tick); else shownPrice = target;
  };
  requestAnimationFrame(tick);
}
function showCar(input) {
  const src = `assets/autos/${input.dataset.car}.webp`;
  const label = input.nextElementSibling.firstChild.textContent.trim();
  const apply = () => {
    carImg.src = src;
    carRefl.src = src;
    carImg.alt = `Ejemplo de ${label.toLowerCase()}: ${input.dataset.model}`;
    carModel.textContent = `Ej.: ${input.dataset.model}`;
    setCarWidth(input.dataset.len);
  };
  if (reduceMotion) { apply(); return; }
  clearTimeout(swapTimer);
  carBox.classList.remove("is-in");
  carBox.classList.add("is-out");
  swapTimer = setTimeout(() => {
    apply();
    carBox.classList.remove("is-out");
    void carBox.offsetWidth;
    carBox.classList.add("is-in");
  }, 260);
}
$("#size-pick").addEventListener("change", (e) => {
  const input = e.target;
  if (input.name !== "size") return;
  const label = input.nextElementSibling.firstChild.textContent.trim();
  sizeName.textContent = label;
  countTo(Number(input.dataset.amount));
  showCar(input);
  setInteriorLink(label, input.dataset.model);
});
setCarWidth(3.83);
setInteriorLink("Unidad chica", "Nissan March");
/* Opening hours in Cuernavaca time: Mon–Fri 8–18, Sat–Sun 8–16 */
(function openStatus() {
  const HOURS = { 0: [8, 16], 1: [8, 18], 2: [8, 18], 3: [8, 18], 4: [8, 18], 5: [8, 18], 6: [8, 16] };
  const fmt = (h) => (h > 12 ? h - 12 + " p.m." : h + (h === 12 ? " p.m." : " a.m."));
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Mexico_City", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  const now = Number(get("hour")) + Number(get("minute")) / 60;
  const row = document.querySelector(`#hours-body tr[data-day="${day}"]`);
  if (row) row.classList.add("is-today");
  const [open, close] = HOURS[day];
  const el = $("#open-now");
  if (now >= open && now < close) {
    el.textContent = `Abierto ahora, cierra a las ${fmt(close)}`;
    el.classList.add("is-open");
  } else {
    const next = now < open ? `hoy a las ${fmt(open)}` : `mañana a las ${fmt(HOURS[(day + 1) % 7][0])}`;
    el.textContent = `Cerrado ahora, abre ${next}`;
  }
  el.hidden = false;
})();

// Bottom bar: highlight the section currently on screen
(() => {
  const links = [...document.querySelectorAll(".bottomnav a")];
  const sections = [document.getElementById("inicio"), ...links.map((a) => document.getElementById(a.dataset.spy))].filter(Boolean);
  if (!("IntersectionObserver" in window) || !sections.length) return;
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.toggle("is-active", a.dataset.spy === e.target.id));
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sections.forEach((s) => io.observe(s));
})();

$("#year").textContent = new Date().getFullYear();
renderPrices(false);
