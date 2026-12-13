const { checkPincode } = require("../services/delhiveryService");
const { estimateDelivery } = require("../utils/deliveryEstimate");

const bad = (message) => Object.assign(new Error(message), { statusCode: 400 });

const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

const readOrderedAt = (raw) => {
  if (!raw) return new Date();
  const d = new Date(String(raw));
  if (Number.isNaN(d.getTime())) throw bad("Invalid order time.");
  const now = Date.now();
  if (d.getTime() > now) return new Date(now);
  if (now - d.getTime() > MAX_AGE_MS) return new Date(now);
  return d;
};

exports.check = async (req, res) => {
  const pincode = String(req.query.pincode || "").trim();
  if (!/^[1-9]\d{5}$/.test(pincode)) throw bad("Enter a valid 6-digit pincode.");

  const orderedAt = readOrderedAt(req.query.orderedAt);

  let info = null;
  try {
    info = await checkPincode(pincode);
  } catch (err) {
    console.error("[delivery] pincode check failed:", err.message);
  }

  if (info && !info.serviceable) {
    return res.json({
      pincode,
      checked: true,
      serviceable: false,
      prepaid: info.prepaid,
      cod: info.cod,
      isOda: info.isOda,
      remarks: info.remarks,
      city: info.city,
      state: info.state,
      estimate: null,
    });
  }

  const estimate = estimateDelivery({
    pincode,
    orderedAt,
    isOda: info?.isOda || false,
    sundayDelivery: info?.sundayDelivery || false,
  });

  res.json({
    pincode,
    checked: Boolean(info),
    serviceable: info ? true : null,
    prepaid: info ? info.prepaid : null,
    cod: info ? info.cod : null,
    isOda: info ? info.isOda : false,
    remarks: info ? info.remarks : "",
    city: info ? info.city : "",
    state: info ? info.state : "",
    estimate,
  });
};