import React from 'react';
import { MapContainer, TileLayer, CircleMarker, Polyline, Popup } from 'react-leaflet';
import { AlertTriangle } from 'lucide-react';
import { formatCoords } from '../../utils/formatters';

export function MapView({
  emergencies = [],
  requests = [],
  warehouses = [],
  camps = [],
  vehicles = [],
  deliveries = [],
  layers = {
    emergencies: true,
    requests: true,
    warehouses: true,
    camps: true,
    availableVehicles: true,
    activeVehicles: true,
    routes: true,
  },
  verifiedHazards = [],
  center = [26.175, 91.745],
  zoom = 5,
  heightClass = 'h-[540px]',
}) {
  return (
    <div className="space-y-3">
      {/* Honest hazard-data disclosure banner (Section 8 & 11) */}
      {verifiedHazards.length === 0 && (
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
          <span>
            <strong>No verified hazard data available:</strong> Blocked roads and hazard polygons are hidden until a verified municipal or satellite hazard feed is connected. All demo routes are marked <strong>Unverified</strong> unless explicitly confirmed.
          </span>
        </div>
      )}

      <div className={`w-full ${heightClass} rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 relative z-0`}>
        <MapContainer
          center={center}
          zoom={zoom}
          scrollWheelZoom
          className="w-full h-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Delivery Routes */}
          {layers.routes &&
            deliveries.map((del) => {
              if (!del.routeWaypoints || del.routeWaypoints.length < 2) return null;
              const isVerified = del.routeSafety === 'Verified';
              return (
                <Polyline
                  key={del.deliveryId}
                  positions={del.routeWaypoints}
                  pathOptions={{
                    color: isVerified ? '#10B981' : '#F59E0B',
                    weight: 3.5,
                    dashArray: isVerified ? undefined : '7 7',
                    opacity: 0.9,
                  }}
                >
                  <Popup>
                    <div className="text-xs space-y-1 min-w-[190px]">
                      <p className="font-mono font-bold text-cyan-400">{del.deliveryId}</p>
                      <p className="font-semibold">
                        {del.origin?.name} → {del.destination?.name}
                      </p>
                      <p>
                        Route Safety: <strong>{del.routeSafety || 'Unverified'}</strong>
                      </p>
                      <p>
                        Vehicle: {del.vehicleId} · ETA: {del.etaMinutes} min
                      </p>
                    </div>
                  </Popup>
                </Polyline>
              );
            })}

          {/* Disaster Zones (Red) */}
          {layers.emergencies &&
            emergencies.map((emg) => (
              <CircleMarker
                key={emg.emergencyId}
                center={[emg.location.lat, emg.location.lng]}
                radius={10}
                pathOptions={{
                  color: '#EF4444',
                  fillColor: '#EF4444',
                  fillOpacity: 0.45,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1 min-w-[200px]">
                    <p className="font-mono text-red-400 font-bold">{emg.emergencyId} · Disaster Zone</p>
                    <p className="font-semibold">{emg.title}</p>
                    <p>
                      Type: {emg.disasterType} · Priority: <strong>{emg.priority}</strong>
                    </p>
                    <p>Affected: {emg.affectedPeople?.toLocaleString()} people</p>
                    <p className="font-mono text-[11px] opacity-75">
                      {formatCoords(emg.location.lat, emg.location.lng)}
                    </p>
                  </div>
                </Popup>
              </CircleMarker>
            ))}

          {/* Emergency Requests (Orange) */}
          {layers.requests &&
            requests.map((req) => {
              if (!req.coordinates) return null;
              return (
                <CircleMarker
                  key={req.requestId}
                  center={[req.coordinates.lat + 0.015, req.coordinates.lng - 0.015]}
                  radius={7}
                  pathOptions={{
                    color: '#F97316',
                    fillColor: '#F97316',
                    fillOpacity: 0.75,
                    weight: 2,
                  }}
                >
                  <Popup>
                    <div className="text-xs space-y-1 min-w-[200px]">
                      <p className="font-mono text-orange-400 font-bold">{req.requestId} · Relief Request</p>
                      <p className="font-semibold">{req.location}</p>
                      <p>
                        Food: {req.requestedSupplies?.foodPackets} · Water: {req.requestedSupplies?.waterBottles} · First-Aid:{' '}
                        {req.requestedSupplies?.firstAidKits}
                      </p>
                      <p>Status: {req.status}</p>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}

          {/* Warehouses (Blue) */}
          {layers.warehouses &&
            warehouses.map((wh) => (
              <CircleMarker
                key={wh.warehouseId}
                center={[wh.location.lat, wh.location.lng]}
                radius={8}
                pathOptions={{
                  color: '#3B82F6',
                  fillColor: '#3B82F6',
                  fillOpacity: 0.85,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1 min-w-[190px]">
                    <p className="font-mono text-blue-400 font-bold">{wh.warehouseId} · Warehouse</p>
                    <p className="font-semibold">{wh.name}</p>
                    <p>
                      Stock: {wh.currentStock?.toLocaleString()} / {wh.capacity?.toLocaleString()}
                    </p>
                    <p>Status: {wh.status}</p>
                  </div>
                </Popup>
              </CircleMarker>
            ))}

          {/* Relief Camps (Emerald) */}
          {layers.camps &&
            camps.map((camp) => (
              <CircleMarker
                key={camp.campId}
                center={[camp.lat, camp.lng]}
                radius={7}
                pathOptions={{
                  color: '#10B981',
                  fillColor: '#10B981',
                  fillOpacity: 0.8,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1 min-w-[180px]">
                    <p className="font-mono text-emerald-400 font-bold">{camp.campId} · Relief Camp</p>
                    <p className="font-semibold">{camp.name}</p>
                    <p>
                      Occupancy: {camp.occupancy} / {camp.capacity}
                    </p>
                  </div>
                </Popup>
              </CircleMarker>
            ))}

          {/* Vehicles (Green for Available, Cyan for Active Delivery) */}
          {vehicles.map((veh) => {
            const isAvailable = veh.status === 'Available';
            const isActiveDelivery = veh.status === 'On the Way' || veh.status === 'Assigned';
            if (isAvailable && !layers.availableVehicles) return null;
            if (isActiveDelivery && !layers.activeVehicles) return null;
            if (!isAvailable && !isActiveDelivery) return null;

            const color = isAvailable ? '#22C55E' : '#22D3EE';
            return (
              <CircleMarker
                key={veh.vehicleId}
                center={[veh.location.lat, veh.location.lng]}
                radius={6}
                pathOptions={{
                  color,
                  fillColor: color,
                  fillOpacity: 0.9,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1 min-w-[190px]">
                    <p className="font-mono font-bold" style={{ color }}>
                      {veh.vehicleId} · {veh.status}
                    </p>
                    <p className="font-semibold">{veh.name}</p>
                    <p>Driver: {veh.driver}</p>
                    <p>Fuel: {veh.fuelPercent}% · Load: {veh.currentLoadKg}/{veh.capacityKg} kg</p>
                    {veh.isMock && <p className="text-[10px] text-amber-400">Simulated GPS (Demo data)</p>}
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}

export default MapView;
