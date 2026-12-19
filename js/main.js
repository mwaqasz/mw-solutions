/* =========================================================
   MW SOLUTIONS - main.js (optional enhancements only)
   The header, footer, navigation and mobile menu do NOT depend on this file.
   If it fails to load, the site still works - it just loses the polish below.
   ========================================================= */
(function () {
  "use strict";
  try {
    // 1. Header gets a gold edge + shadow once the page is scrolled
    var header = document.querySelector(".site-header");
    if (header) {
      var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    // 2. Fade-up on scroll (content stays visible if this cannot run)
    var items = document.querySelectorAll(".reveal");
    if (items.length && "IntersectionObserver" in window &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.documentElement.classList.add("js-reveal");
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
      items.forEach(function (el) { io.observe(el); });
    }
    // 3. Concept demo buttons: become real links once an address is added in js/demos.js
    var demos = window.MW_DEMOS || {};
    document.querySelectorAll("[data-demo]").forEach(function (card) {
      var url = demos[card.getAttribute("data-demo")];
      var slot = card.querySelector(".demo__action");
      if (url && /^https:\/\//.test(url) && slot) {
        slot.innerHTML = '<a class="btn btn--gold btn--sm" target="_blank" rel="noopener"></a>';
        var a = slot.firstChild; a.href = url; a.textContent = "View live demo";
      }
    });
  } catch (err) { /* never break the page */ }
})();
