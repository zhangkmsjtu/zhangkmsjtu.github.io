// The three images show ideal fringe intensity at normal observation.
// Specimen coordinates: x right, y up. Displacements are in micrometres.
(() => {
  'use strict';

  const root = document.getElementById('tm-experiment');
  if (!root) return;

  const get = selector => root.querySelector(selector);
  const modes = Array.from(root.querySelectorAll('[data-mode]'));
  const slider = get('#tm-dx');
  const side = 10000;
  const magnification = 800;
  const period = 1000 / (2 * 1200);
  const projections = [1, Math.SQRT1_2, 0];
  const views = Array.from(root.querySelectorAll('canvas'), canvas => ({
    canvas,
    ctx: canvas.getContext('2d'),
    value: canvas.nextElementSibling
  }));
  if (views.some(view => !view.ctx)) return;
  let mode = 'shear';

  function drawFringes({ canvas, ctx, value }, top, bottom) {
    const { width, height } = canvas;
    const cycles = Math.abs(top - bottom) / period;
    for (let row = 0; row < height; row++) {
      const displacement = top + (bottom - top) * row / (height - 1);
      const phase = 2 * Math.PI * displacement / period;
      const grey = Math.round(127.5 * (1 + Math.cos(phase)));
      ctx.fillStyle = 'rgb(' + grey + ',' + grey + ',' + grey + ')';
      ctx.fillRect(0, row, width, 1);
    }
    value.textContent = cycles.toFixed(2) + ' 个周期';
  }

  function render() {
    const top = Number(slider.value);
    const bottom = mode === 'shift' ? top : 0;
    const direction = top > 0 ? '向右 ' : top < 0 ? '向左 ' : '';
    const movement = direction + Math.abs(top).toFixed(2) + ' μm';
    get('#tm-move').textContent = movement;
    slider.setAttribute('aria-valuetext', movement.replace('μm', '微米'));
    modes.forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    });

    // Map the undeformed square to a parallelogram or translate it.
    const dx = x => 152 * magnification * x / side;
    const slope = (dx(bottom) - dx(top)) / 152;
    get('#tm-deform').setAttribute('transform',
      'matrix(1 0 ' + slope + ' 1 ' + (dx(top) - 34 * slope) + ' 0)');
    get('#tm-point-a').setAttribute('transform', 'translate(' + dx(bottom) + ' 0)');
    get('#tm-point-b').setAttribute('transform', 'translate(' + dx(top) + ' 0)');

    const diagonal = (top - bottom) * Math.SQRT1_2;
    const change = diagonal > 0 ? '伸长' : '缩短';
    const answer = diagonal === 0
      ? (top === 0 ? '方框保持原样，对角线长度不变。' : 'A 和 B 一起移动，对角线长度不变。')
      : '对角线 AB 约' + change + ' ' + Math.abs(diagonal).toFixed(2) + ' μm。';
    get('#tm-answer').textContent = answer;
    views.forEach((view, index) => drawFringes(view,
      top * projections[index], bottom * projections[index]));
  }

  modes.forEach(button => button.addEventListener('click', () => {
    mode = button.dataset.mode;
    render();
  }));
  slider.addEventListener('input', render);
  get('.tm-reset').addEventListener('click', () => {
    mode = 'shear';
    slider.value = '2.5';
    render();
  });
  render();
  root.hidden = false;
})();
