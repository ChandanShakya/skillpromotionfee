/** Entry point: wires every feature once the page markup exists. */
import { initLang } from "./i18n.js";
import { initBuilder } from "./builder.js";
import { initTodo } from "./todo.js";
import { initExtras } from "./extras.js";

initBuilder(); // before initLang so rows exist when labels are applied
initTodo();
initExtras();
initLang();
