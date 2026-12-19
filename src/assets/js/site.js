/* SECTOR 09 — shared interactions and animation system.
   Edit the section marked CUSTOM ANIMATIONS to add your own GSAP effects.
   Keep all custom code inside this IIFE, before the final closing `})();`. */
(() => {
  const toggle = document.querySelector(".menu-toggle");
  const menu = document.querySelector(".site-menu");
  const close = document.querySelector(".menu-close");

  function openMenu() {
    if (!menu || !toggle) return;
    menu.style.visibility = "visible";
    menu.setAttribute("aria-hidden", "false");
    toggle.setAttribute("aria-expanded", "true");
    if (window.gsap) {
      gsap.to(menu, { y: "0%", duration: .65, ease: "power3.inOut" });
    } else {
      menu.style.transform = "translateY(0%)";
    }
  }

  function closeMenu() {
    if (!menu || !toggle) return;
    toggle.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-hidden", "true");
    const finish = () => { menu.style.visibility = "hidden"; };
    if (window.gsap) {
      gsap.to(menu, { y: "-102%", duration: .55, ease: "power3.inOut", onComplete: finish });
    } else {
      menu.style.transform = "translateY(-102%)";
      finish();
    }
  }

  toggle?.addEventListener("click", () => {
    toggle.getAttribute("aria-expanded") === "true" ? closeMenu() : openMenu();
  });
  close?.addEventListener("click", closeMenu);
  menu?.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));

  document.querySelectorAll("[data-year]").forEach(el => {
    el.textContent = new Date().getFullYear();
  });

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (window.gsap && !reduceMotion) {
    gsap.registerPlugin(ScrollTrigger);

    // Standard scroll reveal. Add data-reveal to an element in a template.
    gsap.utils.toArray("[data-reveal]").forEach((element) => {
      gsap.fromTo(element,
        { autoAlpha: 0, y: 24 },
        {
          autoAlpha: 1,
          y: 0,
          duration: .85,
          ease: "power3.out",
          scrollTrigger: {
            trigger: element,
            start: "top 88%",
            once: true
          }
        }
      );
    });

    // Stagger a grid's children. Add data-stagger to the grid container.
    gsap.utils.toArray("[data-stagger]").forEach((container) => {
      const children = Array.from(container.children);
      if (!children.length) return;
      gsap.fromTo(children,
        { autoAlpha: 0, y: 28 },
        {
          autoAlpha: 1,
          y: 0,
          duration: .8,
          stagger: .12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: container,
            start: "top 84%",
            once: true
          }
        }
      );
    });

    // Gentle image movement on project-card hover.
    gsap.utils.toArray(".project-card").forEach((card) => {
      const image = card.querySelector("img");
      if (!image) return;
      card.addEventListener("mouseenter", () => {
        gsap.to(image, { scale: 1.035, duration: .55, ease: "power2.out" });
      });
      card.addEventListener("mouseleave", () => {
        gsap.to(image, { scale: 1, duration: .55, ease: "power2.out" });
      });
    });

    // Homepage and project-page intro choreography.
    const heroTitle = document.querySelector("[data-hero-title]");
    if (heroTitle) {
      const hero = gsap.timeline({ defaults: { ease: "power3.out" } });
      hero.fromTo(heroTitle,
        { autoAlpha: 0, y: 34 },
        { autoAlpha: 1, y: 0, duration: 1.05 }
      );
    }
  }

  // CUSTOM ANIMATIONS
  // Add new GSAP experiments below. See ANIMATION-GUIDE.md for examples.
  // Example:
  // gsap.from(".my-heading", { y: 30, autoAlpha: 0, duration: 1, ease: "power3.out" });
})();
