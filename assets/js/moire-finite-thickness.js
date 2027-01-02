(() => {
  'use strict';
  const root = document.getElementById('moire-finite');
  if (!root) return;
  const get = id => root.querySelector('#mf-' + id);
  const buttons = name => Array.from(root.querySelectorAll('[data-' + name + ']'));
  const samples = buttons('sample');
  const gauges = buttons('gauge');
  const directions = buttons('dir');
  const select = (group, current) => group.forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn === current));
  });

  // Nominal dimensions in millimetres. Only the combinations in Figs. 22–23.
  const thickness = { A: 1.25, D: 3.00 };
  const circle = [2.57, 5.13, 10.26];
  const holes = [1, 2, 4];
  let specimen = 'D';
  let gauge = 1;

  function showScale() {
    if (specimen === 'A' && gauge === 2) gauge = 1;
    const w = thickness[specimen];
    const d = circle[gauge];
    const ratio = w / d;
    const category = ratio < 0.25 ? '薄件' : (ratio > 0.6 ? '厚件' : '中间厚度件');
    gauges[2].disabled = specimen === 'A';
    select(samples, samples.find(b => b.dataset.sample === specimen));
    select(gauges, gauges[gauge]);
    get('ratio').textContent = 'W/D = ' + w.toFixed(2) + ' ÷ ' + d.toFixed(2) + ' ≈ ' + ratio.toFixed(3);
    get('pin').style.left = (100 * ratio / 1.25) + '%';
    get('class').textContent = category + '　·　配套孔径 ' + holes[gauge] + ' 毫米';
  }

  samples.forEach(btn => btn.addEventListener('click', () => {
    specimen = btn.dataset.sample;
    showScale();
  }));
  gauges.forEach(btn => btn.addEventListener('click', () => {
    gauge = Number(btn.dataset.gauge);
    showScale();
  }));

  // Magnitudes of average maximum compressive stress in MPa, A to D.
  // Values from the results text accompanying Figs. 7–11, not a fitted profile.
  const peaks = [[141, 171, 205, 218], [157, 184, 215, 234]];
  const rows = root.querySelectorAll('.mf-bar');
  function showStress(direction) {
    select(directions, directions[direction]);
    const name = direction === 0 ? '纵向' : '横向';
    const values = peaks[direction];
    root.querySelector('.mf-head span:nth-child(2)').textContent = name + '压应力峰值';
    rows.forEach((row, i) => {
      row.querySelector('i').style.width = (100 * values[i] / 250) + '%';
      row.querySelector('strong').textContent = '−' + values[i];
    });
    get('contrast').textContent = '从 A 片到 D 片，' + name + '压应力峰值的绝对值增大了 ' + (values[3] - values[0]) + ' 兆帕。';
  }
  directions.forEach(btn => btn.addEventListener('click', () => showStress(Number(btn.dataset.dir))));
  showScale();
  showStress(0);
  get('scale').hidden = false;
  get('directions').hidden = false;
})();
