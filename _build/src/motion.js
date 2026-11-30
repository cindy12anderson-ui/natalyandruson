/*
 * Site-wide motion: headline word reveals, image clip reveals, cinematic parallax,
 * gentle 3D tilt on project tiles, project-cover entrance, contact page sequence and
 * the "write to the studio" composer. Everything is skipped when the visitor prefers
 * reduced motion; content is always present in the HTML without JavaScript.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

(function () {
  const de = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const EASE = 'expo.out';

  /* ---------------- Contact composer (works with or without motion) ---------------- */
  initComposer();

  /* ---------------- Project index: centre the active project in the mobile scroller ---------------- */
  const activeTab = document.querySelector('.proj-tab.active');
  if (activeTab) {
    const bar = activeTab.parentElement;
    if (bar.scrollWidth > bar.clientWidth) bar.scrollLeft = activeTab.offsetLeft - (bar.clientWidth - activeTab.offsetWidth) / 2;
  }

  if (reduce) return;
  de.classList.add('motion');

  /* ---------------- Split headings into masked words ---------------- */
  function splitWords(el) {
    if (el.__split) return [];
    el.__split = true;
    const out = [];
    const walk = (node) => {
      Array.prototype.slice.call(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const parts = n.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement('span');
            w.className = 'w';
            const i = document.createElement('span');
            i.className = 'wi';
            i.textContent = part;
            w.appendChild(i);
            frag.appendChild(w);
            out.push(i);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && !n.classList.contains('sr-only')) {
          walk(n);
        }
      });
    };
    walk(el);
    return out;
  }

  const headSel = '.intro-h, .masonry-h, .ed-title, .contact-h, .studio-banner-name, .legal-h1, .cta-band-text, .studio-approach-lead, .next-proj-title, .cine-cap-title';
  $$(headSel).forEach((el) => {
    const words = splitWords(el);
    if (!words.length) return;
    if (el.classList.contains('cine-cap-title')) return; // driven by the 3D story
    el.classList.add('split');
    const atTop = el.getBoundingClientRect().top < window.innerHeight;
    gsap.fromTo(words, { yPercent: 115, rotate: 2.5 }, {
      yPercent: 0, rotate: 0, duration: 1.5, ease: EASE, stagger: 0.07,
      delay: atTop ? 0.25 : 0,
      scrollTrigger: atTop ? undefined : { trigger: el, start: 'top 88%', once: true }
    });
  });

  /* ---------------- Eyebrows and short labels: tracking-in ---------------- */
  $$('.ed-eyebrow, .contact-eyebrow, .studio-col-eyebrow, .teaser-label, .strip-cap-eyebrow, .studio-banner-role, .masonry-sub').forEach((el) => {
    gsap.fromTo(el, { opacity: 0, letterSpacing: '0.5em' }, {
      opacity: 1, letterSpacing: getComputedStyle(el).letterSpacing, duration: 1.8, ease: EASE,
      clearProps: 'letterSpacing,opacity',
      scrollTrigger: { trigger: el, start: 'top 92%', once: true }
    });
  });

  /* ---------------- Gold rules that draw themselves ---------------- */
  $$('.studio-banner-dash').forEach((el) => {
    gsap.fromTo(el, { scaleX: 0 }, { scaleX: 1, duration: 1.6, ease: EASE, delay: 0.3 });
  });
  $$('.cta-band').forEach((el) => {
    const line = document.createElement('span');
    line.className = 'cta-line';
    line.setAttribute('aria-hidden', 'true');
    el.appendChild(line);
    gsap.fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 2, ease: 'power3.inOut', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
  });

  /* ---------------- Cinematic parallax on full-bleed images ---------------- */
  const par = (el, img, amt, scale) => {
    gsap.set(img, { scale: scale, transformOrigin: '50% 50%' });
    gsap.fromTo(img, { yPercent: -amt }, {
      yPercent: amt, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 }
    });
  };
  $$('.strip').forEach((el) => par(el, el.querySelector('img'), 7, 1.18));
  $$('.next-proj-media').forEach((el) => par(el, el.querySelector('img'), 8, 1.2));
  $$('.strip-cap').forEach((el) => {
    gsap.fromTo(el, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1.6, ease: EASE, scrollTrigger: { trigger: el, start: 'top 95%', once: true } });
  });

  /* ---------------- Home: project tiles (clip reveal + depth tilt) ---------------- */
  const tiles = $$('.bento .b-item');
  if (tiles.length) {
    gsap.set(tiles, { clipPath: 'inset(100% 0% 0% 0%)' });
    gsap.set(tiles.map((t) => t.querySelector('img')), { scale: 1.25 });
    ScrollTrigger.create({
      trigger: '.bento', start: 'top 85%', once: true,
      onEnter: () => {
        gsap.to(tiles, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', stagger: 0.12, clearProps: 'clipPath' });
        gsap.to(tiles.map((t) => t.querySelector('img')), { scale: 1, duration: 2.2, ease: EASE, stagger: 0.12, clearProps: 'transform,scale' });
      }
    });
  }
  if (fine) $$('.b-item').forEach(tilt);

  function tilt(el) {
    const sheen = document.createElement('span');
    sheen.className = 'tilt-sheen';
    sheen.setAttribute('aria-hidden', 'true');
    el.appendChild(sheen);
    el.classList.add('tilt');
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.9, ease: 'power3.out' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.9, ease: 'power3.out' });
    gsap.set(el, { transformPerspective: 1100 });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      ry(x * 5);
      rx(-y * 5);
      sheen.style.background = 'radial-gradient(600px circle at ' + ((x + 0.5) * 100).toFixed(1) + '% ' + ((y + 0.5) * 100).toFixed(1) + '%, rgba(255,246,228,.22), transparent 45%)';
    });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }

  /* ---------------- Disciplines (About) ---------------- */
  const disc = $$('.disciplines li');
  if (disc.length) {
    gsap.fromTo(disc, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1.4, ease: EASE, stagger: 0.14, scrollTrigger: { trigger: '.disciplines', start: 'top 92%', once: true } });
  }

  /* ---------------- About portrait: curtain reveal + parallax ---------------- */
  $$('.studio-split-img').forEach((el) => {
    const img = el.querySelector('img');
    gsap.fromTo(el, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.8, ease: 'expo.inOut', delay: 0.2, clearProps: 'clipPath' });
    gsap.fromTo(img, { scale: 1.2 }, { scale: 1, duration: 2.6, ease: EASE, delay: 0.2 });
  });

  /* ---------------- Project pages: immersive cover + gallery ---------------- */
  const cover = document.querySelector('.ed-cover');
  if (cover) {
    const img = cover.querySelector('img');
    const tl = gsap.timeline({ delay: 0.1 });
    tl.fromTo(cover, { clipPath: 'inset(9% 14% 9% 14%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.9, ease: 'expo.inOut', clearProps: 'clipPath' })
      .fromTo(img, { scale: 1.16, opacity: 0.0 }, { scale: 1, opacity: 1, duration: 2.6, ease: EASE }, 0);
    gsap.to(img, {
      yPercent: 10, ease: 'none',
      scrollTrigger: { trigger: cover, start: 'top top', end: 'bottom top', scrub: 0.6 }
    });
  }
  $$('.ed-specs > div').forEach((el, i) => {
    gsap.fromTo(el, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 1.4, ease: EASE, delay: i * 0.12, scrollTrigger: { trigger: el, start: 'top 94%', once: true } });
  });
  $$('.ed-desc').forEach((el) => {
    gsap.fromTo(el, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1.6, ease: EASE, scrollTrigger: { trigger: el, start: 'top 94%', once: true } });
  });
  const gItems = $$('.ed-gallery-item');
  if (gItems.length) {
    gsap.set(gItems, { clipPath: 'inset(18% 0% 0% 0%)', opacity: 0, y: 50 });
    ScrollTrigger.batch(gItems, {
      start: 'top 94%', once: true,
      onEnter: (batch) => {
        gsap.to(batch, { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, y: 0, duration: 1.5, ease: EASE, stagger: 0.12, clearProps: 'clipPath,transform' });
        gsap.fromTo(batch.map((b) => b.querySelector('img')), { scale: 1.18 }, { scale: 1, duration: 2.2, ease: EASE, stagger: 0.12, clearProps: 'transform,scale' });
      }
    });
  }
  // active project tab glides into view on small screens


  /* ---------------- Contact: luxury ending sequence ---------------- */
  const cm = document.querySelector('.contact-media');
  if (cm) {
    const img = cm.querySelector('img');
    const tl = gsap.timeline({ delay: 0.05 });
    tl.fromTo(cm, { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.8, ease: 'expo.inOut', clearProps: 'clipPath' })
      .fromTo(img, { scale: 1.22 }, { scale: 1, duration: 3.2, ease: EASE }, 0.1)
      .fromTo('.contact-p', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1.4, ease: EASE }, 0.9)
      .fromTo('.contact-card', { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 1.4, ease: EASE, stagger: 0.1, clearProps: 'transform' }, 1.0)
      .fromTo('.contact-cards', { '--rule': 0 }, { '--rule': 1, duration: 1.6, ease: 'power3.inOut' }, 0.9);
    const comp = document.querySelector('.composer');
    if (comp && !comp.hidden) {
      gsap.fromTo(comp, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1.6, ease: EASE, scrollTrigger: { trigger: comp, start: 'top 95%', once: true } });
    }
  }

  window.addEventListener('load', () => ScrollTrigger.refresh());

  /* ================================================================= */
  function initComposer() {
    const form = document.getElementById('composer-form');
    if (!form) return;
    const wrap = form.closest('.composer');
    wrap.hidden = false;
    const done = wrap.querySelector('.composer-done');
    const again = wrap.querySelector('.composer-again');
    const setErr = (field, msg) => {
      const out = document.getElementById(field.id + '-err');
      field.setAttribute('aria-invalid', msg ? 'true' : 'false');
      field.closest('.field').classList.toggle('is-invalid', !!msg);
      if (out) out.textContent = msg;
    };
    ['name', 'message'].forEach((n) => form.elements[n].addEventListener('input', (ev) => {
      if (ev.target.value.trim()) setErr(ev.target, '');
    }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = form.elements.name.value.trim();
      const msg = form.elements.message.value.trim();
      setErr(form.elements.name, name ? '' : 'Please add your name.');
      setErr(form.elements.message, msg ? '' : 'Please add a few words about the project.');
      if (!name || !msg) {
        (!name ? form.elements.name : form.elements.message).focus();
        return;
      }
      const type = form.elements.type.value;
      const loc = form.elements.location.value.trim();
      const subject = 'New Project Enquiry' + (type ? ' - ' + type : '');
      const body = [
        'Name: ' + name,
        type ? 'Project: ' + type : '',
        loc ? 'Location: ' + loc : '',
        '',
        msg
      ].filter((l, i, a) => l !== '' || (i > 0 && a[i - 1] !== '')).join('\n');
      const href = 'mailto:natalyandruson@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      wrap.classList.add('is-sent');
      setTimeout(() => {
        done.hidden = false;
        const hd = done.querySelector('.composer-done-h');
        hd.setAttribute('tabindex', '-1');
        hd.focus();
      }, reduce ? 0 : 700);
      window.location.href = href;
    });
    if (again) again.addEventListener('click', () => {
      wrap.classList.remove('is-sent');
      done.hidden = true;
      form.elements.name.focus();
    });
  }
})();
