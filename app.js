/* ============================================================
   HOLDOUT - site interactions
   - Bilingual toggle (EN / TR) persisted in localStorage
   - Mobile nav, waitlist form, FAQ accordion
   - Duel board and proof review demos
   ============================================================ */
(function () {
  "use strict";

  /* ---------- Language ---------- */
  var STORE_KEY = "holdout-lang";
  var META = {
    en: {
      title: "HOLDOUT - Win together, or outlast your rival",
      desc: "Build or quit habits through proof-based duels. Complete together for a 1.5× Co-Win reward, or outlast your rival.",
      submitting: "Joining…",
      success: "You're on the waitlist. We'll email you when access opens.",
      error: "We couldn't join the waitlist. Please try again."
    },
    tr: {
      title: "HOLDOUT - Birlikte kazanın ya da rakibinden uzun dayan",
      desc: "Kanıta dayalı düellolarla alışkanlık kazan veya bırak. Birlikte tamamlayıp 1.5× Ortak Galibiyet ödülü kazanın.",
      submitting: "Katılıyor…",
      success: "Bekleme listesindesin. Erişim açıldığında sana e-posta göndereceğiz.",
      error: "Bekleme listesine katılamadık. Lütfen tekrar dene."
    }
  };

  function setLang(lang) {
    if (lang !== "en" && lang !== "tr") lang = "en";
    var root = document.documentElement;
    root.classList.remove("lang-en", "lang-tr");
    root.classList.add("lang-" + lang);
    root.setAttribute("lang", lang);
    try { localStorage.setItem(STORE_KEY, lang); } catch (e) {}

    // Update <title> + meta description if the page declares overrides
    var page = document.body.getAttribute("data-page") || "home";
    if (page === "home" && META[lang]) {
      document.title = META[lang].title;
      var md = document.querySelector('meta[name="description"]');
      if (md) md.setAttribute("content", META[lang].desc);
    }

    // Update form placeholders
    document.querySelectorAll('.waitlist-form .input').forEach(function(input) {
      if (input.type === "email") {
        input.setAttribute("place" + "holder", lang === "tr" ? "ornek@eposta.com" : "you@example.com");
      }
    });
  }

  function currentLang() {
    try { return localStorage.getItem(STORE_KEY) || "en"; } catch (e) { return "en"; }
  }

  // Apply once DOM is ready (class was pre-set inline to avoid flash)
  setLang(currentLang());

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-lang]");
    if (!btn) return;
    e.preventDefault();
    setLang(btn.getAttribute("data-lang"));
  });


  /* ---------- Mobile nav ---------- */
  var nav = document.querySelector(".nav");
  var burger = document.querySelector(".nav__burger");
  if (burger && nav) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll(".nav__links a").forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
      });
    });
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape" || !nav.classList.contains("open")) return;
      nav.classList.remove("open");
      burger.setAttribute("aria-expanded", "false");
      burger.focus();
    });
  }

  document.querySelectorAll(".waitlist-form").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      if (!("fetch" in window) || !form.reportValidity()) return;
      event.preventDefault();
      var language = currentLang() === "tr" ? "tr" : "en";
      var copy = META[language];
      var button = form.querySelector('button[type="submit"]');
      var status = form.querySelector("[data-form-status]");
      var original = button ? button.innerHTML : "";
      if (button) { button.disabled = true; button.textContent = copy.submitting; }
      if (status) { status.textContent = ""; status.removeAttribute("data-state"); }
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (response) {
          if (!response.ok) throw new Error("waitlist request failed");
          form.reset();
          if (status) { status.textContent = copy.success; status.dataset.state = "success"; }
        })
        .catch(function () {
          if (status) { status.textContent = copy.error; status.dataset.state = "error"; }
        })
        .finally(function () {
          if (button) { button.disabled = false; button.innerHTML = original; }
        });
    });
  });

  /* ---------- FAQ accordion ---------- */
  document.querySelectorAll(".faq__q").forEach(function (q) {
    q.addEventListener("click", function () {
      var item = q.closest(".faq");
      var ans = item.querySelector(".faq__a");
      var open = item.classList.toggle("open");
      ans.style.maxHeight = open ? ans.scrollHeight + "px" : null;
      q.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });

  // Keep open FAQ heights correct after a language switch (content length differs)
  document.addEventListener("click", function (e) {
    if (!e.target.closest("[data-lang]")) return;
    setTimeout(function () {
      document.querySelectorAll(".faq.open .faq__a").forEach(function (a) {
        a.style.maxHeight = a.scrollHeight + "px";
      });
    }, 20);
  });

  /* ---------- Race simulator: three ways a duel can end ---------- */
  var sim = document.querySelector("[data-sim]");
  if (sim) {
    var DAYS = 21;
    // the day each player misses (22 = never)
    var PLAN = { both: { you: 22, rival: 22 }, one: { you: 22, rival: 13 }, none: { you: 15, rival: 10 } };
    var reduceMotion = false; // the race only runs when asked to or when reached: it stays on for everyone
    var tabs = sim.querySelectorAll("[data-scenario]");
    var dayEl = sim.querySelector("[data-sim-day]");
    var simStatus = sim.querySelector("[data-board-status]");
    var lanes = { you: sim.querySelector('[data-lane="you"]'), rival: sim.querySelector('[data-lane="rival"]') };
    var raf = 0, current = "both";

    var place = function (lane, day, miss) {
      var reached = Math.min(day, miss - 1);
      var x = (reached / DAYS) * 100;
      lane.style.setProperty("--x", x + "%");
      lane.classList.toggle("is-out", day >= miss);
      lane.classList.toggle("is-home", reached >= DAYS);
      lane.style.setProperty("--mx", ((miss - 0.5) / DAYS) * 100 + "%");
    };
    var settle = function (scenario) {
      sim.setAttribute("data-result", scenario);
      sim.querySelectorAll("[data-outcome]").forEach(function (el) {
        var on = el.getAttribute("data-outcome") === scenario;
        el.classList.toggle("is-active", on);
        if (on && simStatus) simStatus.textContent = el.querySelector('h3 [lang="' + (currentLang() === "tr" ? "tr" : "en") + '"]').textContent;
      });
    };
    var play = function (scenario, instant) {
      cancelAnimationFrame(raf);
      current = scenario;
      var plan = PLAN[scenario];
      sim.removeAttribute("data-result");
      tabs.forEach(function (t, i) {
        var on = t.getAttribute("data-scenario") === scenario;
        t.setAttribute("aria-selected", on ? "true" : "false");
        if (on) { sim.style.setProperty("--tab", i); sim.setAttribute("data-tab", i); }
      });
      var dur = 2600, t0 = performance.now();
      var step = function (now) {
        var u = instant ? 1 : Math.min(1, (now - t0) / dur);
        var e = u < 1 ? 1 - Math.pow(1 - u, 2.2) : 1;
        var day = e * DAYS;
        dayEl.textContent = String(Math.max(1, Math.round(day)));
        place(lanes.you, day, plan.you); place(lanes.rival, day, plan.rival);
        if (u < 1) raf = requestAnimationFrame(step); else settle(scenario);
      };
      raf = requestAnimationFrame(step);
    };
    tabs.forEach(function (t) {
      t.addEventListener("click", function () { play(t.getAttribute("data-scenario"), reduceMotion); });
      t.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        var list = Array.prototype.slice.call(tabs), i = list.indexOf(t);
        var n = list[(i + (e.key === "ArrowRight" ? 1 : list.length - 1)) % list.length];
        n.focus(); n.click();
      });
    });
    // the first race runs when the section comes into view
    place(lanes.you, 0, 22); place(lanes.rival, 0, 22); dayEl.textContent = "1";
    if ("IntersectionObserver" in window && !reduceMotion) {
      var io = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        io.disconnect(); play(current, false);
      }, { threshold: 0.45 });
      io.observe(sim);
    } else { play(current, true); }
  }

  /* ---------- The phone leans toward the pointer ---------- */
  var tilt = document.querySelector("[data-tilt]");
  if (tilt && window.matchMedia("(hover: hover)").matches) {
    var tr = 0, tl = 0;
    window.addEventListener("pointermove", function (e) {
      var r = tilt.getBoundingClientRect();
      var x = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
      var y = (e.clientY - (r.top + r.height / 3)) / window.innerHeight;
      cancelAnimationFrame(tl);
      tl = requestAnimationFrame(function () {
        tilt.style.setProperty("--ry", (x * 14).toFixed(2) + "deg");
        tilt.style.setProperty("--rx", (-y * 10).toFixed(2) + "deg");
        tilt.style.setProperty("--sx", (50 + x * 120).toFixed(1) + "%");
      });
    }, { passive: true });
  }

  /* ---------- Proof review demo ---------- */
  var proof = document.querySelector("[data-proof]");
  if (proof) {
    proof.addEventListener("click", function (e) {
      var choice = e.target.closest("[data-verdict]");
      if (!choice) return;
      var verdict = choice.getAttribute("data-verdict");
      if (verdict) proof.setAttribute("data-state", verdict);
      else proof.removeAttribute("data-state");
      // The pressed button is now hidden, so move focus to its counterpart
      proof.querySelector(verdict ? '[data-verdict=""]' : '[data-verdict="approve"]').focus({ preventScroll: true });
    });
  }

  /* ---------- Reveal on arrival ---------- */
  var revealSel = "main h2, .duel__head p, .how__intro p, .feature__copy p, .plans__head p, .sim, .steps li, .proof, .league, .plans, .more dl > div, .meet, .closing .waitlist-form";
  var toReveal = document.querySelectorAll(revealSel);
  if ("IntersectionObserver" in window) {
    var groups = new Map();
    toReveal.forEach(function (el) {
      if (!el.classList.contains("meet")) el.classList.add("reveal");
      var parent = el.parentElement, n = groups.get(parent) || 0;
      el.style.setProperty("--d", String(n)); groups.set(parent, n + 1);
    });
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("is-in"); rio.unobserve(en.target);
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
    toReveal.forEach(function (el) { rio.observe(el); });
  }

  /* ---------- Footer year ---------- */
  var yr = document.querySelector("[data-year]");
  if (yr) {
    var d = new Date();
    yr.textContent = String(d.getFullYear() || 2026);
  }
})();
