(() => {
  'use strict';

  const article = document.getElementById('moire-resolution');
  if (!article) return;
  const get = id => article.querySelector('#mr-' + id);
  const slider = get('third');
  const profile = get('profile');
  const modes = article.querySelectorAll('[data-layers]');
  const depths = article.querySelectorAll('[data-step]');
  let count = 4;

  // Rows are cumulative readings at successive stops, in nm per MPa.
  const response = [
    [1, 0, 0, 0],
    [1.2, 0.8, 0, 0],
    [1.4, 1.1, 0.5, 0],
    [1.6, 1.4, 0.6, 0.4]
  ];
  const paired = response.map(([a, b, c, d]) => [a + b, c + d]);
  const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);

  function fourLayers(data) {
    const stress = [];
    response.forEach((row, i) => {
      stress.push((data[i] - dot(stress, row)) / row[i]);
    });
    return stress;
  }

  function twoLayers(data) {
    // Fit two piecewise constant stresses to all four stops with equal weights.
    const p = paired.map(row => row[0]);
    const q = paired.map(row => row[1]);
    const pp = dot(p, p), pq = dot(p, q), qq = dot(q, q);
    const pd = dot(p, data), qd = dot(q, data);
    const det = pp * qq - pq * pq;
    return [(pd * qq - qd * pq) / det, (qd * pp - pd * pq) / det];
  }

  function element(tag, name, text) {
    const el = document.createElement(tag);
    if (name) el.className = name;
    if (text) el.textContent = text;
    return el;
  }

  function drawProfile(stress) {
    profile.dataset.count = count;
    const step = 0.2 / count;
    const rows = stress.map((s, i) => {
      const changed = Math.abs(s - 40) > 1e-8;
      const row = element('div', changed ? 'mr-row mr-changed' : 'mr-row');
      const label = (step * i).toFixed(2) + '–' + (step * (i + 1)).toFixed(2);
      const track = element('div', 'mr-track');
      const bar = element('span');
      bar.style.width = (100 * s / 80) + '%';
      track.append(bar);
      row.append(element('span', '', label), track, element('output', '', s.toFixed(2)));
      return row;
    });
    profile.replaceChildren(...rows);
  }

  function updateFit() {
    const data = [40, 80, Number(slider.value), 160];
    const stress = count === 4 ? fourLayers(data) : twoLayers(data);
    const predicted = (count === 4 ? response : paired).map(row => dot(row, stress));
    const residuals = predicted.map((v, i) => v - data[i]);
    const rms = Math.sqrt(dot(residuals, residuals) / data.length);
    get('reading').textContent = slider.value + ' 纳米';
    slider.setAttribute('aria-valuetext', get('reading').textContent);
    drawProfile(stress);
    get('pred').replaceChildren(...predicted.map(v => element('span', '', v.toFixed(2))));
    get('error').textContent = rms.toFixed(2) + ' 纳米';
  }

  function select(buttons, selected) {
    buttons.forEach(btn => btn.setAttribute('aria-pressed', String(btn === selected)));
  }

  // This second experiment always compares the original pair of hypotheses.
  function compare(btn) {
    select(depths, btn);
    const row = response[Number(btn.dataset.step)];
    const flat = dot(row, [40, 40, 40, 40]) / Math.SQRT2;
    const peak = dot(row, [40, 40, 60, 10]) / Math.SQRT2;
    const gap = Math.abs(peak - flat);
    get('flat').textContent = flat.toFixed(2);
    get('peak').textContent = peak.toFixed(2);
    get('gap').textContent = gap < 1e-8 ? '两种预测相同' : '两种预测相差 ' + gap.toFixed(2) + ' 纳米';
  }

  slider.addEventListener('input', updateFit);
  modes.forEach(btn => btn.addEventListener('click', () => {
    count = Number(btn.dataset.layers);
    select(modes, btn);
    updateFit();
  }));
  depths.forEach(btn => btn.addEventListener('click', () => compare(btn)));
  updateFit();
  compare(depths[3]);
  get('fit').hidden = false;
  get('check').hidden = false;
})();
