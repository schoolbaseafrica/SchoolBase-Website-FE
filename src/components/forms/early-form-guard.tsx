/**
 * Runs before the page's own code has loaded, for every form on the site.
 *
 * 1. A form with no address of its own, submitted before load (Enter pressed
 *    early on a slow phone), would send itself to the page's URL with every
 *    field in the query string: `/login?email=…&password=…`, kept in browser
 *    history and server logs. Such a submit is held until the form's code is
 *    ready. Forms with their own address (server actions) or method="get"
 *    (plain search boxes) are built to work early and are left alone. Every
 *    other form also says method="post" (test/form-method.test.mjs), so with
 *    no JavaScript at all its fields go in the request body, never the URL.
 * 2. Text typed before load stays on screen but the form's state starts empty,
 *    so "Sign in" says the fields are empty. On the first touch of a form after
 *    load, its fields are handed to the form's state.
 *
 * React keeps each element's props on the node under "__reactProps$…". If a
 * later React drops that, nothing is synced and submits are held only until
 * the page reports it has loaded (FormsReady), so no form is ever stuck.
 */
export const EARLY_FORM_GUARD = `(function () {
  var ready = false, failOpen = false;
  function props(node) {
    for (var key in node) if (key.indexOf("__reactProps$") === 0) return node[key];
    return null;
  }
  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!(form instanceof HTMLFormElement) || form.hasAttribute("action")) return;
    if ((form.getAttribute("method") || "").toLowerCase() === "get") return;
    if (props(form) || (failOpen && ready)) return;
    event.preventDefault();
  }, true);
  function sync(form) {
    // Read every field first: handing one to React re-renders the form, which
    // resets the others to React's (empty) values.
    var fields = form.querySelectorAll("input, textarea"), pending = [];
    for (var i = 0; i < fields.length; i++) {
      var field = fields[i];
      if (field.__sbEarlySynced) continue;
      var p = props(field);
      if (!p) continue;
      field.__sbEarlySynced = true;
      if (typeof p.value === "string" && p.value !== field.value) {
        pending.push([field, p.value, field.value]);
      }
    }
    for (var j = 0; j < pending.length; j++) {
      var el = pending[j][0];
      var proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      el.value = pending[j][1];
      Object.getOwnPropertyDescriptor(proto, "value").set.call(el, pending[j][2]);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }
  ["focusin", "pointerdown", "keydown"].forEach(function (type) {
    document.addEventListener(type, function (event) {
      var form = event.target && event.target.closest && event.target.closest("form");
      if (form) sync(form);
    }, true);
  });
  window.__sbFormsReady = function () {
    ready = true;
    failOpen = !props(document.body);
  };
})();`

export function EarlyFormGuard() {
  return (
    // A plain inline script, not next/script: its beforeInteractive inline
    // code is run by Next's own runtime, i.e. only once the page has loaded.
    <script
      id="early-form-guard"
      dangerouslySetInnerHTML={{ __html: EARLY_FORM_GUARD }}
    />
  )
}
