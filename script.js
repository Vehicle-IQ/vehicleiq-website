// Footer year
document.querySelectorAll('.footer span').forEach((el) => {
  el.textContent = `© ${new Date().getFullYear()} Vehicle IQ`;
});

// Preloader: fake progress eased toward 90 until the page actually finishes loading,
// then snaps to 100 and wipes away. Guarantees a minimum, deliberate first impression
// instead of an instant flash or an indefinite hang.
(function preload() {
  const loader = document.getElementById('loader');
  const loaderNum = document.getElementById('loaderNum');
  const loaderFill = document.getElementById('loaderFill');
  const loaderCar = document.getElementById('loaderCar');
  if (!loader) return;

  let progress = 0;
  let pageLoaded = false;
  window.addEventListener('load', () => { pageLoaded = true; });

  function tick() {
    const target = pageLoaded ? 100 : 90;
    progress += (target - progress) * 0.08 + 0.2;
    progress = Math.min(progress, 100);
    loaderNum.textContent = Math.floor(progress);
    loaderFill.style.width = progress + '%';
    if (loaderCar) loaderCar.style.left = progress + '%';
    if (progress < 100) {
      requestAnimationFrame(tick);
    } else {
      setTimeout(() => {
        loader.classList.add('done');
        document.body.classList.remove('is-loading');
        document.body.classList.add('loaded');
        setTimeout(() => { loader.style.display = 'none'; }, 950);
      }, 200);
    }
  }
  requestAnimationFrame(tick);
})();

const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasGSAP = typeof gsap !== 'undefined';

if (hasGSAP && typeof ScrollTrigger !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

// Smooth momentum scrolling (Lenis), desktop pointer only. Native touch scrolling
// on phones is already good and fighting it tends to feel worse, not better, so
// this is intentionally skipped on touch. Falls back to plain native scroll if
// the CDN script didn't load, or if the person has Reduce Motion on.
if (finePointer && !reducedMotion && typeof Lenis !== 'undefined') {
  const lenis = new Lenis();
  if (hasGSAP && typeof ScrollTrigger !== 'undefined') {
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  } else {
    const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
}

// Sticky nav backdrop, toggles once past hero
const nav = document.getElementById('nav');
const onScroll = () => {
  if (window.scrollY > 40) nav.classList.add('scrolled');
  else nav.classList.remove('scrolled');
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Scroll-triggered reveal for everything below the fold (no CDN dependency, always works).
// Phone mockups get a nicer GSAP scale/settle entrance when GSAP is available, so they're
// excluded here and handled separately below to avoid animating twice.
const allRevealEls = Array.from(document.querySelectorAll('.reveal'));
const willUseGsapForArt = hasGSAP && typeof ScrollTrigger !== 'undefined' && !reducedMotion;
const basicRevealEls = willUseGsapForArt
  ? allRevealEls.filter((el) => !el.classList.contains('feature-art'))
  : allRevealEls;

if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });
  basicRevealEls.forEach((el) => io.observe(el));
} else {
  basicRevealEls.forEach((el) => el.classList.add('is-visible'));
}

// Subtle mouse parallax on the hero gauge (desktop pointer only)
const heroArt = document.getElementById('heroArt');
if (heroArt && finePointer && !reducedMotion) {
  document.querySelector('.hero').addEventListener('mousemove', (e) => {
    const rect = heroArt.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (e.clientX - cx) / rect.width;
    const dy = (e.clientY - cy) / rect.height;
    heroArt.style.transform = `translate(${dx * 14}px, ${dy * 14}px)`;
  });
  document.querySelector('.hero').addEventListener('mouseleave', () => {
    heroArt.style.transform = 'translate(0px, 0px)';
  });
}

// Soft glow that follows the cursor inside the hero (desktop pointer only)
const heroGlow = document.getElementById('heroGlow');
const heroSection = document.getElementById('heroSection');
if (heroGlow && heroSection && finePointer && !reducedMotion) {
  let gx = 0, gy = 0, tx = 0, ty = 0;
  heroSection.addEventListener('mousemove', (e) => {
    const rect = heroSection.getBoundingClientRect();
    tx = e.clientX - rect.left;
    ty = e.clientY - rect.top;
  });
  const glowTick = () => {
    gx += (tx - gx) * 0.12;
    gy += (ty - gy) * 0.12;
    heroGlow.style.transform = `translate(${gx - 260}px, ${gy - 260}px)`;
    requestAnimationFrame(glowTick);
  };
  requestAnimationFrame(glowTick);
}

// Phone frame tilt on hover (desktop pointer only)
if (finePointer && !reducedMotion) {
  document.querySelectorAll('.phone-frame').forEach((frame) => {
    frame.addEventListener('pointermove', (e) => {
      const rect = frame.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      frame.classList.add('tilting');
      frame.style.transform = `perspective(900px) rotateY(${px * 10}deg) rotateX(${py * -10}deg) scale(1.02)`;
    });
    frame.addEventListener('pointerleave', () => {
      frame.classList.remove('tilting');
      frame.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) scale(1)';
    });
  });
}

// Custom cursor: fast dot + trailing ring, both lerped toward the pointer
if (finePointer && !reducedMotion) {
  document.body.classList.add('cursor-ready');
  const dot = document.querySelector('.cursor-dot');
  const ring = document.querySelector('.cursor-ring');
  let mouseX = window.innerWidth / 2, mouseY = window.innerHeight / 2;
  let dotX = mouseX, dotY = mouseY, ringX = mouseX, ringY = mouseY;

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  // Small exhaust-puff trail, throttled so it reads as a light signature touch
  // rather than clutter. Each puff is a throwaway div, animated purely by CSS
  // and removed from the DOM once its animation finishes.
  let lastPuffTime = 0;
  window.addEventListener('mousemove', (e) => {
    const now = performance.now();
    if (now - lastPuffTime < 90) return;
    lastPuffTime = now;
    const puff = document.createElement('div');
    puff.className = 'cursor-puff';
    puff.style.left = e.clientX + 'px';
    puff.style.top = e.clientY + 'px';
    document.body.appendChild(puff);
    puff.addEventListener('animationend', () => puff.remove());
  });

  const tick = () => {
    dotX += (mouseX - dotX) * 0.35;
    dotY += (mouseY - dotY) * 0.35;
    ringX += (mouseX - ringX) * 0.14;
    ringY += (mouseY - ringY) * 0.14;
    dot.style.transform = `translate(${dotX}px, ${dotY}px) translate(-50%, -50%)`;
    ring.style.transform = `translate(${ringX}px, ${ringY}px) translate(-50%, -50%)`;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  document.querySelectorAll('[data-cursor="link"]').forEach((el) => {
    el.addEventListener('mouseenter', () => ring.classList.add('hovering'));
    el.addEventListener('mouseleave', () => ring.classList.remove('hovering'));
  });
}

// Magnetic nav/footer links: nudge toward the cursor within a small radius
if (finePointer && !reducedMotion) {
  document.querySelectorAll('.magnetic').forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      const rect = el.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      el.style.transform = `translate(${dx * 0.25}px, ${dy * 0.4}px)`;
    });
    el.addEventListener('mouseleave', () => {
      el.style.transform = 'translate(0px, 0px)';
    });
  });
}

// GSAP-powered flourishes: only run if the CDN scripts actually loaded
if (hasGSAP && typeof ScrollTrigger !== 'undefined' && !reducedMotion) {
  document.body.classList.add('gsap-ready');

  // Atmosphere gradient drifts slightly within the hero only, never past it,
  // so it can't overshoot and expose a hard seam against the plain background
  const heroSectionEl = document.getElementById('heroSection');
  if (heroSectionEl) {
    gsap.to('.atmosphere', {
      yPercent: 10,
      ease: 'none',
      scrollTrigger: { trigger: heroSectionEl, start: 'top top', end: 'bottom top', scrub: true }
    });
  }

  // Phone mockups settle in with a scale/rotate entrance instead of a plain fade
  gsap.utils.toArray('.feature-art.reveal').forEach((el) => {
    gsap.fromTo(el,
      { opacity: 0, scale: 0.88, y: 50, rotateX: 6, transformPerspective: 900 },
      {
        opacity: 1, scale: 1, y: 0, rotateX: 0, duration: 1.1, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%' }
      }
    );
  });

  // The car drives across its strip as the Problem section scrolls through view,
  // tying the illustration to scroll position rather than leaving it static.
  const carGroup = document.getElementById('carGroup');
  const driveStrip = document.getElementById('driveStrip');
  if (carGroup && driveStrip) {
    gsap.fromTo(carGroup,
      { x: 0 },
      {
        x: 640,
        ease: 'none',
        scrollTrigger: { trigger: driveStrip, start: 'top 85%', end: 'bottom 15%', scrub: 0.6 }
      }
    );
  }

  // Pinned horizontal scroll gallery, classic scroll-scrub technique
  const galleryTrack = document.querySelector('.gallery-track');
  const galleryPin = document.querySelector('.gallery-pin');
  if (galleryTrack && galleryPin) {
    const getScrollAmount = () => galleryTrack.scrollWidth - document.querySelector('.gallery-sticky').clientWidth;
    gsap.to(galleryTrack, {
      x: () => -getScrollAmount(),
      ease: 'none',
      scrollTrigger: {
        trigger: galleryPin,
        start: 'top top',
        end: () => '+=' + getScrollAmount(),
        scrub: 1,
        pin: false,
        invalidateOnRefresh: true
      }
    });
  }
}
