const steps = [
  {
    title: "Send your photos",
    text: "Choose a size and style, upload up to 10 photos and tell me about the person or pet.",
  },
  { title: "Get your price", text: "I reply within 24 hours with the final price, shipping and a delivery date." },
  { title: "Approve the sketch", text: "Before any paint goes on, you see the composition and can ask for changes." },
  { title: "Receive the painting", text: "Varnished, packed and shipped by DHL Express with tracking to your door." },
] as const;

export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="max-w-content mx-auto px-5 py-24 md:px-8">
      <h2 id="how-title" className="text-section md:text-page">
        How a commission works
      </h2>
      <ol className="border-charcoal/12 mt-12 grid gap-10 border-t pt-10 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, index) => (
          <li key={step.title}>
            <span aria-hidden className="font-display text-gold text-4xl">
              {index + 1}
            </span>
            <h3 className="mt-3 text-2xl">{step.title}</h3>
            <p className="text-graphite mt-2">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
