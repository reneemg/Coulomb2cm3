'use strict';

const byId = id => document.getElementById(id);
const presets = {
  line: { dimension: 1, charges: [[2, 0], [-3, 2]], points: [[-1], [1], [3]] },
  plane: { dimension: 2, charges: [[2, 0, 0], [3, 3, 0], [-4, 0, 2]], points: [[1, 1], [2, 1], [-1, -1]] },
  field: { dimension: 2, charges: [[2, -1, 0], [-2, 1, 0], [1, 0, -2]], points: [[0, 0], [0, 1], [2, 0]] },
};
let currentCase;
let result;
let drag = null;
let plotUnit = null;
const diagram = byId('diagram');
const center = { x: diagram.width / 2, y: diagram.height / 2 };
const origin = { ...center };
let zoom = 1;

function resetView() {
  Object.assign(origin, center);
  zoom = 1;
  plotUnit = null;
}

function project({ x, y }) {
  return [origin.x + x * plotUnit * zoom, origin.y - y * plotUnit * zoom];
}

function changeZoom(factor, anchor = center) {
  if (!result || drag) return;
  const next = Math.min(8, Math.max(0.25, zoom * factor));
  const ratio = next / zoom;
  origin.x = anchor.x + (origin.x - anchor.x) * ratio;
  if (result.dimension === 2) origin.y = anchor.y + (origin.y - anchor.y) * ratio;
  zoom = next;
  draw();
}

function readInput() {
  const { dimension } = presets[currentCase];
  function readRows(id) {
    return Array.from(byId(id).querySelectorAll('[data-row]'), row => {
      const values = Object.fromEntries(Array.from(row.querySelectorAll('input'), input => [input.name, input.value]));
      return { y: '0', ...values };
    });
  }
  return {
    dimension,
    target: Number(byId('target').value),
    charges: readRows('charges'),
    points: readRows('points'),
  };
}

function coordinateFields(dimension) {
  return dimension === 1 ? [['x', 'x (m)']] : [['x', 'x (m)'], ['y', 'y (m)']];
}

function renderInputs(state) {
  const coordinates = coordinateFields(state.dimension);
  function group(id, rows, columns, prefix, minimum) {
    const box = byId(id);
    box.style.setProperty('--columns', columns.length);
    box.innerHTML = '<div class="input-grid columns" aria-hidden="true"><span></span>' +
      columns.map(([, label]) => '<span>' + label + '</span>').join('') + '</div>';
    rows.forEach((values, index) => {
      const row = document.createElement('div');
      const name = prefix + (index + 1);
      row.className = 'input-grid';
      row.dataset.row = index;
      row.innerHTML = '<b>' + name + '</b>';
      for (const [key, label] of columns) {
        const input = document.createElement('input');
        input.type = 'number';
        input.step = 'any';
        input.name = key;
        input.value = values[key] ?? '';
        input.setAttribute('aria-label', name + ' · ' + label);
        row.append(input);
      }
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove';
      remove.textContent = '×';
      remove.setAttribute('aria-label', 'Eliminar ' + name);
      remove.disabled = rows.length <= minimum;
      remove.addEventListener('click', () => {
        const next = readInput();
        next[id].splice(index, 1);
        if (id === 'charges') {
          if (index < next.target) next.target--;
          if (index === next.target) next.target = Math.min(next.target, next.charges.length - 1);
        }
        edit(next);
      });
      row.append(remove);
      box.append(row);
    });
  }
  group('charges', state.charges, [['q', 'q (µC)'], ...coordinates], 'q', state.dimension + 1);
  group('points', state.points, coordinates, 'P', 3);
  byId('target').innerHTML = state.charges.map((_, index) => '<option value="' + index + '">q' + (index + 1) + '</option>').join('');
  byId('target').value = state.target;
}

const format = number => number === 0 ? '0' :
  Math.abs(number) < 0.001 || Math.abs(number) >= 10000 ? number.toExponential(3) :
    new Intl.NumberFormat('es-MX', { maximumSignificantDigits: 5, useGrouping: false }).format(number);

function vectorValues(vector, dimension) {
  const magnitude = Physics.magnitude(vector);
  const values = [format(vector.x)];
  if (dimension === 2) values.push(format(vector.y));
  const direction = magnitude === 0 ? 'Sin dirección' : dimension === 1 ?
    (vector.x > 0 ? '+x · derecha' : '−x · izquierda') :
    format((Math.atan2(vector.y, vector.x) * 180 / Math.PI + 360) % 360) + '°';
  return [...values, format(magnitude), direction];
}

function renderResults() {
  const { dimension, target, points, forces, net, fields } = result;
  function table(title, headings, rows) {
    return '<div class="table-wrap"><table><caption>' + title + '</caption><thead><tr>' +
      headings.map(label => '<th scope="col">' + label + '</th>').join('') +
      '</tr></thead><tbody>' + rows.map(([className, cells]) => '<tr class="' + className + '">' +
        cells.map(value => '<td>' + value + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  }
  const direction = dimension === 1 ? 'Sentido' : 'Dirección desde +x';
  const forceHeadings = ['Fₓ (N)', ...(dimension === 2 ? ['Fᵧ (N)'] : []), '|F| (N)', direction];
  const fieldHeadings = ['Eₓ (N/C)', ...(dimension === 2 ? ['Eᵧ (N/C)'] : []), '|E| (N/C)', direction];
  byId('results').innerHTML = table('Fuerzas sobre q' + (target + 1), ['Origen', 'r (m)', 'Interacción', ...forceHeadings], [
    ...forces.map(force => ['', ['q' + (force.index + 1), format(force.distance), force.type, ...vectorValues(force.vector, dimension)]]),
    ['total', ['Neta', '—', '—', ...vectorValues(net, dimension)]],
  ]) + table('Campo eléctrico total', ['Punto', dimension === 1 ? 'x (m)' : '(x, y) (m)', ...fieldHeadings],
    fields.map((field, i) => ['', ['P' + (i + 1), dimension === 1 ? format(points[i].x) :
      '(' + format(points[i].x) + ', ' + format(points[i].y) + ')', ...vectorValues(field, dimension)]]));
}

function calculate() {
  if (!drag && zoom === 1 && origin.x === center.x && origin.y === center.y) plotUnit = null;
  const state = readInput();
  function numbers(row) {
    return Object.fromEntries(Object.entries(row).map(([key, value]) => [key, value.trim() === '' ? NaN : Number(value)]));
  }
  const charges = state.charges.map(numbers);
  const points = state.points.map(numbers);
  const error = byId('error');
  try {
    const physics = Physics.solve(charges, points, state.target, state.dimension);
    result = { ...state, charges, points, ...physics };
    error.hidden = true;
    renderResults();
    byId('status').textContent = 'Calculado · ' + state.dimension + 'D';
  } catch (failure) {
    error.textContent = failure.message;
    error.hidden = false;
    result = null;
    byId('results').textContent = '';
    byId('status').textContent = 'Revisa la configuración';
  }
  draw();
}

function edit(state) {
  renderInputs(state);
  calculate();
}

function loadPreset(key) {
  resetView();
  const preset = presets[key];
  renderInputs({
    dimension: preset.dimension,
    target: 0,
    charges: preset.charges.map(([q, x, y = 0]) => ({ q, x, y })),
    points: preset.points.map(([x, y = 0]) => ({ x, y })),
  });
  currentCase = key;
  document.querySelectorAll('[data-case]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.case === currentCase)));
  byId('show-force').checked = key !== 'field';
  byId('show-field').checked = key !== 'line';
  calculate();
}

function draw() {
  const canvas = byId('diagram');
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const theme = getComputedStyle(canvas);
  const colors = {
    grid: theme.getPropertyValue('--line'), axis: '#998479', text: theme.getPropertyValue('--muted'),
    positive: theme.getPropertyValue('--positive'), negative: theme.getPropertyValue('--negative'),
    force: theme.getPropertyValue('--individual'), net: theme.getPropertyValue('--net'), field: theme.getPropertyValue('--field'),
  };
  ctx.fillStyle = theme.backgroundColor;
  ctx.fillRect(0, 0, width, height);
  ctx.font = '15px system-ui';
  if (!result) {
    ctx.fillStyle = colors.text;
    ctx.textAlign = 'center';
    ctx.fillText('Corrige los datos para ver la simulación.', width / 2, height / 2);
    return;
  }
  const { dimension, charges, points, target, forces, net, fields } = result;
  const locations = [...charges, ...points];
  const rangeX = locations.reduce((max, point) => Math.max(max, Math.abs(point.x)), 0);
  const rangeY = locations.reduce((max, point) => Math.max(max, Math.abs(point.y)), 0);
  plotUnit ??= 1 / Math.max(rangeX / 290, rangeY / 115, 1 / 125);
  const unit = plotUnit * zoom;
  const tick = 10 ** Math.floor(Math.log10(82 / unit));
  const step = Math.max(1, Math.round(82 / (tick * unit))) * tick;
  function line(x1, y1, x2, y2, color, width = 1) {
    ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function label(text, x, y, color = colors.text, alignment = 'left') {
    ctx.textAlign = alignment; ctx.fillStyle = color; ctx.fillText(text, x, y);
  }
  if (step > 0 && Number.isFinite(step)) {
    const spacing = step * unit;
    const axisLabelY = Math.min(height - 32, Math.max(32, origin.y));
    for (let i = Math.ceil((24 - origin.x) / spacing); i <= Math.floor((width - 24 - origin.x) / spacing); i++) {
      const x = origin.x + i * spacing;
      line(x, dimension === 1 ? origin.y - 13 : 24, x, dimension === 1 ? origin.y + 13 : height - 24, colors.grid, 2);
      if (i) label(format(i * step), x, height - 12, colors.text, 'center');
    }
    if (dimension === 2) {
      for (let i = Math.ceil((origin.y - height + 24) / spacing); i <= Math.floor((origin.y - 24) / spacing); i++) {
        const y = origin.y - i * spacing;
        line(24, y, width - 24, y, colors.grid);
        if (i) label(format(i * step), 16, y - 5);
      }
      line(origin.x, 24, origin.x, height - 24, colors.axis, 1.5);
      label('y (m)', Math.min(width - 65, Math.max(24, origin.x + 9)), 24);
    }
    line(24, origin.y, width - 24, origin.y, colors.axis, 1.5);
    label('x (m)', width - 27, axisLabelY - 9, colors.text, 'right');
  }
  function arrow(origin, vector, maximum, color, thickness, offset = 0) {
    const magnitude = Physics.magnitude(vector);
    if (!magnitude) return;
    let [x, y] = project(origin);
    y += offset;
    const angle = Math.atan2(-vector.y, vector.x);
    const length = 86 * (magnitude / maximum);
    const head = Math.min(10, length * .5);
    const tipX = x + Math.cos(angle) * length;
    const tipY = y + Math.sin(angle) * length;
    line(x, y, tipX, tipY, color, thickness);
    for (const side of [-1, 1]) {
      line(tipX, tipY, tipX - head * Math.cos(angle + side * .5), tipY - head * Math.sin(angle + side * .5), color, thickness);
    }
  }
  if (byId('show-field').checked) {
    const max = fields.reduce((largest, field) => Math.max(largest, Physics.magnitude(field)), 0);
    fields.forEach((field, i) => arrow(points[i], field, max, colors.field, 2.3));
  }
  if (byId('show-force').checked) {
    const max = forces.reduce((largest, force) => Math.max(largest, Physics.magnitude(force.vector)), Physics.magnitude(net));
    forces.forEach(({ vector }, i) => arrow(charges[target], vector, max, colors.force, 2, dimension === 1 ? -11 - (i % 4) * 6 : 0));
    arrow(charges[target], net, max, colors.net, 3.5, dimension === 1 ? 13 : 0);
  }
  points.forEach((point, i) => {
    const [x, y] = project(point);
    ctx.fillStyle = colors.field; ctx.fillRect(x - 3, y - 3, 6, 6);
    label('P' + (i + 1), x, y + 23, colors.field, 'center');
  });
  charges.forEach((charge, i) => {
    const [x, y] = project(charge);
    const color = charge.q > 0 ? colors.positive : charge.q < 0 ? colors.negative : colors.text;
    ctx.beginPath(); ctx.arc(x, y, 14, 0, 2 * Math.PI); ctx.fillStyle = color; ctx.fill();
    if (i === target) {
      ctx.beginPath(); ctx.arc(x, y, 19, 0, 2 * Math.PI);
      ctx.strokeStyle = colors.net; ctx.lineWidth = 1.5; ctx.stroke();
    }
    label(charge.q > 0 ? '+' : charge.q < 0 ? '−' : '0', x, y + 5, '#fff', 'center');
    label('q' + (i + 1), x, y - 25, color, 'center');
  });
}

function pointerPosition(event) {
  const rect = diagram.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * diagram.width / rect.width,
    y: (event.clientY - rect.top) * diagram.height / rect.height,
  };
}

function hitTest(pixel) {
  if (!result) return null;
  let closest = null;
  let bestDistance = 20;
  for (const group of ['charges', 'points']) {
    result[group].forEach((item, index) => {
      const [x, y] = project(item);
      const distance = Math.hypot(pixel.x - x, pixel.y - y);
      if (distance < bestDistance) {
        closest = { group, index, dx: pixel.x - x, dy: pixel.y - y };
        bestDistance = distance;
      }
    });
  }
  return closest;
}

diagram.addEventListener('pointerdown', event => {
  if (event.button !== 0 || drag || !result) return;
  const pixel = pointerPosition(event);
  const hit = hitTest(pixel);
  event.preventDefault();
  diagram.setPointerCapture(event.pointerId);
  drag = { ...hit, id: event.pointerId, last: pixel };
  diagram.style.cursor = 'grabbing';
});

diagram.addEventListener('pointermove', event => {
  const pixel = pointerPosition(event);
  if (!drag) {
    diagram.style.cursor = result ? 'grab' : 'default';
    return;
  }
  if (event.pointerId !== drag.id || !result) return;
  if (!drag.group) {
    origin.x += pixel.x - drag.last.x;
    if (result.dimension === 2) origin.y += pixel.y - drag.last.y;
    drag.last = pixel;
    draw();
    return;
  }
  const bound = (value, limit) => Math.min(limit - 30, Math.max(30, value));
  const coordinate = offset => Number((offset / (plotUnit * zoom)).toPrecision(6));
  const x = coordinate(bound(pixel.x - drag.dx, diagram.width) - origin.x);
  const y = result.dimension === 1 ? 0 :
    coordinate(origin.y - bound(pixel.y - drag.dy, diagram.height));
  const { group, index } = drag;
  // Una carga y un punto no pueden ocupar la misma posición.
  const coincides = item => item.x === x && item.y === y;
  if (result.charges.some((q, i) => !(group === 'charges' && i === index) && coincides(q)) ||
      (group === 'charges' && result.points.some(coincides))) return;
  const row = byId(group).querySelector('[data-row="' + index + '"]');
  row.querySelector('[name=x]').value = x;
  if (result.dimension === 2) row.querySelector('[name=y]').value = y;
  calculate();
});

function finishDrag(event) {
  if (!drag || drag.id !== event.pointerId) return;
  drag = null;
  diagram.style.cursor = 'default';
  if (diagram.hasPointerCapture(event.pointerId)) diagram.releasePointerCapture(event.pointerId);
}
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  diagram.addEventListener(name, finishDrag);
}

diagram.addEventListener('wheel', event => {
  if (!result || drag || event.ctrlKey || event.metaKey || !event.deltaY) return;
  event.preventDefault();
  changeZoom(event.deltaY < 0 ? 1.15 : 1 / 1.15, pointerPosition(event));
}, { passive: false });
byId('zoom-in').addEventListener('click', () => changeZoom(1.25));
byId('zoom-out').addEventListener('click', () => changeZoom(1 / 1.25));
byId('zoom-reset').addEventListener('click', () => {
  resetView();
  draw();
});

byId('configuration').addEventListener('submit', event => { event.preventDefault(); calculate(); });
byId('configuration').addEventListener('input', calculate);
for (const [button, collection] of [['add-charge', 'charges'], ['add-point', 'points']]) {
  byId(button).addEventListener('click', () => {
    const state = readInput();
    state[collection].push({ y: 0 });
    edit(state);
    byId(collection).querySelector('[data-row]:last-child input').focus();
  });
}
for (const layer of ['show-force', 'show-field']) byId(layer).addEventListener('change', draw);
document.querySelectorAll('[data-case]').forEach(button => button.addEventListener('click', () => loadPreset(button.dataset.case)));
const requestedCase = new URLSearchParams(location.search).get('caso');
loadPreset(Object.hasOwn(presets, requestedCase) ? requestedCase : 'plane');
