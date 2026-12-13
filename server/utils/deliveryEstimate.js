const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const NORTH = ["11", "12", "13", "14", "15", "16", "20", "21", "22", "23", "24", "25", "26", "27", "28", "30", "31", "32", "33", "34"];
const METRO = ["38", "39", "40", "41", "50", "56", "60", "70"];
const REMOTE_2 = ["18", "19", "78", "79"];
const REMOTE_3 = ["682", "737", "744"];

const TRANSIT_DAYS = {
  local: { min: 1, max: 2 },
  north: { min: 2, max: 3 },
  metro: { min: 3, max: 5 },
  national: { min: 4, max: 7 },
  remote: { min: 6, max: 9 },
};

const ODA_EXTRA = { min: 1, max: 2 };

const num = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const readConfig = () => ({
  pickupPincode: String(process.env.PICKUP_PINCODE || "202001"),
  cutoffHour: num(process.env.DISPATCH_CUTOFF_HOUR, 16),
  handlingMin: Math.max(0, num(process.env.HANDLING_DAYS_MIN, 1)),
  handlingMax: Math.max(0, num(process.env.HANDLING_DAYS_MAX, 2)),
  shipOnSunday: process.env.SHIP_ON_SUNDAY === "true",
  holidays: new Set(
    String(process.env.DELIVERY_HOLIDAYS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  ),
});

const toIst = (date) => {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  return {
    day: new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate())),
    hour: shifted.getUTCHours(),
  };
};

const iso = (day) => day.toISOString().slice(0, 10);
const addDays = (day, n) => new Date(day.getTime() + n * DAY_MS);

const isOff = (day, allowSunday, holidays) =>
  (!allowSunday && day.getUTCDay() === 0) || holidays.has(iso(day));

const nextOpen = (day, allowSunday, holidays) => {
  let d = day;
  while (isOff(d, allowSunday, holidays)) d = addDays(d, 1);
  return d;
};

const addWorkDays = (day, count, allowSunday, holidays) => {
  let d = nextOpen(day, allowSunday, holidays);
  for (let i = 0; i < count; i += 1) {
    d = nextOpen(addDays(d, 1), allowSunday, holidays);
  }
  return d;
};

const short = (day) => `${MONTHS[day.getUTCMonth()]} ${day.getUTCDate()}`;

const formatRange = (from, to) => {
  const sameYear = from.getUTCFullYear() === to.getUTCFullYear();
  if (iso(from) === iso(to)) return `${short(from)}, ${from.getUTCFullYear()}`;
  if (sameYear) return `${short(from)} – ${short(to)}, ${to.getUTCFullYear()}`;
  return `${short(from)}, ${from.getUTCFullYear()} – ${short(to)}, ${to.getUTCFullYear()}`;
};

const zoneFor = (pincode, pickupPincode) => {
  const p2 = pincode.slice(0, 2);
  const p3 = pincode.slice(0, 3);
  if (p3 === pickupPincode.slice(0, 3)) return "local";
  if (REMOTE_2.includes(p2) || REMOTE_3.includes(p3)) return "remote";
  if (METRO.includes(p2)) return "metro";
  if (NORTH.includes(p2)) return "north";
  return "national";
};

const validTat = (tat) =>
  tat &&
  Number.isFinite(Number(tat.min)) &&
  Number.isFinite(Number(tat.max)) &&
  Number(tat.min) >= 0 &&
  Number(tat.max) >= Number(tat.min);

function estimateDelivery({
  pincode,
  orderedAt = new Date(),
  isOda = false,
  sundayDelivery = false,
  courierTat = null,
  handling = null,
}) {
  const cfg = readConfig();
  const pin = String(pincode);
  const zone = zoneFor(pin, cfg.pickupPincode);

  let transit = validTat(courierTat)
    ? { min: Number(courierTat.min), max: Number(courierTat.max) }
    : { ...TRANSIT_DAYS[zone] };

  if (isOda) {
    transit = { min: transit.min + ODA_EXTRA.min, max: transit.max + ODA_EXTRA.max };
  }

  const { day, hour } = toIst(orderedAt);
  const dispatchDay = hour >= cfg.cutoffHour ? addDays(day, 1) : day;

  const handleMin = handling ? Math.max(0, num(handling.min, 0)) : cfg.handlingMin;
  const handleMax = handling ? Math.max(0, num(handling.max, 0)) : cfg.handlingMax;

  const shipMin = addWorkDays(dispatchDay, handleMin, cfg.shipOnSunday, cfg.holidays);
  const shipMax = addWorkDays(dispatchDay, Math.max(handleMin, handleMax), cfg.shipOnSunday, cfg.holidays);

  const minDate = addWorkDays(shipMin, transit.min, sundayDelivery, cfg.holidays);
  const maxDateRaw = addWorkDays(shipMax, transit.max, sundayDelivery, cfg.holidays);
  const maxDate = maxDateRaw < minDate ? minDate : maxDateRaw;

  return {
    zone,
    minDate: iso(minDate),
    maxDate: iso(maxDate),
    label: formatRange(minDate, maxDate),
  };
}

module.exports = { estimateDelivery, zoneFor, formatRange };