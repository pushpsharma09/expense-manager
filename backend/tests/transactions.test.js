
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../server.js';

let userAToken;
let userBToken;
let accountId;
let transactionId;

const userA = {
  name: 'Transaction User A',
  email: 'transactiona@example.com',
  password: 'Test@12345'
};

const userB = {
  name: 'Transaction User B',
  email: 'transactionb@example.com',
  password: 'Test@12345'
};

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await mongoose.connection.dropDatabase();

  const registerA = await request(app)
    .post('/api/auth/register')
    .send(userA);

  const registerB = await request(app)
    .post('/api/auth/register')
    .send(userB);

  userAToken = registerA.body.token;
  userBToken = registerB.body.token;
  accountId = registerA.body.defaultAccount._id;
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('Transaction API', () => {
  test('should create a new income transaction', async () => {
    const response = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        amount: 25000,
        type: 'Income',
        category: 'Salary',
        account: accountId,
        note: 'Monthly salary',
        date: '2026-12-08'
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.amount).toBe(25000);
    expect(response.body.type).toBe('Income');

    transactionId = response.body._id;
  });

  test('should get all transactions for the logged-in user', async () => {
    const response = await request(app)
      .get('/api/transactions')
      .set('Authorization', `Bearer ${userAToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.total).toBe(1);
    expect(response.body.items[0].amount).toBe(25000);
  });

  test('should get a single transaction', async () => {
    const response = await request(app)
      .get(`/api/transactions/${transactionId}`)
      .set('Authorization', `Bearer ${userAToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body._id).toBe(transactionId);
  });

  test('should update a transaction', async () => {
    const response = await request(app)
      .put(`/api/transactions/${transactionId}`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        amount: 30000,
        note: 'Updated salary'
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.amount).toBe(30000);
    expect(response.body.note).toBe('Updated salary');
  });

  test('should prevent another user from seeing transactions', async () => {
    const response = await request(app)
      .get('/api/transactions')
      .set('Authorization', `Bearer ${userBToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.total).toBe(0);
    expect(response.body.items).toHaveLength(0);
  });

  test('should prevent another user from accessing a transaction', async () => {
    const response = await request(app)
      .get(`/api/transactions/${transactionId}`)
      .set('Authorization', `Bearer ${userBToken}`);

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe('Transaction not found');
  });

  test('should delete a transaction', async () => {
    const response = await request(app)
      .delete(`/api/transactions/${transactionId}`)
      .set('Authorization', `Bearer ${userAToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe('Transaction deleted');
  });

  test('should return 404 for a deleted transaction', async () => {
    const response = await request(app)
      .get(`/api/transactions/${transactionId}`)
      .set('Authorization', `Bearer ${userAToken}`);

    expect(response.statusCode).toBe(404);
  });
});
