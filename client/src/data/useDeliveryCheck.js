import { useCallback, useEffect, useRef, useState } from "react";
import { checkDelivery } from "./deliveryApi";

export default function useDeliveryCheck() {
  const [state, setState] = useState({ status: "idle", data: null, error: "" });
  const controllerRef = useRef(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const run = useCallback(async (pincode, options = {}) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setState({ status: "loading", data: null, error: "" });
    try {
      const data = await checkDelivery(pincode, { ...options, signal: controller.signal });
      if (controller.signal.aborted) return;
      setState({ status: "done", data, error: "" });
    } catch (err) {
      if (controller.signal.aborted || err.name === "AbortError") return;
      setState({ status: "error", data: null, error: err.message });
    }
  }, []);

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    setState({ status: "idle", data: null, error: "" });
  }, []);

  return { ...state, run, reset };
}