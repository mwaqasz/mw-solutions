/* =========================================================
   MW SOLUTIONS - contact.js
   Turns the contact form into a ready-to-send WhatsApp message.

   How it stays honest and safe:
   - The form is HIDDEN in the page's HTML. Only this script reveals it.
     If JavaScript is off, or this file fails to load, visitors see a clear
     explanation and a direct WhatsApp button instead (no broken form).
   - Submitting never navigates this page: it opens WhatsApp in ONE new tab.
   - Nothing is stored or sent anywhere except to WhatsApp.
   ========================================================= */
(function () {
  "use strict";
  try {
    var form = document.getElementById("wa-form");
    if (!form) return;

    var NUMBER = "923010874990";          // WhatsApp number (international format, no + or spaces)
    var MIN_LENGTH = 10;
    var busy = false;

    var panel = document.getElementById("wa-nojs");
    var status = document.getElementById("wa-status");
    var link = document.getElementById("wa-fallback");
    var button = document.getElementById("wa-submit");
    var field = form.elements["text"];

    // Script is running: show the form, hide the "needs JavaScript" notice
    form.hidden = false;
    if (panel) panel.hidden = true;

    field.addEventListener("input", function () { field.setCustomValidity(""); });

    function openWhatsApp(url) {
      // A temporary link click opens exactly one new tab and cannot navigate this page.
      // (window.open with "noopener" returns null even on success, which is unreliable to test.)
      var a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();                 // never let the browser submit/navigate the form itself
      if (busy) return;                   // ignore double-clicks and repeated Enter presses

      var name = form.elements["name"].value.trim();
      var service = form.elements["service"].value;
      var message = field.value.trim();

      if (message.length < MIN_LENGTH) {
        field.setCustomValidity("Please write at least " + MIN_LENGTH + " characters so we understand what you need.");
        field.reportValidity();
        return;
      }

      var lines = ["Hello MW Solutions,", ""];
      if (name) lines.push("Name: " + name);
      lines.push("Service: " + service, "", "Message:", message);
      var url = "https://wa.me/" + NUMBER + "?text=" + encodeURIComponent(lines.join("\n"));

      busy = true;
      if (button) button.disabled = true;
      openWhatsApp(url);

      if (link) link.href = url;          // backup link carries the same prepared message
      if (status) status.hidden = false;

      window.setTimeout(function () {     // allow another send after a short pause
        busy = false;
        if (button) button.disabled = false;
      }, 3000);
    });
  } catch (err) { /* never break the page; the no-JavaScript panel stays visible */ }
})();
