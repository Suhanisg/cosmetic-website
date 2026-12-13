const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

const post = async (path, body) => {
  const res = await fetch(`${BASE}/api/orders${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Something went wrong.");
  return data;
};

const loadRazorpay = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error("Could not load the payment window."));
    };
    document.body.appendChild(script);
  });

export async function payForOrder(details) {
  await loadRazorpay();
  const data = await post("", details);

  return new Promise((resolve, reject) => {
    new window.Razorpay({
      key: data.key,
      order_id: data.razorpayOrderId,
      amount: data.amount,
      currency: "INR",
            name: "YOROMA",
      description: "Secure order payment",
      prefill: { name: details.address.name, contact: details.address.phone },
            theme: { color: "#3562ab" },
      handler: async (response) => {
        try {
          const { order } = await post("/verify", response);
          resolve({
            ...order,
            id: order.orderNo,
            at: order.createdAt,
            subtotal: order.subtotal ?? order.total,
          });
        } catch (e) {
          reject(e);
        }
      },
      modal: { ondismiss: () => reject(new Error("Payment cancelled.")) },
    }).open();
  });
}