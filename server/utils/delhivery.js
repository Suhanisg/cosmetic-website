const BASE = process.env.DELHIVERY_BASE_URL || "https://track.delhivery.com";

const WAITING = /manifest|not picked|pickup|pick up/i;

async function trackAwb(awb) {
  const token = process.env.DELHIVERY_API_TOKEN;
  if (!token) throw new Error("Delhivery token is not set in server/.env");

  const url = `${BASE}/api/v1/packages/json/?waybill=${encodeURIComponent(awb)}&verbose=2`;
  const res = await fetch(url, {
    headers: { Authorization: `Token ${token}`, Accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Delhivery responded with ${res.status}`);

  const data = await res.json();
  const status = data?.ShipmentData?.[0]?.Shipment?.Status;
  if (!status) return null;

  return {
    text: String(status.Status || ""),
    type: String(status.StatusType || ""),
    location: String(status.StatusLocation || ""),
  };
}

function nextOrderStatus(current, info) {
  if (!["confirmed", "packed", "shipped"].includes(current)) return current;
  if (info.type === "DL") return "delivered";
  if (info.type === "RT" || info.type === "CN") return current;
  if (WAITING.test(info.text) || info.type === "PP") return current;
  return "shipped";
}

module.exports = { trackAwb, nextOrderStatus };