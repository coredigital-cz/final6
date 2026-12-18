/* Răzvan Instal — consent.js
   Banner de cookies + Google Consent Mode v2.
   Mod "basic": tag-ul Google NU se încarcă până când vizitatorul acceptă.
   Fără acceptare nu pleacă nicio cerere către Google și nu se setează niciun cookie. */
(function () {
  "use strict";

  // ===== SETĂRI — completează după ce ai contul Google Ads / GA4 =====
  var CONFIG = {
    adsId: "AW-18612012118",   // ID-ul tag-ului Google Ads, ex. "AW-123456789"
    ga4Id: "",   // opțional, Google Analytics 4, ex. "G-ABCDE12345"
    // Etichetele conversiilor din Google Ads: doar partea de după "/" din
    // "AW-123456789/AbC-D_efG1hIjK2lMn". Lasă "" dacă nu ai creat încă acțiunea.
    conversions: {
      click_telefon: "Wk_DCP-H2sYdENaI86pF",       // Ads: "Contact" (click pe numărul de telefon)
      click_whatsapp: "XpH7CP_Cts8dENaI86pF",      // Ads: "Click WhatsApp (site)"
      trimitere_formular: "aNhDCIiT18YdENaI86pF"   // Ads: "Submit lead form"
    },
    storageKey: "ri_consent_v1",
    maxAgeDays: 180          // după 6 luni vizitatorul este întrebat din nou
  };

  var rootPath = document.documentElement.getAttribute("data-root") || "";
  var state = null;          // { analytics, marketing, t } sau null = nu a ales încă
  var tagLoaded = false, adsConfigured = false, ga4Configured = false;
  var lastOpener = null;

  // ---------- gtag + valori implicite: totul refuzat ----------
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  if (typeof window.gtag !== "function") window.gtag = gtag;
  window.gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied"
  });

  // ---------- Citire / scriere alegere ----------
  function read() {
    try {
      var raw = window.localStorage.getItem(CONFIG.storageKey);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || s.v !== 1 || typeof s.t !== "number") return null;
      if (Date.now() - s.t > CONFIG.maxAgeDays * 864e5) return null;
      return { analytics: !!s.analytics, marketing: !!s.marketing, t: s.t };
    } catch (e) { return null; }
  }
  function write(s) {
    try {
      window.localStorage.setItem(CONFIG.storageKey,
        JSON.stringify({ v: 1, t: s.t, analytics: s.analytics, marketing: s.marketing }));
    } catch (e) { /* mod privat: alegerea rămâne doar pe pagina curentă */ }
  }

  // ---------- Google ----------
  function g(v) { return v ? "granted" : "denied"; }

  function clearGoogleCookies() {
    var host = location.hostname;
    var parts = host.split(".");
    var domains = [host, "." + host];
    if (parts.length > 2) domains.push("." + parts.slice(-2).join("."));
    document.cookie.split(";").forEach(function (c) {
      var n = c.split("=")[0].trim();
      if (!/^(_ga|_gid|_gat|_gcl_|_gac_|FPLC)/.test(n)) return;
      var past = "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
      document.cookie = n + past;
      domains.forEach(function (d) { document.cookie = n + past + "; domain=" + d; });
    });
  }

  function loadTag() {
    if (tagLoaded) return;
    var id = CONFIG.adsId || CONFIG.ga4Id;
    if (!id) return;                        // nimic configurat încă
    tagLoaded = true;
    window.gtag("js", new Date());
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
    document.head.appendChild(s);
  }

  function applyConsent(prev) {
    window.gtag("consent", "update", {
      ad_storage: g(state.marketing),
      ad_user_data: g(state.marketing),
      ad_personalization: g(state.marketing),
      analytics_storage: g(state.analytics)
    });
    if (!state.analytics && !state.marketing) {
      if (prev && (prev.analytics || prev.marketing)) clearGoogleCookies();
      return;
    }
    loadTag();
    if (state.marketing && CONFIG.adsId && !adsConfigured) { window.gtag("config", CONFIG.adsId); adsConfigured = true; }
    if (state.analytics && CONFIG.ga4Id && !ga4Configured) { window.gtag("config", CONFIG.ga4Id); ga4Configured = true; }
    if ((prev && ((prev.analytics && !state.analytics) || (prev.marketing && !state.marketing)))) clearGoogleCookies();
  }

  // Evenimente (apel, WhatsApp, formular): se trimit doar după acceptare.
  function sendEvent(name, params) {
    if (!state || !tagLoaded || (!state.analytics && !state.marketing)) return;
    window.gtag("event", name, params || {});
    var label = CONFIG.conversions[name];
    if (label && state.marketing && CONFIG.adsId) {
      window.gtag("event", "conversion", { send_to: CONFIG.adsId + "/" + label });
    }
  }

  // ---------- Interfață ----------
  var el = null;
  function link(page, text) { return '<a href="' + rootPath + page + '">' + text + "</a>"; }

  function build() {
    el = document.createElement("div");
    el.className = "ri-cc";
    el.id = "ri-cc";
    el.hidden = true;
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "false");
    el.setAttribute("aria-labelledby", "ri-cc-title");
    el.setAttribute("aria-describedby", "ri-cc-desc");
    el.innerHTML =
      '<div class="ri-cc-card">' +
        '<p class="ri-cc-title" id="ri-cc-title">Cookie-uri pe acest site</p>' +
        '<p class="ri-cc-text" id="ri-cc-desc">Site-ul funcționează și fără cookie-uri opționale. ' +
          'Dacă sunteți de acord, folosesc cookie-uri Google ca să văd ce reclame duc la apeluri și mesaje. ' +
          'Alegerea o puteți schimba oricând. ' +
          link("cookies.html", "Politica de cookies") + " · " + link("confidentialitate.html", "Confidențialitate") + "</p>" +
        '<div class="ri-cc-prefs" id="ri-cc-prefs" hidden>' +
          '<div class="ri-cc-row">' +
            '<label class="ri-cc-sw"><input type="checkbox" checked disabled><span><strong>Necesare</strong>' +
            "Rețin alegerea dvs. privind cookie-urile (stocare locală, 6 luni). Nu se pot dezactiva.</span></label>" +
          "</div>" +
          '<div class="ri-cc-row">' +
            '<label class="ri-cc-sw"><input type="checkbox" id="ri-cc-an"><span><strong>Analitice</strong>' +
            "Statistici despre cum este folosit site-ul (Google Analytics), dacă sunt activate.</span></label>" +
          "</div>" +
          '<div class="ri-cc-row">' +
            '<label class="ri-cc-sw"><input type="checkbox" id="ri-cc-mk"><span><strong>Marketing</strong>' +
            "Măsurarea reclamelor Google Ads: Google primește date despre vizita dvs. pe site.</span></label>" +
          "</div>" +
        "</div>" +
        '<div class="ri-cc-actions">' +
          '<button type="button" class="btn btn-ink" data-ri="accept">Accept toate</button>' +
          '<button type="button" class="btn btn-ink" data-ri="reject">Refuz toate</button>' +
          '<button type="button" class="btn btn-line" data-ri="custom" aria-expanded="false" aria-controls="ri-cc-prefs">Personalizează</button>' +
          '<button type="button" class="btn btn-line" data-ri="save" hidden>Salvează alegerile</button>' +
        "</div>" +
      "</div>";
    document.body.insertBefore(el, document.body.firstChild);

    el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-ri]");
      if (!b) return;
      var a = b.getAttribute("data-ri");
      if (a === "accept") choose(true, true);
      else if (a === "reject") choose(false, false);
      else if (a === "save") choose(el.querySelector("#ri-cc-an").checked, el.querySelector("#ri-cc-mk").checked);
      else if (a === "custom") togglePrefs(true);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && state && el && !el.hidden) closeBanner();
    });
  }

  function togglePrefs(open) {
    var prefs = el.querySelector("#ri-cc-prefs");
    var custom = el.querySelector('[data-ri="custom"]');
    var save = el.querySelector('[data-ri="save"]');
    prefs.hidden = !open;
    save.hidden = !open;
    custom.hidden = open;
    custom.setAttribute("aria-expanded", String(open));
    if (open) { var first = el.querySelector("#ri-cc-an"); if (first) first.focus(); }
  }

  function openBanner(fromUser) {
    if (!el) build();
    el.querySelector("#ri-cc-an").checked = !!(state && state.analytics);
    el.querySelector("#ri-cc-mk").checked = !!(state && state.marketing);
    el.hidden = false;
    togglePrefs(!!fromUser);
    if (fromUser) lastOpener = document.activeElement;   // focusul merge în setări (togglePrefs)
  }

  function closeBanner() {
    if (el) el.hidden = true;
    if (lastOpener && typeof lastOpener.focus === "function") { try { lastOpener.focus(); } catch (e) {} }
    lastOpener = null;
  }

  function choose(analytics, marketing) {
    var prev = state;
    state = { analytics: !!analytics, marketing: !!marketing, t: Date.now() };
    write(state);
    applyConsent(prev);
    closeBanner();
  }

  // Orice element cu [data-consent-open] redeschide setările (ex. butonul din subsol).
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-consent-open]");
    if (!b) return;
    e.preventDefault();
    openBanner(true);
  });

  window.riConsent = {
    open: function () { openBanner(true); },
    event: sendEvent,
    state: function () { return state ? { analytics: state.analytics, marketing: state.marketing } : null; }
  };

  // ---------- Pornire ----------
  function init() {
    state = read();
    if (state) applyConsent(null);
    else openBanner(false);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
