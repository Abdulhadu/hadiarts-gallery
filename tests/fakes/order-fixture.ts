export const photo = {
  publicId: "hadiarts/orders/s/p1",
  version: 1,
  signature: "a".repeat(40),
  width: 800,
  height: 1000,
};

export const validOrder = {
  idempotencyKey: "0b0c1a52-6a3c-4d1e-9a51-2f0f6a8f4e11",
  photoSession: "token",
  type: "pet",
  sizeKey: "16x20",
  figures: 1,
  background: false,
  rush: false,
  notes: "Max, golden retriever",
  photos: [photo],
  name: "Ayesha Khan",
  email: "ayesha@example.com",
  whatsapp: "+44 7700 900123",
  country: "GB",
};
