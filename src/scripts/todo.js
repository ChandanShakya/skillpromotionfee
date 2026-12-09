/**
 * One shared "which steps are done" state.
 * Every checkbox with data-step="N" (to-do list, step cards, A4 sheet) stays in sync,
 * and the state is saved in this browser.
 */
import { $ } from "./i18n.js";

const STORE_KEY = "spf-todo";
const STEP_COUNT = 6;
const boxes = [...document.querySelectorAll("input[data-step]")];

const stepsDone = () => Array.from({ length: STEP_COUNT }, (_, i) =>
  boxes.some((b) => Number(b.dataset.step) === i && b.checked));

function set(i, checked) {
  boxes.forEach((b) => { if (Number(b.dataset.step) === i) b.checked = checked; });
}

function render() {
  const done = stepsDone();
  const count = done.filter(Boolean).length;
  $("doneCount").textContent = String(count);
  $("navDone").textContent = String(count);
  document.querySelectorAll("[data-step-item]").forEach((el) => {
    el.classList.toggle("is-done", done[Number(el.dataset.stepItem)]);
  });
  try { localStorage.setItem(STORE_KEY, JSON.stringify(done)); } catch {}
}

export function initTodo() {
  boxes.forEach((b) => b.addEventListener("change", () => {
    set(Number(b.dataset.step), b.checked);
    render();
  }));
  $("resetTodo").addEventListener("click", () => {
    boxes.forEach((b) => { b.checked = false; });
    render();
  });
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
    saved.forEach((v, i) => set(i, !!v));
  } catch {}
  render();
}
