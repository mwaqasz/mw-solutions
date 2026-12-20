/* =========================================================
   MW SOLUTIONS - consent.js
   Cookie choices + consent-first Google Analytics 4 (Google tag, gtag.js).

   What this file guarantees:
   - Nothing from Google is requested until a visitor presses "Accept All" or saves "Analytics" in the preferences.
   - Consent defaults (analytics, ad storage, ad user data, ad personalisation) are all DENIED. Only analytics_storage is
     ever granted. Advertising consent is never granted and Google signals / ad personalisation are switched off.
   - The visitor's choice is kept in this browser's localStorage (key "mw_consent_v1") for 12 months. No cookie is set for it.
   - Withdrawing consent stops sending, and deletes Google Analytics cookies this site can reach.
   - Events carry no names, emails, phone numbers, form values, message text or WhatsApp links, and no query strings.
   - Basic Google Consent Mode v2: the Google tag script is loaded only after consent.
   ========================================================= */
(function () {
  "use strict";
  var w = window, d = document;
  if (w.__mwConsentInit) return;          // never run twice (prevents duplicate tags and events)
  w.__mwConsentInit = true;

  var GA_ID = "G-BPNT21CL9M";
  var KEY = "mw_consent_v1";
  var MAX_AGE = 365 * 24 * 60 * 60 * 1000;

  /* ---------- Google consent defaults: everything denied ---------- */
  w.dataLayer = w.dataLayer || [];
  function gtag() { w.dataLayer.push(arguments); }
  gtag("consent", "default", {
    ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied"
  });
  gtag("set", "ads_data_redaction", true);
  gtag("set", "url_passthrough", false);

  /* ---------- stored choice ---------- */
  function readChoice() {
    try {
      var o = JSON.parse(w.localStorage.getItem(KEY));
      if (o && typeof o.a === "boolean" && typeof o.t === "number" && Date.now() - o.t < MAX_AGE) return o;
    } catch (e) {}
    return null;
  }
  function saveChoice(a) { try { w.localStorage.setItem(KEY, JSON.stringify({ a: a, t: Date.now() })); } catch (e) {} }

  /* ---------- analytics on / off ---------- */
  var analytics = false, loaded = false;

  function cleanLocation() { return w.location.origin + w.location.pathname; }   // no query string, no hash
  function cleanReferrer() {
    try { var u = new URL(d.referrer); return u.origin + u.pathname; } catch (e) { return ""; }
  }

  function enableAnalytics() {
    analytics = true;
    w["ga-disable-" + GA_ID] = false;
    gtag("consent", "update", { analytics_storage: "granted" });     // advertising consent stays denied
    if (loaded) return;
    loaded = true;
    gtag("js", new Date());
    var cfg = {
      page_location: cleanLocation(),
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      transport_type: "beacon"
    };
    var ref = cleanReferrer(); if (ref) cfg.page_referrer = ref;
    gtag("config", GA_ID, cfg);                                         // sends the single automatic page_view
    if (!d.querySelector('script[src*="googletagmanager.com/gtag/js"]')) {
      var s = d.createElement("script");
      s.async = true;
      s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_ID);
      d.head.appendChild(s);
    }
  }

  function deleteAnalyticsCookies() {
    var host = w.location.hostname, parts = host.split("."), domains = [undefined, host];
    for (var i = 0; i < parts.length - 1; i++) domains.push("." + parts.slice(i).join("."));
    d.cookie.split(";").forEach(function (c) {
      var n = c.split("=")[0].trim();
      if (!/^(_ga|_gid|_gat|_gcl|_gac)/.test(n)) return;
      domains.forEach(function (dom) {
        d.cookie = n + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + (dom ? "; domain=" + dom : "");
      });
    });
  }

  function disableAnalytics() {
    analytics = false;
    w["ga-disable-" + GA_ID] = true;
    if (loaded) gtag("consent", "update", { analytics_storage: "denied" });
    deleteAnalyticsCookies();
  }

  function apply(a) { if (a) enableAnalytics(); else disableAnalytics(); }

  /* ---------- events (sent only while analytics is on; sanitised, non-personal) ---------- */
  function track(name, params) {
    if (!analytics || !loaded) return;
    gtag("event", name, params || {});
  }
  function where(el) {
    if (el.closest(".wa-float")) return "floating_button";
    if (el.closest("header")) return "header";
    if (el.closest("footer")) return "footer";
    return "page_content";
  }
  var SOCIAL = { "facebook.com": "facebook", "www.facebook.com": "facebook", "x.com": "x", "www.x.com": "x",
                 "linkedin.com": "linkedin", "www.linkedin.com": "linkedin" };

  d.addEventListener("click", function (e) {
    if (!e.isTrusted) return;                       // ignore script-made clicks (the contact form opens WhatsApp that way)
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var u; try { u = new URL(a.href, w.location.href); } catch (err) { return; }
    var loc = where(a);
    if (u.protocol === "mailto:") return track("email_click", { link_location: loc });
    if (u.hostname === "wa.me" || u.hostname === "api.whatsapp.com") return track("whatsapp_click", { link_location: loc });
    if (SOCIAL[u.hostname]) return track("social_link_click", { social_network: SOCIAL[u.hostname], link_location: loc });
    if (u.origin !== w.location.origin) return;
    var p = u.pathname.replace(/\/$/, "");
    if (p === "/website-portfolio") return track("portfolio_click", { link_location: loc });
    if (p === "/ai-plagiarism-services") return track("service_click", { service: "ai_plagiarism", link_location: loc });
    if (p === "/services") {
      var svc = u.hash === "#website-development" ? "website_development" : u.hash === "#ai-plagiarism" ? "ai_plagiarism" : "services_overview";
      return track("service_click", { service: svc, link_location: loc });
    }
  });

  var lastSubmit = 0;
  d.addEventListener("submit", function (e) {
    var f = e.target;
    if (!f || f.id !== "wa-form") return;
    var msg = f.elements && f.elements["text"];
    if (msg && msg.validity && msg.validity.customError) return;   // contact.js rejected it (message too short): nothing opened
    if (Date.now() - lastSubmit < 3000) return;                     // same guard as contact.js: no double counting
    lastSubmit = Date.now();
    // Opens a prepared WhatsApp message. It is NOT a confirmed enquiry, and no field values are sent.
    track("contact_form_submit", { form_id: "whatsapp_contact_form", method: "whatsapp_prefill" });
  });

  /* ---------- banner / preferences UI ---------- */
  var box = null, prevFocus = null, reopened = false;

  function el(tag, cls, html) { var n = d.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; }

  function build() {
    box = el("div", "cc");
    box.id = "mw-consent";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-labelledby", "cc-title");
    box.setAttribute("aria-describedby", "cc-desc");
    box.tabIndex = -1;
    box.hidden = true;
    // Fixed position is set here as well as in consent.css so the dialog can never push the page down (no layout shift).
    box.style.position = "fixed"; box.style.left = "0"; box.style.bottom = "0"; box.style.zIndex = "120";
    box.innerHTML =
      '<div class="cc__view" data-view="main">' +
        '<p class="cc__title" id="cc-title">Cookies and analytics</p>' +
        '<p class="cc__text" id="cc-desc">We would like to use Google Analytics to see how the website is used. It is optional and stays off unless you accept. ' +
        'Without it, the site works exactly the same. See our <a href="/privacy-policy#cookies">Privacy Policy</a>.</p>' +
        '<div class="cc__row"><button type="button" class="cc__btn" data-cc="reject">Reject All</button>' +
        '<button type="button" class="cc__btn" data-cc="accept">Accept All</button></div>' +
        '<button type="button" class="cc__link" data-cc="manage">Manage Preferences</button>' +
      '</div>' +
      '<div class="cc__view" data-view="prefs" hidden>' +
        '<p class="cc__title" id="cc-title2">Cookie preferences</p>' +
        '<div class="cc__opt"><div><strong>Essential storage</strong><span class="cc__tag">Always on</span></div>' +
        '<p>Remembers your cookie choice on this device so we do not ask again on every page. It does not track you.</p></div>' +
        '<div class="cc__opt"><label for="cc-an"><input type="checkbox" id="cc-an"> <strong>Analytics (Google Analytics 4)</strong></label>' +
        '<p>Optional. Sets Google Analytics cookies and sends usage data (pages viewed, clicks on WhatsApp, email and social links) to Google. ' +
        'Advertising and personalisation stay off. Off by default.</p></div>' +
        '<div class="cc__row cc__row--3"><button type="button" class="cc__btn" data-cc="save">Save Preferences</button>' +
        '<button type="button" class="cc__btn" data-cc="reject">Reject All</button>' +
        '<button type="button" class="cc__btn" data-cc="accept">Accept All</button></div>' +
        '<button type="button" class="cc__link" data-cc="back">Back</button> ' +
        '<a class="cc__link" href="/privacy-policy#cookies">Privacy Policy</a>' +
      '</div>';
    var skip = d.querySelector(".skip-link");
    if (skip && skip.parentNode === d.body) d.body.insertBefore(box, skip.nextSibling); else d.body.insertBefore(box, d.body.firstChild);
    box.addEventListener("click", onBoxClick);
    box.addEventListener("keydown", function (e) { if (e.key === "Escape" && reopened) closeBox(); });
  }

  function setView(name) {
    [].forEach.call(box.querySelectorAll(".cc__view"), function (v) { v.hidden = v.getAttribute("data-view") !== name; });
    box.setAttribute("aria-labelledby", name === "prefs" ? "cc-title2" : "cc-title");
    if (name === "prefs") d.getElementById("cc-an").checked = analytics;
    sizeFloat();
  }
  function sizeFloat() { if (box && !box.hidden) d.documentElement.style.setProperty("--cc-h", box.offsetHeight + "px"); }

  function openBox(view) {
    if (!box) build();
    if (!d.getElementById("mw-consent-css")) {
      var l = d.createElement("link"); l.rel = "stylesheet"; l.href = "css/consent.css"; l.id = "mw-consent-css";
      l.onload = function () { box.style.visibility = ""; sizeFloat(); if (reopened) box.focus(); };
      box.style.visibility = "hidden";                                   // no unstyled flash while the stylesheet loads
      w.setTimeout(function () { box.style.visibility = ""; }, 1500);
      d.head.appendChild(l);
    }
    setView(view);
    box.hidden = false;
    d.documentElement.classList.add("cc-open");
    sizeFloat();
  }
  function closeBox() {
    if (!box) return;
    box.hidden = true;
    d.documentElement.classList.remove("cc-open");
    d.documentElement.style.removeProperty("--cc-h");
    if (reopened && prevFocus && prevFocus.focus) prevFocus.focus();
    reopened = false;
  }
  function choose(a) { saveChoice(a); apply(a); closeBox(); }

  function onBoxClick(e) {
    var b = e.target.closest("[data-cc]");
    if (!b) return;
    var act = b.getAttribute("data-cc");
    if (act === "accept") choose(true);
    else if (act === "reject") choose(false);
    else if (act === "save") choose(d.getElementById("cc-an").checked);
    else if (act === "manage") { setView("prefs"); d.getElementById("cc-an").focus(); }
    else if (act === "back") { if (reopened) closeBox(); else { setView("main"); } }
  }

  d.addEventListener("click", function (e) {                 // permanent "Cookie Settings" link in the footer
    var s = e.target.closest && e.target.closest("[data-cookie-settings]");
    if (!s) return;
    e.preventDefault();
    prevFocus = s; reopened = true;
    openBox("prefs");
    box.focus();                                              // (repeated once the stylesheet has loaded)
  });

  w.addEventListener("storage", function (e) {                // keep other open tabs in step with a change
    if (e.key !== KEY) return;
    var c = readChoice(); apply(!!(c && c.a));
    if (c && box && !box.hidden && !reopened) closeBox();
  });
  w.addEventListener("resize", sizeFloat);

  /* ---------- start ---------- */
  var saved = readChoice();
  if (saved) apply(saved.a); else openBox("main");
})();
