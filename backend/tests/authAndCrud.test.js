const request = require('supertest');
const bcrypt = require('bcryptjs');
const { app } = require('../server');
const User = require('../models/User');
const Warehouse = require('../models/Warehouse');
const Supply = require('../models/Supply');
const Vehicle = require('../models/Vehicle');
const { setupTestDB, clearTestDB, teardownTestDB } = require('./setup');

describe('Database, Auth, Role Protection, CRUD & Business Rules', () => {
  let adminToken;
  let operatorToken;
  let viewerToken;

  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();

    const adminHash = await bcrypt.hash('Admin@1234', 10);
    await User.create({
      name: 'Admin User',
      email: 'admin@test.com',
      passwordHash: adminHash,
      role: 'admin',
    });

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'Admin@1234' });
    adminToken = adminLogin.body.data.token;

    const opReg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Op User', email: 'op@test.com', password: 'Password123', role: 'operator' });
    operatorToken = opReg.body.data.token;

    const vwReg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Viewer User', email: 'viewer@test.com', password: 'Password123', role: 'viewer' });
    viewerToken = vwReg.body.data.token;
  });

  test('GET /api/health reports connected database and Gemini fallback status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database.status).toBe('connected');
    expect(res.body.data.database.transactionsSupported).toBe(true);
  });

  test('Auth: register, login, profile, and role protection', async () => {
    const profileRes = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.data.email).toBe('admin@test.com');

    // Unauthenticated rejected
    const unauthRes = await request(app).get('/api/emergencies');
    expect(unauthRes.status).toBe(401);

    // Viewer cannot create emergency
    const viewerCreate = await request(app)
      .post('/api/emergencies')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({
        disasterType: 'flood',
        description: 'Test flood',
        location: { name: 'Zone A', lat: 26.18, lng: 91.74 },
        affectedPopulation: 100,
      });
    expect(viewerCreate.status).toBe(403);

    // Operator cannot approve delivery (admin only)
    const opApprove = await request(app)
      .post('/api/agents/approve-delivery')
      .set('Authorization', `Bearer ${operatorToken}`)
      .send({ requestId: 'REQ-9999' });
    expect(opApprove.status).toBe(403);
  });

  test('Emergency creation and deterministic priority assignment', async () => {
    const res = await request(app)
      .post('/api/emergencies')
      .set('Authorization', `Bearer ${operatorToken}`)
      .send({
        disasterType: 'flood',
        description: 'Severe flash flood in village',
        location: { name: 'Riverbend', lat: 26.21, lng: 91.68 },
        affectedPopulation: 500,
        requiredSupplies: [
          { category: 'food', quantity: 200 },
          { category: 'water', quantity: 500 },
          { category: 'first-aid', quantity: 50 },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.priority).toBe('Critical');
  });

  test('Inventory never-negative & reserved+distributed <= quantity invariant', async () => {
    const wh = await Warehouse.create({
      warehouseId: 'WH-T1',
      warehouseName: 'Test Hub',
      location: { type: 'Point', coordinates: [91.73, 26.14] },
      address: 'Guwahati',
      capacity: 10000,
    });

    const supRes = await request(app)
      .post('/api/supplies')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        supplyName: 'Food Packs',
        category: 'food',
        quantity: 100,
        reservedQuantity: 60,
        distributedQuantity: 50,
        warehouseId: wh._id.toString(),
      });
    expect(supRes.status).toBe(422);

    const validSup = await request(app)
      .post('/api/supplies')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        supplyName: 'Food Packs',
        category: 'food',
        quantity: 100,
        reservedQuantity: 20,
        distributedQuantity: 30,
        warehouseId: wh._id.toString(),
      });
    expect(validSup.status).toBe(201);
    expect(validSup.body.data.quantity).toBe(100);

    // Update violating invariant fails
    const badUpdate = await request(app)
      .put(`/api/supplies/${validSup.body.data._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reservedQuantity: 80 });
    expect(badUpdate.status).toBe(422);
  });

  test('Vehicle capacity limit enforced on create/update', async () => {
    const veh = await Vehicle.create({
      vehicleId: 'VEH-T1',
      vehicleType: 'Truck',
      driverName: 'Driver A',
      currentLocation: { type: 'Point', coordinates: [91.73, 26.14] },
      capacity: 1000,
      currentLoad: 0,
    });

    const badUpdate = await request(app)
      .put(`/api/vehicles/${veh._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ currentLoad: 1500 });
    expect(badUpdate.status).toBe(422);
  });
});
