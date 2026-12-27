const still = matchMedia('(prefers-reduced-motion: reduce)');
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const out = x => 1 - Math.pow(1 - x, 3);

/** Runs step(0...1) over ms. Returns a function that stops it. */
function tween(ms, step, ease = out) {
  if (still.matches) { step(1); return () => {}; }
  let id, start;
  const tick = now => { start ??= now; const x = Math.min(1, (now - start) / ms); step(ease(x)); if (x < 1) id = requestAnimationFrame(tick); };
  id = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(id);
}
/** Calls fn once, the first time the element is on screen. */
function once(el, fn, threshold = 0.2) {
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold });
  io.observe(el);
}

// Entrances
$$('.rise').forEach(el => once(el, () => el.classList.add('in'), 0.1));

// Folds: the bright edge slides in from the right, then drifts a little as you scroll
$$('[data-grain=fold]').forEach(canvas => {
  const g = new Grain(canvas), box = canvas.parentElement;
  let open = 0, shown = false;
  const place = () => {
    const rest = +(innerWidth <= 860 ? canvas.dataset.edgeNarrow : canvas.dataset.edge);
    const r = box.getBoundingClientRect();
    const drift = still.matches ? 0 : Math.max(-1, Math.min(1, r.top / innerHeight)) * 0.07;
    g.edge = Math.min(0.995, rest + (1 - open) * 0.28 + drift);
    g.draw();
  };
  once(box, () => { shown = true; tween(1500, x => { open = x; place(); }, x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)); }, 0.05);
  place();
  let near = true;
  new IntersectionObserver(es => { near = es[0].isIntersecting; }).observe(box);
  addEventListener('scroll', () => { if (near && shown) place(); }, { passive: true });
  addEventListener('resize', place);
});

// Grade calculator. Same constants and cutoffs as the app (Emissions.swift).
const FUELS = {
  gas: { name: 'Miles per gallon', kg: 8.887, min: 12, max: 60, step: 1, start: 28 },
  hybrid: { name: 'Miles per gallon', kg: 8.887, min: 25, max: 70, step: 1, start: 48 },
  ev: { name: 'Miles per kWh', kg: 0.386, min: 2, max: 5, step: 0.1, start: 3.5 },
};
const AVERAGE = 383;
const GRADES = [[0.6, 'A', 'Well below average CO₂'], [0.85, 'B', 'Below average CO₂'], [1.1, 'C', 'About average CO₂'], [1.4, 'D', 'Above average CO₂'], [Infinity, 'F', 'Well above average CO₂']];
const eco = $('#eco'), mi = $('#mi'), ring = new Grain($('[data-grain=ring]'));
const ringBox = $('.ring'); ringBox.classList.toggle('flat', !ring.gl);
let fuel = 'gas', letter = 'B', stop = () => {}, seen = false;

function update() {
  const f = FUELS[fuel], kg = mi.value / eco.value * f.kg;
  const [, grade, words] = GRADES.find(([limit]) => kg / AVERAGE < limit);
  for (const r of [eco, mi]) r.style.setProperty('--fill', (r.value - r.min) / (r.max - r.min) * 100 + '%');
  $('#eco-out').textContent = f.step < 1 ? (+eco.value).toFixed(1) : eco.value;
  $('#mi-out').textContent = (+mi.value).toLocaleString('en-US');
  $('#verdict').textContent = words;
  $('#detail').textContent = `${Math.round(kg).toLocaleString('en-US')} kg a month, against ${AVERAGE} for an average car.`;
  if (grade !== letter) {
    letter = grade;
    const el = $('#letter'); el.textContent = grade; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  }
  if (!seen) return;
  const from = ring.progress, to = Math.min(1, kg / AVERAGE);
  stop(); stop = tween(from ? 280 : 900, x => { ring.progress = from + (to - from) * x; ring.draw(); ringBox.style.setProperty('--p', ring.progress * 100 + '%'); });
}
$('#calc').addEventListener('submit', e => e.preventDefault());
$('#calc').addEventListener('input', e => {
  if (e.target.name === 'fuel') {
    fuel = e.target.value;
    const f = FUELS[fuel];
    Object.assign(eco, { min: f.min, max: f.max, step: f.step }); eco.value = f.start;
    $('#eco-name').textContent = f.name;
    $('.pill-row').style.setProperty('--at', Object.keys(FUELS).indexOf(fuel));
  }
  update();
});
// A reload can bring back the old choices, so start from the defaults.
$('#calc').reset(); update();
once($('.ring'), () => { seen = true; update(); }, 0.4);

// Features: one phone that changes screen beside the text. On phones each feature has its own.
const ALT = {
  trips: 'A drive with an eco score of 92, the spot on the map where the car slowed down hard, and a tip to leave more room at speed',
  fuel: 'Fuel screen with average mileage, fuel cost a mile and the last six tanks',
  routes: 'Three routes on a map, with the time, distance and CO₂ of each',
  emissions: 'Emissions screen with a B grade for the recent pace and the last six months of CO₂',
  recap: 'Month in Motion showing 806 miles in November above a car on a winding road',
  lock: 'iPhone Lock Screen showing a trip being recorded, with its time, miles and an End trip button',
  people: 'People screen for a shared Honda Civic, with its owner, one invited person and an invite code that works once, for 7 days',
  widgets: 'iPhone Home Screen with widgets for CO₂ this month, miles per gallon, starting a trip and logging a fill-up',
  maintenance: 'Maintenance screen with a tire rotation overdue and an oil change coming up',
};
const picture = name => {
  const p = document.createElement('picture');
  // Month in Motion looks the same in light and dark.
  const one = name === 'recap', dark = one ? '' : `<source srcset="img/${name}-dark.webp" media="(prefers-color-scheme: dark)">`;
  p.innerHTML = `${dark}<img src="img/${name}${one ? '' : '-light'}.webp" width="720" height="1565" loading="lazy" alt="${ALT[name]}">`;
  return p;
};
const stage = $('.feat-stage .phone');
$$('.feat-list article').forEach((article, i) => {
  const name = article.dataset.shot, big = picture(name);
  big.querySelector('img').loading = i ? 'lazy' : 'eager';
  stage.append(big);
  const own = document.createElement('div'); own.className = 'phone'; own.append(picture(name)); article.append(own);
  const show = () => $$('.feat-list article').forEach((a, j) => { a.classList.toggle('on', i === j); stage.children[j]?.classList.toggle('on', i === j); });
  new IntersectionObserver(es => { if (es[0].isIntersecting) show(); }, { rootMargin: '-49% 0px -49% 0px' }).observe(article);
});
$('.feat-list article').classList.add('on'); stage.children[0].classList.add('on');
