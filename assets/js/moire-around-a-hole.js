(() => {
  'use strict';

  const root = document.getElementById('moire-hole');
  if (!root) return;

  // Coordinates are in mm. Optical displacement and grating pitch are in µm.
  const holeRadius = 1;
  const pathRadius = 2;
  const release = 1000 * (1 + 0.30) * 50 * holeRadius ** 2 / 70000;
  const pitch = 1000 / (2 * 1200);
  const tau = 2 * Math.PI;
  const horizontal = [1, 0];
  const diagonal = [Math.SQRT1_2, Math.SQRT1_2];
  const vertical = [0, 1];
  const teal = '#006b62';
  const orange = '#ba4516';

  function cyclesAt(x, y, direction, rotation) {
    const radialFactor = release / (x * x + y * y);
    const u = radialFactor * x - rotation * y;
    const v = radialFactor * y + rotation * x;
    return (u * direction[0] + v * direction[1]) / pitch;
  }

  function gray(cycles, offset) {
    return 128 + 100 * Math.cos(tau * cycles + offset);
  }

  function phaseFromFrames(cycles) {
    const x = gray(cycles, 0) - gray(cycles, Math.PI);
    const y = gray(cycles, 1.5 * Math.PI) - gray(cycles, 0.5 * Math.PI);
    return Math.atan2(y, x);
  }

  function semicircle(segments, side) {
    return Array.from({length: segments + 1}, (_, i) => {
      const angle = Math.PI * i / segments;
      return {x: -pathRadius * Math.cos(angle), y: side * pathRadius * Math.sin(angle)};
    });
  }

  function follow(points, direction, rotation) {
    const cumulative = [0];
    let previousAngle;
    let previousCycles;
    let largestStep = 0;
    for (const {x, y} of points) {
      const cycles = cyclesAt(x, y, direction, rotation);
      const angle = phaseFromFrames(cycles);
      if (previousAngle !== undefined) {
        // Only the measured angles enter the reconstruction. The model gives
        // the true step size separately so the reader can check the sampling.
        const diff = angle - previousAngle;
        const step = Math.atan2(Math.sin(diff), Math.cos(diff)) / tau;
        cumulative.push(cumulative[cumulative.length - 1] + step);
        largestStep = Math.max(largestStep, Math.abs(cycles - previousCycles));
      }
      previousAngle = angle;
      previousCycles = cycles;
    }
    return {cumulative, largestStep, distance: cumulative[cumulative.length - 1] * pitch};
  }

  function signed(distance) {
    if (Math.abs(distance) < 0.0005) return '0.000 μm';
    return (distance < 0 ? '−' : '+') + Math.abs(distance).toFixed(3) + ' μm';
  }

  function circle(context, x, y, radius, color, outline, width) {
    context.beginPath();
    context.arc(x, y, radius, 0, tau);
    context.fillStyle = color;
    context.fill();
    context.lineWidth = width;
    context.strokeStyle = outline;
    context.stroke();
  }

  function drawField(canvas, direction, rotation, upper, lower) {
    const {width, height} = canvas;
    const context = canvas.getContext('2d');
    const scale = height / 5.6;
    const frame = context.createImageData(width, height);
    let index = 0;
    for (let row = 0; row < height; row++) {
      const y = (height / 2 - row - 0.5) / scale;
      for (let col = 0; col < width; col++) {
        const x = (col + 0.5 - width / 2) / scale;
        if (x * x + y * y >= holeRadius ** 2) {
          const value = gray(cyclesAt(x, y, direction, rotation), 0);
          frame.data[index] = frame.data[index + 1] = frame.data[index + 2] = value;
          frame.data[index + 3] = 255;
        }
        index += 4;
      }
    }
    context.putImageData(frame, 0, 0);
    context.save();
    context.translate(width / 2, height / 2);
    context.scale(scale, scale);
    circle(context, 0, 0, holeRadius, '#163447', '#fff', 0.025);

    function markPath(points, color, side) {
      context.beginPath();
      context.arc(0, 0, pathRadius, Math.PI, side > 0 ? tau : 0, side < 0);
      context.strokeStyle = 'white';
      context.lineWidth = 0.095;
      context.stroke();
      context.strokeStyle = color;
      context.lineWidth = 0.054;
      context.stroke();
      for (const point of points.slice(1, -1)) {
        circle(context, point.x, -point.y, lower ? 0.087 : 0.11, color, 'white', 0.033);
      }
    }
    markPath(upper, teal, 1);
    if (lower) markPath(lower, orange, -1);

    context.textAlign = 'center';
    context.textBaseline = 'middle';
    for (const side of [-1, 1]) {
      const x = side * pathRadius;
      circle(context, x, 0, lower ? 0.13 : 0.15, '#18364a', 'white', 0.044);
      if (lower) {
        context.font = 'bold 0.39px Arial, sans-serif';
        context.lineWidth = 0.052;
        context.strokeStyle = 'white';
        context.fillStyle = '#153346';
        const label = side < 0 ? 'A' : 'B';
        context.strokeText(label, x + side * 0.42, 0.015);
        context.fillText(label, x + side * 0.42, 0.015);
      }
    }
    if (lower) {
      context.font = 'bold 0.32px Arial, sans-serif';
      context.fillStyle = 'white';
      context.fillText('Ø 2 mm', 0, 0.02);
    }
    context.restore();
  }

  function plot(id, series) {
    const group = root.querySelector(id);
    const points = series.map((value, index) => {
      const x = 42 + 292 * index / (series.length - 1);
      const y = 148 - 36 * value;
      return [x, y];
    });
    group.querySelector('polyline').setAttribute('points', points.map(p => p.join(',')).join(' '));
    const dots = group.querySelector('g');
    dots.replaceChildren();
    for (const [x, y] of points) {
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('cx', x);
      dot.setAttribute('cy', y);
      dot.setAttribute('r', id === '#mh-upper' ? 4.6 : 3);
      dots.appendChild(dot);
    }
  }

  const spin = root.querySelector('#mh-spin');
  const field = root.querySelector('#mh-field');
  let segments = 4;

  function renderWalk() {
    // 250 microradians times 1 mm gives 0.25 µm of tangential motion.
    const rotation = spin.checked ? 0.25 : 0;
    const upper = semicircle(segments, 1);
    const lower = semicircle(segments, -1);
    const top = follow(upper, horizontal, rotation);
    const bottom = follow(lower, horizontal, rotation);
    drawField(field, horizontal, rotation, upper, lower);
    plot('#mh-upper', top.cumulative);
    plot('#mh-lower', bottom.cumulative);
    root.querySelector('#mh-top').textContent = signed(top.distance);
    root.querySelector('#mh-bottom').textContent = signed(bottom.distance);
    const max = Math.max(top.largestStep, bottom.largestStep);
    root.querySelector('#mh-step').textContent = '模型中变化最大的一步为 ' + max.toFixed(3) +
      ' 圈，' + (max < 0.5 ? '小于半圈。' : '超过半圈。');
  }

  const channels = root.querySelectorAll('.mh-maps > div');

  function renderCheck(count) {
    const upper = semicircle(count, 1);
    const distances = [horizontal, diagonal, vertical].map((direction, index) => {
      const channel = channels[index];
      drawField(channel.querySelector('canvas'), direction, 0, upper);
      const distance = follow(upper, direction, 0).distance;
      channel.querySelector('output').textContent = signed(distance);
      return distance;
    });
    const prediction = (distances[0] + distances[2]) / Math.SQRT2;
    root.querySelector('#mh-projected').textContent = signed(prediction);
    root.querySelector('#mh-measured').textContent = signed(distances[1]);
  }

  function bindChoices(key, render) {
    const buttons = root.querySelectorAll('[data-' + key + ']');
    buttons.forEach(button => {
      button.addEventListener('click', () => {
        buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        render(Number(button.dataset[key]));
      });
    });
  }

  bindChoices('steps', count => {
    segments = count;
    renderWalk();
  });
  spin.addEventListener('change', renderWalk);
  renderWalk();
  root.querySelector('.mh-fallback').hidden = true;
  root.querySelector('.mh-live').hidden = false;

  bindChoices('check', renderCheck);
  renderCheck(4);
  root.querySelector('#mh-check').hidden = false;
})();
