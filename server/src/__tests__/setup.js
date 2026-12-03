import supertest from 'supertest';

export function startSuperTest(app) {
  return supertest(app);
}