"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const BLOCK_SELECTOR = "main section > div > *";
const STAGGER_MS = 70;
const MAX_STAGGER_STEPS = 5;

/**
 * Revela con fade + desplazamiento corto los bloques de cada sección cuando
 * entran al viewport, en todas las páginas públicas y sin tocar su marcado.
 *
 * A prueba de fallos, igual que <Reveal />: el estado oculto (`mo-hidden`)
 * lo aplica este efecto y sólo a lo que está bajo el pliegue. Sin JS, con
 * reduced motion o sin IntersectionObserver, el HTML queda completo y
 * visible. Las grillas escalonan sus hijos en lugar de entrar en bloque.
 */
export function MotionObserver() {
  const pathname = usePathname();

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const fold = window.innerHeight * 0.92;
    const targets: HTMLElement[] = [];

    const collect = (node: HTMLElement, delay: number) => {
      if (node.closest("[data-no-motion]")) return;
      if (node.getBoundingClientRect().top < fold) return;
      if (delay) node.style.setProperty("--mo-delay", `${delay}ms`);
      node.classList.add("mo-hidden");
      targets.push(node);
    };

    for (const block of document.querySelectorAll<HTMLElement>(BLOCK_SELECTOR)) {
      const children = Array.from(block.children).filter(
        (child): child is HTMLElement => child instanceof HTMLElement,
      );
      const isGrid = getComputedStyle(block).display === "grid" && children.length > 1;
      if (isGrid) {
        // Escalona por columna: cada fila visual vuelve a empezar desde cero.
        children.forEach((child) => {
          const column = children
            .filter((other) => other.offsetTop === child.offsetTop)
            .indexOf(child);
          collect(child, Math.min(column, MAX_STAGGER_STEPS) * STAGGER_MS);
        });
      } else {
        collect(block, 0);
      }
    }

    if (!targets.length) return;

    const finish = (event: TransitionEvent) => {
      if (event.propertyName !== "opacity") return;
      const node = event.currentTarget as HTMLElement;
      node.classList.remove("mo-in");
      node.style.removeProperty("--mo-delay");
      node.removeEventListener("transitionend", finish);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const node = entry.target as HTMLElement;
          node.addEventListener("transitionend", finish);
          node.classList.add("mo-in");
          node.classList.remove("mo-hidden");
          observer.unobserve(node);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0 },
    );

    targets.forEach((node) => observer.observe(node));

    return () => {
      observer.disconnect();
      for (const node of targets) {
        node.classList.remove("mo-hidden", "mo-in");
        node.style.removeProperty("--mo-delay");
        node.removeEventListener("transitionend", finish);
      }
    };
  }, [pathname]);

  return null;
}
