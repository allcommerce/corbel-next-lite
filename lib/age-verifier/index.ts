/** localStorage key set to "1" once a visitor confirms their age. */
export const AGE_VERIFIED_KEY = "corbel:age-verified";
/** Fired on window when the visitor confirms, so a waiting popup can open after the gate. */
export const AGE_VERIFIED_EVENT = "corbel:age-verified";

// Runs before first paint: a returning visitor never sees the gate flash. Without JavaScript the gate stays
// hidden (it needs the age-gate-js class), and if its client code never loads the page is not locked.
export const AGE_GATE_BOOT_SCRIPT = `(function(){var r=document.documentElement;r.classList.add("age-gate-js");try{if(localStorage.getItem("${AGE_VERIFIED_KEY}")==="1")r.classList.add("age-verified")}catch(e){}setTimeout(function(){var g=document.querySelector('[data-slot="age-gate"]');if(g&&!g.hasAttribute("data-ready"))r.classList.add("age-gate-failed")},10000)})();`;

/** True when the gate is on screen: JavaScript ran, the visitor has not confirmed, and it did not fail open. */
export function isAgeGateShowing(root: HTMLElement): boolean {
  const classes = root.classList;
  return (
    classes.contains("age-gate-js") &&
    !classes.contains("age-verified") &&
    !classes.contains("age-gate-failed") &&
    document.querySelector('[data-slot="age-gate"]') !== null
  );
}
