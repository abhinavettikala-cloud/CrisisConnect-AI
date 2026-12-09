const bcrypt = require('bcryptjs');
const { connectDB, disconnectDB } = require('../config/db');
const env = require('../config/env');

const User = require('../models/User');
const Warehouse = require('../models/Warehouse');
const Supply = require('../models/Supply');
const Vehicle = require('../models/Vehicle');
const Emergency = require('../models/Emergency');
const ReliefRequest = require('../models/ReliefRequest');
const Delivery = require('../models/Delivery');
const Alert = require('../models/Alert');
const AgentLog = require('../models/AgentLog');
const WorkflowRun = require('../models/WorkflowRun');
const { recalculateWarehouseAvailableStock } = require('../services/inventoryService');

const DEMO_PASSWORDS = {
  admin: 'Admin@1234',
  operator: 'Operator@1234',
  viewer: 'Viewer@1234',
};

async function seedDatabase() {
  // Idempotent: clear all collections first
  await Promise.all([
    User.deleteMany({}),
    Warehouse.deleteMany({}),
    Supply.deleteMany({}),
    Vehicle.deleteMany({}),
    Emergency.deleteMany({}),
    ReliefRequest.deleteMany({}),
    Delivery.deleteMany({}),
    Alert.deleteMany({}),
    AgentLog.deleteMany({}),
    WorkflowRun.deleteMany({}),
  ]);

  // 1. Users
  const [adminHash, operatorHash, viewerHash] = await Promise.all([
    bcrypt.hash(DEMO_PASSWORDS.admin, 10),
    bcrypt.hash(DEMO_PASSWORDS.operator, 10),
    bcrypt.hash(DEMO_PASSWORDS.viewer, 10),
  ]);

  const users = await User.insertMany([
    {
      name: 'Command Administrator',
      email: 'admin@demo.com',
      passwordHash: adminHash,
      role: 'admin',
      isDemo: true,
    },
    {
      name: 'Field Operations Lead',
      email: 'operator@demo.com',
      passwordHash: operatorHash,
      role: 'operator',
      isDemo: true,
    },
    {
      name: 'Situation Viewer',
      email: 'viewer@demo.com',
      passwordHash: viewerHash,
      role: 'viewer',
      isDemo: true,
    },
  ]);

  // 2. Five Indian Warehouses
  const warehouses = await Warehouse.insertMany([
    {
      warehouseId: 'WH-01',
      warehouseName: 'Guwahati Brahmaputra Central Hub',
      location: { type: 'Point', coordinates: [91.7362, 26.1445] },
      address: 'Khanapara Logistics Park, Guwahati, Assam',
      region: 'Assam Valley',
      capacity: 25000,
      status: 'Active',
      manager: 'Ananya Sharma',
      contact: '+91-98100-11001',
      isDemo: true,
    },
    {
      warehouseId: 'WH-02',
      warehouseName: 'Jorhat Upper Assam Depot',
      location: { type: 'Point', coordinates: [94.2167, 26.7509] },
      address: 'NH-37 Relief Staging Yard, Jorhat, Assam',
      region: 'Upper Assam',
      capacity: 18000,
      status: 'Active',
      manager: 'Bikram Gogoi',
      contact: '+91-98100-11002',
      isDemo: true,
    },
    {
      warehouseId: 'WH-03',
      warehouseName: 'Kochi Malabar Coastal Depot',
      location: { type: 'Point', coordinates: [76.2673, 9.9312] },
      address: 'Willingdon Island Port Storage, Kochi, Kerala',
      region: 'Kerala Coast',
      capacity: 20000,
      status: 'Active',
      manager: 'Meera Nair',
      contact: '+91-98100-11003',
      isDemo: true,
    },
    {
      warehouseId: 'WH-04',
      warehouseName: 'Bhubaneswar Cyclone Staging Hub',
      location: { type: 'Point', coordinates: [85.8245, 20.2961] },
      address: 'Mancheswar Industrial Estate, Bhubaneswar, Odisha',
      region: 'Coastal Odisha',
      capacity: 22000,
      status: 'Active',
      manager: 'Subhash Mohanty',
      contact: '+91-98100-11004',
      isDemo: true,
    },
    {
      warehouseId: 'WH-05',
      warehouseName: 'Dehradun Himalayan Relief Base',
      location: { type: 'Point', coordinates: [78.0322, 30.3165] },
      address: 'Sahastradhara Road Depot, Dehradun, Uttarakhand',
      region: 'Garhwal Himalayas',
      capacity: 15000,
      status: 'Active',
      manager: 'Raghav Rawat',
      contact: '+91-98100-11005',
      isDemo: true,
    },
  ]);

  // 3. Supplies across all 6 categories in every warehouse
  const categories = [
    { category: 'food', name: 'Ready-to-Eat Food Packets', unit: 'packets', baseQty: 1200 },
    { category: 'water', name: 'Purified Drinking Water (1L)', unit: 'bottles', baseQty: 2500 },
    { category: 'medicine', name: 'Essential Emergency Medicines', unit: 'packs', baseQty: 400 },
    { category: 'first-aid', name: 'Trauma First-Aid Kits', unit: 'kits', baseQty: 300 },
    { category: 'blankets', name: 'Thermal Relief Blankets', unit: 'blankets', baseQty: 600 },
    { category: 'equipment', name: 'Portable Solar Lanterns & Pumps', unit: 'units', baseQty: 120 },
  ];

  const supplyDocs = [];
  let supSeq = 1;
  for (let wIdx = 0; wIdx < warehouses.length; wIdx += 1) {
    const wh = warehouses[wIdx];
    for (const cat of categories) {
      const qty = cat.baseQty + wIdx * 100;
      supplyDocs.push({
        supplyId: `SUP-${String(supSeq++).padStart(2, '0')}`,
        supplyName: `${cat.name} (${wh.warehouseId})`,
        category: cat.category,
        quantity: qty,
        reservedQuantity: wIdx === 0 && cat.category === 'food' ? 100 : 0,
        distributedQuantity: wIdx === 1 && cat.category === 'water' ? 200 : 0,
        unit: cat.unit,
        warehouseId: wh._id,
        minThreshold: 100,
        expiryDate: new Date('2027-12-31'),
        isDemo: true,
      });
    }
  }
  const supplies = await Supply.insertMany(supplyDocs);
  for (const wh of warehouses) {
    await recalculateWarehouseAvailableStock(wh._id);
  }

  // 4. Twelve Vehicles
  const vehicles = await Vehicle.insertMany([
    {
      vehicleId: 'VEH-01',
      vehicleName: 'Brahmaputra Amphibian Rover',
      vehicleType: 'Amphibious Truck',
      driverName: 'Rajesh Kalita',
      warehouseId: warehouses[0]._id,
      currentLocation: { type: 'Point', coordinates: [91.7362, 26.1445] },
      locationSource: 'gps',
      capacity: 5000,
      currentLoad: 0,
      fuelStatus: 95,
      availability: 'Available',
      isDemo: true,
    },
    {
      vehicleId: 'VEH-02',
      vehicleName: 'Assam Heavy Convoy 02',
      vehicleType: 'Heavy Relief Truck',
      driverName: 'Pranab Das',
      warehouseId: warehouses[0]._id,
      currentLocation: { type: 'Point', coordinates: [91.745, 26.152] },
      locationSource: 'gps',
      capacity: 8000,
      currentLoad: 0,
      fuelStatus: 88,
      availability: 'Available',
      isDemo: true,
    },
    {
      vehicleId: 'VEH-03',
      vehicleName: 'Kaziranga Medical Rapid Van',
      vehicleType: 'Medical Van',
      driverName: 'Dr. Kavita Bora',
      warehouseId: warehouses[1]._id,
      currentLocation: { type: 'Point', coordinates: [94.2167, 26.7509] },
      locationSource: 'gps',
      capacity: 2500,
      currentLoad: 0,
      fuelStatus: 92,
      availability: 'Available',
      isDemo: true,
    },
    {
      vehicleId: 'VEH-04',
      vehicleName: 'Upper Assam Amphibian Carrier',
      vehicleType: 'Amphibious Truck',
      driverName: 'Dipankar Hazarika',
      warehouseId: warehouses[1]._id,
      currentLocation: { type: 'Point', coordinates: [94.22, 26.755] },
      locationSource: 'simulated',
      capacity: 4500,
      currentLoad: 1200,
      fuelStatus: 74,
      availability: 'On the Way',
      isDemo: true,
    },
    {
      vehicleId: 'VEH-05',
      vehicleName: 'Malabar Coastal Transporter',
      vehicleType: 'Heavy Relief Truck',
      driverName: 'Suresh Menon',
      warehouseId: warehouses[2]._id,
      currentLocation: { type: 'Point', coordinates: [76.2673, 9.9312] },
      locationSource: 'gps',
      capacity: 7500,
      currentLoad: 0,
      fuelStatus: 90,
      availability: 'Available',
      isDemo: true,
    },
    {
      vehicleId: 'VEH-06',
      vehicleName: 'Wayanad 4x4 Hill Rescue',
      vehicleType: '4x4 Terrain Truck',
      driverName: 'Arjun Kurian',
      warehouseId: warehouses[2]._id,
      currentLocation: { type: 'Point', coordinates: [76.082, 11.685] },
      locationSource: 'simulated',
      capacity: 3000,
      currentLoad: 900,
      fuelStatus: 68,
      availability: 'On the Way',
      isDemo: true,
    },
    {
      vehicleId: 'VEH-07',
      vehicleName: 'Kalinga Cyclone Carrier',
      vehicleType: 'Heavy Relief Truck',
      driverName: 'Manoj Patnaik',
      warehouseId: warehouses[3]._id,
      currentLocation: { type: 'Point', coordinates: [85.8245, 20.2961] },
      locationSource: 'gps',
      capacity: 9000,
      currentLoad: 0,
      fuelStatus: 94,
      availability: 'Available',
      isDemo: true,
    },
    {
      vehicleId: 'VEH-08',
      vehicleName: 'Puri Coastal Amphibian',
      vehicleType: 'Amphibious Truck',
      driverName: 'Ramesh Behera',
      warehouseId: warehouses[3]._id,
      currentLocation: { type: 'Point', coordinates: [85.831, 20.285] },
      locationSource: 'gps',
      capacity: 4000,
      currentLoad: 0,
      fuelStatus: 82,
      availability: 'Available',
      isDemo: true,
    },
    {
      vehicleId: 'VEH-09',
      vehicleName: 'Garhwal Mountain Hauler',
      vehicleType: '4x4 Terrain Truck',
      driverName: 'Vikram Negi',
      warehouseId: warehouses[4]._id,
      currentLocation: { type: 'Point', coordinates: [78.0322, 30.3165] },
      locationSource: 'gps',
      capacity: 3500,
      currentLoad: 0,
      fuelStatus: 91,
      availability: 'Available',
      isDemo: true,
    },
    {
      vehicleId: 'VEH-10',
      vehicleName: 'Himalayan Medical Unit',
      vehicleType: 'Medical Van',
      driverName: 'Neha Joshi',
      warehouseId: warehouses[4]._id,
      currentLocation: { type: 'Point', coordinates: [78.04, 30.32] },
      locationSource: 'gps',
      capacity: 2000,
      currentLoad: 0,
      fuelStatus: 40,
      availability: 'Maintenance',
      isDemo: true,
    },
    {
      vehicleId: 'VEH-11',
      vehicleName: 'Brahmaputra Reserve Truck',
      vehicleType: 'Heavy Relief Truck',
      driverName: 'Sanjay Baruah',
      warehouseId: warehouses[0]._id,
      currentLocation: { type: 'Point', coordinates: [91.72, 26.14] },
      locationSource: 'gps',
      capacity: 6000,
      currentLoad: 0,
      fuelStatus: 85,
      availability: 'Available',
      isDemo: true,
    },
    {
      vehicleId: 'VEH-12',
      vehicleName: 'Odisha Rapid Logistics Van',
      vehicleType: 'Medical Van',
      driverName: 'Pooja Panda',
      warehouseId: warehouses[3]._id,
      currentLocation: { type: 'Point', coordinates: [85.81, 20.3] },
      locationSource: 'gps',
      capacity: 2500,
      currentLoad: 0,
      fuelStatus: 96,
      availability: 'Available',
      isDemo: true,
    },
  ]);

  // 5. Five Indian Emergencies
  const emergencies = await Emergency.insertMany([
    {
      emergencyId: 'EMG-1001',
      title: 'Riverbend Village Flash Flood (Assam)',
      disasterType: 'flood',
      description: 'Brahmaputra embankment breach isolating Riverbend Village with 500 residents.',
      location: { name: 'Riverbend Village, Kamrup', region: 'Assam Valley', type: 'Point', coordinates: [91.68, 26.21] },
      affectedPopulation: 500,
      requiredSupplies: [
        { category: 'food', quantity: 200 },
        { category: 'water', quantity: 500 },
        { category: 'first-aid', quantity: 50 },
      ],
      priority: 'Critical',
      severityScore: 92,
      status: 'Pending',
      isDemo: true,
    },
    {
      emergencyId: 'EMG-1002',
      title: 'Majuli Island Monsoon Surge',
      disasterType: 'flood',
      description: 'Rising river levels cutting off ferry access to southern Majuli hamlets.',
      location: { name: 'Majuli Island, Jorhat', region: 'Upper Assam', type: 'Point', coordinates: [94.167, 26.95] },
      affectedPopulation: 320,
      requiredSupplies: [
        { category: 'food', quantity: 150 },
        { category: 'water', quantity: 300 },
      ],
      priority: 'High',
      severityScore: 78,
      status: 'In Progress',
      isDemo: true,
    },
    {
      emergencyId: 'EMG-1003',
      title: 'Wayanad Hillslope Landslide',
      disasterType: 'landslide',
      description: 'Heavy rain triggered slope failure blocking two valley approach roads.',
      location: { name: 'Meppadi Sector, Wayanad', region: 'Kerala', type: 'Point', coordinates: [76.134, 11.556] },
      affectedPopulation: 210,
      requiredSupplies: [
        { category: 'medicine', quantity: 80 },
        { category: 'blankets', quantity: 150 },
      ],
      priority: 'High',
      severityScore: 76,
      status: 'In Progress',
      isDemo: true,
    },
    {
      emergencyId: 'EMG-1004',
      title: 'Puri Coast Cyclone Shelter Alert',
      disasterType: 'cyclone',
      description: 'Coastal storm surge warning requiring pre-positioned shelter kits.',
      location: { name: 'Puri Coastal Belt', region: 'Odisha', type: 'Point', coordinates: [85.8312, 19.8135] },
      affectedPopulation: 850,
      requiredSupplies: [
        { category: 'equipment', quantity: 50000 }, // Intentional shortage scenario
      ],
      priority: 'Critical',
      severityScore: 95,
      status: 'Pending',
      isDemo: true,
    },
    {
      emergencyId: 'EMG-1005',
      title: 'Chamoli Tremor Relief Camp',
      disasterType: 'earthquake',
      description: 'Moderate seismic tremor damaging rural housing in Chamoli valley.',
      location: { name: 'Gopeshwar, Chamoli', region: 'Uttarakhand', type: 'Point', coordinates: [79.319, 30.412] },
      affectedPopulation: 140,
      requiredSupplies: [
        { category: 'blankets', quantity: 140 },
        { category: 'first-aid', quantity: 40 },
      ],
      priority: 'Medium',
      severityScore: 58,
      status: 'Completed',
      isDemo: true,
    },
  ]);

  // 6. Eight Relief Requests (including Flagship + Intentional Shortage)
  const requests = await ReliefRequest.insertMany([
    {
      requestId: 'REQ-2001',
      emergencyId: emergencies[0]._id,
      location: { name: 'Riverbend Village, Kamrup', lat: 26.21, lng: 91.68 },
      disasterType: 'flood',
      requiredSupplies: [
        { category: 'food', quantity: 200 },
        { category: 'water', quantity: 500 },
        { category: 'first-aid', quantity: 50 },
      ],
      affectedPeople: 500,
      priority: 'Critical',
      status: 'Pending',
      notes: 'Flagship flood scenario: 500 villagers isolated by embankment breach.',
      isDemo: true,
    },
    {
      requestId: 'REQ-2002',
      emergencyId: emergencies[3]._id,
      location: { name: 'Puri Coastal Belt', lat: 19.8135, lng: 85.8312 },
      disasterType: 'cyclone',
      requiredSupplies: [{ category: 'equipment', quantity: 50000 }],
      affectedPeople: 850,
      priority: 'Critical',
      status: 'Pending',
      notes: 'Intentional shortage scenario: equipment demand exceeds total network stock.',
      isDemo: true,
    },
    {
      requestId: 'REQ-2003',
      emergencyId: emergencies[1]._id,
      location: { name: 'Majuli Island, Jorhat', lat: 26.95, lng: 94.167 },
      disasterType: 'flood',
      requiredSupplies: [
        { category: 'food', quantity: 150 },
        { category: 'water', quantity: 300 },
      ],
      affectedPeople: 320,
      priority: 'High',
      status: 'In Progress',
      assignedWarehouse: warehouses[1]._id,
      assignedVehicle: vehicles[3]._id,
      isDemo: true,
    },
    {
      requestId: 'REQ-2004',
      emergencyId: emergencies[2]._id,
      location: { name: 'Meppadi Sector, Wayanad', lat: 11.556, lng: 76.134 },
      disasterType: 'landslide',
      requiredSupplies: [
        { category: 'medicine', quantity: 80 },
        { category: 'blankets', quantity: 150 },
      ],
      affectedPeople: 210,
      priority: 'High',
      status: 'In Progress',
      assignedWarehouse: warehouses[2]._id,
      assignedVehicle: vehicles[5]._id,
      isDemo: true,
    },
    {
      requestId: 'REQ-2005',
      emergencyId: emergencies[4]._id,
      location: { name: 'Gopeshwar, Chamoli', lat: 30.412, lng: 79.319 },
      disasterType: 'earthquake',
      requiredSupplies: [
        { category: 'blankets', quantity: 140 },
        { category: 'first-aid', quantity: 40 },
      ],
      affectedPeople: 140,
      priority: 'Medium',
      status: 'Completed',
      assignedWarehouse: warehouses[4]._id,
      assignedVehicle: vehicles[8]._id,
      isDemo: true,
    },
    {
      requestId: 'REQ-2006',
      emergencyId: emergencies[0]._id,
      location: { name: 'Southbank Camp, Kamrup', lat: 26.17, lng: 91.69 },
      disasterType: 'flood',
      requiredSupplies: [{ category: 'water', quantity: 400 }],
      affectedPeople: 260,
      priority: 'High',
      status: 'Planned',
      isDemo: true,
    },
    {
      requestId: 'REQ-2007',
      emergencyId: emergencies[1]._id,
      location: { name: 'Kamalabari Ghat, Majuli', lat: 26.92, lng: 94.18 },
      disasterType: 'flood',
      requiredSupplies: [{ category: 'medicine', quantity: 60 }],
      affectedPeople: 90,
      priority: 'Medium',
      status: 'Completed',
      isDemo: true,
    },
    {
      requestId: 'REQ-2008',
      emergencyId: emergencies[2]._id,
      location: { name: 'Chooralmala Camp, Wayanad', lat: 11.54, lng: 76.14 },
      disasterType: 'landslide',
      requiredSupplies: [{ category: 'food', quantity: 100 }],
      affectedPeople: 80,
      priority: 'Low',
      status: 'Rejected',
      notes: 'Duplicate camp request consolidated into REQ-2004.',
      isDemo: true,
    },
  ]);

  // 7. Four Example Deliveries
  const deliveries = await Delivery.insertMany([
    {
      deliveryId: 'DEL-3001',
      reliefRequestId: requests[2]._id,
      vehicleId: vehicles[3]._id,
      warehouseId: warehouses[1]._id,
      destination: { name: 'Majuli Island, Jorhat', lat: 26.95, lng: 94.167 },
      supplies: [
        { supplyId: supplies[6]._id, category: 'food', quantity: 150 },
        { supplyId: supplies[7]._id, category: 'water', quantity: 300 },
      ],
      route: {
        distanceKm: 34.5,
        durationMin: 65,
        verified: false,
        hazardDataAvailable: false,
        notes: 'OSRM route; Unverified until ferry crossing clearance.',
      },
      deliveryStatus: 'In Transit',
      statusHistory: [
        { status: 'Planned', at: new Date(Date.now() - 3600000), by: 'DeliveryAgent', note: 'Plan generated' },
        { status: 'Approved', at: new Date(Date.now() - 3000000), by: 'admin@demo.com', note: 'Approved by admin' },
        { status: 'In Transit', at: new Date(Date.now() - 1800000), by: 'DeliveryAgent', note: 'Convoy en route' },
      ],
      approvedBy: users[0]._id,
      approvedAt: new Date(Date.now() - 3000000),
      startedAt: new Date(Date.now() - 1800000),
      progressPercent: 55,
      isDemo: true,
    },
    {
      deliveryId: 'DEL-3002',
      reliefRequestId: requests[3]._id,
      vehicleId: vehicles[5]._id,
      warehouseId: warehouses[2]._id,
      destination: { name: 'Meppadi Sector, Wayanad', lat: 11.556, lng: 76.134 },
      supplies: [
        { supplyId: supplies[14]._id, category: 'medicine', quantity: 80 },
        { supplyId: supplies[16]._id, category: 'blankets', quantity: 150 },
      ],
      route: {
        distanceKm: 185.2,
        durationMin: 240,
        verified: false,
        hazardDataAvailable: false,
        notes: 'Ghat road advisory active; Unverified.',
      },
      deliveryStatus: 'In Transit',
      statusHistory: [
        { status: 'Planned', at: new Date(Date.now() - 7200000), by: 'DeliveryAgent', note: 'Plan generated' },
        { status: 'Approved', at: new Date(Date.now() - 6000000), by: 'admin@demo.com', note: 'Approved by admin' },
        { status: 'In Transit', at: new Date(Date.now() - 3600000), by: 'DeliveryAgent', note: 'En route via NH-766' },
      ],
      approvedBy: users[0]._id,
      approvedAt: new Date(Date.now() - 6000000),
      startedAt: new Date(Date.now() - 3600000),
      progressPercent: 40,
      isDemo: true,
    },
    {
      deliveryId: 'DEL-3003',
      reliefRequestId: requests[4]._id,
      vehicleId: vehicles[8]._id,
      warehouseId: warehouses[4]._id,
      destination: { name: 'Gopeshwar, Chamoli', lat: 30.412, lng: 79.319 },
      supplies: [
        { supplyId: supplies[28]._id, category: 'blankets', quantity: 140 },
        { supplyId: supplies[27]._id, category: 'first-aid', quantity: 40 },
      ],
      route: {
        distanceKm: 210.4,
        durationMin: 310,
        verified: true,
        hazardDataAvailable: true,
        notes: 'Cleared by state highway patrol.',
      },
      deliveryStatus: 'Delivered',
      statusHistory: [
        { status: 'Planned', at: new Date(Date.now() - 86400000), by: 'DeliveryAgent', note: 'Plan generated' },
        { status: 'Approved', at: new Date(Date.now() - 82800000), by: 'admin@demo.com', note: 'Approved' },
        { status: 'Delivered', at: new Date(Date.now() - 60000000), by: 'operator@demo.com', note: 'Delivered at camp' },
      ],
      approvedBy: users[0]._id,
      approvedAt: new Date(Date.now() - 82800000),
      startedAt: new Date(Date.now() - 79200000),
      completedAt: new Date(Date.now() - 60000000),
      progressPercent: 100,
      isDemo: true,
    },
    {
      deliveryId: 'DEL-3004',
      reliefRequestId: requests[6]._id,
      vehicleId: vehicles[2]._id,
      warehouseId: warehouses[1]._id,
      destination: { name: 'Kamalabari Ghat, Majuli', lat: 26.92, lng: 94.18 },
      supplies: [{ supplyId: supplies[8]._id, category: 'medicine', quantity: 60 }],
      route: {
        distanceKm: 29.1,
        durationMin: 55,
        verified: false,
        hazardDataAvailable: false,
        notes: 'Completed medical drop.',
      },
      deliveryStatus: 'Delivered',
      statusHistory: [
        { status: 'Planned', at: new Date(Date.now() - 43200000), by: 'DeliveryAgent', note: 'Plan generated' },
        { status: 'Approved', at: new Date(Date.now() - 40000000), by: 'admin@demo.com', note: 'Approved' },
        { status: 'Delivered', at: new Date(Date.now() - 32000000), by: 'operator@demo.com', note: 'Delivered' },
      ],
      approvedBy: users[0]._id,
      approvedAt: new Date(Date.now() - 40000000),
      startedAt: new Date(Date.now() - 38000000),
      completedAt: new Date(Date.now() - 32000000),
      progressPercent: 100,
      isDemo: true,
    },
  ]);

  // 8. Alerts
  await Alert.insertMany([
    {
      alertId: 'ALT-01',
      alertType: 'emergency_created',
      severity: 'critical',
      message: 'Riverbend Village Flood (REQ-2001): 500 people affected. Awaiting AI Swarm coordination.',
      location: { name: 'Riverbend Village, Kamrup', lat: 26.21, lng: 91.68 },
      acknowledged: false,
      isDemo: true,
    },
    {
      alertId: 'ALT-02',
      alertType: 'weather_advisory',
      severity: 'warning',
      message: 'Monsoon rainfall advisory across Assam Valley and Wayanad sectors.',
      location: { name: 'Assam Valley', lat: 26.18, lng: 91.74 },
      acknowledged: false,
      isDemo: true,
    },
    {
      alertId: 'ALT-03',
      alertType: 'vehicle_maintenance',
      severity: 'info',
      message: 'VEH-10 (Himalayan Medical Unit) is in Maintenance at WH-05.',
      location: { name: 'Dehradun Base', lat: 30.3165, lng: 78.0322 },
      acknowledged: true,
      isDemo: true,
    },
  ]);

  return {
    users: users.length,
    warehouses: warehouses.length,
    supplies: supplies.length,
    vehicles: vehicles.length,
    emergencies: emergencies.length,
    requests: requests.length,
    deliveries: deliveries.length,
  };
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB(env.mongodbUri);
      const summary = await seedDatabase();
      console.log('Seed completed successfully:', summary);
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error('Seed failed:', err.message);
      process.exit(1);
    }
  })();
}

module.exports = {
  seedDatabase,
  DEMO_PASSWORDS,
};
