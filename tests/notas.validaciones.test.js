// Tests unitarios adicionales (añadidos por Mario): límites y validaciones
const { media, aprobado, calificacion } = require('../src/notas');

describe('media()', () => {
  test('redondea a dos decimales', () => {
    expect(media([6, 7, 7])).toBe(6.67);
  });
  test('rechaza una lista vacía', () => {
    expect(() => media([])).toThrow('Hace falta al menos una nota');
  });
  test('rechaza un valor que no es una lista', () => {
    expect(() => media('5,7')).toThrow('Hace falta al menos una nota');
  });
  test('rechaza una nota fuera de rango', () => {
    expect(() => media([5, 11])).toThrow('La nota debe ser un número entre 0 y 10');
  });
});

describe('aprobado()', () => {
  test('un 5 es aprobado (límite inferior)', () => {
    expect(aprobado(5)).toBe(true);
  });
  test('rechaza NaN', () => {
    expect(() => aprobado(NaN)).toThrow();
  });
});

describe('calificacion()', () => {
  test.each([
    [0, 'Suspenso'],
    [4.99, 'Suspenso'],
    [5, 'Aprobado'],
    [6, 'Bien'],
    [7, 'Notable'],
    [8.99, 'Notable'],
    [9, 'Sobresaliente'],
    [10, 'Sobresaliente'],
  ])('la nota %p es %p', (nota, esperado) => {
    expect(calificacion(nota)).toBe(esperado);
  });
  test('rechaza una nota negativa', () => {
    expect(() => calificacion(-1)).toThrow();
  });
  test('rechaza un texto', () => {
    expect(() => calificacion('7')).toThrow();
  });
});
