(() => {
  'use strict';

  const root = document.getElementById('moire-rotation');
  if (!root) return;

  const length = 10000; // µm
  const topShift = 2.5; // µm
  const micronsPerCycle = 1000 / (2 * 1200);
  const tau = 2 * Math.PI;

  function gray(cycles, phase) {
    return Math.round(128 + 100 * Math.cos(tau * cycles + phase));
  }

  // x and y are fractions of the side length, measured from the lower left.
  function drawField(canvas, rightContribution, topContribution, phase = 0) {
    const {width, height} = canvas;
    const context = canvas.getContext('2d');
    const image = context.createImageData(width, height);
    const dx = rightContribution / ((width - 1) * micronsPerCycle);
    const dy = topContribution / ((height - 1) * micronsPerCycle);
    let index = 0;
    for (let row = 0; row < height; row++) {
      const yCycles = (height - 1 - row) * dy;
      for (let column = 0; column < width; column++) {
        const value = gray(column * dx + yCycles, phase);
        image.data[index++] = value;
        image.data[index++] = value;
        image.data[index++] = value;
        image.data[index++] = 255;
      }
    }
    context.putImageData(image, 0, 0);
  }

  const pair = root.querySelector('#rs-pair');
  const horizontal = pair.querySelectorAll('.rs-grid > canvas');
  const vertical = pair.querySelectorAll('.rs-target canvas');
  const readings = pair.querySelectorAll('output');
  const phaseButtons = pair.querySelectorAll('[data-phase]');

  function changePhase(degrees) {
    const phase = degrees * Math.PI / 180;
    phaseButtons.forEach(button => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.phase) === degrees));
    });
    vertical.forEach((canvas, index) => {
      const shift = index === 0 ? -topShift : topShift;
      drawField(canvas, shift, 0, phase);
      const atMarker = gray(shift * 0.375 / micronsPerCycle, phase);
      readings[index].textContent = '灰度 ' + atMarker;
    });
  }

  horizontal.forEach(canvas => drawField(canvas, 0, topShift));
  phaseButtons.forEach(button => {
    button.addEventListener('click', () => changePhase(Number(button.dataset.phase)));
  });
  changePhase(0);
  pair.hidden = false;

  const lab = root.querySelector('#rs-lab');
  const slider = lab.querySelector('#rs-shift');
  const presets = lab.querySelectorAll('[data-shift]');
  const map = lab.querySelector('canvas');
  const shape = lab.querySelector('#rs-shape');
  const pointB = lab.querySelector('#rs-point-b');

  function drawOutline(rightShift) {
    // Magnify edge angles, keeping both illustrated edges at unit length.
    // Equal clockwise angles must rotate the square without stretching it.
    const angleScale = 800 / length;
    const bottomAngle = rightShift * angleScale;
    const leftTilt = topShift * angleScale;
    const bottomX = Math.cos(bottomAngle);
    const bottomY = -Math.sin(bottomAngle);
    const leftX = Math.sin(leftTilt);
    const leftY = -Math.cos(leftTilt);
    const transform = [bottomX, bottomY, leftX, leftY, 44, 234];
    shape.setAttribute('transform', 'matrix(' + transform.join(' ') + ')');
    const x = 44 + 168 * (bottomX + leftX);
    const y = 234 + 168 * (bottomY + leftY);
    pointB.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
  }

  function updateLab() {
    const rightShift = Number(slider.value);
    const movement = rightShift === 0 ? '不动' :
      (rightShift > 0 ? '上移 ' : '下移 ') + Math.abs(rightShift).toFixed(2) + ' μm';
    slider.setAttribute('aria-valuetext', movement);
    lab.querySelector('#rs-move').textContent = movement;
    presets.forEach(button => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.shift) === rightShift));
    });

    drawOutline(rightShift);
    drawField(map, rightShift / Math.SQRT2, topShift / Math.SQRT2);
    const extension = (topShift + rightShift) / Math.SQRT2;
    const shear = (topShift + rightShift) / length;
    lab.querySelector('#rs-length').textContent = extension.toFixed(2) + ' μm';
    lab.querySelector('#rs-count').textContent = (extension / micronsPerCycle).toFixed(2);
    lab.querySelector('#rs-angle').textContent = (shear * 1e6).toFixed(0) + ' μrad';
  }

  slider.addEventListener('input', updateLab);
  presets.forEach(button => {
    button.addEventListener('click', () => {
      slider.value = button.dataset.shift;
      updateLab();
    });
  });
  updateLab();
  lab.hidden = false;
})();
