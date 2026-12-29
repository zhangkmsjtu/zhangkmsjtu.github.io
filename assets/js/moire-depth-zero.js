(() => {
  'use strict';

  const root = document.getElementById('moire-zero');
  if (!root) return;
  const get = name => root.querySelector('#mz-' + name);
  const slider = get('offset');
  const presets = root.querySelectorAll('[data-delta]');
  const references = root.querySelectorAll('[data-ref]');
  const rows = root.querySelectorAll('.mz-row');

  // Uniform 40 MPa example. Interpolate between the first stops of part 6.
  // h is the actual depth in micrometres, relative to the original surface.
  const displacement = h => Math.max(0, h) * 0.8;
  const firstResponse = 1.0; // nm per MPa at the nominal 50 micrometre stop

  function plot(i, stress) {
    const row = rows[i];
    const bar = row.querySelector('.mz-track span');
    const deviation = stress - 40;
    // The chart spans 30 to 50 MPa. The centre is the known true stress.
    bar.style.left = Math.min(50, 50 + 5 * deviation) + '%';
    bar.style.width = Math.abs(5 * deviation) + '%';
    row.classList.toggle('mz-above', deviation > 1e-8);
    row.querySelector('output').textContent = stress.toFixed(1);
  }

  function update() {
    const delta = Number(slider.value);
    const position = delta === 0 ? '恰好接触' :
      (delta > 0 ? '已切入 ' : '还差 ') + Math.abs(delta) + ' 微米';
    get('position').textContent = position;
    slider.setAttribute('aria-valuetext', position);
    presets.forEach(btn => btn.setAttribute('aria-pressed', String(Number(btn.dataset.delta) === delta)));

    const depths = [50 + delta, 100 + delta];
    const readings = depths.map(displacement);
    depths.forEach((h, i) => {
      get('h' + (i + 1)).textContent = h + ' 微米';
      get('d' + (i + 1)).textContent = readings[i].toFixed(1) + ' 纳米';
      get('a' + (i + 1)).textContent = (readings[i] / Math.SQRT2).toFixed(2) + ' 纳米';
    });

    // Apply the NOMINAL calibration even though both actual depths shifted.
    const first = readings[0] / firstResponse;
    const second = (readings[1] - 1.2 * first) / 0.8;
    plot(0, first);
    plot(1, second);
    get('result').textContent = delta === 0 ? '两层都算回了 40 兆帕' :
      '第一层比第二层' + (first > second ? '高 ' : '低 ') + Math.abs(first - second).toFixed(1) + ' 兆帕';
  }

  // Hold the same hole fixed, changing only the choice of optical reference.
  function compare(btn) {
    references.forEach(el => el.setAttribute('aria-pressed', String(el === btn)));
    const baseline = displacement(Number(btn.dataset.ref));
    const relative = displacement(55) - baseline;
    get('base').textContent = baseline.toFixed(0) + ' 纳米';
    get('diff').textContent = relative.toFixed(0) + ' 纳米';
    get('recovered').textContent = '按 50 微米反算，第一层为 ' +
      (relative / firstResponse).toFixed(0) + ' 兆帕';
  }

  slider.addEventListener('input', update);
  presets.forEach(btn => btn.addEventListener('click', () => {
    slider.value = btn.dataset.delta;
    update();
  }));
  references.forEach(btn => btn.addEventListener('click', () => compare(btn)));
  update();
  compare(references[0]);
  get('experiment').hidden = false;
  get('reference').hidden = false;
})();
