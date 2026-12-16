let cart = {};
try {
  cart = JSON.parse(localStorage.getItem("be_cart") || "{}");
} catch (e) {
  cart = {};
}
const knownIds = new Set(["bissap", "yaourt", "ananas", "baobab", "cafe"]);
Object.keys(cart).forEach((k) => { if (!knownIds.has(k)) delete cart[k]; });

function saveCart() {
  localStorage.setItem("be_cart", JSON.stringify(cart));
}

function formatFcfa(n) {
  return n.toLocaleString("fr-FR") + " FCFA";
}

function cartEntries() {
  return Object.values(cart).filter((l) => l.qty > 0);
}

function subtotal() {
  return cartEntries().reduce((s, l) => s + l.price * l.qty, 0);
}

function deliveryFee(zone) {
  if (!zone) return CONFIG.deliveryFee;
  const st = subtotal();
  if (st >= CONFIG.freeDeliveryFrom) return 0;
  return CONFIG.zoneDeliveryFee[zone] != null ? CONFIG.zoneDeliveryFee[zone] : CONFIG.deliveryFee;
}

function total(zone) {
  return subtotal() + deliveryFee(zone);
}

function toast(message, icon) {
  const box = document.getElementById("toast-container");
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `<span style="font-size:1.2rem">${icon}</span><span>${message}</span>`;
  box.appendChild(el);
  setTimeout(() => {
    el.classList.add("out");
    setTimeout(() => el.remove(), 380);
  }, 2400);
}

function bump(el) {
  el.classList.remove("pop");
  void el.offsetWidth;
  el.classList.add("pop");
}

function confetti() {
  const layer = document.getElementById("confetti-layer");
  const colors = ["#f59e0b", "#ec4899", "#7c3aed", "#22c55e", "#38bdf8", "#fcd34d"];
  for (let i = 0; i < 90; i++) {
    const p = document.createElement("i");
    p.className = "confetti-piece";
    p.style.left = Math.random() * 100 + "vw";
    p.style.background = colors[i % colors.length];
    p.style.setProperty("--fall", 2.2 + Math.random() * 1.6 + "s");
    p.style.setProperty("--delay", Math.random() * 0.5 + "s");
    p.style.width = 6 + Math.random() * 8 + "px";
    p.style.height = 10 + Math.random() * 10 + "px";
    layer.appendChild(p);
  }
  setTimeout(() => { layer.innerHTML = ""; }, 4600);
}

function trackProductStats(order) {
  let stats = {};
  try { stats = JSON.parse(localStorage.getItem("be_product_stats") || "{}"); } catch (e) { stats = {}; }
  order.items.forEach((i) => {
    stats[i.name] = (stats[i.name] || 0) + i.qty;
  });
  localStorage.setItem("be_product_stats", JSON.stringify(stats));
}

function renderProducts() {
  const wrap = document.getElementById("products");
  wrap.innerHTML = "";
  CONFIG.products.forEach((p, idx) => {
    const card = document.createElement("article");
    card.className = "product-card";
    card.setAttribute("data-reveal", "");
    card.style.setProperty("--d", (idx % 3) * 90 + "ms");
    card.innerHTML = `
      <div class="product-visual"><img src="${p.image}" alt="${p.name} MADJEED 2.0 SUPER JUS" loading="lazy"></div>
      ${p.tag ? `<span class="product-tag">${p.tag}</span>` : ""}
      <h3>${p.name}</h3>
      <p class="product-desc">${p.desc}</p>
      <button class="price-option solo" data-add="${p.id}">
        <strong>1 unité</strong><span>${formatFcfa(p.price)}</span>
      </button>`;
    wrap.appendChild(card);
  });
}

function renderZones() {
  const zl = document.getElementById("zones-list");
  zl.innerHTML = "";
  Object.keys(CONFIG.zoneDeliveryFee).forEach((z) => {
    if (z === "Autre zone (à préciser)") return;
    const chip = document.createElement("span");
    chip.className = "zone-chip";
    chip.textContent = z;
    zl.appendChild(chip);
  });
  const sel = document.getElementById("f-zone");
  sel.innerHTML = "";
  Object.keys(CONFIG.zoneDeliveryFee).forEach((z) => {
    const opt = document.createElement("option");
    opt.value = z;
    opt.textContent = z + " — livraison " + formatFcfa(CONFIG.zoneDeliveryFee[z]);
    sel.appendChild(opt);
  });
}

function renderCart() {
  const items = document.getElementById("cart-items");
  const foot = document.getElementById("cart-foot");
  const entries = cartEntries();
  const count = entries.reduce((s, l) => s + l.qty, 0);
  const cc = document.getElementById("cart-count");
  const fc = document.getElementById("fab-count");
  cc.textContent = count;
  fc.textContent = count;
  if (count > 0) { bump(cc); bump(fc); }

  if (entries.length === 0) {
    items.innerHTML = `<p class="cart-empty"><span>🛒</span>Votre panier est vide.<br>Ajoutez un jus du catalogue 🍹</p>`;
    foot.innerHTML = "";
    return;
  }

  items.innerHTML = "";
  entries.forEach((l, idx) => {
    const row = document.createElement("div");
    row.className = "cart-line";
    row.style.animationDelay = idx * 50 + "ms";
    row.innerHTML = `
      <div class="cart-line-info">
        <strong>${l.emoji} ${l.name}</strong>
        <span>${formatFcfa(l.price)} × ${l.qty} = <strong>${formatFcfa(l.price * l.qty)}</strong></span>
      </div>
      <div class="qty">
        <button class="icon-btn" data-dec="${l.key}" aria-label="Retirer un">−</button>
        <span>${l.qty}</span>
        <button class="icon-btn" data-inc="${l.key}" aria-label="Ajouter un">+</button>
        <button class="icon-btn danger" data-del="${l.key}" aria-label="Supprimer">🗑</button>
      </div>`;
    items.appendChild(row);
  });

  const zone = document.getElementById("f-zone").value;
  const st = subtotal();
  const fee = deliveryFee(zone);
  foot.innerHTML = `
    <div class="cart-total-row"><span>Sous-total</span><strong>${formatFcfa(st)}</strong></div>
    <div class="cart-total-row"><span>Livraison</span><strong>${fee === 0 ? "Offerte 🎉" : formatFcfa(fee)}</strong></div>
    ${st < CONFIG.freeDeliveryFrom ? `<p class="cart-upsell">Plus que ${formatFcfa(CONFIG.freeDeliveryFrom - st)} pour la livraison offerte !</p>` : ""}
    <button class="btn btn-primary btn-block" id="go-order">Commander maintenant</button>`;
}

function openCart() {
  document.getElementById("cart-panel").classList.add("open");
  document.getElementById("cart-overlay").classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeCart() {
  document.getElementById("cart-panel").classList.remove("open");
  document.getElementById("cart-overlay").classList.remove("open");
  document.body.style.overflow = "";
}

function openOrder() {
  closeCart();
  updateOrderTotal();
  document.getElementById("order-overlay").classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeOrder() {
  document.getElementById("order-overlay").classList.remove("open");
  document.body.style.overflow = "";
}

function updateOrderTotal() {
  const zone = document.getElementById("f-zone").value;
  const el = document.getElementById("order-total");
  el.innerHTML = `
    <div><span>Sous-total</span><strong>${formatFcfa(subtotal())}</strong></div>
    <div><span>Livraison (${zone || "—"})</span><strong>${deliveryFee(zone) === 0 ? "Offerte" : formatFcfa(deliveryFee(zone))}</strong></div>
    <div class="grand"><span>Total à payer à la livraison</span><strong>${formatFcfa(total(zone))}</strong></div>`;
}

function buildOrderMessage(f) {
  const zone = f.zone;
  const fee = deliveryFee(zone);
  const lines = cartEntries().map((l) => `• ${l.qty} × ${l.name} — ${formatFcfa(l.price * l.qty)}`);
  return (
    `*NOUVELLE COMMANDE — ${CONFIG.businessName}*\n\n` +
    lines.join("\n") +
    `\n\nSous-total : ${formatFcfa(subtotal())}` +
    `\nLivraison (${zone}) : ${fee === 0 ? "offerte" : formatFcfa(fee)}` +
    `\n*TOTAL : ${formatFcfa(total(zone))}*\n\n` +
    `👤 Nom : ${f.name}\n` +
    `📞 Tél : ${f.phone}\n` +
    `📍 Quartier : ${zone}\n` +
    `🕒 Livraison : ${f.time}\n` +
    `💵 Paiement à la livraison : ${f.payment}\n` +
    (f.payment === "MTN MoMo" ? `📲 MoMo après livraison au ${CONFIG.momoNumber}\n` : "") +
    (f.notes ? `📝 Précisions : ${f.notes}\n` : "")
  );
}

function saveOrderForAdmin(order) {
  let orders = [];
  try {
    orders = JSON.parse(localStorage.getItem("be_orders") || "[]");
  } catch (e) {
    orders = [];
  }
  orders.unshift(order);
  localStorage.setItem("be_orders", JSON.stringify(orders));
}

function handleFormSubmit(e) {
  e.preventDefault();
  const zone = document.getElementById("f-zone").value;
  const order = {
    ref: "BE-" + Date.now().toString(36).toUpperCase(),
    date: new Date().toISOString(),
    name: document.getElementById("f-name").value.trim(),
    phone: document.getElementById("f-phone").value.trim(),
    zone: zone,
    time: document.getElementById("f-time").value,
    payment: document.getElementById("f-payment").value,
    notes: document.getElementById("f-notes").value.trim(),
    items: cartEntries().map((l) => ({ name: l.name, qty: l.qty, price: l.price })),
    subtotal: subtotal(),
    delivery: deliveryFee(zone),
    total: total(zone),
    status: "nouvelle"
  };
  saveOrderForAdmin(order);
  trackProductStats(order);
  const msg = buildOrderMessage(order);
  const url = "https://wa.me/" + CONFIG.whatsappNumber + "?text=" + encodeURIComponent(msg);
  window.open(url, "_blank");
  cart = {};
  saveCart();
  renderCart();
  closeOrder();
  confetti();
  toast("Commande " + order.ref + " prête ! Envoyez-la dans WhatsApp 🚀", "✅");
}

document.addEventListener("click", (e) => {
  const add = e.target.closest("[data-add]");
  if (add) {
    const id = add.dataset.add;
    const p = CONFIG.products.find((x) => x.id === id);
    if (!cart[id]) cart[id] = { key: id, id, name: p.name, emoji: p.emoji, price: p.price, qty: 0 };
    cart[id].qty += 1;
    saveCart();
    renderCart();
    const fab = document.getElementById("fab-cart");
    fab.classList.remove("bounce");
    void fab.offsetWidth;
    fab.classList.add("bounce");
    toast(p.emoji + " " + p.name + " ajouté au panier", "🛒");
    return;
  }
  const inc = e.target.closest("[data-inc]");
  if (inc) { cart[inc.dataset.inc].qty += 1; saveCart(); renderCart(); return; }
  const dec = e.target.closest("[data-dec]");
  if (dec) {
    const k = dec.dataset.dec;
    cart[k].qty -= 1;
    if (cart[k].qty <= 0) delete cart[k];
    saveCart();
    renderCart();
    return;
  }
  const del = e.target.closest("[data-del]");
  if (del) { delete cart[del.dataset.del]; saveCart(); renderCart(); return; }
  if (e.target.closest("#go-order")) { openOrder(); return; }
  if (e.target.closest("#open-cart") || e.target.closest("#fab-cart")) { openCart(); return; }
  if (e.target.closest("#close-cart") || e.target.id === "cart-overlay") { closeCart(); return; }
  if (e.target.closest("#close-order") || e.target.id === "order-overlay") { closeOrder(); }
});

document.getElementById("f-zone").addEventListener("change", updateOrderTotal);
document.getElementById("order-form").addEventListener("submit", handleFormSubmit);

const revealObserver = ("IntersectionObserver" in window)
  ? new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("visible");
          revealObserver.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 })
  : null;

function observeReveals() {
  document.querySelectorAll("[data-reveal]").forEach((el) => {
    if (revealObserver) {
      el.classList.add("reveal-init");
      revealObserver.observe(el);
    }
  });
  setTimeout(() => {
    document.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("visible"));
  }, 2500);
}

const header = document.getElementById("site-header");
const progressBar = document.getElementById("progress-bar");
window.addEventListener("scroll", () => {
  header.classList.toggle("scrolled", window.scrollY > 10);
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progressBar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
}, { passive: true });

const themeToggle = document.getElementById("theme-toggle");
function applyThemeIcon() {
  themeToggle.textContent = document.documentElement.dataset.theme === "dark" ? "☀️" : "🌙";
}
themeToggle.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("be_theme", next);
  applyThemeIcon();
});
applyThemeIcon();

document.querySelector('[data-info="phone"]').textContent = CONFIG.contactPhone;
document.querySelector('[data-info="momo"]').textContent = CONFIG.momoNumber;
document.getElementById("year").textContent = new Date().getFullYear();
renderProducts();
renderZones();
observeReveals();
renderCart();
