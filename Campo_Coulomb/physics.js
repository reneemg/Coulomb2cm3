'use strict';

const Physics = (() => {
  const k = 8.99e9;
  const zero = () => ({ x: 0, y: 0 });
  const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
  const scale = (v, n) => ({ x: v.x * n, y: v.y * n });
  const magnitude = ({ x, y }) => Math.hypot(x, y);
  const samePosition = (a, b) => a.x === b.x && a.y === b.y;

  function contribution(source, destination) {
    const offset = { x: destination.x - source.x, y: destination.y - source.y };
    const distance = magnitude(offset);
    const intensity = (k * (source.q * 1e-6) / distance) / distance;
    return {
      distance,
      vector: { x: (offset.x / distance) * intensity, y: (offset.y / distance) * intensity },
    };
  }

  function solve(charges, points, targetIndex, dimension) {
    const required = dimension === 1 ? 2 : 3;
    if (charges.length < required || points.length < 3) throw new Error(`Se requieren al menos ${required} cargas y 3 puntos.`);
    if (charges.some(({ q, x, y }) => ![q, x, y].every(Number.isFinite)) ||
        points.some(({ x, y }) => ![x, y].every(Number.isFinite))) {
      throw new Error('Completa los valores con números finitos.');
    }
    for (const [index, charge] of charges.entries()) {
      const other = charges.findIndex((candidate, i) => i < index && samePosition(candidate, charge));
      if (other >= 0) throw new Error(`q${other + 1} y q${index + 1} ocupan la misma posición.`);
    }
    for (const [index, point] of points.entries()) {
      const charge = charges.findIndex(candidate => samePosition(candidate, point));
      if (charge >= 0) throw new Error(`P${index + 1} coincide con q${charge + 1}. Mueve el punto para calcular su campo.`);
    }

    const target = charges[targetIndex];
    const forces = charges.flatMap((source, index) => {
      if (index === targetIndex) return [];
      const { distance, vector } = contribution(source, target);
      const type = source.q === 0 || target.q === 0 ? 'Nula' :
        Math.sign(source.q) === Math.sign(target.q) ? 'Repulsión' : 'Atracción';
      return [{ index, distance, type, vector: scale(vector, target.q * 1e-6) }];
    });
    const net = forces.reduce((sum, force) => add(sum, force.vector), zero());
    const fields = points.map(point => charges.reduce((sum, charge) => add(sum, contribution(charge, point).vector), zero()));
    if (forces.some(force => !Number.isFinite(force.distance)) ||
        [...forces.map(force => force.vector), net, ...fields].some(v => !Number.isFinite(magnitude(v)))) {
      throw new Error('Las magnitudes exceden el rango numérico. Ajusta las cargas o sus distancias.');
    }
    return { forces, net, fields };
  }
  return { solve, magnitude };
})();
if (typeof module !== 'undefined') module.exports = Physics;
