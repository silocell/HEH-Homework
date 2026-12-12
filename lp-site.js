/* Homework Launchpad home as a normal website (12 Dec 2026).
   People said the old home looked like an AI template: a pile of rounded cards, each with an icon, a sentence and a
   pill button. This lays the same parts out like a real product home page instead:
     - a proper header bar across the top, with the brand, a few links and the account buttons
     - a short greeting, then two columns: your stuff on the left, the planner and calendar on the right
     - the apps as a grid of icons with their names (like a phone home screen or an apps menu), not a list of cards
   Nothing is removed: every part keeps its id and its own code, it is only moved and restyled. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

  function layout() {
    var dash = $("dash"); if (!dash || dash.dataset.site) return;
    dash.dataset.site = "1";
    document.documentElement.classList.add("lp-site");

    /* header: links between the brand and the buttons */
    var bar = dash.querySelector(".topbar");
    if (bar && !bar.querySelector(".site-nav")) {
      var nav = el("nav", "site-nav");
      nav.setAttribute("aria-label", "Launchpad");
      nav.innerHTML =
        '<a href="#siteMain" data-jump="siteMain">Home</a>' +
        '<a href="#sitePlanner" data-jump="sitePlanner">Homework</a>' +
        '<a href="#siteApps" data-jump="siteApps">Apps</a>' +
        '<a href="https://files.civilinitiatives.org/">Files</a>';
      nav.addEventListener("click", function (e) {
        var a = e.target.closest("[data-jump]"); if (!a) return;
        var t = $(a.getAttribute("data-jump")); if (!t) return;
        e.preventDefault(); t.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      var brand = bar.querySelector(".brand");
      brand.after(nav);
    }
    /* the apps waffle: out of the account buttons, at the far right of the bar (so it isn't inside the Menu) */
    var waffle = bar && bar.querySelector("#barActions > [data-chausima-apps]");
    if (waffle) bar.append(waffle);

    /* two columns */
    var grid = el("div", "site-grid"), main = el("div", "site-main"), side = el("aside", "site-side");
    main.id = "siteMain"; side.setAttribute("aria-label", "Planner");
    grid.append(main, side);
    var greet = dash.querySelector(".greeting");
    if (greet) greet.after(grid); else dash.prepend(grid);

    /* apps */
    var apps = el("section", "site-apps");
    apps.id = "siteApps"; apps.setAttribute("aria-labelledby", "siteAppsH");
    apps.innerHTML = '<div class="site-h"><h2 id="siteAppsH">Apps</h2></div><div class="site-tiles" id="siteTiles" role="list"></div>';

    var search = $("searchForm");
    var find = el("section", "site-find");
    find.innerHTML = '<div class="site-h"><h2>Find something</h2></div>';
    if (search) find.append(search);

    var cols = dash.querySelector(".columns");
    var left = cols ? cols.children[0] : null, right = cols ? cols.children[1] : null;

    /* left: what you need now, then the apps, then finding things */
    [$("newBar"), $("lpDue"), apps, find, $("reader"), $("csePanel")].forEach(function (n) { if (n) main.append(n); });
    if (left) [].slice.call(left.children).forEach(function (n) { main.append(n); });
    [$("chatPanel"), $("boardPanel")].forEach(function (n) { if (n) main.append(n); });

    /* right: the planner first, then the rest of that column */
    if (right) {
      var kids = [].slice.call(right.children);
      var planner = kids.filter(function (k) { return k.querySelector("#todoList"); })[0];
      if (planner) { planner.id = planner.id || "sitePlanner"; side.append(planner); }
      kids.forEach(function (k) { if (k !== planner) side.append(k); });
    }
    if (cols) cols.remove();

    /* the old app cards stay in the page (other code reads them), hidden */
    var tray = el("div", "site-cardtray"); tray.hidden = true;
    dash.querySelectorAll(":scope > .playcard, :scope > #lpAppsHead").forEach(function (c) { tray.append(c); });
    dash.append(tray);
    tiles();

    /* parts that are made later (Due soon) still go in the right place */
    new MutationObserver(function () {
      var due = $("lpDue"); if (due && due.parentNode !== main) main.insertBefore(due, apps);
      var nb = $("newBar"); if (nb && nb.parentNode !== main) main.insertBefore(nb, main.firstChild);
      var head = $("lpAppsHead"); if (head && head.parentNode !== tray) tray.append(head);
      dash.querySelectorAll(":scope > .playcard").forEach(function (c) { tray.append(c); tiles(); });
    }).observe(dash, { childList: true });
  }

  /* one tile per app: its coloured icon and its name; the sentence is the tooltip */
  function tiles() {
    var host = $("siteTiles"); if (!host) return;
    host.innerHTML = "";
    document.querySelectorAll(".site-cardtray .playcard").forEach(function (card) {
      var name = (card.querySelector(".playwords strong") || {}).textContent || "";
      var about = (card.querySelector(".playwords > span:not(.suiteapps)") || {}).textContent || "";
      var href = card.getAttribute("href") || (card.querySelector("a.stretch, a.playgo") || {}).href;
      var icon = card.querySelector(".shopicon");
      if (!name || !href || !icon) return;
      var colour = getComputedStyle(card).getPropertyValue("--tile").trim();
      var t = el("a", "site-tile");
      t.href = href; t.setAttribute("role", "listitem"); t.title = about.trim();
      t.innerHTML = '<span class="site-ic"' + (colour ? ' style="background:' + colour + '"' : "") + ">" + icon.innerHTML + "</span>" +
        '<span class="site-name">' + name.trim() + "</span>";
      host.append(t);
    });
  }

  function start() { layout(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.addEventListener("load", function () { setTimeout(tiles, 50); });
})();
