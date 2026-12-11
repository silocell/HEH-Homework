/* site.js - loaded by every Launchpad site (civilinitiatives.org and all its
   subdomains), as early as possible in <head>.

   1. LIGHT MODE. Weaker phones and laptops get the same pages without the
      frosted glass, blur, shadows and animations, which are what make
      scrolling stutter. Decided from the device itself (memory, cores,
      data saver, slow connection, "reduce motion") and then from how
      smoothly it actually draws, including while scrolling. Three levels:
      full, smooth, lite. Anyone can pick one in "Make it yours".

   2. MAINTENANCE. When the switch in Maintenance closes the site, every
      subdomain shows the "Under maintenance" screen too, not just the main
      page. Only the owner account gets past it. The main page keeps its
      own gate, so this stays out of its way there.

   3. SUITE BLOCKED. Some networks (school Wi-Fi) block suite.civilinitiatives.org
      while the rest works. The main page checks quietly and, if the Suite
      can't be reached, says so and points to the Launchpad app.        */
(function () {
  "use strict";
  var ROOT = "civilinitiatives.org";
  var API = "https://hehs-live.duckdns.org";
  var KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlzcyI6InN1cGFiYXNlIiwiaWF0IjoxNzkyODMyMjkwLCJleHAiOjIxMDgxOTIyOTB9.7gFhQa5RBwVtiOPLO7Qf2-aVEbkd5xgpLiN1J06Gybo";
  var OWNER_HASH = "747e511bdf6129b4347b4d4e0292c64db92d3e7ab2f41da57de0968becb8d0a9";
  var CLOSED_OK = ["fd804b4f914bd60f44b2e14460ff9e6c98639bf7152ba7e62fda4c1c11baca8b","21639513153d5858f6f5aa97b49c5caa8663cd513dc52081b66ce35b310b7c97"];
  var html = document.documentElement;
  var inApp = /LaunchpadApp\//.test(navigator.userAgent);
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* ---------------- 1. light mode ---------------- */
  var LITE_CSS =
    "html.lite *,html.lite *::before,html.lite *::after{" +
      "backdrop-filter:none!important;-webkit-backdrop-filter:none!important;" +
      "animation-duration:.001s!important;animation-iteration-count:1!important;" +
      "transition-duration:.001s!important;scroll-behavior:auto!important}" +
    "html.lite *:not(input):not(textarea):not(button){box-shadow:none!important;text-shadow:none!important}" +
    "html.lite [style*='blur(']{filter:none!important}" +
    "html.lite body{background-attachment:scroll!important}" +
    "html.lite img{content-visibility:auto}" +
    "html.lite .tile,html.lite .card,html.lite section{contain:content}";
  function addStyle(css) { var s = document.createElement("style"); s.textContent = css; (document.head || html).appendChild(s); }
  addStyle(LITE_CSS);

  /* Phones: tapping something quickly (five taps on a title, a game button)
     must not double-tap-zoom the page in and out - in the app that looked
     like the page glitching and reloading. Pinch zoom still works. Also
     stops phones blowing text up on their own when turned sideways. */
  addStyle("html{touch-action:manipulation;-webkit-text-size-adjust:100%;text-size-adjust:100%}" +
    "a,button,[role=button],summary,label{-webkit-tap-highlight-color:transparent}");
  /* A page that forgot to say how wide it is would show zoomed out on a phone. */
  if (!document.querySelector("meta[name=viewport]")) {
    var vp = document.createElement("meta"); vp.name = "viewport"; vp.content = "width=device-width, initial-scale=1";
    (document.head || html).appendChild(vp);
  }

  /* Three levels, picked for each device:
       full   - all the glass and animations (laptops, strong phones)
       smooth - lighter glass, still background (most phones)
       lite   - no blur, no animations, far-down parts drawn only when you get near them
     Auto looks at what the device says about itself, then times how smoothly it
     actually draws (first few seconds, and again whenever you scroll), and steps
     down a level if frames keep dropping. Nothing about the device leaves it.
     Anyone can pick a level themselves: localStorage "hl.perf" = auto/full/smooth/lite. */
  var LEVELS = ["lite", "smooth", "full"];
  var SMOOTH_CSS =
    "html.smooth body::before{animation:none!important}" +
    "html.smooth .card,html.smooth .panel,html.smooth .tile,html.smooth .gate-card,html.smooth .stat,html.smooth .modal,html.smooth .sheet,html.smooth .menu,html.smooth .popover,html.smooth .dialog,html.smooth dialog{" +
      "background:color-mix(in srgb,var(--card,#FBFBFB) 88%,transparent)!important;-webkit-backdrop-filter:blur(8px)!important;backdrop-filter:blur(8px)!important}" +
    "html.smooth .top{-webkit-backdrop-filter:blur(12px)!important;backdrop-filter:blur(12px)!important}" +
    "html.smooth .abtn.quiet,html.smooth .abtn.ghost,html.smooth .btn.ghost,html.smooth .btn.quiet,html.smooth .ghost-btn{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}";
  var LITE_MORE =
    "html.lite body::before{display:none!important}" +
    "html.lite .card,html.lite .panel,html.lite .tile,html.lite .stat,html.lite .modal,html.lite .sheet,html.lite .menu,html.lite dialog{background:var(--card,#FBFBFB)!important}" +
    "html.lite .top{background:var(--bar,#151932)!important}" +
    /* parts of a long page further down aren't drawn until you scroll near them */
    "html.lite .panel,html.lite .sec,html.lite .acct{content-visibility:auto;contain-intrinsic-size:auto 360px}";
  addStyle(SMOOTH_CSS + LITE_MORE);

  function specLevel() {
    var n = navigator, c = n.connection || {}, mem = n.deviceMemory || 0, cores = n.hardwareConcurrency || 0;
    var touch = false, still = false, w = Math.min(screen.width || 9999, innerWidth || 9999);
    try { touch = matchMedia("(pointer:coarse)").matches; still = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    if (c.saveData || /(^|-)2g$/.test(c.effectiveType || "")) return "lite";
    if ((mem && mem <= 2) || (cores && cores <= 2) || w <= 300) return "lite";
    if (still || touch || (mem && mem <= 4) || (cores && cores <= 4) || c.effectiveType === "3g") return "smooth";
    return "full";
  }
  function lower(a, b) { return LEVELS.indexOf(a) <= LEVELS.indexOf(b) ? a : b; }
  // older "Fast mode" switch: on = lite, off = full
  var old = ls("hl.lite");
  if (old === "on" || old === "off") { ls("hl.perf", old === "on" ? "lite" : "full"); try { localStorage.removeItem("hl.lite"); } catch (e) {} }
  if (ls("hl.lite.seen") === "1") { ls("hl.perf.seen", "lite"); try { localStorage.removeItem("hl.lite.seen"); } catch (e) {} }

  var choice = ls("hl.perf") || "auto";
  if (LEVELS.indexOf(choice) < 0) choice = "auto";
  var seen = ls("hl.perf.seen");                       // the lowest level auto has needed on this device
  var autoLevel = LEVELS.indexOf(seen) >= 0 ? lower(seen, specLevel()) : specLevel();
  var level = choice === "auto" ? autoLevel : choice;
  function apply() {
    LEVELS.forEach(function (l) { html.classList.toggle(l, l === level); });
    try { window.dispatchEvent(new CustomEvent("hlperf", { detail: { level: level, choice: choice, auto: autoLevel } })); } catch (e) {}
  }
  apply();
  function stepDown(why) {
    if (choice !== "auto" || level === "lite") return;
    level = autoLevel = LEVELS[LEVELS.indexOf(level) - 1];
    ls("hl.perf.seen", level); apply();
  }

  /* Time how smoothly the page draws: the first few seconds after it loads, and
     every stretch of scrolling. Lots of long frames = step down a level. */
  if (window.requestAnimationFrame) {
    var watching = false, frames = 0, slow = 0, last = 0, until = 0, lastDrop = 0;
    var tick = function (t) {
      if (last) { frames++; if (t - last > 34) slow++; }
      last = t;
      if (t < until && !document.hidden) { requestAnimationFrame(tick); return; }
      watching = false;
      if (frames >= 30 && slow / frames > 0.25 && Date.now() - lastDrop > 8000) { lastDrop = Date.now(); stepDown(); }
    };
    var watch = function (ms) {
      if (choice !== "auto" || level === "lite") return;
      var now = performance.now();
      if (watching) { until = Math.max(until, now + ms); return; }
      watching = true; frames = 0; slow = 0; last = 0; until = now + ms;
      requestAnimationFrame(tick);
    };
    var go = function () { setTimeout(function () { watch(3500); }, 800); };
    if (document.readyState === "complete") go(); else addEventListener("load", go);
    addEventListener("scroll", function () { watch(2500); }, { passive: true });
  }

  window.HEHPerf = {
    level: function () { return level; },
    choice: function () { return choice; },
    auto: function () { return autoLevel; },
    set: function (c) {
      choice = LEVELS.indexOf(c) >= 0 ? c : "auto";
      if (choice === "auto") { try { localStorage.removeItem("hl.perf"); localStorage.removeItem("hl.perf.seen"); } catch (e) {} autoLevel = specLevel(); level = autoLevel; }
      else { ls("hl.perf", choice); level = choice; }
      apply();
    }
  };
  window.HEHLite = {   // kept for older pages
    on: function () { return level === "lite"; },
    set: function (v) { HEHPerf.set(v ? "lite" : "full"); },
    auto: function () { HEHPerf.set("auto"); }
  };

  /* ---------------- 4. the look: Glass or Notebook ----------------
     Notebook is the exercise book from chausima.com: squared paper, a red
     margin line, solid white cards with biro-blue edges, notebook-shaped
     buttons. Chosen in "Make it yours" on the Launchpad; a cookie shares it
     with every *.civilinitiatives.org site. Glass is the default. Games
     that fill the screen keep their own look. */
  var NB_SKIP = /^(gaterun)\./i.test(location.hostname);
  var NB_CSS =
    ":root.nb{--nb-paper:#FAFAFB;--nb-grid:#D9DCF1;--nb-grid2:#BFC4E8;--nb-margin:#DB614E;--nb-ink:#2E3984;--nb-card:#FBFBFB;--nb-line:#C9CDE8;--nb-text:#282138;--nb-soft:#5B4B80;--nb-hl:#EDB35C}" +
    ":root.nb[data-theme=dark]{--nb-paper:#173029;--nb-grid:rgba(255,255,255,.05);--nb-grid2:rgba(255,255,255,.09);--nb-margin:#E79083;--nb-ink:#F7EEE0;--nb-card:#1B372F;--nb-line:rgba(255,255,255,.16);--nb-text:#F5EAD9;--nb-soft:#CBB693;--nb-hl:#EBA947}" +
    "@media (prefers-color-scheme:dark){:root.nb:not([data-theme=light]){--nb-paper:#173029;--nb-grid:rgba(255,255,255,.05);--nb-grid2:rgba(255,255,255,.09);--nb-margin:#E79083;--nb-ink:#F7EEE0;--nb-card:#1B372F;--nb-line:rgba(255,255,255,.16);--nb-text:#F5EAD9;--nb-soft:#CBB693;--nb-hl:#EBA947}}" +
    /* the sites' own colour names, pointed at the notebook (the #nb keeps these ahead of each page's own) */
    ":root.nb:not(#nb){--paper:var(--nb-paper);--bg:var(--nb-paper);--card:var(--nb-card);--chip:var(--nb-card);--rule:var(--nb-line);--line:var(--nb-line);--margin:var(--nb-margin);--lg-tint:100%;--lg-blur:0px}" +
    ":root.nb:not([data-accent]):not(#nb){--accent:var(--nb-ink);--a1:var(--nb-ink)}" +
    "html.nb body{background-color:var(--nb-paper)!important;background-image:linear-gradient(var(--nb-grid2) 1px,transparent 1px),linear-gradient(90deg,var(--nb-grid2) 1px,transparent 1px),linear-gradient(var(--nb-grid) 1px,transparent 1px),linear-gradient(90deg,var(--nb-grid) 1px,transparent 1px)!important;background-size:120px 120px,120px 120px,24px 24px,24px 24px!important}" +
    "html.nb body::before{content:''!important;display:block!important;position:fixed!important;top:0!important;bottom:0!important;right:auto!important;left:max(10px,calc(50vw - 650px))!important;width:2px!important;height:auto!important;inset:auto;background:var(--nb-margin)!important;opacity:.55!important;filter:none!important;animation:none!important;transform:none!important;pointer-events:none!important;z-index:0!important}" +
    "html.nb .card,html.nb .panel,html.nb .tile,html.nb .stat,html.nb .sheet,html.nb .modal,html.nb .sec,html.nb dialog{background:var(--nb-card)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border:1.5px solid var(--nb-line)!important;border-radius:4px 4px 14px 4px!important;box-shadow:3px 3px 0 color-mix(in srgb,var(--nb-ink) 10%,transparent)!important}" +
    "html.nb .topbar{background:var(--nb-card)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border:2px solid var(--nb-ink)!important;border-radius:4px 4px 16px 4px!important;box-shadow:4px 4px 0 color-mix(in srgb,var(--nb-ink) 14%,transparent)!important}" +
    "html.nb .top{background:var(--nb-ink)!important;color:var(--nb-paper)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-shadow:none!important}" +
    "html.nb .top a,html.nb .top b,html.nb .top button{color:inherit}" +
    "html.nb .btn,html.nb .abtn{border-radius:4px 4px 12px 4px!important;box-shadow:2px 2px 0 color-mix(in srgb,var(--nb-ink) 20%,transparent)!important}" +
    "html.nb .ghost-btn,html.nb .mode-btn,html.nb .chip-btn{border-radius:4px 4px 10px 4px!important}" +
    "html.nb input[type=text],html.nb input[type=search],html.nb input[type=email],html.nb input[type=password],html.nb input:not([type]),html.nb textarea,html.nb select{border-radius:4px 4px 10px 4px!important;background-color:var(--nb-card)}" +
    "html.nb h1{font-family:'Bricolage Grotesque',system-ui,sans-serif;color:var(--nb-ink);letter-spacing:-.03em}" +
    "html.nb .panel-title,html.nb .eyebrow,html.nb .kicker,html.nb .guide-kicker{font-family:'Kalam','Comic Sans MS',cursive!important;color:var(--nb-margin)!important;text-transform:none!important;letter-spacing:0!important;font-size:1.02rem!important;font-weight:700!important}" +
    "html.nb ::selection{background:color-mix(in srgb,var(--nb-hl) 75%,transparent)}";
  function lookNow() {
    var m = document.cookie.match(/(?:^|; )hl_look=(glass|notebook)/);
    return m ? m[1] : (ls("hl.look") === "notebook" ? "notebook" : "glass");
  }
  var nbStyle = null;
  function applyLook(l) {
    var on = l === "notebook" && !NB_SKIP;
    if (on && !nbStyle) {
      nbStyle = document.createElement("style"); nbStyle.id = "hehNotebook"; nbStyle.textContent = NB_CSS; (document.head || html).appendChild(nbStyle);
      var f = document.createElement("link"); f.rel = "stylesheet";
      f.href = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Kalam:wght@400;700&display=swap";
      (document.head || html).appendChild(f);
    }
    html.classList.toggle("nb", on);
  }
  applyLook(lookNow());
  window.HEHLook = {
    get: lookNow,
    set: function (l) {
      l = l === "notebook" ? "notebook" : "glass";
      ls("hl.look", l);
      if (/(^|\.)civilinitiatives\.org$/.test(location.hostname))
        document.cookie = "hl_look=" + l + "; domain=.civilinitiatives.org; path=/; max-age=34560000; secure; samesite=lax";
      applyLook(l);
    }
  };

  /* ---------------- 2. maintenance on every subdomain ---------------- */
  function cookies() {
    var out = {}, all = document.cookie ? document.cookie.split("; ") : [];
    for (var i = 0; i < all.length; i++) { var e = all[i].indexOf("="); if (e > 0) out[all[i].slice(0, e)] = all[i].slice(e + 1); }
    return out;
  }
  function sessionEmail() {
    var raw = null, c = cookies(), k, i;
    for (k in c) {
      var m = k.match(/^(sb-.*-auth-token)(\.0)?$/); if (!m) continue;
      var enc = c[m[1]] !== undefined ? c[m[1]] : "";
      if (!enc) for (i = 0; c[m[1] + "." + i] !== undefined; i++) enc += c[m[1] + "." + i];
      try { raw = decodeURIComponent(enc); } catch (e) {}
      if (raw) break;
    }
    if (!raw) try {
      for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (/^sb-.*-auth-token$/.test(k)) { raw = localStorage.getItem(k); break; } }
    } catch (e) {}
    if (!raw) return null;
    try {
      var s = JSON.parse(raw); s = s.currentSession || s;
      if (s.user && s.user.email) return s.user.email;
      var p = s.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(atob(p)).email || null;
    } catch (e) { return null; }
  }
  function isOwner(email) {
    if (!email || !window.crypto || !crypto.subtle) return Promise.resolve(false);
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(email).trim().toLowerCase())).then(function (b) {
      var h = Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
      if (h === OWNER_HASH) return true;
      /* also let in while closed (SHA-256 of the part before the @, so the names aren't here) */
      var local = String(email).trim().toLowerCase().split("@")[0];
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(local)).then(function (b2) {
        var h2 = Array.prototype.map.call(new Uint8Array(b2), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
        return CLOSED_OK.indexOf(h2) !== -1;
      });
    }, function () { return false; });
  }
  function readStatus() {
    var ctl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, 6000);
    return fetch(API + "/rest/v1/site_status?id=eq.1&select=open_now,message", {
      headers: { apikey: KEY, Authorization: "Bearer " + KEY }, cache: "no-store", signal: ctl ? ctl.signal : undefined
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rows) { clearTimeout(t); return rows && rows[0] ? rows[0] : null; },
            function () { clearTimeout(t); return null; });   // can't tell -> stays open, like the main page
  }
  /* Sleep mode (see the times below) the server restarts things and then only HWL Search runs,
     so every Launchpad site shows a sleeping screen (the owner still gets in until 3 am). */
  /* Late nights (weekends: Fri, Sat and Sun nights; school holidays and the night before them):
     maintenance 12-1 am and sleep 1-6 am, instead of 8-11 pm and 11 pm-6 am. School days off (Hatch End
     High School 2026-27, INSET days and bank holidays included): */
  var HOLS = [["2026-12-18", "2027-01-03"], ["2027-02-15", "2027-02-19"], ["2027-03-26", "2027-04-11"], ["2027-05-03", "2027-05-03"],
              ["2027-05-31", "2027-06-04"], ["2027-07-17", "2027-08-31"]];
  function ukNow() {
    var p = {}; new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { day: Date.UTC(+p.year, +p.month - 1, +p.day), h: parseInt(p.hour, 10) % 24 };
  }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function holiday(t) { var d = iso(t); for (var i = 0; i < HOLS.length; i++) if (d >= HOLS[i][0] && d <= HOLS[i][1]) return true; return false; }
  function lateNight(t) { var w = new Date(t).getUTCDay(); return w === 5 || w === 6 || w === 0 || holiday(t) || holiday(t + 864e5); }
  function sleepingNow() {
    try {
      var n = ukNow();
      if (n.h >= 23) return !lateNight(n.day);
      if (n.h < 6) return n.h >= 1 || !lateNight(n.day - 864e5);
      return false;
    } catch (e) { return false; }
  }
  /* Only pages that use the server sleep: ones that load Supabase or talk to HEH-Live. Games and other pages
     that work on their own (and other sites like chausima.com) stay open. <html data-sleep="no|yes"> overrides. */
  function needsServer() {
    var o = html.getAttribute("data-sleep"); if (o === "no") return false; if (o === "yes") return true;
    if (document.querySelector('script[src*="supabase"]')) return true;
    var sc = document.querySelectorAll("script:not([src])");
    for (var i = 0; i < sc.length; i++) if (/hehs-live\.duckdns\.org|supabase\.createClient/.test(sc[i].textContent)) return true;
    return false;
  }
  var SLEEP_MSG = "Sleep mode: the Launchpad sleeps at night (11 pm - 6 am on school nights, 1 - 6 am at weekends and in the holidays, UTC - UK clocks are 1 hour ahead in summer) while the server restarts and does its night work. See you at 6 am!";
  var shown = null;
  function showClosed(msg, title, kind) {
    if (shown && shown.getAttribute("data-kind") !== (kind || "")) hideClosed();
    if (shown) { shown.querySelector("p").textContent = msg; shown.querySelector("h1").textContent = title || "Under maintenance"; shown.querySelector("a").hidden = !!title; return; }
    addStyle(
      "#hehClosed{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:16px;" +
        "background:#101329;color:#DFE1F3;font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}" +
      "#hehClosed>div{max-width:440px;background:#1B203E;border:1px solid #2B325D;border-radius:20px;padding:28px 24px;text-align:center}" +
      "#hehClosed h1{margin:0 0 8px;font-size:1.5rem;color:#FBFBFB}#hehClosed p{margin:0 0 18px;color:#C7CBE5}" +
      "#hehClosed a{display:inline-block;background:#7C88D8;color:#FBFBFB;border-radius:12px;padding:10px 16px;text-decoration:none;font-weight:600}" +
      "#hehClosed a[hidden]{display:none}html.heh-closed body{overflow:hidden!important}" +
      "#hehClosed[data-kind=lock]>div{border-color:#B13724;box-shadow:0 0 0 4px rgba(185,28,28,.18)}" +
      "#hehClosed .heh-spin{width:44px;height:44px;margin:0 auto 14px;border-radius:50%;border:4px solid #2B325D;border-top-color:#97A1E2;animation:hehSpin 1s linear infinite}" +
      "@keyframes hehSpin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){#hehClosed .heh-spin{animation-duration:4s}}");
    shown = document.createElement("div"); shown.id = "hehClosed"; shown.setAttribute("data-kind", kind || ""); shown.setAttribute("role", "alertdialog"); shown.setAttribute("aria-modal", "true");
    shown.innerHTML = "<div><h1>Under maintenance</h1><p></p><a href=\"https://" + ROOT + "/\">Go to the Launchpad</a></div>";
    if (kind === "restart") { var sp = document.createElement("div"); sp.className = "heh-spin"; sp.setAttribute("aria-hidden", "true"); shown.firstChild.insertBefore(sp, shown.firstChild.firstChild); }
    shown.querySelector("p").textContent = msg;
    if (title) { shown.querySelector("h1").textContent = title; shown.querySelector("a").hidden = true; }
    html.classList.add("heh-closed");
    document.body.appendChild(shown);
    try { document.body.inert = true; shown.inert = false; } catch (e) {}
  }
  function hideClosed() {
    if (!shown) return;
    shown.remove(); shown = null; html.classList.remove("heh-closed");
    try { document.body.inert = false; } catch (e) {}
  }
  var ownGate = false;
  /* HWL Admin's master switch (locks every Launchpad site down) and restart switch (a restarting screen until the
     server is back). The admin console itself is never locked. While the whole server restarts it can't answer,
     so the last answer is remembered and the screen stays up until it's back or the restart time runs out. */
  var ADMIN_HOST = /^maintenance\./.test(location.hostname);
  function readHwl() {
    var ctl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, 5000);
    return fetch(API + "/hwl-admin/state", { cache: "no-store", signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (st) { clearTimeout(t); if (st) ls("hwl.state", JSON.stringify(st)); return st; }, function () { clearTimeout(t); return null; })
      .then(function (st) {
        if (st) return st;
        var old = null; try { old = JSON.parse(ls("hwl.state") || "null"); } catch (e) {}
        if (old && old.restarting && old.until * 1000 > Date.now()) return old;   // can't reach it: a restart we already knew about
        if (old && old.lock) return old;                                          // ...or a lockdown that hasn't been lifted yet
        return null;
      });
  }
  var restartPoll = null, wasRestarting = false, wasLocked = false;
  function restartScreen(st) {
    var mins = Math.max(1, Math.round((st.until * 1000 - Date.now()) / 60000));
    showClosed((st.kind === "server" ? "The server is restarting. " : "The Launchpad's services are restarting. ") +
      "This page comes back on its own - about " + mins + " minute" + (mins === 1 ? "" : "s") + " at most.", "Restarting…", "restart");
    wasRestarting = true;
    if (!restartPoll) restartPoll = setInterval(function () { if (!document.hidden) checkLock(); }, 6000);
  }
  function restartOver() {
    if (restartPoll) { clearInterval(restartPoll); restartPoll = null; }
    if (wasRestarting) { wasRestarting = false; hideClosed(); location.reload(); return true; }
    return false;
  }
  function checkLock() {
    if (document.hidden) return;
    if (ADMIN_HOST) return checkOpen();
    readHwl().then(function (st) {
      if (st && st.restarting) return restartScreen(st);
      if (restartOver()) return;
      if (st && st.lock) {   // master switch: the server has been shut down, so nobody gets in (unsaved work isn't kept)
        showClosed("Couldn't connect to the server. " + (st.msg || "Lockdown is on, so the Launchpad is switched off for now. Please check back later."), "Lockdown is on", "lock");
        wasLocked = true;
        if (!restartPoll) restartPoll = setInterval(function () { if (!document.hidden) checkLock(); }, 20000);
        return;
      }
      if (wasLocked) { wasLocked = false; if (restartPoll) { clearInterval(restartPoll); restartPoll = null; } hideClosed(); location.reload(); return; }
      checkOpen();
    });
  }
  function checkOpen() {
    if (sleepingNow() && needsServer()) {
      isOwner(sessionEmail()).then(function (owner) { if (owner) hideClosed(); else showClosed(SLEEP_MSG, "The Launchpad is asleep"); });
      return;
    }
    if (ownGate) { hideClosed(); return; }
    readStatus().then(function (row) {
      if (!row || row.open_now !== false) { hideClosed(); return; }
      isOwner(sessionEmail()).then(function (owner) {
        if (owner) { hideClosed(); return; }
        showClosed(row.message || "The site is being worked on at the moment. It'll be back shortly.");
      });
    });
  }

  /* ---------------- 3. is the Suite blocked here? ---------------- */
  function checkSuite() {
    if (location.hostname !== ROOT || inApp || !navigator.onLine) return;
    if (sessionStorage.getItem("hl.suiteok")) return;
    var img = new Image(), done = false;
    var fail = function () {
      if (done) return; done = true;
      if (ls("hl.suitebar.off") === String(new Date().toDateString())) return;
      addStyle(
        "#hehSuiteBar{position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483000;display:flex;gap:10px;align-items:center;flex-wrap:wrap;" +
          "max-width:640px;margin:0 auto;padding:12px 14px;border-radius:16px;background:#1B203E;color:#F4F4F5;border:1px solid #394277;" +
          "font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.35)}" +
        "#hehSuiteBar span{flex:1;min-width:200px}#hehSuiteBar a{background:#7C88D8;color:#FBFBFB;border-radius:10px;padding:7px 12px;text-decoration:none;font-weight:600}" +
        "#hehSuiteBar button{border:0;background:transparent;color:#878FC5;font-size:1.2rem;cursor:pointer;padding:2px 6px}");
      var bar = document.createElement("div"); bar.id = "hehSuiteBar"; bar.setAttribute("role", "status");
      bar.innerHTML = "<span><b>You're on the school network, where the Suite is blocked.</b> Write, Grid, Present and the other Suite apps won't open in the browser here. Install the Launchpad app instead.</span>" +
        "<a href=\"/app/\">Install the app</a><button type=\"button\" aria-label=\"Hide for today\">×</button>";
      bar.querySelector("button").onclick = function () { bar.remove(); ls("hl.suitebar.off", new Date().toDateString()); };
      document.body.appendChild(bar);
    };
    img.onload = function () { done = true; try { sessionStorage.setItem("hl.suiteok", "1"); } catch (e) {} };
    img.onerror = fail;
    setTimeout(fail, 8000);
    img.src = "https://suite." + ROOT + "/favicon.png?ping=" + Date.now();
  }

  function ready() {
    ownGate = !!document.getElementById("closed");      // the main page has its own gate
    checkLock();
    setInterval(checkLock, 60000);
    /* the restart and lockdown switches need to show up fast: a tiny check every 10 s (the full check stays once a minute) */
    setInterval(function () {
      if (document.hidden || ADMIN_HOST) return;
      readHwl().then(function (st) { if ((st && (st.restarting || st.lock)) || wasRestarting || wasLocked) checkLock(); });
    }, 10000);
    document.addEventListener("visibilitychange", checkLock);
    setTimeout(checkSuite, 2500);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
})();

/* Help: the support chat on the dashboard, the About page and the HWL Learning
   hub pages (not inside games, where it would sit on top of the controls). */
(function () {
  var h = location.hostname, p = location.pathname;
  var on = (/^(www\.)?civilinitiatives\.org$/.test(h) && /^\/(index\.html|about\.html)?$/.test(p)) ||
           (/^learn\.civilinitiatives\.org$/.test(h) && /^\/(index\.html|homework(\.html|\/)?|progress\.html)?$/.test(p));
  if (!on) return;
  var s = document.createElement("script"); s.src = "https://civilinitiatives.org/support.js?b=20261115b"; s.defer = true;
  (document.head || document.documentElement).appendChild(s);
})();

/* Launchpad Bank reminders: on every sign-in and the first visit each day, if a bank bill is due
   within 5 days (or is overdue), a banner says so and links to the Bank in the Shop. The Shop shows
   its own banner, so not there. */
(function () {
  "use strict";
  var API = "https://hehs-live.duckdns.org";
  var KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlzcyI6InN1cGFiYXNlIiwiaWF0IjoxNzkyODMyMjkwLCJleHAiOjIxMDgxOTIyOTB9.7gFhQa5RBwVtiOPLO7Qf2-aVEbkd5xgpLiN1J06Gybo";
  if (/^shop\./.test(location.hostname) || !window.fetch || !window.atob) return;
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  /* the signed-in session, from the shared sign-in cookie (or this site's own storage) */
  function session() {
    var raw = null, c = {}, all = document.cookie ? document.cookie.split("; ") : [], i, k;
    for (i = 0; i < all.length; i++) { var e = all[i].indexOf("="); if (e > 0) c[all[i].slice(0, e)] = all[i].slice(e + 1); }
    for (k in c) {
      var m = k.match(/^(sb-.*-auth-token)(\.0)?$/); if (!m) continue;
      var enc = c[m[1]] !== undefined ? c[m[1]] : "";
      if (!enc) for (i = 0; c[m[1] + "." + i] !== undefined; i++) enc += c[m[1] + "." + i];
      try { raw = decodeURIComponent(enc); } catch (e2) {}
      if (raw) break;
    }
    if (!raw) try { for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (/^sb-.*-auth-token$/.test(k)) { raw = localStorage.getItem(k); break; } } } catch (e3) {}
    if (!raw) return null;
    try {
      if (raw.indexOf("base64-") === 0) raw = atob(raw.slice(7).replace(/-/g, "+").replace(/_/g, "/"));
      var s = JSON.parse(raw); s = s.currentSession || s;
      var claims = JSON.parse(atob(s.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      if (!claims.exp || claims.exp * 1000 < Date.now() + 30000) return null;   // expired: the page will refresh it; try next visit
      return { token: s.access_token, sid: claims.session_id || claims.sub, user: claims.sub };
    } catch (e4) { return null; }
  }
  /* remembered in a cookie shared by every *.civilinitiatives.org site, so it's once a day across the Launchpad */
  function seen(k, v) {
    if (v === undefined) { var m = document.cookie.match(new RegExp("(?:^|; )" + k + "=([^;]*)")); return m ? decodeURIComponent(m[1]) : ls(k); }
    var dom = /(^|\.)civilinitiatives\.org$/.test(location.hostname) ? "; domain=.civilinitiatives.org" : "";
    document.cookie = k + "=" + encodeURIComponent(v) + "; path=/; max-age=172800; samesite=lax; secure" + dom;
    ls(k, v);
  }
  function today() { try { return new Intl.DateTimeFormat("en-CA", { timeZone: "UTC" }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function days(t) { return Math.ceil((new Date(t) - Date.now()) / 86400000); }
  function show(rs) {
    var red = rs.some(function (r) { return r.status === "grace"; }), r0 = rs[0];
    var tot = rs.reduce(function (a, r) { return a + Number(r.amount); }, 0);
    var when = r0.status === "grace" ? "is OVERDUE - pay it " + (days(r0.graceUntil) <= 1 ? "today" : "within " + days(r0.graceUntil) + " days") + " or the bank will collect it, and you can't spend until it's paid"
      : (days(r0.due) <= 0 ? "is due today" : days(r0.due) === 1 ? "is due tomorrow" : "is due in " + days(r0.due) + " days");
    var msg = (rs.length === 1 ? "Your " + r0.kind + " bill of " + Number(r0.amount).toLocaleString() + "p " : "You have " + rs.length + " bank bills (" + tot.toLocaleString() + "p). The first ") + when + ".";
    var st = document.createElement("style");
    st.textContent = "#hehBankBar{position:fixed;left:12px;right:12px;top:12px;z-index:2147482990;display:flex;gap:10px;align-items:center;flex-wrap:wrap;max-width:680px;margin:0 auto;" +
      "padding:12px 14px;border-radius:18px;font:600 14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 10px 34px rgba(0,0,0,.28);" +
      "backdrop-filter:blur(18px) saturate(1.6);-webkit-backdrop-filter:blur(18px) saturate(1.6);background:rgba(255,236,200,.92);color:#352206;border:1px solid rgba(255,160,0,.6)}" +
      "#hehBankBar.red{background:rgba(255,226,226,.94);color:#4E150C;border-color:rgba(230,60,60,.7)}" +
      "#hehBankBar span{flex:1;min-width:200px}#hehBankBar a{background:#5F6ECC;color:#FBFBFB;border-radius:999px;padding:8px 14px;text-decoration:none;font-weight:700;white-space:nowrap}" +
      "#hehBankBar button{border:0;background:transparent;color:inherit;opacity:.7;font-size:1.2rem;cursor:pointer;padding:2px 6px}";
    document.head.appendChild(st);
    var bar = document.createElement("div"); bar.id = "hehBankBar"; bar.className = red ? "red" : ""; bar.setAttribute("role", "alert");
    var t = document.createElement("span"); if (window.SKI) t.innerHTML = SKI(red ? "warn" : "money") + " "; t.appendChild(document.createTextNode(msg)); bar.appendChild(t);
    var a = document.createElement("a"); a.href = "https://shop.civilinitiatives.org/#bank"; a.textContent = "Pay now"; bar.appendChild(a);
    var x = document.createElement("button"); x.type = "button"; x.setAttribute("aria-label", "Hide"); x.textContent = "×";
    x.onclick = function () { bar.remove(); }; bar.appendChild(x);
    document.body.appendChild(bar);
  }
  function check() {
    var s = session(); if (!s) return;
    /* once per sign-in and once per day (each check is remembered for this person) */
    var mark = s.sid + "|" + today(), ck = "hl_bank_" + String(s.user).replace(/[^a-z0-9]/gi, "").slice(0, 12);
    if (seen(ck) === mark) return;
    fetch(API + "/functions/v1/profile", { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + s.token, "content-type": "application/json" },
      body: JSON.stringify({ action: "bankNotice" }) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;                       // bank not switched on yet, or the server's asleep: try again next visit
        seen(ck, mark);
        if (d.reminders && d.reminders.length) show(d.reminders);
      }, function () {});
  }
  function go() { setTimeout(check, 1500); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
