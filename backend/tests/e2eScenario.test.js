const http = require('http');
const express = require('express');
const request = require('supertest');
const axios = require('axios');
const { io: ioClient } = require('socket.io-client');
const { app } = require('../server');
const { initSockets, stopVehicleSimulator } = require('../sockets/socketHandler');
const { seedDatabase, DEMO_PASSWORDS } = require('../seed/seed');
const Supply = require('../models/Supply');
const Vehicle = require('../models/Vehicle');
const ReliefRequest = require('../models/ReliefRequest');
const WorkflowRun = require('../models/WorkflowRun');
const { setupTestDB, clearTestDB, teardownTestDB } = require('./setup');

jest.mock('axios');

describe('End-to-End Flood Scenario, Double-Allocation Prevention & Socket.IO', () => {
  let adminToken;
  let httpServer;
  let socketUrl;
  let clientSocket;
  const receivedEvents = [];

  beforeAll(async () => {
    await setupTestDB();
    httpServer = http.createServer(app);
    initSockets(httpServer);
    await new Promise((resolve) => {
      httpServer.listen(0, '127.0.0.1', () => {
        const addr = httpServer.address();
        socketUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    stopVehicleSimulator();
    if (clientSocket) {
      clientSocket.disconnect();
    }
    await new Promise((resolve) => httpServer.close(resolve));
    await teardownTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
    await seedDatabase();
    receivedEvents.length = 0;

    // Mock Open-Meteo and OSRM
    axios.get.mockImplementation((url) => {
      if (String(url).includes('open-meteo')) {
        return Promise.resolve({
          data: {
            current: { temperature_2m: 25, rain: 32, wind_speed_10m: 38, weather_code: 65 },
          },
        });
      }
      if (String(url).includes('osrm')) {
        return Promise.resolve({
          data: {
            routes: [
              {
                distance: 14200,
                duration: 1500,
                geometry: { type: 'LineString', coordinates: [[91.7362, 26.1445], [91.68, 26.21]] },
              },
            ],
          },
        });
      }
      return Promise.reject(new Error('Unexpected external call'));
    });

    // 1. Log in as admin
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@demo.com', password: DEMO_PASSWORDS.admin });
    expect(loginRes.status).toBe(200);
    adminToken = loginRes.body.data.token;

    // Connect Socket.IO with JWT
    if (clientSocket) clientSocket.disconnect();
    clientSocket = ioClient(socketUrl, {
      auth: { token: adminToken },
      transports: ['websocket'],
    });
    await new Promise((resolve, reject) => {
      clientSocket.on('connect', resolve);
      clientSocket.on('connect_error', reject);
    });
    [
      'deliveryPlanGenerated',
      'deliveryApproved',
      'deliveryStarted',
      'deliveryCompleted',
      'inventoryUpdated',
    ].forEach((ev) => {
      clientSocket.on(ev, (payload) => receivedEvents.push({ event: ev, payload }));
    });
  });

  test('Socket.IO rejects unauthenticated handshake', async () => {
    const badSocket = ioClient(socketUrl, { transports: ['websocket'] });
    const err = await new Promise((resolve) => {
      badSocket.on('connect_error', (e) => resolve(e));
    });
    expect(err.message).toContain('Authentication error');
    badSocket.disconnect();
  });

  test('Full Section 12 E2E Flood Scenario + Shortage Scenario', async () => {
    // 2. Create the flood relief request (500 people, 200 food, 500 water, 50 first-aid)
    const createReqRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        location: { name: 'Riverbend E2E Village', lat: 26.21, lng: 91.68 },
        disasterType: 'flood',
        affectedPeople: 500,
        requiredSupplies: [
          { category: 'food', quantity: 200 },
          { category: 'water', quantity: 500 },
          { category: 'first-aid', quantity: 50 },
        ],
        notes: 'E2E flood scenario',
      });
    expect(createReqRes.status).toBe(201);
    const reqId = createReqRes.body.data.requestId;

    // 3. Call analyze-emergency and coordinate-delivery
    const analyzeRes = await request(app)
      .post('/api/agents/analyze-emergency')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ requestId: reqId });
    expect(analyzeRes.status).toBe(200);
    expect(analyzeRes.body.data.emergencyAssessment.data.priority).toBe('Critical');

    const coordRes = await request(app)
      .post('/api/agents/coordinate-delivery')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ requestId: reqId });
    expect(coordRes.status).toBe(200);

    const { workflowRun, plan } = coordRes.body.data;
    expect(workflowRun.status).toBe('awaiting_approval');
    expect(plan.readiness).toBe('ready_for_approval');
    expect(plan.allocations.length).toBe(3);
    expect(plan.vehicles.length).toBeGreaterThanOrEqual(1);
    expect(plan.route.verified).toBe(false);
    expect(plan.weather.source).toBe('Open-Meteo API');
    expect(plan.weather.fetchedAt).toBeTruthy();

    // 5. Approve with POST /api/agents/approve-delivery
    const approveRes = await request(app)
      .post('/api/agents/approve-delivery')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ requestId: reqId });
    expect(approveRes.status).toBe(200);
    const delivery = approveRes.body.data.delivery;
    expect(delivery.deliveryStatus).toBe('Dispatched');

    // Confirm stock reserved & vehicle assigned
    for (const alloc of plan.allocations) {
      const sup = await Supply.findById(alloc.supplyId);
      expect(sup.reservedQuantity).toBeGreaterThanOrEqual(alloc.quantity);
    }
    const assignedVeh = await Vehicle.findById(delivery.vehicleId);
    expect(assignedVeh.availability).toBe('On the Way');

    // Wait briefly for socket events
    await new Promise((r) => setTimeout(r, 100));
    expect(receivedEvents.some((e) => e.event === 'deliveryStarted')).toBe(true);
    expect(receivedEvents.some((e) => e.event === 'deliveryPlanGenerated')).toBe(true);

    // 6. Update delivery status to Delivered
    const deliverRes = await request(app)
      .put(`/api/deliveries/${delivery.deliveryId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ deliveryStatus: 'Delivered', note: 'Arrived safely' });
    expect(deliverRes.status).toBe(200);
    expect(deliverRes.body.data.deliveryStatus).toBe('Delivered');

    // Confirm stock moved to distributed, vehicle freed, request Completed
    const freedVeh = await Vehicle.findById(delivery.vehicleId);
    expect(freedVeh.availability).toBe('Available');
    expect(freedVeh.currentLoad).toBe(0);

    const completedReq = await ReliefRequest.findOne({ requestId: reqId });
    expect(completedReq.status).toBe('Completed');

    await new Promise((r) => setTimeout(r, 100));
    expect(receivedEvents.some((e) => e.event === 'deliveryCompleted')).toBe(true);

    // 7. Repeat with the shortage scenario (REQ-2002)
    const shortageCoordRes = await request(app)
      .post('/api/agents/coordinate-delivery')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ requestId: 'REQ-2002' });
    expect(shortageCoordRes.status).toBe(200);
    expect(shortageCoordRes.body.data.plan.readiness).toBe('blocked');
    expect(shortageCoordRes.body.data.plan.blockingReasons.length).toBeGreaterThan(0);

    const wfRun = await WorkflowRun.findOne({
      workflowRunId: shortageCoordRes.body.data.workflowRun.workflowRunId,
    });
    expect(wfRun.status).toBe('failed');

    // Trying to approve a blocked plan must fail with 422
    const badApprove = await request(app)
      .post('/api/agents/approve-delivery')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ requestId: 'REQ-2002' });
    expect(badApprove.status).toBe(422);
  });

  test('Double-allocation prevention on parallel approval requests', async () => {
    const coordRes = await request(app)
      .post('/api/agents/coordinate-delivery')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ requestId: 'REQ-2001' });
    expect(coordRes.body.data.plan.readiness).toBe('ready_for_approval');

    const [r1, r2] = await Promise.all([
      request(app)
        .post('/api/agents/approve-delivery')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ requestId: 'REQ-2001' }),
      request(app)
        .post('/api/agents/approve-delivery')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ requestId: 'REQ-2001' }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([200, 409]);
  });
});
