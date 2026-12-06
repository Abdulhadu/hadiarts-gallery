import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { ButtonLink } from "@/components/ui/button-link";

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main" className="max-w-content mx-auto flex min-h-[60vh] flex-col justify-center px-5 py-24 md:px-8">
        <h1 className="text-page md:text-hero">This wall is empty</h1>
        <p className="text-graphite mt-5 max-w-[50ch]">
          The page you were looking for has moved or never existed. The paintings are all still in the gallery.
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <ButtonLink href="/gallery">Go to the gallery</ButtonLink>
          <ButtonLink href="/commission" variant="ghost-dark">
            Commission a painting
          </ButtonLink>
        </div>
      </main>
      <Footer />
    </>
  );
}
