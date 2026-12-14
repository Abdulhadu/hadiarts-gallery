import { ButtonLink } from "@/components/ui/button-link";

export function AskHadi() {
  return (
    <aside className="border-charcoal/10 mt-20 flex flex-col gap-6 border-t pt-12 md:flex-row md:items-center md:justify-between">
      <div>
        <h2 className="text-section">Still have a question?</h2>
        <p className="text-graphite mt-2 max-w-[44ch]">Send Hadi a message, or a photo of what you have in mind.</p>
      </div>
      <ButtonLink href="/contact">Ask Hadi</ButtonLink>
    </aside>
  );
}
