"use client";

import { useEffect, useRef, useState } from "react";

type Tab = { slug: string; name: string };

/** Yapışkan sekme çubuğunun hemen altındaki okuma çizgisi (px). */
const READING_LINE = 96;

export function CategoryTabs({ tabs, label }: { tabs: Tab[]; label: string }) {
  const [active, setActive] = useState(tabs[0]?.slug);
  const listRef = useRef<HTMLUListElement>(null);
  // Son kategoriler sayfanın tepesine çıkamayacak kadar kısa olabilir.
  // Dokunulan sekme, müşteri kendisi kaydırana kadar seçili kalır.
  const pickedRef = useRef(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      if (pickedRef.current) return;
      const root = document.documentElement;
      const atEnd =
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >= root.scrollHeight - 2;
      const current = atEnd
        ? tabs.at(-1)
        : tabs.findLast(({ slug }) => {
            const section = document.getElementById(slug);
            return section
              ? section.getBoundingClientRect().top <= READING_LINE
              : false;
          });
      setActive((current ?? tabs[0])?.slug);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    const release = () => {
      pickedRef.current = false;
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchmove", release, { passive: true });
    window.addEventListener("keydown", release);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchmove", release);
      window.removeEventListener("keydown", release);
    };
  }, [tabs]);

  useEffect(() => {
    const list = listRef.current;
    const link = list?.querySelector<HTMLElement>("[aria-current]");
    if (!list || !link) return;
    list.scrollTo({
      left: link.offsetLeft - (list.clientWidth - link.offsetWidth) / 2,
    });
  }, [active]);

  return (
    <nav
      aria-label={label}
      className="sticky top-0 z-10 border-b border-line bg-paper pt-[env(safe-area-inset-top)]"
    >
      <ul
        ref={listRef}
        className="no-scrollbar relative mx-auto flex max-w-2xl gap-6 overflow-x-auto scroll-smooth px-5"
      >
        {tabs.map(({ slug, name }) => (
          <li key={slug} className="shrink-0">
            <a
              href={`#${slug}`}
              aria-current={slug === active ? "location" : undefined}
              onClick={() => {
                pickedRef.current = true;
                setActive(slug);
              }}
              className="flex min-h-12 items-center border-b-3 border-transparent text-muted outline-offset-[-3px] hover:text-ink aria-[current]:border-harbor aria-[current]:font-semibold aria-[current]:text-ink"
            >
              {name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
