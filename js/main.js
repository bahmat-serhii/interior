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

function rotate(step) {
  if (step > 0) track.append(track.firstElementChild);
  else track.prepend(track.lastElementChild);
  [...track.children].forEach((slide, i) => slide.classList.toggle("is-active", i === 1));
  centerSlide();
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
stillCards.addEventListener("change", scaleSlides);
window.addEventListener("resize", centerSlide);
centerSlide();
