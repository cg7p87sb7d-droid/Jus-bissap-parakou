let cart = {};
try {
  cart = JSON.parse(localStorage.getItem("be_cart") || "{}");
} catch (e) {
  cart = {};
}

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

function renderProducts() {
  const wrap = document.getElementById("products");
  wrap.innerHTML = "";
  CONFIG.products.forEach((p) => {
    const card = document.createElement("article");
    card.className = "product-card";
    card.innerHTML = `
      <div class="product-emoji">${p.emoji}</div>
      ${p.tag ? `<span class="product-tag">${p.tag}</span>` : ""}
      <h3>${p.name}</h3>
      <p class="product-desc">${p.desc}</p>
      <div class="product-prices">
        <button class="price-option" data-add="${p.id}" data-size="500ml" data-price="${p.price500}">
          <strong>500 ml</strong><span>${formatFcfa(p.price500)}</span>
        </button>
        <button class="price-option" data-add="${p.id}" data-size="1L" data-price="${p.price1l}">
          <strong>1 L</strong><span>${formatFcfa(p.price1l)}</span>
        </button>
      </div>`;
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
  document.getElementById("cart-count").textContent = entries.reduce((s, l) => s + l.qty, 0);

  if (entries.length === 0) {
    items.innerHTML = `<p class="cart-empty">Votre panier est vide. Ajoutez un jus du catalogue 🍹</p>`;
    foot.innerHTML = "";
    return;
  }

  items.innerHTML = "";
  entries.forEach((l) => {
    const row = document.createElement("div");
    row.className = "cart-line";
    row.innerHTML = `
      <div class="cart-line-info">
        <strong>${l.emoji} ${l.name} <small>(${l.size})</small></strong>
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
    <button class="btn btn-primary btn-block" id="go-order">Commander</button>`;
}

function openCart() {
  document.getElementById("cart-panel").hidden = false;
  document.getElementById("cart-overlay").hidden = false;
}

function closeCart() {
  document.getElementById("cart-panel").hidden = true;
  document.getElementById("cart-overlay").hidden = true;
}

function openOrder() {
  closeCart();
  updateOrderTotal();
  document.getElementById("order-overlay").hidden = false;
}

function closeOrder() {
  document.getElementById("order-overlay").hidden = true;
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
  const lines = cartEntries().map((l) => `• ${l.qty} × ${l.name} (${l.size}) — ${formatFcfa(l.price * l.qty)}`);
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
  const order = {
    ref: "BE-" + Date.now().toString(36).toUpperCase(),
    date: new Date().toISOString(),
    name: document.getElementById("f-name").value.trim(),
    phone: document.getElementById("f-phone").value.trim(),
    zone: document.getElementById("f-zone").value,
    time: document.getElementById("f-time").value,
    payment: document.getElementById("f-payment").value,
    notes: document.getElementById("f-notes").value.trim(),
    items: cartEntries().map((l) => ({ name: l.name, size: l.size, qty: l.qty, price: l.price })),
    subtotal: subtotal(),
    delivery: deliveryFee(document.getElementById("f-zone").value),
    total: total(document.getElementById("f-zone").value),
    status: "nouvelle"
  };
  saveOrderForAdmin(order);
  const msg = buildOrderMessage(order);
  const url = "https://wa.me/" + CONFIG.whatsappNumber + "?text=" + encodeURIComponent(msg);
  window.open(url, "_blank");
  cart = {};
  saveCart();
  renderCart();
  closeOrder();
  alert("Merci " + order.name + " ! Votre commande " + order.ref + " a été préparée dans WhatsApp. Envoyez-la pour confirmer.");
}

document.addEventListener("click", (e) => {
  const add = e.target.closest("[data-add]");
  if (add) {
    const id = add.dataset.add;
    const p = CONFIG.products.find((x) => x.id === id);
    const key = id + "-" + add.dataset.size;
    if (!cart[key]) cart[key] = { key, id, name: p.name, emoji: p.emoji, size: add.dataset.size, price: Number(add.dataset.price), qty: 0 };
    cart[key].qty += 1;
    saveCart();
    renderCart();
    openCart();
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
  if (e.target.closest("#open-cart")) { openCart(); return; }
  if (e.target.closest("#close-cart") || e.target.id === "cart-overlay") { closeCart(); return; }
  if (e.target.closest("#close-order") || e.target.id === "order-overlay") { closeOrder(); }
});

document.getElementById("f-zone").addEventListener("change", updateOrderTotal);
document.getElementById("order-form").addEventListener("submit", handleFormSubmit);

document.querySelector('[data-info="phone"]').textContent = CONFIG.contactPhone;
document.querySelector('[data-info="momo"]').textContent = CONFIG.momoNumber;
document.getElementById("year").textContent = new Date().getFullYear();
renderProducts();
renderZones();
renderCart();
