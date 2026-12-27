(() => {
  'use strict';

  const article = document.getElementById('moire-phase');
  if (!article) return;

  const fullTurn = 2 * Math.PI;
  const specimenHeight = 10; // mm
  const micronsPerTurn = 1000 / (2 * 1200);
  const topShift = 2.5; // µm

  // Both displays use the same ideal horizontal channel, initially at a bright fringe.
  function intensity(height, direction, offset) {
    const shift = direction * topShift * height / specimenHeight;
    return 128 + 100 * Math.cos(fullTurn * shift / micronsPerTurn + offset);
  }

  function bindChoices(panel, key, onChange) {
    const buttons = panel.querySelectorAll('[data-' + key + ']');
    buttons.forEach(button => {
      button.addEventListener('click', () => {
        buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        onChange(Number(button.dataset[key]));
      });
    });
  }

  function setUpFrames() {
    const viewer = article.querySelector('#mp-viewer');
    const frames = [...viewer.querySelectorAll('.mp-pair > div')].map((field, index) => ({
      canvas: field.querySelector('canvas'),
      reading: field.querySelector('output'),
      direction: index === 0 ? 1 : -1
    }));
    let angle = 0;
    let height = 3.75;

    function draw() {
      const offset = angle * Math.PI / 180;
      viewer.style.setProperty('--sample-position', (1 - height / specimenHeight) * 100 + '%');
      for (const {canvas, reading, direction} of frames) {
        const context = canvas.getContext('2d');
        for (let row = 0; row < canvas.height; row++) {
          const y = specimenHeight * (1 - row / (canvas.height - 1));
          const value = Math.round(intensity(y, direction, offset));
          context.fillStyle = 'rgb(' + [value, value, value].join(',') + ')';
          context.fillRect(0, row, canvas.width, 1);
        }
        reading.textContent = '灰度 ' + Math.round(intensity(height, direction, offset));
      }
    }

    bindChoices(viewer, 'angle', value => {
      angle = value;
      draw();
    });
    bindChoices(viewer, 'height', value => {
      height = value;
      draw();
    });
    draw();
    viewer.hidden = false;
  }

  // Recover principal phase from the four exposures before following the shortest turn.
  function wrappedPhase(height) {
    const exposure = offset => intensity(height, 1, offset);
    const x = exposure(0) - exposure(Math.PI);
    const y = exposure(1.5 * Math.PI) - exposure(0.5 * Math.PI);
    return Math.atan2(y, x);
  }

  function showTrace(segments) {
    const dots = article.querySelector('#mp-samples');
    const points = [];
    let previous = wrappedPhase(0);
    let turns = 0;
    dots.replaceChildren();

    for (let step = 0; step <= segments; step++) {
      const fraction = step / segments;
      const current = wrappedPhase(specimenHeight * fraction);
      const difference = current - previous;
      turns += Math.atan2(Math.sin(difference), Math.cos(difference)) / fullTurn;
      previous = current;

      // The plot spans 0–10 mm horizontally and −2 to +6 cycles vertically.
      const x = 56 + 424 * fraction;
      const y = 194 - 25 * turns;
      points.push(x + ',' + y);
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('cx', x);
      dot.setAttribute('cy', y);
      dot.setAttribute('r', '5.5');
      dots.appendChild(dot);
    }
    article.querySelector('#mp-recovered').setAttribute('points', points.join(' '));
    const direction = turns > 0 ? '右' : '左';
    const count = (turns > 0 ? '+' : '−') + Math.abs(turns).toFixed(0);
    const distance = Math.abs(turns * micronsPerTurn).toFixed(2);
    article.querySelector('#mp-result').textContent =
      '累计 ' + count + ' 圈，顶边向' + direction + '移 ' + distance + ' 微米。';
  }

  setUpFrames();
  const trace = article.querySelector('#mp-trace');
  bindChoices(trace, 'steps', showTrace);
  showTrace(16);
  trace.hidden = false;
})();
