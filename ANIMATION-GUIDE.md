# Sector 09 — GSAP animation guide

The site loads GSAP and ScrollTrigger and includes a small shared animation system. You can create and test your own effects in:

`src/assets/js/site.js`

**Do not edit `_site/assets/js/site.js`.** `_site/` is generated each time Eleventy builds. Edit the source file under `src/`.

## 1. Understand the basic syntax

```js
gsap.to(".element", {
  x: 30,
  opacity: 1,
  duration: 1,
  ease: "power3.out"
});
```

- `gsap.to()` animates an element to the values you set.
- `gsap.from()` starts an element at the values you set, then animates to its natural state.
- `gsap.fromTo()` gives you both the starting and ending values.
- `duration` is measured in seconds.
- `ease` controls acceleration/deceleration.
- `stagger` adds a delay between elements in a group.

## 2. Animate a heading

Add a class to a heading in a Nunjucks template:

```html
<h1 class="my-heading">A NEW PROJECT</h1>
```

Then inside the main GSAP-enabled section of `site.js`, add:

```js
gsap.from(".my-heading", {
  y: 35,
  autoAlpha: 0,
  duration: 1,
  ease: "power3.out"
});
```

`y: 35` begins 35 pixels lower. `autoAlpha: 0` begins transparent and hidden. The heading moves into place and becomes visible.

## 3. Animate something when it scrolls into view

Add `data-reveal` to an element:

```html
<section data-reveal>
  <h2>A section title</h2>
  <p>A short introduction.</p>
</section>
```

The website already animates `[data-reveal]` elements using ScrollTrigger. You do not need to write another animation for this common effect.

Important: Do not put `data-reveal` on a child that is also inside a `[data-stagger]` container. Pick one system for each element to avoid competing animations.

## 4. Stagger a group of cards

Add `data-stagger` to a container:

```html
<div class="my-grid" data-stagger>
  <article>First card</article>
  <article>Second card</article>
  <article>Third card</article>
</div>
```

The site automatically reveals its direct children in sequence.

## 5. Create a timeline

Timelines choreograph multiple animations together:

```js
const intro = gsap.timeline({
  defaults: {
    duration: 0.9,
    ease: "power3.out"
  }
});

intro
  .from(".intro-label", { y: 15, autoAlpha: 0 })
  .from(".intro-title", { y: 40, autoAlpha: 0 }, "-=0.5")
  .from(".intro-image", { y: 25, autoAlpha: 0 }, "-=0.35");
```

The `"-=0.5"` position makes the next animation begin half a second before the previous one finishes. This creates overlap rather than a rigid sequence.

## 6. Animate an image on hover

The site already applies a subtle scale to `.project-card` images. For another element, you can use:

```js
document.querySelectorAll(".my-image-card").forEach((card) => {
  const image = card.querySelector("img");
  if (!image) return;

  card.addEventListener("mouseenter", () => {
    gsap.to(image, {
      scale: 1.04,
      duration: 0.55,
      ease: "power2.out"
    });
  });

  card.addEventListener("mouseleave", () => {
    gsap.to(image, {
      scale: 1,
      duration: 0.55,
      ease: "power2.out"
    });
  });
});
```

## 7. Use ScrollTrigger for a custom scroll animation

```js
gsap.from(".history-item", {
  y: 25,
  autoAlpha: 0,
  duration: 0.8,
  stagger: 0.12,
  ease: "power3.out",
  scrollTrigger: {
    trigger: ".history-list",
    start: "top 85%",
    once: true
  }
});
```

- `trigger` is the element that controls when the animation starts.
- `start: "top 85%"` means it starts when the trigger's top reaches 85% down the viewport.
- `once: true` means it runs only once.

## 8. Where to put custom code

Open `src/assets/js/site.js`. Find the comment:

```js
// CUSTOM ANIMATIONS
```

Add new experiments below that line and above the final `})();`.

The site's shared scroll reveal, stagger, menu and project-card hover effects are already included. Avoid adding duplicate effects to the same elements.

## 9. Respect reduced-motion settings

The starter runs its GSAP animations only when the visitor has not enabled the operating system's reduced-motion preference. Keep custom motion inside the existing GSAP-enabled block so that preference is respected.

## 10. Learn from the official references

- GSAP docs: https://gsap.com/docs/
- ScrollTrigger docs: https://gsap.com/docs/v3/Plugins/ScrollTrigger/
- GSAP demos: https://gsap.com/demos/

Experiment with one effect at a time, save, preview locally, and then push to GitHub when it behaves as expected.
