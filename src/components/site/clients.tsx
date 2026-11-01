import { Reveal } from "./motion";

/** Companies and schools David has worked with. Edited in Admin → Website; hidden while both lists are empty. */
export function Clients({ companies, schools }: { companies: string[]; schools: string[] }) {
  const lists = [
    { title: "Companies", names: companies },
    { title: "Schools", names: schools },
  ].filter((l) => l.names.length);
  if (!lists.length) return null;
  return (
    <section data-theme="light" className="bg-paper py-24 text-ink md:py-36">
      <div className="container-x">
        <h2 className="display mb-14 text-[12vw] md:text-[6vw]">
          Companies <span className="serif-i">&amp;</span> schools
        </h2>
        <div className={`grid gap-12 md:gap-16 ${lists.length > 1 ? "md:grid-cols-2" : ""}`}>
          {lists.map((l) => (
            <Reveal key={l.title}>
              <p className="label mb-5 text-mute-2">{l.title}</p>
              <ul className="border-t border-ink/15">
                {l.names.map((name) => (
                  <li key={name} className="border-b border-ink/15 py-3 text-2xl font-medium tracking-[-0.025em] md:text-3xl">
                    {name}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
