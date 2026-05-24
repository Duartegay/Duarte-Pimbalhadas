const cart = document.querySelector(".cart-pill");
const buyButtons = document.querySelectorAll(".product-card .buy-row button");
const cards = document.querySelectorAll(".product-card");
const contactForm = document.querySelector(".contact-form");
const checkoutForm = document.querySelector(".checkout-form");
const adminLoginForm = document.querySelector(".admin-login-form");
const adminSettingsForm = document.querySelector(".admin-settings");
const CART_KEY = "duarte-pimbalhadas-cart";
const SETTINGS_KEY = "duarte-pimbalhadas-settings";
const ADMIN_SESSION_KEY = "duarte-pimbalhadas-admin";
const DEFAULT_SETTINGS = {
  storeEmail: "apoio@duartepimbalhadas.pt",
  mbway: "coloca-o-teu-numero",
  iban: "coloca-o-teu-iban"
};

const money = new Intl.NumberFormat("pt-PT", {
  style: "currency",
  currency: "EUR"
});

let cartItems = loadCart();
let storeSettings = loadSettings();

function loadSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(storeSettings));
}

function loadCart() {
  try {
    const savedCart = JSON.parse(localStorage.getItem(CART_KEY));
    if (!Array.isArray(savedCart)) return [];

    return savedCart
      .filter((item) => item && item.name && Number(item.price) > 0)
      .map((item) => ({
        id: item.id || makeProductId(item.name, item.optionValue || "Único"),
        name: item.name,
        price: Number(item.price),
        short: item.short || "DP",
        optionLabel: item.optionLabel || "Opção",
        optionValue: item.optionValue || "Único",
        qty: Math.max(1, Number(item.qty) || 1)
      }));
  } catch {
    return [];
  }
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cartItems));
}

function parsePrice(text) {
  return Number(text.replace("€", "").replace(",", ".").trim());
}

function cartCount() {
  return cartItems.reduce((sum, item) => sum + item.qty, 0);
}

function cartTotal() {
  return cartItems.reduce((sum, item) => sum + item.price * item.qty, 0);
}

function updateCartBadge() {
  if (!cart) return;

  const count = cartCount();
  cart.textContent = `Cesto ${count}`;
  cart.setAttribute("aria-label", count === 1 ? "Abrir cesto com 1 artigo" : `Abrir cesto com ${count} artigos`);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[char]));
}

function createCartDrawer() {
  if (document.querySelector(".cart-drawer")) return;

  document.body.insertAdjacentHTML("beforeend", `
    <div class="cart-overlay" data-cart-close></div>
    <aside class="cart-drawer" aria-hidden="true" aria-label="Carrinho de compras">
      <div class="cart-head">
        <div>
          <p class="eyebrow">Cesto oficial</p>
          <h2>As tuas pimbalhadas</h2>
        </div>
        <button class="cart-close" type="button" aria-label="Fechar carrinho" data-cart-close>x</button>
      </div>
      <div class="cart-list"></div>
      <div class="cart-empty">
        <strong>O cesto está mais vazio que prato de tremoços no fim da festa.</strong>
        <a class="primary-btn" href="produtos.html">Ver produtos</a>
      </div>
      <div class="cart-summary">
        <div><span>Total</span><strong class="cart-total">0,00 €</strong></div>
        <button class="checkout-btn" type="button">Ir para pagamento</button>
        <button class="clear-cart" type="button">Limpar cesto</button>
      </div>
    </aside>
  `);

  document.querySelectorAll("[data-cart-close]").forEach((element) => {
    element.addEventListener("click", closeCart);
  });

  document.querySelector(".clear-cart").addEventListener("click", () => {
    cartItems = [];
    saveCart();
    updateCartBadge();
    renderCart();
  });

  document.querySelector(".checkout-btn").addEventListener("click", startCheckout);
}

function openCart() {
  createCartDrawer();
  renderCart();
  document.body.classList.add("cart-open");
  document.querySelector(".cart-drawer").setAttribute("aria-hidden", "false");
}

function closeCart() {
  document.body.classList.remove("cart-open");
  const drawer = document.querySelector(".cart-drawer");
  if (drawer) drawer.setAttribute("aria-hidden", "true");
}

function renderCart() {
  createCartDrawer();
  const list = document.querySelector(".cart-list");
  const empty = document.querySelector(".cart-empty");
  const summary = document.querySelector(".cart-summary");
  const total = document.querySelector(".cart-total");

  list.innerHTML = cartItems.map((item) => `
    <article class="cart-item">
      <div class="cart-thumb">${escapeHtml(item.short)}</div>
      <div>
        <h3>${escapeHtml(item.name)}</h3>
        <p>${escapeHtml(item.optionLabel)}: ${escapeHtml(item.optionValue)}</p>
        <p>${money.format(item.price)} · qtd. ${item.qty}</p>
        <div class="cart-actions">
          <button type="button" aria-label="Diminuir quantidade de ${escapeHtml(item.name)}" data-cart-dec="${escapeHtml(item.id)}">-</button>
          <button type="button" aria-label="Aumentar quantidade de ${escapeHtml(item.name)}" data-cart-inc="${escapeHtml(item.id)}">+</button>
          <button type="button" data-cart-remove="${escapeHtml(item.id)}">Remover</button>
        </div>
      </div>
    </article>
  `).join("");

  empty.hidden = cartItems.length > 0;
  summary.hidden = cartItems.length === 0;
  total.textContent = money.format(cartTotal());

  list.querySelectorAll("[data-cart-inc]").forEach((button) => {
    button.addEventListener("click", () => changeQty(button.dataset.cartInc, 1));
  });
  list.querySelectorAll("[data-cart-dec]").forEach((button) => {
    button.addEventListener("click", () => changeQty(button.dataset.cartDec, -1));
  });
  list.querySelectorAll("[data-cart-remove]").forEach((button) => {
    button.addEventListener("click", () => removeItem(button.dataset.cartRemove));
  });
}

function changeQty(id, delta) {
  cartItems = cartItems
    .map((item) => item.id === id ? { ...item, qty: item.qty + delta } : item)
    .filter((item) => item.qty > 0);
  saveCart();
  updateCartBadge();
  renderCart();
}

function removeItem(id) {
  cartItems = cartItems.filter((item) => item.id !== id);
  saveCart();
  updateCartBadge();
  renderCart();
}

function getProductOption(card) {
  const label = card.querySelector(".product-options label");
  const select = card.querySelector(".product-options select");

  return {
    optionLabel: label ? label.childNodes[0].textContent.trim() : "Opção",
    optionValue: select ? select.value : "Único"
  };
}

function makeProductId(name, optionValue) {
  return `${name}-${optionValue}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function buildOrderLines() {
  return cartItems.map((item) => {
    const subtotal = money.format(item.price * item.qty);
    return `- ${item.qty} x ${item.name} (${item.optionLabel}: ${item.optionValue}) - ${subtotal}`;
  });
}

function buildOrderBody() {
  return [
    "Olá Duarte Pimbalhadas,",
    "",
    "Quero fazer esta encomenda:",
    ...buildOrderLines(),
    "",
    `Total: ${money.format(cartTotal())}`,
    "",
    "Nome:",
    "Telefone:",
    "Morada de entrega:",
    "Observações:"
  ].join("\n");
}

function startCheckout() {
  if (!cartItems.length) return;

  window.location.href = "pagamentos.html";
}

buyButtons.forEach((button) => {
  button.setAttribute("type", "button");

  button.addEventListener("click", () => {
    const card = button.closest(".product-card");
    const name = card.querySelector("h3").textContent.trim();
    const price = parsePrice(card.querySelector(".buy-row strong").textContent);
    const short = card.querySelector(".mockup span")?.textContent.trim().split(/\s+/)[0] || "DP";
    const { optionLabel, optionValue } = getProductOption(card);
    const id = makeProductId(name, optionValue);
    const existing = cartItems.find((item) => item.id === id);

    if (existing) {
      existing.qty += 1;
    } else {
      cartItems.push({ id, name, price, short, optionLabel, optionValue, qty: 1 });
    }

    saveCart();
    updateCartBadge();
    button.textContent = "No cesto";
    button.animate(
      [
        { transform: "scale(1) rotate(0deg)" },
        { transform: "scale(1.12) rotate(-3deg)" },
        { transform: "scale(1) rotate(0deg)" }
      ],
      { duration: 360, easing: "cubic-bezier(.2,.8,.2,1)" }
    );
    openCart();
  });
});

if (cart) {
  cart.addEventListener("click", (event) => {
    event.preventDefault();
    openCart();
  });
}

if (contactForm) {
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!contactForm.reportValidity()) return;

    const data = new FormData(contactForm);
    const name = data.get("nome");
    const email = data.get("email");
    const message = data.get("mensagem");
    const subject = encodeURIComponent(`Contacto Duarte Pimbalhadas - ${name}`);
    const body = encodeURIComponent([
      `Nome: ${name}`,
      `Email: ${email}`,
      "",
      message
    ].join("\n"));

    window.location.href = `mailto:${storeSettings.storeEmail}?subject=${subject}&body=${body}`;
  });
}

function renderCheckoutPage() {
  const checkoutItems = document.querySelector(".checkout-items");
  if (!checkoutItems) return;

  const empty = document.querySelector(".checkout-empty");
  const summary = document.querySelector(".summary-lines");
  const subtotal = document.querySelector("[data-summary-subtotal]");
  const total = document.querySelector("[data-summary-total]");
  const submit = document.querySelector(".checkout-submit");
  const hasItems = cartItems.length > 0;

  checkoutItems.innerHTML = cartItems.map((item) => `
    <article class="checkout-item">
      <div class="cart-thumb">${escapeHtml(item.short)}</div>
      <div>
        <h3>${escapeHtml(item.name)}</h3>
        <p>${escapeHtml(item.optionLabel)}: ${escapeHtml(item.optionValue)}</p>
        <p>${item.qty} x ${money.format(item.price)}</p>
      </div>
      <strong>${money.format(item.price * item.qty)}</strong>
    </article>
  `).join("");

  empty.hidden = hasItems;
  summary.hidden = !hasItems;
  if (submit) submit.disabled = !hasItems;
  if (subtotal) subtotal.textContent = money.format(cartTotal());
  if (total) total.textContent = money.format(cartTotal());
}

function buildCheckoutBody(data) {
  const payment = data.get("pagamento");
  const paymentInstructions = payment === "MB WAY"
    ? `Pagamento por MB WAY para: ${storeSettings.mbway}`
    : `Pagamento por transferência para IBAN: ${storeSettings.iban}`;

  return [
    "Olá Duarte Pimbalhadas,",
    "",
    "Quero confirmar esta encomenda:",
    ...buildOrderLines(),
    "",
    `Total: ${money.format(cartTotal())}`,
    "",
    "Dados do cliente:",
    `Nome: ${data.get("nome")}`,
    `Email: ${data.get("email")}`,
    `Telefone: ${data.get("telefone")}`,
    `Morada: ${data.get("morada")}`,
    `Código postal: ${data.get("codigoPostal")}`,
    `Localidade: ${data.get("localidade")}`,
    `Método de pagamento: ${payment}`,
    `Observações: ${data.get("observacoes") || "Sem observações"}`,
    "",
    paymentInstructions,
    "Enviarei comprovativo após pagamento."
  ].join("\n");
}

function showCheckoutError(message) {
  let error = document.querySelector(".checkout-error");
  if (!error && checkoutForm) {
    error = document.createElement("p");
    error.className = "checkout-error";
    checkoutForm.append(error);
  }
  if (error) error.textContent = message;
}

if (checkoutForm) {
  renderCheckoutPage();

  const mbwayTarget = document.querySelector("[data-pay-mbway]");
  const ibanTarget = document.querySelector("[data-pay-iban]");
  if (mbwayTarget) mbwayTarget.textContent = storeSettings.mbway;
  if (ibanTarget) ibanTarget.textContent = storeSettings.iban;

  checkoutForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!cartItems.length) {
      window.location.href = "produtos.html";
      return;
    }

    if (!checkoutForm.reportValidity()) return;

    const data = new FormData(checkoutForm);
    const subject = encodeURIComponent("Pedido Duarte Pimbalhadas - pagamento manual");
    const body = encodeURIComponent(buildCheckoutBody(data));
    const fallback = document.querySelector(".checkout-email-fallback");
    if (fallback) fallback.href = `mailto:${storeSettings.storeEmail}?subject=${subject}&body=${body}`;
    window.location.href = `mailto:${storeSettings.storeEmail}?subject=${subject}&body=${body}`;
  });
}

function isAdminLoggedIn() {
  return sessionStorage.getItem(ADMIN_SESSION_KEY) === "true";
}

function renderAdmin() {
  const login = document.querySelector(".admin-login");
  const panel = document.querySelector(".admin-panel");
  if (!login || !panel) return;

  const loggedIn = isAdminLoggedIn();
  login.hidden = loggedIn;
  panel.hidden = !loggedIn;

  if (!loggedIn) return;

  if (adminSettingsForm) {
    adminSettingsForm.elements.storeEmail.value = storeSettings.storeEmail;
    adminSettingsForm.elements.mbway.value = storeSettings.mbway;
    adminSettingsForm.elements.iban.value = storeSettings.iban;
  }

  const count = document.querySelector("[data-admin-cart-count]");
  const total = document.querySelector("[data-admin-cart-total]");
  if (count) count.textContent = String(cartCount());
  if (total) total.textContent = money.format(cartTotal());
}

if (adminLoginForm) {
  renderAdmin();

  adminLoginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(adminLoginForm);
    const user = data.get("user");
    const password = data.get("password");

    if (user === "admin" && password === "pimba2026") {
      sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
      renderAdmin();
      return;
    }

    adminLoginForm.classList.add("shake");
    setTimeout(() => adminLoginForm.classList.remove("shake"), 420);
  });
}

if (adminSettingsForm) {
  adminSettingsForm.addEventListener("submit", (event) => {
    event.preventDefault();
    storeSettings = {
      storeEmail: adminSettingsForm.elements.storeEmail.value.trim(),
      mbway: adminSettingsForm.elements.mbway.value.trim(),
      iban: adminSettingsForm.elements.iban.value.trim()
    };
    saveSettings();
    renderAdmin();
    const status = document.querySelector(".admin-save-status");
    if (status) status.textContent = "Guardado. Volta à página de pagamento para confirmar.";
  });
}

const adminLogout = document.querySelector(".admin-logout");
if (adminLogout) {
  adminLogout.addEventListener("click", () => {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    renderAdmin();
  });
}

if ("IntersectionObserver" in window) {
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        reveal.unobserve(entry.target);
      }
    });
  }, { threshold: 0.2 });

  cards.forEach((card) => reveal.observe(card));
} else {
  cards.forEach((card) => card.classList.add("visible"));
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeCart();
});

updateCartBadge();
createCartDrawer();
renderCheckoutPage();
renderAdmin();
