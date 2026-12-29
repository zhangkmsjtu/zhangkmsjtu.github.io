(() => {
  'use strict';

  const article = document.getElementById('moire-depth');
  if (!article) return;

  // Teaching coefficients in nm/MPa. Each reading uses the undrilled plate as zero.
  const surfaceAtStep1 = 2;
  const surfaceAtStep2 = 3;
  const deepAtStep2 = 1;
  const initialStress = 60;
  const firstReading = initialStress * surfaceAtStep1;

  function signed(value) {
    if (value === 0) return '0';
    return (value > 0 ? '+' : '−') + Math.abs(value);
  }

  function selectButton(buttons, value, key) {
    buttons.forEach(button => {
      button.setAttribute('aria-pressed', String(Number(button.dataset[key]) === value));
    });
  }

  const forward = article.querySelector('#md-forward');
  const stressButtons = forward.querySelectorAll('[data-stress]');
  const arrow = forward.querySelector('#md-change');
  const contribution = forward.querySelector('#md-added');
  const bar = forward.querySelector('#md-total');
  const totalLabel = forward.querySelector('#md-total-label');

  function showReading(deepStress) {
    const surface = initialStress * surfaceAtStep2;
    const deep = deepStress * deepAtStep2;
    const total = surface + deep;
    const increment = total - firstReading;
    selectButton(stressButtons, deepStress, 'stress');

    // The chart spans 0–240 nm between x=132 and x=500.
    const scale = 368 / 240;
    const start = 132 + surface * scale;
    const end = 132 + total * scale;
    if (deep === 0) {
      arrow.removeAttribute('d');
    } else {
      const neck = end - Math.sign(deep) * 14;
      arrow.setAttribute('d', 'M' + start + ' 124 H' + neck + ' V119 L' + end +
        ' 140 L' + neck + ' 161 V156 H' + start + ' Z');
      arrow.setAttribute('fill', deep < 0 ? '#b3461a' : '#00746b');
    }
    contribution.setAttribute('x', (start + end) / 2 - Math.sign(deep) * 4);
    contribution.setAttribute('fill', deep === 0 ? '#19374b' : 'white');
    contribution.textContent = signed(deep);
    bar.setAttribute('width', total * scale);
    totalLabel.setAttribute('x', 132 + total * scale / 2);
    totalLabel.textContent = total;
    forward.querySelector('#md-reading').textContent =
      '最终读数 ' + signed(total) + ' nm，第二步新增 ' + increment + ' nm。';
  }

  stressButtons.forEach(button => {
    button.addEventListener('click', () => showReading(Number(button.dataset.stress)));
  });
  showReading(0);
  forward.hidden = false;

  const inverse = article.querySelector('#md-inverse');
  const slider = inverse.querySelector('#md-first');
  const readingButtons = inverse.querySelectorAll('[data-first]');
  const layers = inverse.querySelectorAll('.md-layer');
  const finalReading = 120;

  function showStresses() {
    const first = Number(slider.value);
    const surfaceStress = first / surfaceAtStep1;
    const deepStress = (finalReading - surfaceStress * surfaceAtStep2) / deepAtStep2;
    const label = first + ' nm';
    inverse.querySelector('#md-first-label').textContent = label;
    slider.setAttribute('aria-valuetext', first + ' 纳米');
    selectButton(readingButtons, first, 'first');

    const stresses = [surfaceStress, deepStress];
    layers.forEach((layer, index) => {
      const value = stresses[index];
      const fill = layer.querySelector('.md-track span');
      // Both profiles have a fixed scale of −100 to +100 MPa.
      fill.style.width = Math.abs(value) / 2 + '%';
      fill.style.left = Math.min(50, 50 + value / 2) + '%';
      layer.dataset.sign = value < 0 ? 'negative' : (value > 0 ? 'positive' : 'zero');
      layer.querySelector('output').textContent = signed(value) + ' MPa';
    });
  }

  slider.addEventListener('input', showStresses);
  readingButtons.forEach(button => {
    button.addEventListener('click', () => {
      slider.value = button.dataset.first;
      showStresses();
    });
  });
  showStresses();
  inverse.hidden = false;
})();
