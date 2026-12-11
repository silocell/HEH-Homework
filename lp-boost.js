/* Launchpad: ideas borrowed from apps people already know, drawn in the Launchpad style.
   Google Classroom: a "Due soon" card at the top, and To do / Missing / Done in the planner,
                     grouped by when it's due.
   Notion:           Ctrl+K quick find, "Jump back in" recents, pin and drag your apps into order.
   Duolingo:         a month calendar of the days you finished homework. A missed day is shown
                     kindly: research on habits finds one missed day hardly matters.
   Phones:           a bottom tab bar, like an app. */
(function () {
  "use strict";
  var dash = document.getElementById("dash");
  if (!dash || !document.getElementById("todoList")) return;

  function $(id) { return document.getElementById(id); }
  function read(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function today() { return iso(new Date()); }
  function items() { try { return (window.getLocal ? window.getLocal() : []).filter(function (i) { return i.pending !== "delete"; }); } catch (e) { return []; } }
  function svg(p, w) { return '<svg viewBox="0 0 24 24" width="' + (w || 18) + '" height="' + (w || 18) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; }
  var IC = {
    cal: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.2v.1"/>',
    pin: '<path d="M9 4h6l-1 5 3 3H7l3-3zM12 12v8"/>',
    grip: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
    home: '<path d="M4 11l8-6 8 6v9H4z"/><path d="M10 20v-5h4v5"/>',
    list: '<path d="M9 7h11M9 12h11M9 17h11"/><path d="M4 7l1 1 2-2M4 12l1 1 2-2M4 17l1 1 2-2"/>',
    find: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
    play: '<rect x="3" y="7" width="18" height="11" rx="4"/><path d="M8 11v3M6.5 12.5h3M15.5 12h.1M17.5 14h.1"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    check: '<path d="M5 12l5 5 9-10"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
  };

  /* ---------- 1. Planner: To do / Missing / Done, grouped (Classroom) ---------- */
  var tab = read("lp.todoTab", "todo");
  function groupOf(due) {
    if (!due) return "No due date";
    var t = today(); if (due < t) return "Missing";
    if (due === t) return "Today";
    var d = new Date(due + "T12:00:00"), n = new Date(t + "T12:00:00");
    var days = Math.round((d - n) / 864e5), dow = (n.getDay() + 6) % 7;
    if (days === 1) return "Tomorrow";
    if (days <= 6 - dow) return "This week";
    if (days <= 13 - dow) return "Next week";
    return "Later";
  }
  function planner() {
    var list = $("todoList"); if (!list) return;
    var all = items(), t = today();
    var miss = all.filter(function (i) { return !i.done && i.due && i.due < t; }).length;
    var todo = all.filter(function (i) { return !i.done && !(i.due && i.due < t); }).length;
    var done = all.filter(function (i) { return i.done; }).length;
    var bar = $("lpTabs");
    if (!bar) {
      bar = document.createElement("div"); bar.id = "lpTabs"; bar.className = "lp-tabs"; bar.setAttribute("role", "tablist"); bar.setAttribute("aria-label", "Homework");
      list.parentNode.insertBefore(bar, list);
      bar.addEventListener("click", function (e) {
        var b = e.target.closest("[data-t]"); if (!b) return;
        tab = b.getAttribute("data-t"); save("lp.todoTab", tab); planner();
      });
    }
    function tb(k, label, n) { return '<button role="tab" data-t="' + k + '" aria-selected="' + (tab === k) + '"' + (k === "missing" && n ? ' class="warn"' : "") + ">" + label + (n ? " <b>" + n + "</b>" : "") + "</button>"; }
    bar.innerHTML = tb("todo", "To do", todo) + tb("missing", "Missing", miss) + tb("done", "Done", done);
    /* show only this tab's rows and put a heading above each group */
    [].slice.call(list.querySelectorAll(".lp-group")).forEach(function (g) { g.remove(); });
    var rows = [].slice.call(list.querySelectorAll(".todo-item")), last = "", shown = 0;
    rows.forEach(function (li) {
      var due = li.getAttribute("data-due") || "", isDone = li.classList.contains("done");
      var g = groupOf(due), inTab = tab === "done" ? isDone : !isDone && (tab === "missing" ? g === "Missing" : g !== "Missing");
      li.hidden = !inTab;
      if (!inTab) return;
      shown++;
      if (tab !== "done" && g !== last) {
        var h = document.createElement("li"); h.className = "lp-group" + (g === "Missing" ? " warn" : ""); h.setAttribute("aria-hidden", "true"); h.textContent = g;
        list.insertBefore(h, li); last = g;
      }
    });
    var empty = $("lpTabEmpty");
    if (!empty) { empty = document.createElement("p"); empty.id = "lpTabEmpty"; empty.className = "lp-empty"; list.parentNode.insertBefore(empty, list.nextSibling); }
    empty.hidden = !!shown || !rows.length;
    empty.textContent = tab === "missing" ? "Nothing missing. Nice work." : tab === "done" ? "Tick something off and it shows up here." : "Nothing left to do. Add what's due next.";
    dueSoon(); calendar();
  }
  if (typeof window.renderTodos === "function") {
    var orig = window.renderTodos;
    window.renderTodos = function () { var r = orig.apply(this, arguments); try { planner(); } catch (e) {} return r; };
  }

  /* ---------- 2. Due soon card at the top (Classroom homepage) ---------- */
  function dueSoon() {
    var all = items(), t = today();
    var up = all.filter(function (i) { return !i.done && i.due && i.due >= t; }).sort(function (a, b) { return a.due < b.due ? -1 : 1; });
    var miss = all.filter(function (i) { return !i.done && i.due && i.due < t; });
    var card = $("lpDue");
    if (!card) {
      card = document.createElement("section"); card.id = "lpDue"; card.className = "lp-due"; card.setAttribute("aria-label", "Due soon");
      var after = document.querySelector("#dash .greeting");
      after.parentNode.insertBefore(card, after.nextSibling);
      card.addEventListener("click", function (e) {
        var go = e.target.closest("[data-go]"); if (!go) return;
        tab = go.getAttribute("data-go"); save("lp.todoTab", tab); planner();
        var p = $("todoList").closest(".panel"); p.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
    if (!all.length) { card.hidden = true; return; }
    card.hidden = false;
    var rows = up.slice(0, 5).map(function (i) {
      var w = window.dueWord ? window.dueWord(i.due) : i.due, soon = w === "Today" || w === "Tomorrow";
      return '<li><span class="lp-dot' + (soon ? " soon" : "") + '"></span><span class="lp-t">' + esc(i.text) + '</span><span class="lp-w' + (soon ? " soon" : "") + '">' + esc(w) + "</span></li>";
    }).join("");
    card.innerHTML = '<div class="lp-due-h"><span class="lp-ic">' + svg(IC.cal) + "</span><h3>Due soon</h3>" +
      (miss.length ? '<button class="lp-miss" data-go="missing">' + svg(IC.alert, 15) + miss.length + " missing</button>" : "") +
      '<button class="lp-all" data-go="todo">See all ' + svg(IC.arrow, 15) + "</button></div>" +
      (rows ? '<ul class="lp-due-list">' + rows + "</ul>" : '<p class="lp-none">Nothing with a date coming up. Write the day in, like "maths p42 friday".</p>');
  }

  /* ---------- 3. Homework calendar (Duolingo, kinder) ---------- */
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (!t || t.type !== "checkbox" || !t.closest || !t.closest("#todoList") || !t.checked) return;
    var days = read("hl.x.doneDays", []);
    if (days.indexOf(today()) < 0) { days.push(today()); save("hl.x.doneDays", days.slice(-400)); }
  }, true);
  function streakOf(set) {
    /* a streak keeps going through one rest day in a row, so a single missed day doesn't wipe it */
    var n = 0, d = new Date(), gap = 0;
    if (!set[iso(d)]) d.setDate(d.getDate() - 1);
    for (var guard = 0; guard < 400; guard++) {
      if (set[iso(d)]) { n++; gap = 0; } else if (++gap > 1) break;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }
  var calMonth = 0;
  function calendar() {
    var panel = $("todoList").closest(".panel"), box = $("lpCal");
    if (!box) {
      box = document.createElement("div"); box.id = "lpCal"; box.className = "lp-cal";
      panel.appendChild(box);
      box.addEventListener("click", function (e) { var b = e.target.closest("[data-m]"); if (b) { calMonth += +b.getAttribute("data-m"); if (calMonth > 0) calMonth = 0; calendar(); } });
    }
    var days = read("hl.x.doneDays", []), set = {};
    days.forEach(function (d) { set[d] = true; });
    var now = new Date(), first = new Date(now.getFullYear(), now.getMonth() + calMonth, 1);
    var lead = (first.getDay() + 6) % 7, count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), t = today();
    var cells = "", inMonth = 0;
    for (var i = 0; i < lead; i++) cells += "<i></i>";
    for (var dd = 1; dd <= count; dd++) {
      var k = iso(new Date(first.getFullYear(), first.getMonth(), dd)), on = !!set[k];
      if (on) inMonth++;
      cells += '<i class="' + (on ? "on" : "") + (k === t ? " now" : "") + (k > t ? " later" : "") + '" title="' + k + (on ? ": homework done" : "") + '">' + dd + "</i>";
    }
    var streak = streakOf(set), best = read("lp.bestStreak", 0);
    if (streak > best) { best = streak; save("lp.bestStreak", best); }
    var line = !days.length ? "Tick off homework and the day lights up here."
      : !set[t] && set[iso(new Date(Date.now() - 864e5))] ? "Tick something off today to keep it going. Missing one day won't break it."
      : set[t] ? "Today's done." : "A fresh start counts too. Tick one thing off.";
    box.innerHTML = '<div class="lp-cal-h"><b>' + first.toLocaleDateString("en-GB", { month: "long", year: "numeric" }) + "</b>" +
      '<span class="lp-cal-nav"><button data-m="-1" aria-label="Previous month">' + svg('<path d="M15 6l-6 6 6 6"/>', 16) + "</button>" +
      '<button data-m="1" aria-label="Next month"' + (calMonth >= 0 ? " disabled" : "") + ">" + svg('<path d="M9 6l6 6-6 6"/>', 16) + "</button></span></div>" +
      '<div class="lp-stats"><span><b>' + streak + "</b> day streak</span><span><b>" + best + "</b> best</span><span><b>" + inMonth + "</b> this month</span></div>" +
      '<div class="lp-week">' + ["M", "T", "W", "T", "F", "S", "S"].map(function (x) { return "<span>" + x + "</span>"; }).join("") + "</div>" +
      '<div class="lp-grid">' + cells + '</div><p class="lp-cal-line">' + line + "</p>";
  }

  /* ---------- 4. Your apps: pin, drag into order, jump back in (Notion) ---------- */
  var cards = [].slice.call(dash.querySelectorAll(":scope > .playcard"));
  var host = cards.length ? cards[0].parentNode : null;
  function cardName(c) { var s = c.querySelector("strong"); return s ? s.textContent.trim() : c.id; }
  function cardHref(c) { if (c.href) return c.href; var a = c.querySelector("a.stretch,a.playgo,a"); return a ? a.href : ""; }
  function applyOrder() {
    if (!host) return;
    var order = read("lp.cardOrder", []), pins = read("lp.pins", []);
    var anchor = cards[0].previousElementSibling;
    var sorted = cards.slice().sort(function (a, b) {
      var pa = pins.indexOf(a.id) >= 0 ? 0 : 1, pb = pins.indexOf(b.id) >= 0 ? 0 : 1;
      if (pa !== pb) return pa - pb;
      var ia = order.indexOf(a.id), ib = order.indexOf(b.id);
      return (ia < 0 ? 999 + cards.indexOf(a) : ia) - (ib < 0 ? 999 + cards.indexOf(b) : ib);
    });
    var ref = anchor ? anchor.nextSibling : host.firstChild;
    sorted.forEach(function (c) { host.insertBefore(c, ref); ref = c.nextSibling; c.classList.toggle("lp-pinned", pins.indexOf(c.id) >= 0); });
    cards = sorted;
  }
  function appsHead() {
    if (!host || $("lpAppsHead")) return;
    var h = document.createElement("div"); h.id = "lpAppsHead"; h.className = "lp-apps-head";
    h.innerHTML = '<h3>Your apps</h3><div id="lpRecent" class="lp-recent" aria-label="Jump back in"></div><button type="button" class="ghost-btn" id="lpArrange" aria-pressed="false">Arrange</button>';
    host.insertBefore(h, cards[0]);
    $("lpArrange").addEventListener("click", function () {
      var on = !dash.classList.contains("lp-arranging");
      dash.classList.toggle("lp-arranging", on); this.setAttribute("aria-pressed", on); this.textContent = on ? "Done" : "Arrange";
    });
  }
  function recents() {
    var box = $("lpRecent"); if (!box) return;
    var r = read("lp.recent", []).filter(function (x) { return Date.now() - x.t < 14 * 864e5; }).slice(0, 4);
    box.innerHTML = r.length ? '<span class="lp-rl">Jump back in</span>' + r.map(function (x) { return '<a href="' + esc(x.href) + '">' + svg(IC.clock, 14) + esc(x.name) + "</a>"; }).join("") : "";
  }
  function arrangeControls() {
    cards.forEach(function (c) {
      if (c.querySelector(".lp-ctl")) return;
      var k = document.createElement("span"); k.className = "lp-ctl";
      k.innerHTML = '<button type="button" class="lp-grip" aria-label="Drag ' + esc(cardName(c)) + '">' + svg(IC.grip) + "</button>" +
        '<button type="button" data-mv="-1" aria-label="Move ' + esc(cardName(c)) + ' up">' + svg(IC.up, 16) + "</button>" +
        '<button type="button" data-mv="1" aria-label="Move ' + esc(cardName(c)) + ' down">' + svg(IC.down, 16) + "</button>" +
        '<button type="button" data-pin aria-label="Pin ' + esc(cardName(c)) + ' to the top">' + svg(IC.pin, 16) + "</button>";
      c.appendChild(k);
      k.addEventListener("click", function (e) {
        e.preventDefault(); e.stopPropagation();
        var b = e.target.closest("button"); if (!b) return;
        if (b.hasAttribute("data-pin")) {
          var pins = read("lp.pins", []), at = pins.indexOf(c.id);
          if (at >= 0) pins.splice(at, 1); else pins.unshift(c.id);
          save("lp.pins", pins);
        } else if (b.hasAttribute("data-mv")) {
          var i = cards.indexOf(c), j = i + +b.getAttribute("data-mv");
          if (j < 0 || j >= cards.length) return;
          var o = cards.map(function (x) { return x.id; }); o.splice(j, 0, o.splice(i, 1)[0]); save("lp.cardOrder", o);
        }
        applyOrder(); b = c.querySelector('[data-mv="' + (b.getAttribute("data-mv") || "") + '"]'); if (b) b.focus();
      });
      /* drag by the grip: pointer events work with a finger on the iPad as well as a mouse */
      var grip = k.querySelector(".lp-grip");
      grip.addEventListener("pointerdown", function (e) {
        e.preventDefault(); grip.setPointerCapture(e.pointerId); c.classList.add("lp-drag");
        function move(ev) {
          var over = document.elementFromPoint(ev.clientX, ev.clientY), tgt = over && over.closest(".playcard");
          if (!tgt || tgt === c || cards.indexOf(tgt) < 0) return;
          var r = tgt.getBoundingClientRect(), afterIt = ev.clientY > r.top + r.height / 2;
          host.insertBefore(c, afterIt ? tgt.nextSibling : tgt);
        }
        function up() {
          grip.removeEventListener("pointermove", move); grip.removeEventListener("pointerup", up); grip.removeEventListener("pointercancel", up);
          c.classList.remove("lp-drag");
          cards = [].slice.call(host.querySelectorAll(":scope > .playcard"));
          save("lp.cardOrder", cards.map(function (x) { return x.id; }));
        }
        grip.addEventListener("pointermove", move); grip.addEventListener("pointerup", up); grip.addEventListener("pointercancel", up);
      });
    });
  }
  dash.addEventListener("click", function (e) {
    var a = e.target.closest("a[href]"); if (!a || dash.classList.contains("lp-arranging")) return;
    var card = a.closest(".playcard"); if (!card || cards.indexOf(card) < 0) return;
    var name = a.closest(".suiteapps") ? (a.getAttribute("aria-label") || a.textContent.trim() || cardName(card)) : cardName(card);
    var r = read("lp.recent", []).filter(function (x) { return x.href !== a.href; });
    r.unshift({ name: name, href: a.href, t: Date.now() }); save("lp.recent", r.slice(0, 8));
  });
  dash.addEventListener("click", function (e) { if (dash.classList.contains("lp-arranging") && e.target.closest(".playcard") && !e.target.closest(".lp-ctl")) e.preventDefault(); }, true);

  /* ---------- 5. Ctrl+K quick find (Notion) ---------- */
  function findList() {
    var out = [];
    cards.forEach(function (c) { out.push({ name: cardName(c), kind: "App", href: cardHref(c) }); });
    [].slice.call(dash.querySelectorAll(".suiteapps a")).forEach(function (a) {
      var n = a.getAttribute("aria-label") || a.title || a.textContent.trim() || a.pathname.split("/").filter(Boolean).pop();
      out.push({ name: n.charAt(0).toUpperCase() + n.slice(1), kind: "App", href: a.href });
    });
    [].slice.call(document.querySelectorAll("#dash .tiles a[href], #dash .tile[href]")).forEach(function (a) {
      var n = (a.getAttribute("aria-label") || a.textContent || "").trim(); if (n) out.push({ name: n, kind: "Site", href: a.href });
    });
    items().forEach(function (i) { if (!i.done) out.push({ name: i.text, kind: "Homework", run: function () { tab = i.due && i.due < today() ? "missing" : "todo"; save("lp.todoTab", tab); planner(); $("todoList").closest(".panel").scrollIntoView({ behavior: "smooth" }); } }); });
    out.push({ name: "Add homework", kind: "Do", key: "", run: function () { var p = $("todoInput"); p.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(function () { p.focus(); }, 300); } });
    out.push({ name: "Search revision sites", kind: "Do", run: function () { $("searchInput").focus(); } });
    out.push({ name: "Switch light or dark", kind: "Do", run: function () { $("themeBtn").click(); } });
    out.push({ name: "Arrange your apps", kind: "Do", run: function () { $("lpArrange").click(); $("lpAppsHead").scrollIntoView({ behavior: "smooth" }); } });
    return out;
  }
  function finder() {
    if ($("lpFind")) { $("lpFind").remove(); return; }
    var all = findList(), sel = 0, shown = all;
    var d = document.createElement("div"); d.id = "lpFind"; d.className = "lp-find"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Quick find");
    d.innerHTML = '<div class="lp-find-box"><div class="lp-find-in">' + svg(IC.find) + '<input id="lpFindIn" placeholder="Find an app, a site or your homework" autocomplete="off" aria-label="Find"></div><ul id="lpFindList" role="listbox"></ul><p class="lp-find-foot"><kbd>Ctrl</kbd> <kbd>K</kbd> opens this anywhere on the Launchpad</p></div>';
    document.body.appendChild(d);
    function draw() {
      var q = $("lpFindIn").value.trim().toLowerCase();
      shown = (q ? all.filter(function (x) { return x.name.toLowerCase().indexOf(q) >= 0; }) : all.filter(function (x) { return x.kind !== "Site"; })).slice(0, 9);
      if (!q) { var rec = read("lp.recent", []).slice(0, 3).map(function (x) { return { name: x.name, kind: "Recent", href: x.href }; }); shown = rec.concat(shown).slice(0, 9); }
      sel = Math.min(sel, Math.max(0, shown.length - 1));
      $("lpFindList").innerHTML = shown.length ? shown.map(function (x, i) { return '<li role="option" data-i="' + i + '" aria-selected="' + (i === sel) + '"><span>' + esc(x.name) + "</span><em>" + x.kind + "</em></li>"; }).join("") : '<li class="none">Nothing called that. Press Enter to search the web for it.</li>';
    }
    function run(i) {
      var x = shown[i], q = $("lpFindIn").value.trim(); d.remove();
      if (!x) { if (q) { $("searchInput").value = q; $("searchForm").requestSubmit ? $("searchForm").requestSubmit() : $("searchForm").submit(); } return; }
      if (x.run) x.run(); else if (x.href) location.href = x.href;
    }
    draw();
    $("lpFindIn").addEventListener("input", function () { sel = 0; draw(); });
    $("lpFindIn").addEventListener("keydown", function (e) {
      var n = Math.max(1, shown.length);
      if (e.key === "ArrowDown") { sel = (sel + 1) % n; draw(); e.preventDefault(); }
      else if (e.key === "ArrowUp") { sel = (sel - 1 + n) % n; draw(); e.preventDefault(); }
      else if (e.key === "Enter") { run(sel); e.preventDefault(); }
      else if (e.key === "Escape") d.remove();
    });
    $("lpFindList").addEventListener("click", function (e) { var li = e.target.closest("[data-i]"); if (li) run(+li.getAttribute("data-i")); });
    d.addEventListener("click", function (e) { if (e.target === d) d.remove(); });
    $("lpFindIn").focus();
  }
  document.addEventListener("keydown", function (e) {
    if (dash.hidden) return;
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K" || e.key === "p" || e.key === "P")) { e.preventDefault(); finder(); }
  });

  /* ---------- 6. Phone tab bar ---------- */
  function tabbar() {
    if ($("lpTabbar")) return;
    var n = document.createElement("nav"); n.id = "lpTabbar"; n.className = "lp-tabbar"; n.setAttribute("aria-label", "Launchpad");
    function b(k, label, ic) { return '<button type="button" data-k="' + k + '">' + svg(ic, 22) + "<span>" + label + "</span></button>"; }
    n.innerHTML = b("home", "Home", IC.home) + b("todo", "Homework", IC.list) + b("find", "Find", IC.find) + b("play", "Games", IC.play);
    document.body.appendChild(n);
    n.addEventListener("click", function (e) {
      var k = (e.target.closest("[data-k]") || {}).getAttribute && e.target.closest("[data-k]").getAttribute("data-k");
      if (k === "home") scrollTo({ top: 0, behavior: "smooth" });
      if (k === "todo") $("todoList").closest(".panel").scrollIntoView({ behavior: "smooth", block: "start" });
      if (k === "find") finder();
      if (k === "play") location.href = "https://play.civilinitiatives.org/";
    });
  }

  function start() {
    applyOrder(); appsHead(); recents(); arrangeControls(); tabbar();
    try { planner(); } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.LPBoost = { planner: planner, finder: finder };
})();
