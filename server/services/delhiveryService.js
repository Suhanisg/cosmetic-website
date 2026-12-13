const BASE_URL = process.env.DELHIVERY_BASE_URL || "https://track.delhivery.com";
const TIMEOUT_MS = 6000;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const CACHE_MAX = 5000;

const cache = new Map();
const inflight = new Map();

const flag = (value) =>
  value === true || (typeof value === "string" && value.trim().toUpperCase() === "Y");

const fail = (message, status) => Object.assign(new Error(message), { upstreamStatus: status });

const normalise = (pincode, body) => {
  const entry = Array.isArray(body?.delivery_codes) ? body.delivery_codes[0] : null;
  const rec = entry?.postal_code || entry || null;

  if (!rec) {
    return {
      pincode,
      serviceable: false,
      prepaid: false,
      cod: false,
      isOda: false,
      sundayDelivery: false,
      remarks: "",
      city: "",
      state: "",
    };
  }

  const prepaid = flag(rec.pre_paid);
  const cod = flag(rec.cod);
  const remarks = String(rec.remarks || "").trim();

  // UNVERIFIED: assumes a non-empty `remarks` containing "embargo" means the pincode is temporarily blocked. Confirm wording in Delhivery docs.
  const embargo = /embargo/i.test(remarks);

  return {
    pincode,
    serviceable: (prepaid || cod) && !embargo,
    prepaid,
    cod,
    // UNVERIFIED: `is_oda` assumed "Y"/"N" (out-of-delivery-area).
    isOda: flag(rec.is_oda),
    // UNVERIFIED: `sun_tat` assumed "Y" when Sunday delivery is possible. Confirm meaning in docs.
    sundayDelivery: flag(rec.sun_tat),
    remarks,
    // UNVERIFIED: `district` and `state_code` field names. Used only for display, safe to remove.
    city: String(rec.district || "").trim(),
    state: String(rec.state_code || "").trim(),
  };
};

const fetchFromDelhivery = async (pincode) => {
  const token = process.env.DELHIVERY_API_TOKEN;
  if (!token) throw fail("DELHIVERY_API_TOKEN is not set.", 0);

  let res;
  try {
    res = await fetch(`${BASE_URL}/c/api/pin-codes/json/?filter_codes=${pincode}`, {
      headers: { Authorization: `Token ${token}`, Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    throw fail(err.name === "TimeoutError" ? "Delhivery request timed out." : `Delhivery request failed: ${err.message}`, 0);
  }

  if (res.status === 401 || res.status === 403) {
    throw fail("Delhivery rejected the API token.", res.status);
  }
  if (!res.ok) throw fail(`Delhivery responded with status ${res.status}.`, res.status);

  let body;
  try {
    body = await res.json();
  } catch {
    throw fail("Delhivery returned an unreadable response.", res.status);
  }
  return normalise(pincode, body);
};

async function checkPincode(pincode) {
  const hit = cache.get(pincode);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;

  if (inflight.has(pincode)) return inflight.get(pincode);

  const job = fetchFromDelhivery(pincode)
    .then((data) => {
      if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
      cache.set(pincode, { at: Date.now(), data });
      return data;
    })
    .finally(() => inflight.delete(pincode));

  inflight.set(pincode, job);
  return job;
}

module.exports = { checkPincode, normalise };