"use client";

import { useEffect } from "react";

/**
 * Клиентский слой анимаций. Ничего не рендерит — только навешивает поведение
 * на уже существующую разметку, поэтому HTML страницы остаётся прежним.
 */
export default function Motion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const cleanups: Array<() => void> = [];

    /* --- Счётчики: цифры добегают до своего значения при появлении --- */
    // Разделители разрядов: обычный, неразрывный (160) и узкий неразрывный (8239).
    // Собираем из кодов, чтобы не держать невидимые символы в исходнике.
    const SEPS = " " + String.fromCharCode(160, 8239);
    const D = "[0-9]";
    const SEP = new RegExp("[" + SEPS + "]");
    const NUM = new RegExp(D + "[0-9" + SEPS + "]*" + D + "|" + D);

    const countUp = (el: HTMLElement) => {
      const original = el.textContent ?? "";
      const match = original.match(NUM);
      if (!match) return;

      const raw = match[0];
      const target = parseInt(raw.replace(/\D/g, ""), 10);
      // Малые числа (например «1 МИЛЛИАРД») отсчитывать бессмысленно —
      // почти весь показ пришёлся бы на «0». Им достаётся только CSS-акцент.
      if (!Number.isFinite(target) || target < 10) return;

      const sepMatch = raw.match(SEP);
      const sep = sepMatch ? sepMatch[0] : "";
      const format = (n: number) => {
        const s = String(n);
        return sep ? s.replace(/\B(?=(\d{3})+(?!\d))/g, sep) : s;
      };

      const duration = 1500;
      const start = performance.now();
      let frame = 0;

      const tick = (now: number) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = original.replace(NUM, format(Math.round(target * eased)));
        if (p < 1) frame = requestAnimationFrame(tick);
        else el.textContent = original;
      };

      el.textContent = original.replace(NUM, format(0));
      frame = requestAnimationFrame(tick);
      cleanups.push(() => cancelAnimationFrame(frame));
    };

    const counters = document.querySelectorAll<HTMLElement>(".metric, .price");
    const seen = new WeakSet<HTMLElement>();

    const countObserver = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          if (e.isIntersecting && !seen.has(el)) {
            seen.add(el);
            countUp(el);
            countObserver.unobserve(el);
          }
        }
      },
      { threshold: 0.6 },
    );
    counters.forEach((el) => countObserver.observe(el));
    cleanups.push(() => countObserver.disconnect());

    /* --- Запасное появление секций для браузеров без animation-timeline --- */
    if (!CSS.supports("animation-timeline", "view()")) {
      const targets = document.querySelectorAll<HTMLElement>(
        ".section-no,.ugc-head,.ugc-explain,.paths article,.demand,.origin-grid>div," +
          ".alexey-lead,.hero-achievement,.achievement-grid article,.expert-proof article," +
          ".expert-conclusion,.program-head,.modules article,.mindset-bonus,.fit-grid," +
          ".creator-bonuses article,.plans-head,.plans-grid article,.payment,.faq-grid,.footer-grid",
      );

      targets.forEach((el) => el.classList.add("js-reveal"));

      const revealObserver = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting) {
              e.target.classList.add("js-reveal-in");
              revealObserver.unobserve(e.target);
            }
          }
        },
        { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
      );
      targets.forEach((el) => revealObserver.observe(el));
      cleanups.push(() => revealObserver.disconnect());
    }

    return () => cleanups.forEach((fn) => fn());
  }, []);

  return null;
}
