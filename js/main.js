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

function centerSlide() {
  track.scrollLeft = slideStep();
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

window.addEventListener("resize", centerSlide);
centerSlide();
