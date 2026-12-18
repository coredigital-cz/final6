/* Răzvan Instal — main.js */
(function () {
  "use strict";

  // ===== SETĂRI =====
  // Pune aici cheia Web3Forms (de pe web3forms.com). Cât timp e "PUNE_AICI_CHEIA",
  // formularul trimite mesajul pe WhatsApp în loc de email.
  var CONFIG = {
    web3formsKey: "3ecc32d1-c96b-4052-a272-ae5af51b6531",
    whatsapp: "40725376962",
    phoneDisplay: "0725 376 962"
  };

  var root = document.documentElement.getAttribute("data-root") || "";

  // ---------- Tracking (Google Ads / GA4) ----------
  // Evenimentele trec prin consent.js și pleacă spre Google doar dacă vizitatorul a acceptat cookie-urile.
  function track(name, params) {
    try {
      if (window.riConsent && typeof window.riConsent.event === "function") window.riConsent.event(name, params || {});
    } catch (e) {}
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:"], a[href*="wa.me/"]');
    if (!a) return;
    var isTel = a.getAttribute("href").indexOf("tel:") === 0;
    track(isTel ? "click_telefon" : "click_whatsapp", { locatie: a.getAttribute("data-track") || "" });
  });

  // ---------- Meniu ----------
  var body = document.body;
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("nav");
  function setMenu(open) {
    if (!toggle) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Închide meniul" : "Deschide meniul");
    body.classList.toggle("nav-open", open);
  }
  if (toggle) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
  }
  if (nav) {
    nav.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (a && body.classList.contains("nav-open")) setMenu(false);
    });
  }
  function closeSubs(except) {
    document.querySelectorAll(".has-sub.open").forEach(function (li) {
      if (li === except) return;
      li.classList.remove("open");
      var b = li.querySelector(".sub-toggle");
      if (b) b.setAttribute("aria-expanded", "false");
    });
  }
  document.querySelectorAll(".sub-toggle").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var li = btn.closest(".has-sub");
      var open = btn.getAttribute("aria-expanded") === "true";
      closeSubs(li);
      btn.setAttribute("aria-expanded", String(!open));
      li.classList.toggle("open", !open);
    });
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".has-sub")) closeSubs();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeSubs(); setMenu(false); }
  });
  var mq = window.matchMedia("(min-width: 981px)");
  (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(function () { setMenu(false); });

  // ---------- Formulare ----------
  var keyMissing = !CONFIG.web3formsKey || CONFIG.web3formsKey.indexOf("PUNE_") === 0;
  var thanksUrl = new URL(root + "multumim.html", window.location.href).href;

  document.querySelectorAll("form[data-lead-form]").forEach(function (form) {
    form.elements.access_key.value = keyMissing ? "" : CONFIG.web3formsKey;
    form.elements.redirect.value = thanksUrl;
    var note = form.querySelector(".form-note");
    var btn = form.querySelector('button[type="submit"]');
    var btnText = btn ? btn.innerHTML : "";

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      if (form.elements.botcheck && form.elements.botcheck.checked) return;
      var data = new FormData(form);

      if (keyMissing) {
        var msg = "Bună ziua, Răzvan! Vă contactez de pe site.\n" +
          "Nume: " + (data.get("nume") || "") + "\n" +
          "Telefon: " + (data.get("telefon") || "") + "\n" +
          "Localitate: " + (data.get("localitate") || "-") + "\n" +
          "Lucrare: " + (data.get("serviciu") || "-") +
          (data.get("mesaj") ? "\n" + data.get("mesaj") : "");
        track("trimitere_formular", { metoda: "whatsapp" });
        window.location.href = "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(msg);
        return;
      }

      data.delete("redirect");
      if (btn) { btn.disabled = true; btn.textContent = "Se trimite…"; }
      if (note) { note.textContent = ""; note.classList.remove("is-error"); }

      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { Accept: "application/json" },
        body: data
      })
        .then(function (r) { return r.json(); })
        .then(function (json) {
          if (!json || !json.success) throw new Error((json && json.message) || "error");
          track("trimitere_formular", { metoda: "email" });
          setTimeout(function () { window.location.href = thanksUrl; }, 300);  // lasă evenimentul să plece spre Google
        })
        .catch(function () {
          if (note) {
            note.textContent = "Mesajul nu s-a trimis. Sunați direct la " + CONFIG.phoneDisplay + " sau scrieți pe WhatsApp.";
            note.classList.add("is-error");
          }
          if (btn) { btn.disabled = false; btn.innerHTML = btnText; }
        });
    });
  });

  // ---------- Video: pornește singur (fără sunet) când e pe ecran ----------
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var autoVids = document.querySelectorAll("video[data-autoplay]");
  if (!reduce && "IntersectionObserver" in window && autoVids.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) {
          if (v.preload === "none") v.preload = "auto";
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
        } else if (!v.paused) {
          v.pause();
        }
      });
    }, { threshold: 0.4 });
    autoVids.forEach(function (v) { io.observe(v); });
  }

  // ---------- Galerie: filtre ----------
  var filterBtns = document.querySelectorAll(".filter-btn");
  filterBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      var cat = b.getAttribute("data-filter");
      filterBtns.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      document.querySelectorAll(".g-item").forEach(function (it) {
        it.hidden = !(cat === "toate" || it.getAttribute("data-cat") === cat);
      });
    });
  });

  // ---------- Lightbox ----------
  var box = document.querySelector(".lightbox");
  if (box && typeof box.showModal === "function") {
    var bImg = box.querySelector("img");
    var bCap = box.querySelector("p");
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[data-lightbox]");
      if (!a) return;
      e.preventDefault();
      bImg.src = a.getAttribute("href");
      bImg.alt = a.getAttribute("data-caption") || "";
      bCap.textContent = a.getAttribute("data-caption") || "";
      box.showModal();
    });
    box.querySelector(".lightbox-close").addEventListener("click", function () { box.close(); });
    box.addEventListener("click", function (e) { if (e.target === box) box.close(); });
  }

  // ---------- Recenzii ----------
  // Datele stau în assets/data/recenzii.json. Secțiunea rămâne ascunsă cât timp lista e goală.
  // Format: { "sursa": { "nume": "Google", "url": "...", "nota": 4.9, "numar": 37 },
  //           "recenzii": [ { "nume": "...", "text": "...", "stele": 5, "data": "2026-11" } ] }
  var revSection = document.querySelector("[data-reviews]");
  if (revSection && window.fetch) {
    var LUNI = ["ianuarie", "februarie", "martie", "aprilie", "mai", "iunie", "iulie", "august", "septembrie", "octombrie", "noiembrie", "decembrie"];
    var STAR = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z"/></svg>';
    var plural = function (n) { return n === 1 ? "1 recenzie" : n + (n % 100 >= 20 || n % 100 === 0 ? " de recenzii" : " recenzii"); };
    var stars = function (n) {
      var w = document.createElement("span");
      w.className = "stars";
      w.setAttribute("role", "img");
      w.setAttribute("aria-label", n + " din 5 stele");
      for (var i = 1; i <= 5; i++) w.insertAdjacentHTML("beforeend", STAR.replace("<svg", '<svg class="' + (i <= n ? "on" : "off") + '"'));
      return w;
    };
    fetch(new URL(revSection.getAttribute("data-reviews"), new URL(root || "./", window.location.href)).href, { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var list = d && Array.isArray(d.recenzii) ? d.recenzii.filter(function (r) { return r && r.nume && r.text; }) : [];
        if (!list.length) return;
        var src = d.sursa || {};
        var ul = revSection.querySelector("[data-reviews-list]");
        list.forEach(function (r) {
          var n = Math.max(1, Math.min(5, Math.round(Number(r.stele) || 5)));
          var li = document.createElement("li");
          li.className = "review";
          li.appendChild(stars(n));
          var q = document.createElement("blockquote");
          q.textContent = r.text;
          li.appendChild(q);
          var who = document.createElement("p");
          who.className = "review-by";
          var name = document.createElement("strong");
          name.textContent = r.nume;
          who.appendChild(name);
          var meta = [];
          if (src.nume) meta.push("Recenzie " + src.nume);
          var m = /^(\d{4})-(\d{2})/.exec(r.data || "");
          if (m && LUNI[+m[2] - 1]) meta.push(LUNI[+m[2] - 1] + " " + m[1]);
          if (meta.length) { var sm = document.createElement("span"); sm.textContent = meta.join(", "); who.appendChild(sm); }
          li.appendChild(who);
          ul.appendChild(li);
        });
        var sum = revSection.querySelector("[data-reviews-summary]");
        if (sum && src.nota && src.numar) {
          sum.textContent = String(src.nota).replace(".", ",") + " din 5 pe " + (src.nume || "Google") + ", din " + plural(Number(src.numar)) + ".";
          sum.hidden = false;
        }
        var link = revSection.querySelector("[data-reviews-source]");
        if (link && /^https:\/\//.test(src.url || "")) {
          link.href = src.url;
          link.textContent = "Toate recenziile pe " + (src.nume || "Google");
          link.hidden = false;
        }
        revSection.hidden = false;
      })
      .catch(function () {});
  }

  // ---------- An curent în footer ----------
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
