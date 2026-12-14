import { useEffect, useState } from "react";
import { validateCoupon } from "./couponApi";

const KEY = "yoroma_coupon";

const readCode = () => {
  try {
    return sessionStorage.getItem(KEY) || "";
  } catch {
    return "";
  }
};

const writeCode = (code) => {
  try {
    if (code) sessionStorage.setItem(KEY, code);
    else sessionStorage.removeItem(KEY);
  } catch (e) {
    console.error(e);
  }
};

export default function useCoupon(subtotal) {
  const [code, setCode] = useState(readCode);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // qty ya cart badle to discount dobara check
  useEffect(() => {
    if (!code || !subtotal) return;
    let live = true;
    validateCoupon(code, subtotal)
      .then((r) => live && setResult({ ...r, subtotal }))
      .catch((e) => live && setResult({ code, subtotal, valid: false, message: e.message }));
    return () => {
      live = false;
    };
  }, [code, subtotal]);

  // purane subtotal ka jawab use nahi karna
  const current = result && result.code === code && result.subtotal === subtotal ? result : null;

  const apply = async (input) => {
    const clean = input.trim().toUpperCase();
    if (!clean || busy) return false;
    setError("");
    setBusy(true);
    try {
      const r = await validateCoupon(clean, subtotal);
      if (!r.valid) {
        setError(r.message);
        return false;
      }
      writeCode(r.code);
      setCode(r.code);
      setResult({ ...r, subtotal });
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    writeCode("");
    setCode("");
    setResult(null);
    setError("");
  };

  return {
    code,
    discount: current?.valid ? current.discountAmount : 0,
    message: current?.message || "",
    pending: Boolean(code) && subtotal > 0 && !current,
    busy,
    error,
    apply,
    remove,
    subtotal,
  };
}