const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// Плавне прокручування до секцій
const SCROLL_DURATION = 1000;
const CANCEL_EVENTS = ["wheel", "touchstart", "mousedown", "keydown"];
let scrollFrame = 0;

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

function stopScroll() {
  cancelAnimationFrame(scrollFrame);
  CANCEL_EVENTS.forEach((type) => window.removeEventListener(type, stopScroll));
}

function scrollToSection(section) {
  stopScroll();
  const from = window.scrollY;
  let start;

  function step(now) {
    start ??= now;
    const progress = Math.min((now - start) / SCROLL_DURATION, 1);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const to = Math.min(section.getBoundingClientRect().top + window.scrollY, max);
    window.scrollTo(0, from + (to - from) * easeInOutCubic(progress));
    if (progress < 1) scrollFrame = requestAnimationFrame(step);
    else stopScroll();
  }

  CANCEL_EVENTS.forEach((type) => window.addEventListener(type, stopScroll, { passive: true }));
  scrollFrame = requestAnimationFrame(step);
}

// меню закривається власним обробником раніше, ніж клік доходить сюди
document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || reducedMotion.matches) return;
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const section = document.getElementById(link.hash.slice(1));
  if (!section) return;

  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, "", link.hash);
  section.tabIndex = -1;
  section.focus({ preventScroll: true });
  scrollToSection(section);
});

// Поява блоків під час прокручування та лічильники
const REVEAL = [
  "main section:not(.hero) h2",
  ".about__eyebrow", ".stat", ".about__text",
  ".slider__controls", ".service",
  ".project", ".projects__text",
  ".focus__media", ".focus__keywords", ".focus__text",
  ".process__eyebrow", ".process__media", ".process__steps li",
  ".philosophy__eyebrow", ".philosophy__media", ".philosophy__text",
  ".contact__text", ".contact__item", ".contact__media",
].join(",");

function countUp(element, target) {
  let start;
  function step(now) {
    start ??= now;
    const progress = Math.min((now - start) / 900, 1);
    element.textContent = Math.round(target * easeInOutCubic(progress));
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

if (!reducedMotion.matches && "IntersectionObserver" in window) {
  const options = { rootMargin: "0px 0px -8% 0px" };

  const revealObserver = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach(({ target }, i) => {
      revealObserver.unobserve(target);
      target.style.transitionDelay = `${Math.min(i, 4) * 100}ms`;
      target.classList.add("is-visible");
      target.addEventListener("transitionend", function done(event) {
        if (event.target !== target) return;
        target.removeEventListener("transitionend", done);
        target.classList.remove("reveal", "is-visible");
        target.style.transitionDelay = "";
      });
    });
  }, options);

  document.querySelectorAll(REVEAL).forEach((element) => {
    // те, що вже на екрані, не ховаємо, щоб не блимало
    const box = element.getBoundingClientRect();
    if (element.checkVisibility?.() && box.top < window.innerHeight && box.bottom > 0) return;
    element.classList.add("reveal");
    revealObserver.observe(element);
  });

  const countObserver = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach(({ target }) => {
      countObserver.unobserve(target);
      countUp(target, Number(target.dataset.value));
    });
  }, options);

  document.querySelectorAll(".stat__value").forEach((value) => {
    value.dataset.value = value.textContent;
    value.textContent = "0";
    countObserver.observe(value);
  });
}
