/*
 * Subtle depth and motion for Sunrise Tech Origin demo sites.
 *
 *   [data-hero3d]        hero wrapper: children with data-depth drift with the
 *                        pointer (desktop) and with scroll (all devices)
 *   [data-depth="0.6"]   how far a layer moves, 0..1
 *   [data-tilt]          element tilts a few degrees toward the pointer
 *   [data-rise]          fades and lifts in (with a slight 3D tip) when scrolled to
 *   [data-rise-group]    children rise one after another
 *
 * Works with pages that render content later (single-page apps): new elements
 * are picked up as they appear. Content stays visible without JavaScript and
 * for people who ask for reduced motion.
 */
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  var style = document.createElement("style");
  style.textContent =
    ":where(.sto-m [data-rise]:not(.is-in)),:where(.sto-m [data-rise-group]:not(.is-in))>*{opacity:0;transform:perspective(900px) translate3d(0,28px,0) rotateX(7deg)}" +
    ":where(.sto-m [data-rise]),:where(.sto-m [data-rise-group])>*{transform-origin:50% 100%;transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .9s cubic-bezier(.2,.7,.2,1)}" +
    ":where(.sto-m [data-hero3d]){perspective:1200px}" +
    ":where(.sto-m [data-depth],.sto-m [data-tilt]){will-change:transform;transition:transform .5s cubic-bezier(.2,.7,.2,1)}";
  document.head.appendChild(style);
  document.documentElement.classList.add("sto-m");

  function show(el) { el.classList.add("is-in"); }

  var io =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          function (entries) {
            entries.forEach(function (e) {
              if (
                e.isIntersecting &&
                (e.intersectionRatio >= 0.12 || e.intersectionRect.height >= window.innerHeight * 0.2)
              ) {
                show(e.target);
                io.unobserve(e.target);
              }
            });
          },
          { threshold: [0, 0.05, 0.12], rootMargin: "0px 0px -6% 0px" }
        )
      : null;

  function bindHero(hero) {
    var px = 0, py = 0, sy = 0, raf = 0;
    function paint() {
      raf = 0;
      hero.querySelectorAll("[data-depth]").forEach(function (l) {
        var d = parseFloat(l.getAttribute("data-depth")) || 0.3;
        l.style.transform =
          "translate3d(" + (px * 18 * d).toFixed(2) + "px," + (py * 14 * d - sy * 60 * d).toFixed(2) + "px,0)";
      });
      if (finePointer) hero.querySelectorAll("[data-tilt]").forEach(function (t) {
        t.style.transform =
          "perspective(1100px) rotateY(" + (px * 5).toFixed(2) + "deg) rotateX(" + (-py * 4 + sy * 3).toFixed(2) + "deg)";
      });
    }
    function queue() { if (!raf) raf = requestAnimationFrame(paint); }
    if (finePointer) {
      hero.addEventListener("pointermove", function (e) {
        var r = hero.getBoundingClientRect();
        px = (e.clientX - r.left) / r.width - 0.5;
        py = (e.clientY - r.top) / r.height - 0.5;
        queue();
      });
      hero.addEventListener("pointerleave", function () { px = 0; py = 0; queue(); });
    }
    function onScroll() {
      if (!hero.isConnected) { window.removeEventListener("scroll", onScroll); return; }
      var r = hero.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      sy = Math.max(0, Math.min(1, -r.top / Math.max(r.height, 1)));
      queue();
    }
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function bindTilt(card) {
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = "perspective(900px) rotateY(" + (x * 6).toFixed(2) + "deg) rotateX(" + (-y * 6).toFixed(2) + "deg)";
    });
    card.addEventListener("pointerleave", function () { card.style.transform = ""; });
  }

  function scan(root) {
    root.querySelectorAll("[data-rise-group]:not([data-m])").forEach(function (g) {
      Array.prototype.forEach.call(g.children, function (c, i) {
        c.style.transitionDelay = Math.min(i * 90, 540) + "ms";
      });
    });
    root.querySelectorAll("[data-rise]:not([data-m]),[data-rise-group]:not([data-m])").forEach(function (el) {
      el.setAttribute("data-m", "");
      if (!io || el.getBoundingClientRect().top < window.innerHeight * 0.9) {
        // Already on screen: show on the next frame so the entrance still plays.
        requestAnimationFrame(function () { requestAnimationFrame(function () { show(el); }); });
      } else {
        io.observe(el);
      }
    });
    root.querySelectorAll("[data-hero3d]:not([data-m])").forEach(function (h) {
      h.setAttribute("data-m", "");
      bindHero(h);
    });
    if (finePointer) {
      root.querySelectorAll("[data-tilt]:not([data-m])").forEach(function (c) {
        c.setAttribute("data-m", "");
        if (!c.closest("[data-hero3d]")) bindTilt(c);
      });
    }
  }

  function start() {
    scan(document);
    var pending = false;
    new MutationObserver(function () {
      if (pending) return;
      pending = true;
      requestAnimationFrame(function () { pending = false; scan(document); });
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
