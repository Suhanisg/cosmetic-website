import { useEffect, useRef, useState } from "react";
import { Truck, MapPin, Check, X, Info } from "lucide-react";
import useDeliveryCheck from "../data/useDeliveryCheck";
import "./DeliveryCheck.css";

const STORAGE_KEY = "yoroma_pincode";
const isPin = (v) => /^[1-9]\d{5}$/.test(v);

const readSaved = () => {
  try {
    const v = localStorage.getItem(STORAGE_KEY) || "";
    return isPin(v) ? v : "";
  } catch {
    return "";
  }
};

const savePin = (v) => {
  try {
    localStorage.setItem(STORAGE_KEY, v);
  } catch {
    return;
  }
};

export default function DeliveryCheck({
  pincode = "",
  editable = true,
  orderedAt,
  onResult,
  title = "Delivery details",
}) {
  const [value, setValue] = useState(() => (pincode && isPin(pincode) ? pincode : editable ? readSaved() : ""));
  const [touched, setTouched] = useState(false);
  const { status, data, error, run, reset } = useDeliveryCheck();
  const onResultRef = useRef(onResult);
  const stamp = orderedAt instanceof Date ? orderedAt.getTime() : orderedAt;

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    if (pincode && isPin(pincode)) {
      setValue(pincode);
      run(pincode, { orderedAt: stamp });
    } else if (!pincode && !editable) {
      reset();
    }
  }, [pincode, stamp, editable, run, reset]);

  useEffect(() => {
    if (editable && !pincode && isPin(value)) run(value, { orderedAt: stamp });
  }, []);

  useEffect(() => {
    if (status === "done") onResultRef.current?.(data);
    if (status === "error" || status === "idle") onResultRef.current?.(null);
  }, [status, data]);

  const submit = (e) => {
    e.preventDefault();
    setTouched(true);
    if (!isPin(value)) return;
    savePin(value);
    run(value, { orderedAt: stamp });
  };

  const onChange = (e) => {
    const next = e.target.value.replace(/\D/g, "").slice(0, 6);
    setValue(next);
    if (status !== "idle" && next !== data?.pincode) reset();
  };

  const invalid = touched && !isPin(value);
  const showResult = status !== "idle";
  const est = data?.estimate;

  return (
    <div className="dlv-box">
      <div className="dlv-head">
        <span className="dlv-head-ico">
          <Truck size={17} strokeWidth={1.7} />
        </span>
        <span className="dlv-head-text">{title}</span>
      </div>

      {editable ? (
        <form className="dlv-form" onSubmit={submit} noValidate>
          <div className={`dlv-field${invalid ? " dlv-field--bad" : ""}`}>
            <MapPin size={16} strokeWidth={1.7} />
            <input
              className="dlv-input"
              type="text"
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder="Enter delivery pincode"
              value={value}
              onChange={onChange}
              maxLength={6}
              aria-label="Delivery pincode"
            />
          </div>
          <button className="dlv-btn" type="submit" disabled={status === "loading"}>
            {status === "loading" ? <span className="dlv-spin" aria-hidden="true" /> : "Check"}
          </button>
        </form>
      ) : (
        value && (
          <div className="dlv-static">
            <MapPin size={15} strokeWidth={1.7} />
            <span>Delivering to {value}</span>
          </div>
        )
      )}

      {invalid && <p className="dlv-msg dlv-msg--bad">Please enter a valid 6-digit pincode.</p>}

      {showResult && (
        <div className="dlv-result" aria-live="polite">
          {status === "loading" && (
            <p className="dlv-msg">
              <span className="dlv-spin dlv-spin--dark" aria-hidden="true" /> Checking delivery…
            </p>
          )}

          {status === "error" && (
            <p className="dlv-msg dlv-msg--bad">
              <X size={15} strokeWidth={2} /> {error}
            </p>
          )}

          {status === "done" && data?.serviceable === false && (
            <div className="dlv-block dlv-block--bad">
              <p className="dlv-line">
                <X size={16} strokeWidth={2} />
                <span>Sorry, we do not deliver to {data.pincode} yet.</span>
              </p>
              {data.remarks && <p className="dlv-sub">{data.remarks}</p>}
            </div>
          )}

          {status === "done" && data?.serviceable !== false && est && (
            <div className="dlv-block">
              <p className="dlv-eta-label">Estimated delivery</p>
              <p className="dlv-eta">{est.label}</p>
              {(data.city || data.state) && (
                <p className="dlv-sub">{[data.city, data.state].filter(Boolean).join(", ")}</p>
              )}

              {data.checked && (
                <ul className="dlv-tags">
                  <li className={`dlv-tag ${data.prepaid ? "dlv-tag--ok" : "dlv-tag--no"}`}>
                    {data.prepaid ? <Check size={13} strokeWidth={2.4} /> : <X size={13} strokeWidth={2.4} />}
                    Online payment
                  </li>
                  <li className={`dlv-tag ${data.cod ? "dlv-tag--ok" : "dlv-tag--no"}`}>
                    {data.cod ? <Check size={13} strokeWidth={2.4} /> : <X size={13} strokeWidth={2.4} />}
                    {data.cod ? "Partial COD Available" : "COD not available"}
                  </li>
                </ul>
              )}

              {data.isOda && (
                <p className="dlv-note">
                  <Info size={14} strokeWidth={1.8} />
                  <span>This is a remote area, so delivery may take a little longer.</span>
                </p>
              )}

              {!data.checked && (
                <p className="dlv-note">
                  <Info size={14} strokeWidth={1.8} />
                  <span>We could not confirm courier availability just now. This date is an estimate.</span>
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}