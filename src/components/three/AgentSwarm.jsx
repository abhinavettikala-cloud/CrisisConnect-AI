import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

export const SWARM_NODES = [
  { id: 'AGT-EMERGENCY', key: 'emergency', name: 'Emergency Assessment', color: '#EF4444' },
  { id: 'AGT-WEATHER', key: 'weather', name: 'Weather Intelligence', color: '#22D3EE' },
  { id: 'AGT-SUPPLY', key: 'supply', name: 'Supply Allocation', color: '#3B82F6' },
  { id: 'AGT-VEHICLE', key: 'vehicle', name: 'Vehicle Dispatch', color: '#FB923C' },
  { id: 'AGT-ROUTE', key: 'route', name: 'Route Optimization', color: '#10B981' },
  { id: 'AGT-DELIVERY', key: 'delivery', name: 'Delivery Tracking', color: '#A855F7' },
];

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();

/**
 * Orbiting 7-node agent swarm (6 specialized outer orbs + 1 central Coordinator orb)
 * with luminous link lines and travelling data pulse.
 */
export function AgentSwarm({
  orbitRadius = 3.25,
  highlightedAgentId = null,
  activeStepIndex = -1,
  showCenterCoordinator = false,
  onSelectAgent = null,
}) {
  const swarmGroupRef = useRef();
  const pulseMeshRef = useRef();
  const nodeRefs = useRef([]);

  // Map How It Works step index -> agent node index
  const activeNodeId = useMemo(() => {
    if (highlightedAgentId) return highlightedAgentId;
    const stepMap = [
      'AGT-EMERGENCY', // 0: Request registered
      'AGT-EMERGENCY', // 1: Emergency sets priority
      'AGT-WEATHER',   // 2: Weather checks conditions
      'AGT-SUPPLY',    // 3: Supply finds stock
      'AGT-VEHICLE',   // 4: Vehicle selects vehicle
      'AGT-ROUTE',     // 5: Route plans route
      'AGT-COORDINATOR', // 6: Coordinator builds plan
      'AGT-COORDINATOR', // 7: Admin approves
      'AGT-DELIVERY',  // 8: Delivery dispatches
    ];
    return activeStepIndex >= 0 ? stepMap[activeStepIndex % stepMap.length] : null;
  }, [highlightedAgentId, activeStepIndex]);

  const { nodePositions, ringLineGeo, spokeLinesGeo, orbGeo, collarGeo, coreGeo, pulseGeo } = useMemo(() => {
    const positions = SWARM_NODES.map((_, i) => {
      const angle = (i / SWARM_NODES.length) * Math.PI * 2;
      const yOffset = Math.sin(angle * 2) * 0.42;
      return new THREE.Vector3(Math.cos(angle) * orbitRadius, yOffset, Math.sin(angle) * orbitRadius);
    });

    // Ring connecting outer nodes
    const ringPts = [...positions, positions[0]];
    const rGeo = new THREE.BufferGeometry().setFromPoints(ringPts);

    // Spokes from outer nodes to center coordinator
    const spokePts = [];
    positions.forEach((p) => {
      spokePts.push(new THREE.Vector3(0, 0, 0), p);
    });
    const sGeo = new THREE.BufferGeometry().setFromPoints(spokePts);

    return {
      nodePositions: positions,
      ringLineGeo: rGeo,
      spokeLinesGeo: sGeo,
      orbGeo: new THREE.IcosahedronGeometry(0.16, 2),
      collarGeo: new THREE.TorusGeometry(0.24, 0.018, 10, 32),
      coreGeo: new THREE.OctahedronGeometry(0.32, 2),
      pulseGeo: new THREE.SphereGeometry(0.065, 12, 12),
    };
  }, [orbitRadius]);

  useEffect(() => {
    return () => {
      ringLineGeo.dispose();
      spokeLinesGeo.dispose();
      orbGeo.dispose();
      collarGeo.dispose();
      coreGeo.dispose();
      pulseGeo.dispose();
    };
  }, [ringLineGeo, spokeLinesGeo, orbGeo, collarGeo, coreGeo, pulseGeo]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (swarmGroupRef.current) {
      const targetSpeed = highlightedAgentId ? 0.03 : 0.12;
      swarmGroupRef.current.rotation.y += delta * targetSpeed;
    }

    // Subtle rotation on each composite node
    nodeRefs.current.forEach((grp, idx) => {
      if (!grp) return;
      const isActive = SWARM_NODES[idx].id === activeNodeId;
      const targetScale = isActive ? 1.45 : 1.0;
      grp.scale.x = THREE.MathUtils.damp(grp.scale.x, targetScale, 6, delta);
      grp.scale.y = THREE.MathUtils.damp(grp.scale.y, targetScale, 6, delta);
      grp.scale.z = THREE.MathUtils.damp(grp.scale.z, targetScale, 6, delta);
      grp.rotation.y = t * 0.9 + idx;
    });

    // Travelling pulse between active node and center (or around the ring)
    if (pulseMeshRef.current && nodePositions.length > 0) {
      const idx = SWARM_NODES.findIndex((n) => n.id === activeNodeId);
      const frac = (t * 0.85) % 1;
      if (idx >= 0) {
        _vecA.copy(nodePositions[idx]);
        _vecB.set(0, 0, 0);
        pulseMeshRef.current.position.lerpVectors(_vecA, _vecB, frac);
      } else {
        const seg = Math.floor(t * 0.7) % nodePositions.length;
        const nextSeg = (seg + 1) % nodePositions.length;
        _vecA.copy(nodePositions[seg]);
        _vecB.copy(nodePositions[nextSeg]);
        pulseMeshRef.current.position.lerpVectors(_vecA, _vecB, (t * 0.7) % 1);
      }
    }
  });

  return (
    <group ref={swarmGroupRef}>
      {/* Ring lines connecting all 6 outer agents */}
      <line geometry={ringLineGeo}>
        <lineBasicMaterial color="#38BDF8" transparent opacity={0.32} />
      </line>

      {/* Spokes connecting outer agents to the Coordinator hub */}
      <lineSegments geometry={spokeLinesGeo}>
        <lineBasicMaterial
          color="#22D3EE"
          transparent
          opacity={showCenterCoordinator ? 0.42 : 0.16}
        />
      </lineSegments>

      {/* Central larger Coordinator Orb (visible when zoomed to Swarm/HowItWorks) */}
      {showCenterCoordinator && (
        <group
          onClick={(e) => {
            e.stopPropagation();
            onSelectAgent?.('AGT-COORDINATOR');
          }}
        >
          <mesh geometry={coreGeo}>
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#22D3EE"
              emissiveIntensity={activeNodeId === 'AGT-COORDINATOR' ? 1.8 : 0.9}
              roughness={0.2}
              metalness={0.6}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2.2, 0, 0]} scale={1.9}>
            <torusGeometry args={[0.24, 0.012, 10, 48]} />
            <meshBasicMaterial color="#22D3EE" transparent opacity={0.55} />
          </mesh>
        </group>
      )}

      {/* 6 Specialized Outer Agent Composite Orbs */}
      {SWARM_NODES.map((node, i) => {
        const isActive = node.id === activeNodeId;
        return (
          <group
            key={node.id}
            position={nodePositions[i]}
            ref={(el) => {
              nodeRefs.current[i] = el;
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelectAgent?.(node.id);
            }}
          >
            <mesh geometry={orbGeo}>
              <meshStandardMaterial
                color={node.color}
                emissive={node.color}
                emissiveIntensity={isActive ? 1.9 : 0.75}
                roughness={0.25}
                metalness={0.55}
              />
            </mesh>
            <mesh geometry={collarGeo} rotation={[Math.PI / 2.6, 0.3, 0]}>
              <meshBasicMaterial
                color={node.color}
                transparent
                opacity={isActive ? 0.95 : 0.45}
              />
            </mesh>
          </group>
        );
      })}

      {/* Travelling signal pulse */}
      <mesh ref={pulseMeshRef} geometry={pulseGeo}>
        <meshBasicMaterial color="#E0F2FE" toneMapped={false} />
      </mesh>
    </group>
  );
}

export default AgentSwarm;
