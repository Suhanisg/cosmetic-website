const BASE = process.env.DELHIVERY_BASE_URL || "https://track.delhivery.com";

// VERIFY with Delhivery docs: shipment creation (manifest) endpoint path.
// Staging base URL is usually https://staging-express.delhivery.com, set DELHIVERY_BASE_URL to test safely.
const CREATE_PATH = "/api/cmu/create.json";

const mockOn = () => process.env.DELHIVERY_MOCK === "true" && process.env.NODE_ENV !== "production";

const pickupName = () => process.env.DELHIVERY_PICKUP_LOCATION || "Madhav And Co.";

// VERIFY: Delhivery may reject some special characters in text fields.
const clean = (value, max = 200) =>
  String(value || "")
    .replace(/[&#%;\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

const failure = (message, statusCode = 502) => Object.assign(new Error(message), { statusCode });

function buildPayload(order, weightGrams) {
  const a = order.address || {};
  const balance = Math.max(0, Number(order.payOnDelivery) || 0);
  const collectOnDelivery = order.method === "cod" && balance > 0;
  const items = order.items || [];
  const quantity = items.reduce((n, i) => n + (Number(i.qty) || 0), 0) || 1;

  const shipment = {
    name: clean(a.name, 80),
    add: clean([a.line1, a.line2].filter(Boolean).join(", "), 250),
    pin: String(a.pincode || ""),
    city: clean(a.city, 60),
    state: clean(a.state, 60),
    country: "India",
    phone: String(a.phone || ""),
    order: order.orderNo,
    // VERIFY: payment_mode values ("Prepaid" / "COD") and that cod_amount is the balance to collect.
    payment_mode: collectOnDelivery ? "COD" : "Prepaid",
    cod_amount: collectOnDelivery ? balance : 0,
    total_amount: Number(order.total) || 0,
    products_desc: clean(items.map((i) => `${i.name} x${i.qty}`).join(", "), 200),
    quantity,
    order_date: new Date(order.createdAt || Date.now()).toISOString(),
    // VERIFY: unit of weight (grams assumed) and whether dimensions are mandatory for your account.
    weight: weightGrams,
    shipping_mode: "Surface",
    address_type: "home",
    waybill: "",
    seller_name: pickupName(),
  };

  // VERIFY: return address keys (return_add, return_pin, ...). Only sent when set in .env.
  if (process.env.RETURN_ADDRESS) {
    shipment.return_add = clean(process.env.RETURN_ADDRESS, 250);
    shipment.return_pin = process.env.PICKUP_PINCODE || "202001";
    shipment.return_city = process.env.RETURN_CITY || "Aligarh";
    shipment.return_state = process.env.RETURN_STATE || "Uttar Pradesh";
    shipment.return_country = "India";
    if (process.env.RETURN_PHONE) shipment.return_phone = process.env.RETURN_PHONE;
  }

  // VERIFY: pickup_location.name must match the warehouse name registered in Delhivery exactly.
  return { shipments: [shipment], pickup_location: { name: pickupName() } };
}

const remarkText = (body, pkg) => {
  const parts = [];
  const push = (v) => {
    if (Array.isArray(v)) v.forEach(push);
    else if (v) parts.push(String(v));
  };
  push(pkg?.remarks);
  push(body?.rmk);
  push(body?.error);
  push(body?.message);
  return parts.join(" ").slice(0, 300);
};

async function createShipment(order, { weightGrams }) {
  if (mockOn()) {
    buildPayload(order, weightGrams);
    return { awb: `TEST${String(Date.now()).slice(-9)}`, raw: { mock: true } };
  }

  const token = process.env.DELHIVERY_API_TOKEN;
  if (!token) throw failure("Delhivery token is not set in server/.env", 500);

  const payload = buildPayload(order, weightGrams);

  let res;
  try {
    res = await fetch(`${BASE}${CREATE_PATH}`, {
      method: "POST",
      headers: {
        Authorization: `Token ${token}`,
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      // VERIFY: request body format. Assumed form fields: format=json and data=<JSON string>.
      body: new URLSearchParams({ format: "json", data: JSON.stringify(payload) }).toString(),
      signal: AbortSignal.timeout(20000),
    });
  } catch (err) {
    throw failure(
      err.name === "TimeoutError"
        ? "Delhivery took too long to respond. Please try again."
        : `Could not reach Delhivery: ${err.message}`
    );
  }

  if (res.status === 401 || res.status === 403) {
    throw failure("Delhivery rejected the API token. Please check DELHIVERY_API_TOKEN.");
  }

  const raw = await res.text();
  let body = null;
  try {
    body = JSON.parse(raw);
  } catch {
    body = null;
  }

  if (!res.ok && !body) {
    throw failure(`Delhivery responded with ${res.status}: ${raw.slice(0, 160)}`);
  }

  // VERIFY: response shape. Assumed { success, packages: [{ waybill, status, remarks }] }.
  const pkg = body?.packages?.[0];
  const awb = pkg?.waybill ? String(pkg.waybill).trim() : "";
  const okStatus = !pkg?.status || String(pkg.status).toLowerCase() === "success";

  if (!body || body.success === false || !awb || !okStatus) {
    throw failure(remarkText(body, pkg) || "Delhivery did not create the shipment.");
  }

  return { awb, raw: body };
}

module.exports = { createShipment, buildPayload };