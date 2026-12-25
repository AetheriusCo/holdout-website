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

  /* ---------- Duel board: who reaches day 21? ---------- */
  var board = document.querySelector("[data-board]");
  if (board) {
    var DAYS = 21;
    var outcomes = document.querySelector("[data-outcomes]");
    var boardStatus = document.querySelector("[data-board-status]");

    board.querySelectorAll("[data-days]").forEach(function (row) {
      for (var d = 1; d <= DAYS; d++) {
        var cell = document.createElement("span");
        cell.textContent = d;
        cell.style.setProperty("--i", d);
        row.appendChild(cell);
      }
    });

    var renderBoard = function (announce) {
      var finished = 0;
      board.querySelectorAll("[data-player]").forEach(function (control) {
        var done = control.getAttribute("aria-checked") === "true";
        var row = board.querySelector('[data-days="' + control.getAttribute("data-player") + '"]');
        var miss = done ? DAYS + 1 : Number(row.getAttribute("data-miss"));
        if (done) finished++;
        Array.prototype.forEach.call(row.children, function (cell, index) {
          cell.className = index + 1 < miss ? "is-done" : index + 1 === miss ? "is-miss" : "";
        });
      });
      var result = ["none", "one", "both"][finished];
      outcomes.querySelectorAll("[data-outcome]").forEach(function (el) {
        var active = el.getAttribute("data-outcome") === result;
        el.classList.toggle("is-active", active);
        if (active && announce) {
          boardStatus.textContent = el.querySelector('h3 [lang="' + (currentLang() === "tr" ? "tr" : "en") + '"]').textContent;
        }
      });
    };

    board.addEventListener("click", function (e) {
      var control = e.target.closest("[data-player]");
      if (!control) return;
      control.setAttribute("aria-checked", control.getAttribute("aria-checked") === "true" ? "false" : "true");
      renderBoard(true);
    });
    renderBoard(false);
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

  /* ---------- Footer year ---------- */
  var yr = document.querySelector("[data-year]");
  if (yr) {
    var d = new Date();
    yr.textContent = String(d.getFullYear() || 2026);
  }
})();
