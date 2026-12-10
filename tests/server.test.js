// Tests de integración de la API HTTP (añadidos por Mario) con Supertest
const request = require('supertest');
const server = require('../src/server');

describe('API de notas', () => {
  test('GET / devuelve el mensaje de bienvenida', async () => {
    const res = await request(server).get('/');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ mensaje: 'API de notas CESA7000' });
  });

  test('GET /media calcula la media y si aprueba', async () => {
    const res = await request(server).get('/media?notas=5,7,9');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ media: 7, aprobado: true });
  });

  test('GET /media con suspenso', async () => {
    const res = await request(server).get('/media?notas=2,4.5');
    expect(res.body).toEqual({ media: 3.25, aprobado: false });
  });

  test('GET /calificacion devuelve la calificación', async () => {
    const res = await request(server).get('/calificacion?nota=7.5');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ nota: 7.5, calificacion: 'Notable' });
  });

  test.each([
    ['/media', 'lista vacía'],
    ['/media?notas=', 'parámetro vacío'],
    ['/media?notas=5,abc', 'texto en la lista'],
    ['/media?notas=5,12', 'nota fuera de rango'],
    ['/calificacion', 'falta la nota'],
    ['/calificacion?nota=-3', 'nota negativa'],
    ['/calificacion?nota=6,5', 'decimal con coma'],
  ])('GET %s responde 400 (%s)', async (ruta) => {
    const res = await request(server).get(ruta);
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  test('una ruta inexistente responde 404', async () => {
    const res = await request(server).get('/no-existe');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Ruta no encontrada' });
  });

  test('un método distinto de GET responde 405', async () => {
    const res = await request(server).post('/media');
    expect(res.status).toBe(405);
    expect(res.body).toEqual({ error: 'Método no permitido' });
  });
});