import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findPolicy, policySlugs } from "@/modules/content/policies";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return policySlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const policy = findPolicy((await params).slug);
  const slug = (await params).slug;
  return policy
    ? { title: policy.title, description: policy.intro, alternates: { canonical: `/policies/${slug}` } }
    : {};
}

export default async function PolicyPage({ params }: Props) {
  const policy = findPolicy((await params).slug);
  if (!policy) notFound();
  return (
    <article className="max-w-content mx-auto px-5 py-14 md:px-8 md:py-16">
      <h1 className="text-page md:text-hero">{policy.title}</h1>
      <p className="text-graphite mt-4 max-w-[60ch]">{policy.intro}</p>
      <p className="museum-label text-graphite mt-2">Last updated {policy.updated}</p>
      <div className="mt-12 max-w-[68ch] space-y-10">
        {policy.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-2xl">{section.heading}</h2>
            <div className="text-graphite mt-3 space-y-3">
              {section.body.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}
