const http = require("node:http");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = __dirname;
const envPath = path.join(ROOT, ".env");
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, "utf8")
    .split(/\r?\n/)
    .forEach((line) => {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
      if (match && !process.env[match[1]]) {
        process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
      }
    });
}

const PORT = Number(process.env.PORT || 4173);
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;
const GELATO_API_KEY = process.env.GELATO_API_KEY;
const GELATO_ORDER_TYPE = process.env.GELATO_ORDER_TYPE || "draft";
const GELATO_SHIPMENT_METHOD_UID = process.env.GELATO_SHIPMENT_METHOD_UID || "standard";
const SITE_URL = process.env.SITE_URL || `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(ROOT, ".data", "orders");
const GELATO_PRODUCTS_PATH = path.join(ROOT, "gelato-products.json");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".ico": "image/x-icon"
};

const CATALOG = new Map([
  ["T-shirt \"Ó Chefe\"", { amount: 2490, options: ["S", "M", "L", "XL", "XXL"] }],
  ["Hoodie Arraial Viral", { amount: 4990, options: ["S", "M", "L", "XL"] }],
  ["Caneca Tio do Café", { amount: 1490, options: ["Branca", "Amarela"] }],
  ["Poster Festa Popular", { amount: 1800, options: ["A3", "A2"] }],
  ["Tote Bag Mercado", { amount: 1990, options: ["Natural", "Preta"] }],
  ["Stickers Pimbalhada", { amount: 890, options: ["Pack 6", "Pack 12"] }],
  ["Boné Pimba Pixel", { amount: 2190, options: ["Único"] }],
  ["Porta-chaves Bigode", { amount: 690, options: ["Bigode", "Duarte"] }]
]);

function ensureDataDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readGelatoProducts() {
  if (!fs.existsSync(GELATO_PRODUCTS_PATH)) return {};
  return JSON.parse(fs.readFileSync(GELATO_PRODUCTS_PATH, "utf8"));
}

function sendJson(response, status, payload) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload));
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        request.destroy();
        reject(new Error("Pedido demasiado grande."));
      }
    });
    request.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch {
        reject(new Error("JSON inválido."));
      }
    });
    request.on("error", reject);
  });
}

function readRawBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    request.on("data", (chunk) => {
      chunks.push(chunk);
      if (Buffer.concat(chunks).length > 2_000_000) {
        request.destroy();
        reject(new Error("Pedido demasiado grande."));
      }
    });
    request.on("end", () => resolve(Buffer.concat(chunks)));
    request.on("error", reject);
  });
}

function safeQuantity(value) {
  const quantity = Number(value);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) return 1;
  return quantity;
}

function normalizeLineItems(items) {
  if (!Array.isArray(items) || !items.length) {
    throw new Error("O cesto está vazio.");
  }

  return items.map((item) => {
    const product = CATALOG.get(item.name);
    if (!product) throw new Error(`Produto inválido: ${item.name}`);

    const optionValue = item.optionValue || "Único";
    if (!product.options.includes(optionValue)) {
      throw new Error(`Opção inválida para ${item.name}.`);
    }

    return {
      name: item.name,
      optionLabel: item.optionLabel || "Opção",
      optionValue,
      quantity: safeQuantity(item.qty),
      amount: product.amount
    };
  });
}

function appendLineItems(params, lineItems) {
  lineItems.forEach((item, index) => {
    params.append(`line_items[${index}][price_data][currency]`, "eur");
    params.append(`line_items[${index}][price_data][unit_amount]`, String(item.amount));
    params.append(`line_items[${index}][price_data][product_data][name]`, item.name);
    params.append(
      `line_items[${index}][price_data][product_data][description]`,
      `${item.optionLabel}: ${item.optionValue}`
    );
    params.append(`line_items[${index}][quantity]`, String(item.quantity));
  });
}

function appendMetadata(params, lineItems, customer) {
  params.append("metadata[origem]", "duarte-pimbalhadas-site");
  params.append("metadata[orderReferenceId]", customer.orderReferenceId || "");
  params.append("metadata[nome]", String(customer.nome || ""));
  params.append("metadata[email]", String(customer.email || ""));
  params.append("metadata[telefone]", String(customer.telefone || ""));
  params.append("metadata[morada]", String(customer.morada || ""));
  params.append("metadata[codigo_postal]", String(customer.codigoPostal || ""));
  params.append("metadata[localidade]", String(customer.localidade || ""));
  params.append("metadata[observacoes]", String(customer.observacoes || ""));
  params.append("metadata[items]", JSON.stringify(lineItems).slice(0, 500));
}

function savePendingOrder(orderReferenceId, payload, lineItems) {
  ensureDataDir();
  const data = {
    orderReferenceId,
    customerReferenceId: `cliente-${Date.now()}`,
    createdAt: new Date().toISOString(),
    customer: payload.customer || {},
    items: lineItems
  };

  fs.writeFileSync(path.join(DATA_DIR, `${orderReferenceId}.json`), JSON.stringify(data, null, 2));
  return data;
}

function loadPendingOrder(orderReferenceId) {
  const file = path.join(DATA_DIR, `${orderReferenceId}.json`);
  if (!fs.existsSync(file)) {
    throw new Error(`Encomenda pendente não encontrada: ${orderReferenceId}`);
  }

  return JSON.parse(fs.readFileSync(file, "utf8"));
}

async function createStripeSession(payload) {
  if (!STRIPE_SECRET_KEY) {
    throw new Error("Falta configurar STRIPE_SECRET_KEY no servidor.");
  }

  const lineItems = normalizeLineItems(payload.items);
  const customer = payload.customer || {};
  const orderReferenceId = `dp-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  customer.orderReferenceId = orderReferenceId;
  savePendingOrder(orderReferenceId, payload, lineItems);
  const params = new URLSearchParams();

  params.append("mode", "payment");
  params.append("client_reference_id", orderReferenceId);
  params.append("success_url", `${SITE_URL}/sucesso.html?session_id={CHECKOUT_SESSION_ID}`);
  params.append("cancel_url", `${SITE_URL}/pagamentos.html`);
  params.append("customer_email", String(customer.email || ""));
  params.append("billing_address_collection", "auto");
  params.append("shipping_address_collection[allowed_countries][0]", "PT");
  params.append("phone_number_collection[enabled]", "true");
  params.append("payment_method_types[0]", "card");
  params.append("payment_method_types[1]", "mb_way");
  params.append("payment_method_types[2]", "multibanco");
  appendLineItems(params, lineItems);
  appendMetadata(params, lineItems, customer);

  const stripeResponse = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: params
  });

  const data = await stripeResponse.json();
  if (!stripeResponse.ok) {
    throw new Error(data.error?.message || "A Stripe recusou a criação do pagamento.");
  }

  return data;
}

function verifyStripeSignature(rawBody, signatureHeader) {
  if (!STRIPE_WEBHOOK_SECRET) return true;
  if (!signatureHeader) return false;

  const parts = Object.fromEntries(signatureHeader.split(",").map((part) => {
    const [key, value] = part.split("=");
    return [key, value];
  }));

  if (!parts.t || !parts.v1) return false;

  const signedPayload = `${parts.t}.${rawBody.toString("utf8")}`;
  const expected = crypto
    .createHmac("sha256", STRIPE_WEBHOOK_SECRET)
    .update(signedPayload)
    .digest("hex");

  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1));
  } catch {
    return false;
  }
}

function splitName(fullName) {
  const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts.shift() || "Cliente",
    lastName: parts.join(" ") || "Duarte Pimbalhadas"
  };
}

function buildGelatoShippingAddress(order, stripeSession) {
  const customer = order.customer || {};
  const stripeCustomer = stripeSession.customer_details || {};
  const shipping = stripeSession.shipping_details || {};
  const address = shipping.address || stripeCustomer.address || {};
  const name = splitName(shipping.name || stripeCustomer.name || customer.nome);

  return {
    firstName: name.firstName,
    lastName: name.lastName,
    addressLine1: address.line1 || customer.morada || "",
    addressLine2: address.line2 || "",
    state: address.state || "",
    city: address.city || customer.localidade || "",
    postCode: address.postal_code || customer.codigoPostal || "",
    country: address.country || "PT",
    email: stripeCustomer.email || customer.email || "",
    phone: stripeCustomer.phone || customer.telefone || ""
  };
}

function buildGelatoItems(order) {
  const gelatoProducts = readGelatoProducts();

  return order.items.map((item, index) => {
    const byName = gelatoProducts[item.name];
    const config = byName?.[item.optionValue] || byName?.default;
    if (!config?.productUid || !Array.isArray(config.files) || !config.files.length) {
      throw new Error(`Falta mapear produto Gelato: ${item.name} / ${item.optionValue}`);
    }

    return {
      itemReferenceId: `${order.orderReferenceId}-${index + 1}`,
      productUid: config.productUid,
      files: config.files,
      quantity: item.quantity
    };
  });
}

async function createGelatoOrder(order, stripeSession) {
  if (!GELATO_API_KEY) {
    throw new Error("Falta configurar GELATO_API_KEY no servidor.");
  }

  const gelatoOrder = {
    orderType: GELATO_ORDER_TYPE,
    orderReferenceId: order.orderReferenceId,
    customerReferenceId: order.customerReferenceId,
    currency: "EUR",
    items: buildGelatoItems(order),
    shipmentMethodUid: GELATO_SHIPMENT_METHOD_UID,
    shippingAddress: buildGelatoShippingAddress(order, stripeSession),
    metadata: [
      { key: "stripeSessionId", value: stripeSession.id },
      { key: "site", value: "duarte-pimbalhadas" }
    ]
  };

  const gelatoResponse = await fetch("https://order.gelatoapis.com/v4/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-KEY": GELATO_API_KEY
    },
    body: JSON.stringify(gelatoOrder)
  });

  const data = await gelatoResponse.json();
  if (!gelatoResponse.ok) {
    throw new Error(data.message || data.error?.message || "A Gelato recusou a encomenda.");
  }

  ensureDataDir();
  fs.writeFileSync(
    path.join(DATA_DIR, `${order.orderReferenceId}.gelato.json`),
    JSON.stringify({ request: gelatoOrder, response: data }, null, 2)
  );

  return data;
}

async function handleStripeWebhook(request, response) {
  try {
    const rawBody = await readRawBody(request);
    if (!verifyStripeSignature(rawBody, request.headers["stripe-signature"])) {
      sendJson(response, 400, { error: "Assinatura Stripe inválida." });
      return;
    }

    const event = JSON.parse(rawBody.toString("utf8"));

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const orderReferenceId = session.client_reference_id || session.metadata?.orderReferenceId;
      const order = loadPendingOrder(orderReferenceId);
      await createGelatoOrder(order, session);
    }

    sendJson(response, 200, { received: true });
  } catch (error) {
    sendJson(response, 400, { error: error.message });
  }
}

async function handleCheckout(request, response) {
  try {
    const payload = await readJson(request);
    const session = await createStripeSession(payload);
    sendJson(response, 200, { url: session.url });
  } catch (error) {
    sendJson(response, 400, { error: error.message });
  }
}

function serveStatic(request, response) {
  const requestUrl = new URL(request.url, SITE_URL);
  const pathname = requestUrl.pathname === "/" ? "/index.html" : decodeURIComponent(requestUrl.pathname);
  const resolved = path.resolve(ROOT, `.${pathname}`);

  if (!resolved.startsWith(ROOT)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.readFile(resolved, (error, content) => {
    if (error) {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Ficheiro não encontrado.");
      return;
    }

    response.writeHead(200, {
      "Content-Type": MIME_TYPES[path.extname(resolved)] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    response.end(content);
  });
}

const server = http.createServer((request, response) => {
  if (request.method === "POST" && request.url === "/api/create-checkout-session") {
    handleCheckout(request, response);
    return;
  }

  if (request.method === "POST" && request.url === "/api/stripe-webhook") {
    handleStripeWebhook(request, response);
    return;
  }

  if (request.method === "GET") {
    serveStatic(request, response);
    return;
  }

  response.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
  response.end("Método não permitido.");
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Duarte Pimbalhadas em ${SITE_URL}`);
  console.log(STRIPE_SECRET_KEY ? "Stripe configurado." : "Falta STRIPE_SECRET_KEY para pagamentos reais.");
  console.log(GELATO_API_KEY ? "Gelato configurado." : "Falta GELATO_API_KEY para print-on-demand.");
});
