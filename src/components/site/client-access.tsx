import { Magnetic, Reveal } from "./motion";

/** Private client galleries live on Zenfolio */
export function ClientAccess({ href, image }: { href: string; image: string }) {
  return (
    <section className="relative isolate overflow-hidden bg-ink">
      <img src={image} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-45" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/70 to-ink/10" />
      <div className="container-x flex min-h-[70vh] flex-col items-start justify-center gap-7 py-24">
        <Reveal>
          <p className="label mb-6 text-bone/70">For clients</p>
          <h2 className="display text-[13vw] md:text-[6vw]">
            Client gallery <span className="serif-i">access</span>
          </h2>
          <p className="mt-6 max-w-[42ch] text-lg leading-snug text-bone/80">Looking for photos from a game, camp or event? Sign in to find your private gallery.</p>
        </Reveal>
        <Magnetic>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="label group flex items-center gap-3 rounded-full bg-bone px-7 py-5 text-ink transition-colors duration-300 hover:bg-accent hover:text-white"
            data-cursor=""
          >
            Find your gallery
            <span className="transition-transform duration-500 group-hover:translate-x-1">↗</span>
          </a>
        </Magnetic>
      </div>
    </section>
  );
}
