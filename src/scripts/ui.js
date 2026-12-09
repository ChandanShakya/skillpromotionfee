/** Small shared UI helpers. */
import { $, t, restoreLabel } from "./i18n.js";

/** Show a message in the status line under the builder. */
export const say = (text) => { $("builderMsg").textContent = text; };

/** Copy text to the clipboard; flash "Copied" on the button, or show the text if blocked. */
export async function copyText(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = t().copied;
    setTimeout(() => restoreLabel(btn), 1600);
  } catch {
    say(text); // clipboard blocked: let the user copy it by hand
  }
}
