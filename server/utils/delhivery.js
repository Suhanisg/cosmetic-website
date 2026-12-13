const { SYNCABLE, RANK } = require("./orderHelpers");

const BASE = process.env.DELHIVERY_BASE_URL || "https://track.delhivery.com";

const WAITING = /manifest|not picked|pickup|pick up/i;
const OUT_FOR_DELIVERY = /out for delivery|dispatched/i;

const mockOn = () => process.env.DELHIVERY_MOCK === "true" && process.env.NODE_ENV !== "production";

const MOCK_STATES = {
  manifested: { text: "Manifested", type: "UD" },
  in_transit: { text: "In Transit", type: "UD" },
  out_for_delivery: { text: "Dispatched", type: "UD" },
  delivered: { text: "Delivered", type: "DL" },
  rto: { text: "RTO", type: "RT" },
};

const parseIst = (value) => {
  if (!value) return null;
  const text = String(value).trim();
  const hasZone = /[zZ]$|[+-]\d\d:?\d\d$/.test(text);
  const d = new Date(hasZone ? text : `${text}+05:30`);
  return Number.isNaN(d.getTime()) ? null : d;
};

async function trackAwb(awb) {
  if (mockOn() && String(awb).startsWith("TEST")) {
    const state = MOCK_STATES[process.env.DELHIVERY_MOCK_STATUS] || MOCK_STATES.in_transit;
    return { text: state.text, type: state.type, location: "Agra_Hub", at: new Date() };
  }

  const token = process.env.DELHIVERY_API_TOKEN;
  if (!token) throw new Error("Delhivery token is not set in server/.env");

  // VERIFY with Delhivery docs: tracking endpoint path and query keys (waybill, verbose).
  const url = `${BASE}/api/v1/packages/json/?waybill=${encodeURIComponent(awb)}&verbose=2`;
  const res = await fetch(url, {
    headers: { Authorization: `Token ${token}`, Accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Delhivery responded with ${res.status}`);

  const data = await res.json();
  // VERIFY: response shape ShipmentData[0].Shipment.Status and its keys
  // (Status, StatusType, StatusLocation, StatusDateTime).
  const status = data?.ShipmentData?.[0]?.Shipment?.Status;
  if (!status) return null;

  return {
    text: String(status.Status || ""),
    type: String(status.StatusType || ""),
    location: String(status.StatusLocation || ""),
    at: parseIst(status.StatusDateTime),
  };
}

function nextOrderStatus(current, info) {
  if (!SYNCABLE.includes(current)) return current;

  let next;
  // VERIFY: StatusType codes. Assumed DL = delivered, RT = return to origin,
  // CN = cancelled, PP = pickup pending.
  if (info.type === "DL") next = "delivered";
  else if (info.type === "RT") next = "rto";
  else if (info.type === "CN") return current;
  // VERIFY: assumed "Dispatched" / "Out for delivery" means the parcel is with the delivery agent.
  else if (OUT_FOR_DELIVERY.test(info.text)) next = "out_for_delivery";
  else if (WAITING.test(info.text) || info.type === "PP") return current;
  else next = "in_transit";

  if (RANK[next] && RANK[current] && RANK[next] < RANK[current]) return current;
  return next;
}

module.exports = { trackAwb, nextOrderStatus };