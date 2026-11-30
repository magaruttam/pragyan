import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Attaches lightweight GSAP entrance and scroll-reveal animations to public subpages
 * rendered inside SchoolLayoutComponent (skipping home and achievement-showcase, which
 * manage their own GSAP contexts).
 */
export function initRouteGsapAnimations(mainEl: HTMLElement): gsap.Context | null {
  if (
    typeof window === 'undefined' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return null;
  }

  gsap.registerPlugin(ScrollTrigger);

  return gsap.context(() => {
    const introTargets = mainEl.querySelectorAll(
      'app-page-intro h1, app-page-intro p, app-page-intro nav',
    );
    if (introTargets.length > 0) {
      gsap.from(introTargets, {
        y: 16,
        opacity: 0,
        duration: 0.45,
        stagger: 0.06,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }

    const sections = Array.from(mainEl.querySelectorAll('section')).filter(
      (section) => !section.closest('app-home, app-achievement-showcase'),
    );

    const viewportCutoff = window.innerHeight * 0.92;

    sections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top < viewportCutoff) {
        gsap.from(section, {
          y: 18,
          opacity: 0,
          duration: 0.48,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        });
      } else {
        gsap.from(section, {
          y: 22,
          opacity: 0,
          duration: 0.5,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 92%',
            once: true,
          },
        });
      }
    });

    ScrollTrigger.refresh();
  }, mainEl);
}
