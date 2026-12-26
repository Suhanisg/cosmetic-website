export const faqs = {
  eyebrow: "GOT QUESTIONS?",
  title: "Quick answers",
  intro: "Can't find what you need? Browse every answer or write to us.",
  footnote:
    "Shipping and returns: a small non-refundable fee is charged on every order. See the refund policy.",
  whatsapp: "",
  groups: [
    { id: "product", label: "Product" },
    { id: "delivery", label: "Delivery" },
    { id: "payment", label: "Payment" },
    { id: "returns", label: "Returns" },
  ],
  items: [
    {
      id: "size",
      group: "product",
      tags: ["premium-sindoor"],
      q: "How do I choose between 10 g and 5 g?",
      a: "10 g is best for daily use and lasts longer. 5 g is a good trial size or a travel pack.",
    },
    {
      id: "shade",
      group: "product",
      tags: ["Sindoor", "Combo"],
      q: "What is the difference between Red and Maroon?",
      a: "Red is the traditional vibrant red. Maroon is a deeper, richer shade. Both have the same fine texture and the same packaging.",
    },
    {
      id: "safe",
      group: "product",
      tags: ["Sindoor", "Combo", "Kumkum"],
      q: "Is it safe for daily use?",
      a: "Yes. It is made with herbal ingredients and is free from lead and mercury, so it is gentle enough for everyday wear.",
    },
    {
      id: "sifter",
      group: "product",
      tags: ["Sindoor", "Combo"],
      q: "How do I use the sifter jar?",
      a: "Open the lid, peel off the inner seal once, and tap the jar gently. The sifter gives out only a little at a time, so there is no mess.",
    },
    {
      id: "smudge",
      group: "product",
      tags: ["Sindoor", "Combo"],
      q: "Will it smudge or stain my clothes?",
      a: "It is finely milled and stays in place through the day. Apply a thin line and avoid rubbing it right after.",
    },
    {
      id: "combo",
      group: "product",
      tags: ["Combo"],
      q: "What comes in a combo pack?",
      a: "Every pack lists its boxes on the product page under What's in this pack. Each box is 10 g.",
    },
    {
      id: "kumkum-use",
      group: "product",
      tags: ["Kumkum"],
      q: "Can I use Herbal Kumkum for pooja and tilak?",
      a: "Yes. It is made for pooja, tilak and daily use, and it is gentle on skin.",
    },
    {
      id: "delivery-time",
      group: "delivery",
      tags: ["all"],
      q: "How long does delivery take?",
      a: "Most orders reach you in 2 to 4 days. You can check your pincode on the product page.",
    },
    {
      id: "track",
      group: "delivery",
      tags: ["all"],
      q: "How can I track my order?",
      a: "We will send you order updates on WhatsApp. You can also write to us below with your order details.",
    },
    {
      id: "ship-fee",
      group: "delivery",
      tags: ["all"],
      q: "Is there a shipping fee?",
      a: "A small shipping and handling fee of ₹40 is added to every order. It is shown before you pay.",
    },
    {
      id: "cod",
      group: "payment",
      tags: ["all"],
      q: "Do you offer Cash on Delivery?",
      a: "Yes. You can pay online or choose Cash on Delivery at checkout.",
    },
    {
      id: "secure",
      group: "payment",
      tags: ["all"],
      q: "Is online payment secure?",
      a: "Yes. Online payments are processed securely through Razorpay.",
    },
    {
      id: "returns",
      group: "returns",
      tags: ["all"],
      q: "What is your return policy?",
      a: "Write to us with your order details and we will guide you through the return. The ₹40 shipping and handling fee is non-refundable, for both online and Cash on Delivery orders.",
    },
    {
      id: "damaged",
      group: "returns",
      tags: ["all"],
      q: "What if my order arrives damaged?",
      a: "Please send us a photo of the parcel and the product, along with your order details, and we will sort it out.",
    },
  ],
};

export const faqsForProduct = (product) =>
  faqs.items.filter(
    (f) =>
      f.tags.includes("all") ||
      f.tags.includes(product.category) ||
      f.tags.includes(product.id)
  );

  