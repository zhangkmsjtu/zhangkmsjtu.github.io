(() => {
  'use strict';
  const root = document.getElementById('moire-rings');
  if (!root) return;
  const find = id => root.querySelector('#mg-' + id);
  const K = 400; // nm·mm. Radii and center offsets in mm, translations in nm.
  const radial = (r, d, c) => K * (r - d * c) / (r * r - 2 * r * d * c + d * d);
  const slider = find('offset');

  function curve(r, d) {
    const points = [];
    for (let i = 0; i <= 360; i++) {
      const c = Math.cos(i * Math.PI / 180);
      const delta = radial(r, d, c) - K / r;
      const x = 54 + 448 * i / 360;
      const y = 120 - 92 * delta / 14;
      points.push((i ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2));
    }
    return points.join(' ');
  }

  function drawScan() {
    const microns = Number(slider.value);
    const d = microns / 1000;
    const label = d === 0 ? '两心重合' : (d > 0 ? '向右 ' : '向左 ') + Math.abs(microns) + ' 微米';
    find('distance').textContent = label;
    slider.setAttribute('aria-valuetext', label);
    find('inner').setAttribute('d', curve(2, d));
    find('outer').setAttribute('d', curve(4, d));
    find('readout').textContent = '外圈左端 ' + radial(4, d, -1).toFixed(2) +
      '，右端 ' + radial(4, d, 1).toFixed(2) + ' 纳米';
  }

  const examples = [
    { d: 0.08, t: 0, given: '孔心向右偏 80 微米，图像没有平移。' },
    { d: 0, t: 8, given: '两心重合，图像向右平移 8 纳米。' },
    { d: 0.08, t: -2, given: '孔心向右偏 80 微米，图像向左平移 2 纳米。' }
  ];
  const buttons = find('compare').querySelectorAll('button');

  function compare(index) {
    const { d, t, given } = examples[index];
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    const B = r => K * d / (r * r) + t;
    const difference = B(2) - B(4);
    const offset = difference / (K * (1 / 4 - 1 / 16));
    find('given').textContent = given;
    for (const [name, r] of [['in', 2], ['out', 4]]) {
      find(name + '-b').textContent = B(r).toFixed(0) + ' nm';
      find(name + '-bar').style.width = (B(r) / 8 * 100) + '%';
    }
    find('answer').textContent = '两圈相差 ' + difference + ' 纳米，' +
      (offset === 0 ? '反算的孔心偏移为零。' : '反算孔心向右偏 ' + Math.round(offset * 1000) + ' 微米。');
  }

  slider.addEventListener('input', drawScan);
  drawScan();
  find('scan').hidden = false;
  buttons.forEach((button, i) => button.addEventListener('click', () => compare(i)));
  compare(0);
  find('compare').hidden = false;
})();
