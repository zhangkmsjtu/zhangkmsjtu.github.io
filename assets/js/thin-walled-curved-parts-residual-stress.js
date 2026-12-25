(() => {
  'use strict';

  const root = document.getElementById('rs-release');
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const slider = find('#rs-depth');
  const mask = find('.rs-cursor');
  const [dotA, dotB] = mask.querySelectorAll('circle');
  const thickness = 2; // mm
  const modulus = 70000; // MPa
  const signed = v => (v < 0 ? '−' : v > 0 ? '+' : '') + Math.abs(v).toFixed(3) + ' m⁻¹';

  function update() {
    const h = Number(slider.value) / 100;
    const p = h / thickness;
    const xi = 1 - 2 * p;
    const stressA = 30 * (1 - 3 * xi ** 2);
    const stressB = stressA - 90 * (1 - xi ** 2) * (1 - 5 * xi ** 2);

    // The plot spans x = 88…758 for a 2 mm section, with 2.1 SVG units per MPa.
    const x = 88 + 670 * p;
    mask.querySelector('rect').setAttribute('width', 670 * p);
    mask.querySelector('path').setAttribute('transform', 'translate(' + x + ' 0)');
    for (const [dot, stress] of [[dotA, stressA], [dotB, stressB]]) {
      dot.setAttribute('cx', x);
      dot.setAttribute('cy', 214 - 2.1 * stress);
    }

    // Integrate each stress polynomial about the remaining mid-plane.
    // Convert curvature from inverse millimetres to inverse metres.
    const a = -360 * p * 1000 / (modulus * thickness);
    const b = a * (1 - 12 * p + 16 * p ** 2);
    find('#rs-mm').textContent = h.toFixed(2) + ' mm';
    slider.setAttribute('aria-valuetext', h.toFixed(2) + ' 毫米');
    find('#rs-a').textContent = signed(a);
    find('#rs-b').textContent = signed(b);
    find('#rs-sign').textContent = h === 0 ? '尚未去材，两条窄条均无曲率增量。'
      : a * b < 0 ? '两条窄条向相反方向弯曲。' : '两条窄条向同一方向弯曲。';
  }

  slider.addEventListener('input', update);
  find('#rs-restart').addEventListener('click', () => {
    slider.value = '50';
    update();
  });
  update();
  mask.removeAttribute('hidden');
  find('.rs-controls').hidden = false;
  find('figcaption span').hidden = false;
})();
