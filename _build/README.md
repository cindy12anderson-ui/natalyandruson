# Build for the 3D / motion layer

```
npm install
npm run build          # writes ../js/cine.js and ../js/motion.js
node serve.mjs .. 8080   # local preview with clean URLs and the site's CSP
```
`src/cine.js` - home 3D story (Three.js). `src/motion.js` - site-wide motion (GSAP).
Add `?cine-debug` to the home URL to expose `window.__cineJump(0..1)` for testing stages.
