/* Index of the open tab: a column on the left on wide screens, a drawer on phones. Built from the page's own headings
   (h2, with the h3s of the part you're in) or, in the Tracker, from the boxes. Hidden on pages that fit in about three screens.
   Open or closed on wide screens is remembered in localStorage["livingdex:index"]. */
(function () {
  "use strict";
  var KEY = "livingdex:index", wide = window.matchMedia("(min-width:1100px)"), items = [], cur = -1, drawer = false;
  var btn = document.createElement("button"), nav = document.createElement("nav"), list = document.createElement("div"), want = true;
  try { want = localStorage.getItem(KEY) !== "0"; } catch (e) { /* ignore */ }
  btn.type = "button"; btn.className = "ix-btn"; btn.textContent = "Index"; btn.setAttribute("aria-controls", "ix");
  nav.className = "ix"; nav.id = "ix"; nav.setAttribute("aria-label", "Index of this page"); list.className = "ix-list";
  nav.innerHTML = '<div class="ix-h"><b>On this page</b><button type="button" class="iconbtn" aria-label="Hide the index">✕</button></div>'; nav.appendChild(list);
  document.body.appendChild(btn); document.body.appendChild(nav);

  function under() {   // where content starts, below the sticky header (and the Tracker's sticky search)
    var t = document.querySelector(".top"), b = t ? t.getBoundingClientRect().bottom : 0, s = document.querySelector("#view-tracker:not([hidden]) .toolbar");
    if (s) { if (getComputedStyle(s).display === "contents") s = s.querySelector(".search"); b += s.offsetHeight; }
    return Math.max(0, b);
  }
  function text(h) {   // without the "24 h left" and step badges
    var c = h.cloneNode(true); c.querySelectorAll("span,button,small").forEach(function (x) { if (!/^(mon|n)$/.test(x.className)) x.remove(); });
    return (c.textContent || h.textContent).replace(/\s+/g, " ").trim();
  }
  function collect() {
    var v = document.querySelector(".view:not([hidden])"), o = []; if (!v) return o;
    var boxes = document.getElementById("boxes-sec");
    if (boxes && !boxes.hidden) o.push({ el: boxes, t: "Boxes", d: 2 });
    if (v.id === "view-tracker") {
      var at = {}; document.querySelectorAll("#boxes .slot[data-id]").forEach(function (s, i) { at[s.dataset.id] = Math.floor(i / 30) + 1; });
      var last = 0, it = null;
      v.querySelectorAll("#rows tr").forEach(function (tr) {
        var c = tr.querySelector("input[data-id]"), a = tr.querySelector("td.mon a"), b = c && at[c.dataset.id]; if (!b || !a) return;
        if (b !== last) { it = { el: tr, t: "", d: 2, b: b, from: a.textContent }; o.push(it); last = b; }
        it.t = "Box " + b + ": " + it.from + (it.from === a.textContent ? "" : " to " + a.textContent);
      });
    }
    v.querySelectorAll("h2,h3").forEach(function (h) { if (h.offsetParent && !(h.tagName === "H3" && h.textContent === "Contents")) o.push({ el: h, t: text(h), d: +h.tagName[1] }); });
    return o;
  }
  function build() {
    items = collect(); cur = -1;
    var long = items.length > 3 && document.documentElement.scrollHeight > window.innerHeight * 3;
    if (!long) { drawer = false; items = []; }
    var html = "", part = -1;
    items.forEach(function (x, i) { if (x.d === 2) part = i; x.p = part; html += '<a href="#" data-i="' + i + '" class="' + (x.d === 3 ? "sub" : "") + '">' + x.t.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</a>"; });
    if (list._h !== html) { list.innerHTML = html; list._h = html; }
    var stay = keep(); state(); stay(); mark();
  }
  function state() {
    var on = items.length > 0, show = on && (wide.matches ? want : drawer);
    document.body.classList.toggle("ix-on", show && wide.matches); document.body.classList.toggle("ix-drawer", show && !wide.matches);
    nav.hidden = !show; btn.hidden = !on || show; btn.setAttribute("aria-expanded", String(show));
  }
  function mark() {
    if (!items.length || nav.hidden) return;
    var y = under() + 24, k = 0;
    for (var i = 0; i < items.length; i++) if (items[i].el.getBoundingClientRect().top <= y) k = i;
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) k = items.length - 1;
    if (k === cur) return; cur = k;
    Array.prototype.forEach.call(list.children, function (a, i) {
      a.hidden = items[i].d === 3 && items[i].p !== items[k].p;
      if (i === k) { a.setAttribute("aria-current", "true"); } else a.removeAttribute("aria-current");
    });
    var a = list.children[k], t = a.offsetTop - list.offsetTop;
    if (t < list.scrollTop + 40 || t > list.scrollTop + list.clientHeight - 60) list.scrollTop = t - list.clientHeight / 3;
  }
  function set(show) {
    if (wide.matches) { want = show; try { localStorage.setItem(KEY, show ? "1" : "0"); } catch (e) { /* ignore */ } } else drawer = show;
    var a = keep(); state(); a(); cur = -1; mark();
    if (show) { var c = list.querySelector("[aria-current]"); if (c && !wide.matches) c.focus(); } else btn.focus({ preventScroll: true });
  }
  function keep() {   // the page gets wider or narrower: stay at the same spot
    var v = document.querySelector(".view:not([hidden])"), y = under(), el = null, r = null;
    function look(p) { return Array.prototype.some.call(p ? p.children : [], function (c) { r = c.getBoundingClientRect(); if (r.height && r.bottom > y + 1) { el = c; return true; } }); }
    if (v && v.id === "view-tracker") look(document.getElementById("rows")); else if (v) look(v.querySelector("article"));
    var top = r && r.top, part = r && r.height && top < y ? (y - top) / r.height : 0;
    return function () { if (!el || window.scrollY < 40) return; var q = el.getBoundingClientRect(); window.scrollBy(0, q.top + part * (q.height - r.height) - top); };
  }
  list.addEventListener("click", function (e) {
    var a = e.target.closest("a"); if (!a) return; e.preventDefault();
    var el = items[+a.dataset.i].el, go = function () { window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - under() - 8); };
    if (!wide.matches) { drawer = false; state(); }
    go(); requestAnimationFrame(function () { go(); mark(); });
  });
  btn.addEventListener("click", function () { set(true); });
  nav.querySelector("button").addEventListener("click", function () { set(false); });
  document.addEventListener("click", function (e) { if (drawer && !wide.matches && !e.target.closest(".ix,.ix-btn")) { drawer = false; state(); } });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drawer && !wide.matches) set(false); });
  var t1 = null, t2 = null;
  function later() { clearTimeout(t1); t1 = setTimeout(build, 150); }
  new MutationObserver(later).observe(document.querySelector("main"), { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
  window.addEventListener("resize", later);
  window.addEventListener("scroll", function () { if (!t2) t2 = requestAnimationFrame(function () { t2 = null; mark(); }); }, { passive: true });
  build();
})();
