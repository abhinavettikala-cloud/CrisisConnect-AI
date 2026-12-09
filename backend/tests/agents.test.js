const axios = require('axios');
const Warehouse = require('../models/Warehouse');
const Supply = require('../models/Supply');
const Vehicle = require('../models/Vehicle');
const AgentLog = require('../models/AgentLog');
const weatherAgent = require('../agents/weatherAgent');
const emergencyAgent = require('../agents/emergencyAgent');
const supplyAgent = require('../agents/supplyAgent');
const vehicleAgent = require('../agents/vehicleAgent');
const routeAgent = require('../agents/routeAgent');
const deliveryAgent = require('../agents/deliveryAgent');
const coordinatorAgent = require('../agents/coordinatorAgent');
const { setupTestDB, clearTestDB, teardownTestDB } = require('./setup');

jest.mock('axios');

describe('Seven AI Agents in Isolation & Failure Fallbacks', () => {
  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
    jest.clearAllMocks();
  });

  test('WeatherAgent handles Open-Meteo failure honestly without fabricating values', async () => {
    axios.get.mockRejectedValueOnce(new Error('Network timeout'));

    const res = await weatherAgent.run({ lat: 26.21, lng: 91.68, locationName: 'Riverbend' });
    expect(res.agent).toBe('WeatherAgent');
    expect(res.status).toBe('partial');
    expect(res.data.available).toBe(false);
    expect(res.data.source).toContain('unavailable');
    expect(res.data.fetchedAt).toBeTruthy();
    expect(res.warnings.length).toBeGreaterThan(0);

    const log = await AgentLog.findOne({ agentName: 'WeatherAgent' });
    expect(log).toBeTruthy();
    expect(log.status).toBe('partial');
  });

  test('WeatherAgent computes risk deterministically when Open-Meteo succeeds', async () => {
    axios.get.mockResolvedValueOnce({
      data: {
        current: {
          temperature_2m: 24.5,
          rain: 55,
          wind_speed_10m: 45,
          weather_code: 95,
        },
      },
    });

    const res = await weatherAgent.run({ lat: 26.21, lng: 91.68, locationName: 'Riverbend' });
    expect(res.status).toBe('success');
    expect(res.data.available).toBe(true);
    expect(res.data.riskLevel).toBe('Critical');
    expect(res.data.source).toBe('Open-Meteo API');
  });

  test('EmergencyAssessmentAgent uses deterministic priority fallback when Gemini is unconfigured', async () => {
    const res = await emergencyAgent.run({
      disasterType: 'flood',
      affectedPeople: 500,
      requiredSupplies: [
        { category: 'food', quantity: 200 },
        { category: 'water', quantity: 500 },
        { category: 'first-aid', quantity: 50 },
      ],
      description: 'Village flood',
    });

    expect(['success', 'partial']).toContain(res.status);
    expect(res.data.priority).toBe('Critical');
    expect(res.data.usedFallback).toBe(true);
  });

  test('SupplyAgent allocates deterministically and fails on shortage', async () => {
    const wh = await Warehouse.create({
      warehouseId: 'WH-01',
      warehouseName: 'Guwahati Hub',
      location: { type: 'Point', coordinates: [91.73, 26.14] },
      address: 'Guwahati',
      capacity: 10000,
      status: 'Active',
    });

    await Supply.create({
      supplyId: 'SUP-01',
      supplyName: 'Food',
      category: 'food',
      quantity: 300,
      reservedQuantity: 50,
      distributedQuantity: 0,
      warehouseId: wh._id,
    });

    const okRes = await supplyAgent.run({
      requiredSupplies: [{ category: 'food', quantity: 200 }],
      location: { lat: 26.21, lng: 91.68 },
    });
    expect(okRes.status).toBe('success');
    expect(okRes.data.allocations[0].quantity).toBe(200);

    const failRes = await supplyAgent.run({
      requiredSupplies: [{ category: 'food', quantity: 500 }],
      location: { lat: 26.21, lng: 91.68 },
    });
    expect(failRes.status).toBe('failed');
    expect(failRes.data.shortages[0].shortageQuantity).toBe(250);
  });

  test('VehicleAgent skips Maintenance/Assigned and splits load across multiple vehicles', async () => {
    await Vehicle.insertMany([
      {
        vehicleId: 'VEH-MAINT',
        vehicleType: 'Heavy Truck',
        driverName: 'D1',
        currentLocation: { type: 'Point', coordinates: [91.73, 26.14] },
        capacity: 5000,
        availability: 'Maintenance',
      },
      {
        vehicleId: 'VEH-A1',
        vehicleType: 'Truck',
        driverName: 'D2',
        currentLocation: { type: 'Point', coordinates: [91.73, 26.14] },
        capacity: 600,
        availability: 'Available',
      },
      {
        vehicleId: 'VEH-A2',
        vehicleType: 'Truck',
        driverName: 'D3',
        currentLocation: { type: 'Point', coordinates: [91.74, 26.15] },
        capacity: 600,
        availability: 'Available',
      },
    ]);

    const res = await vehicleAgent.run({
      totalLoadKg: 900,
      warehouseLocation: { lat: 26.14, lng: 91.73 },
      disasterType: 'flood',
    });

    expect(res.status).toBe('success');
    expect(res.data.vehicles.length).toBe(2);
    expect(res.data.vehicles.map((v) => v.vehicleId)).not.toContain('VEH-MAINT');
  });

  test('RouteOptimizationAgent labels OSRM fallback as estimated: true and verified: false', async () => {
    axios.get.mockRejectedValueOnce(new Error('OSRM down'));

    const res = await routeAgent.run({
      origin: { lat: 26.14, lng: 91.73 },
      destination: { lat: 26.21, lng: 91.68 },
    });

    expect(res.status).toBe('partial');
    expect(res.data.estimated).toBe(true);
    expect(res.data.verified).toBe(false);
    expect(res.data.hazardDataAvailable).toBe(false);
  });

  test('DeliveryAgent & CoordinatorAgent mark blocked plan when SupplyAgent fails', async () => {
    const coordRes = await coordinatorAgent.run({
      reliefRequest: { _id: 'req1', requestId: 'REQ-1', location: { name: 'Village' }, priority: 'Critical' },
      emergencyResult: { status: 'success', data: { priority: 'Critical', severityScore: 90 }, warnings: [] },
      weatherResult: { status: 'partial', data: { available: false, riskLevel: 'Unknown' }, warnings: ['No weather'] },
      supplyResult: { status: 'failed', data: { allocations: [], shortages: [{ category: 'food', shortageQuantity: 100 }] }, error: 'Supply shortage' },
      vehicleResult: null,
      routeResult: null,
      deliveryPlanResult: null,
    });

    expect(coordRes.status).toBe('failed');
    expect(coordRes.data.readiness).toBe('blocked');
    expect(coordRes.data.blockingReasons.length).toBeGreaterThan(0);

    const delDraft = await deliveryAgent.run({});
    expect(delDraft.status).toBe('failed');
  });
});
