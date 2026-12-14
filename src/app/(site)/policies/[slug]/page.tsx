import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AskHadi } from "@/components/content/ask-hadi";
import { InfoHeader } from "@/components/content/info-header";
import { findPolicy, policySlugs } from "@/modules/content/policies";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return policySlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const policy = findPolicy(slug);
  return policy
    ? { title: policy.title, description: policy.intro, alternates: { canonical: `/policies/${slug}` } }
    : {};
}

function anchor(heading: string): string {
  return heading.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export default async function PolicyPage({ params }: Props) {
  const slug = (await params).slug;
  const policy = findPolicy(slug);
  if (!policy) notFound();
  return (
    <article>
      <InfoHeader title={policy.title} intro={policy.intro} updated={policy.updated} current={`/policies/${slug}`} />
      <div className="max-w-content mx-auto px-5 md:px-8">
        <dl className="info-facts">
          {policy.highlights.map((highlight) => (
            <div key={highlight.label} className="info-fact">
              <dt className="text-graphite order-2 mt-2 text-sm">{highlight.label}</dt>
              <dd className="font-display order-1 text-3xl leading-none md:text-4xl">{highlight.value}</dd>
            </div>
          ))}
        </dl>
        <div className="grid gap-12 py-16 lg:grid-cols-[14rem_1fr] lg:gap-20 lg:py-20">
          <nav aria-label="On this page" className="hidden lg:block">
            <div className="sticky top-28">
              <p className="text-graphite text-sm">On this page</p>
              <ul className="border-charcoal/10 mt-4 space-y-3 border-l pl-4">
                {policy.sections.map((section) => (
                  <li key={section.heading}>
                    <a href={`#${anchor(section.heading)}`} className="hover:text-sienna transition-colors">
                      {section.heading}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
          <div className="max-w-[64ch]">
            {policy.sections.map((section) => (
              <section key={section.heading} id={anchor(section.heading)} className="info-section">
                <h2 className="text-2xl md:text-3xl">{section.heading}</h2>
                <div className="text-graphite mt-4 space-y-3 text-lg leading-relaxed">
                  {section.body.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </section>
            ))}
            <AskHadi />
          </div>
        </div>
      </div>
    </article>
  );
}
