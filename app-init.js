/* Runs before the page renders: enables reveal animations and forwards old #/ links to the new clean URLs. */
(function () {
  var de = document.documentElement;
  de.classList.add('js');
  // Home page: decide before first paint whether the 3D story can run (WebGL2, motion allowed).
  try {
    var path = location.pathname.replace(/\/index(\.html)?$/, '/');
    if (path === '/' && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      var c = document.createElement('canvas');
      if (window.WebGL2RenderingContext && c.getContext('webgl2')) de.classList.add('cine-ok');
    }
  } catch (e) {}
  var h = location.hash || '';
  if (h.indexOf('#/') !== 0) return;
  var p = h.slice(2).split('/').filter(Boolean);
  var old = { linear: 'the-linear-apartment', bronze: 'the-bronze-house', courtyard: 'the-courtyard-villa', sage: 'the-sage-house', levanto: 'the-levanto-house', munters: 'munters-office', ember: 'the-ember-loft', noir: 'the-noir-apartment', travertine: 'the-travertine-apartment', graphite: 'the-graphite-apartment' };
  var dest = '/';
  if (p[0] === 'projects') dest = '/projects/' + (old[p[1]] || 'the-linear-apartment');
  else if (p[0] === 'studio') dest = '/about';
  else if (p[0] === 'contact') dest = '/contact';
  else if (p[0] === 'legal') dest = '/legal' + (p[1] ? '#legal-' + p[1] : '');
  location.replace(dest);
})();
