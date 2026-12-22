const burger = document.querySelector(".burger");
const menu = document.querySelector(".menu");
const closeButton = menu.querySelector(".menu__close");
const main = document.querySelector("main");

function setMenu(open) {
  menu.hidden = !open;
  main.inert = open;
  burger.setAttribute("aria-expanded", String(open));
  document.body.style.overflow = open ? "hidden" : "";
}

burger.addEventListener("click", () => {
  setMenu(true);
  closeButton.focus();
});

closeButton.addEventListener("click", () => {
  setMenu(false);
  burger.focus();
});

menu.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !menu.hidden) {
    setMenu(false);
    burger.focus();
  }
});

window.matchMedia("(min-width: 768px)").addEventListener("change", () => setMenu(false));

// Слайдер послуг: картки переставляються по колу, активна завжди друга
const track = document.querySelector(".slider__track");
const slideStep = () => track.children[1].offsetLeft - track.children[0].offsetLeft;

// Мобайл: масштаб картки залежить від її відстані до центру слайдера
const SIDE_SCALE = 0.685;
const mobileSlider = window.matchMedia("(max-width: 767px)");
const stillCards = window.matchMedia("(prefers-reduced-motion: reduce)");
let scaleFrame = 0;

function scaleSlides() {
  scaleFrame = 0;
  const live = mobileSlider.matches && !stillCards.matches;
  const position = live ? track.scrollLeft / slideStep() : 0;

  [...track.children].forEach((slide, i) => {
    const card = slide.firstElementChild;
    if (!live) {
      // розміри задає CSS за класом is-active
      card.style.transform = card.style.transformOrigin = "";
      slide.style.removeProperty("--offset");
      return;
    }
    // -1: ліворуч, 0: у центрі, 1: праворуч
    const offset = Math.max(-1, Math.min(1, i - position));
    card.style.transform = `scale(${1 - (1 - SIDE_SCALE) * Math.abs(offset)})`;
    // картка стискається до краю, ближчого до центру
    card.style.transformOrigin = `${50 - 50 * offset}% 0`;
    slide.style.setProperty("--offset", Math.max(0, offset));
  });
}

function centerSlide() {
  track.scrollLeft = slideStep();
  scaleSlides();
}

// Десктоп: плавна перестановка карток (FLIP)
const FLIP_TIMING = { duration: 800, easing: "cubic-bezier(0.65, 0, 0.35, 1)" }; // easeInOutCubic
let flips = [];
let fading = new Set();

function stopFlip() {
  flips.forEach((animation) => animation.cancel());
  flips = [];
  fading.clear();
}

// видиме положення картки, разом із незавершеною анімацією
function measure(slide) {
  const caption = slide.querySelector(".service__caption");
  const box = caption.getBoundingClientRect();
  return {
    media: slide.querySelector(".service__media").getBoundingClientRect(),
    caption: box,
    // стрілка стоїть біля правого краю підпису, тож вона показує його видиму ширину
    width: caption.querySelector("img").getBoundingClientRect().right - box.left,
    opacity: fading.has(slide) ? Number(getComputedStyle(slide).opacity) : 1,
  };
}

function animate(element, from, to = { transform: "none" }, options) {
  flips.push(element.animate([from, to], { ...FLIP_TIMING, ...options }));
}

function playFlip(before, wrapped) {
  [...track.children].forEach((slide) => {
    // картка, що переходить на інший край, не летить, а проявляється під рештою
    slide.style.zIndex = slide === wrapped ? 0 : 1;
    if (slide === wrapped) {
      fading.add(slide);
      flips.push(slide.animate(
        [{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }],
        { duration: FLIP_TIMING.duration },
      ));
      return;
    }

    const first = before.get(slide);
    const last = measure(slide);
    const caption = slide.querySelector(".service__caption");
    const shift = (a, b) => `translate(${a.left - b.left}px, ${a.top - b.top}px)`;

    animate(
      slide.querySelector(".service__media"),
      {
        transformOrigin: "0 0",
        transform: `${shift(first.media, last.media)} scale(${first.media.width / last.media.width}, ${first.media.height / last.media.height})`,
      },
      { transformOrigin: "0 0", transform: "none" },
    );
    // назва та стрілка тільки переїжджають, тому не розтягуються
    animate(caption, { transform: shift(first.caption, last.caption) });
    animate(caption.querySelector("img"), { transform: `translateX(${first.width - last.width}px)` });
    animate(caption, { transform: `scaleX(${first.width / last.width})` }, undefined, { pseudoElement: "::after" });

    if (first.opacity < 1) {
      fading.add(slide);
      animate(slide, { opacity: first.opacity }, { opacity: 1 });
    }
  });
}

function rotate(step) {
  const flip = !mobileSlider.matches && !stillCards.matches && "animate" in track;
  // спершу запам'ятовуємо, де картки зараз, потім переставляємо
  const before = flip && new Map([...track.children].map((slide) => [slide, measure(slide)]));
  const wrapped = step > 0 ? track.firstElementChild : track.lastElementChild;
  stopFlip();

  if (step > 0) track.append(wrapped);
  else track.prepend(wrapped);
  [...track.children].forEach((slide, i) => slide.classList.toggle("is-active", i === 1));
  centerSlide();
  if (flip) playFlip(before, wrapped);
}

function settle() {
  const position = track.scrollLeft / slideStep();
  const index = Math.round(position);
  // чекаємо, поки свайп зупиниться рівно на картці
  if (index !== 1 && Math.abs(position - index) < 0.02) rotate(index - 1);
}

document.querySelectorAll(".slider__button").forEach((button) => {
  button.addEventListener("click", () => rotate(Number(button.dataset.step)));
});

document.querySelector(".services").addEventListener("keydown", (event) => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  const onCard = track.contains(document.activeElement);
  rotate(step);
  // перестановка знімає фокус, тому переносимо його на нову активну картку
  if (onCard) track.children[1].querySelector("a").focus({ preventScroll: true });
});

if ("onscrollend" in window) {
  track.addEventListener("scrollend", settle);
} else {
  let timer;
  track.addEventListener("scroll", () => {
    clearTimeout(timer);
    timer = setTimeout(settle, 150);
  });
}

track.addEventListener("scroll", () => {
  scaleFrame ||= requestAnimationFrame(scaleSlides);
}, { passive: true });
stillCards.addEventListener("change", () => {
  stopFlip();
  scaleSlides();
});
window.addEventListener("resize", () => {
  stopFlip();
  centerSlide();
});
centerSlide();
