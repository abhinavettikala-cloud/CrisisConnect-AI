import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { detectWebGLSupport } from './webglSupport';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function NetworkGraph({ agents, selectedAgentId, onSelectAgent }) {
  const pulseRef = useRef();

  const layout = useMemo(() => {
    const coordinator = agents.find((a) => a.agentId === 'AGT-COORDINATOR') || agents[agents.length - 1];
    const outer = agents.filter((a) => a.agentId !== coordinator?.agentId);
    const radius = 2.65;

    const nodes = outer.map((ag, idx) => {
      const angle = (idx / Math.max(1, outer.length)) * Math.PI * 2;
      return {
        agent: ag,
        position: new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle * 2) * 0.38, Math.sin(angle) * radius),
        isCenter: false,
      };
    });

    if (coordinator) {
      nodes.push({
        agent: coordinator,
        position: new THREE.Vector3(0, 0, 0),
        isCenter: true,
      });
    }

    const spokePts = [];
    const ringPts = [];
    const outerNodes = nodes.filter((n) => !n.isCenter);
    outerNodes.forEach((n, idx) => {
      spokePts.push(new THREE.Vector3(0, 0, 0), n.position);
      const next = outerNodes[(idx + 1) % outerNodes.length];
      ringPts.push(n.position, next.position);
    });

    const spokeGeo = new THREE.BufferGeometry().setFromPoints(spokePts);
    const ringGeo = new THREE.BufferGeometry().setFromPoints(ringPts);
    const orbGeo = new THREE.IcosahedronGeometry(0.28, 2);
    const collarGeo = new THREE.TorusGeometry(0.42, 0.022, 10, 32);
    const pulseGeo = new THREE.SphereGeometry(0.075, 10, 10);
    const pulseMat = new THREE.MeshBasicMaterial({ color: '#E0F2FE', toneMapped: false });

    return { nodes, outerNodes, spokeGeo, ringGeo, orbGeo, collarGeo, pulseGeo, pulseMat };
  }, [agents]);

  useEffect(() => {
    return () => {
      layout.spokeGeo.dispose();
      layout.ringGeo.dispose();
      layout.orbGeo.dispose();
      layout.collarGeo.dispose();
      layout.pulseGeo.dispose();
      layout.pulseMat.dispose();
    };
  }, [layout]);

  useFrame(({ clock }) => {
    if (!pulseRef.current || layout.outerNodes.length === 0) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < layout.outerNodes.length; i += 1) {
      const node = layout.outerNodes[i];
      const isFailed = node.agent.status === 'Failed';
      if (isFailed) {
        _dummy.position.set(999, 999, 999);
        _dummy.scale.setScalar(0.001);
      } else {
        const frac = (t * 0.55 + i * 0.17) % 1;
        _v1.copy(node.position);
        _v2.set(0, 0, 0);
        _dummy.position.lerpVectors(_v1, _v2, frac);
        _dummy.scale.setScalar(1);
      }
      _dummy.updateMatrix();
      pulseRef.current.setMatrixAt(i, _dummy.matrix);
    }
    pulseRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <lineSegments geometry={layout.spokeGeo}>
        <lineBasicMaterial color="#22D3EE" transparent opacity={0.4} />
      </lineSegments>
      <lineSegments geometry={layout.ringGeo}>
        <lineBasicMaterial color="#3B82F6" transparent opacity={0.22} />
      </lineSegments>

      {layout.nodes.map(({ agent, position, isCenter }) => {
        const isSelected = agent.agentId === selectedAgentId;
        const isFailed = agent.status === 'Failed';
        const color = isFailed ? '#EF4444' : agent.color || '#22D3EE';
        const scale = isCenter ? 1.32 : isSelected ? 1.24 : 1.0;

        return (
          <group
            key={agent.agentId}
            position={position}
            scale={scale}
            onClick={(e) => {
              e.stopPropagation();
              onSelectAgent?.(agent);
            }}
            onPointerOver={() => {
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            <mesh geometry={layout.orbGeo}>
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={isFailed ? 1.4 : isSelected ? 1.8 : 0.85}
                roughness={0.25}
                metalness={0.5}
              />
            </mesh>
            <mesh geometry={layout.collarGeo} rotation={[Math.PI / 2.4, 0.25, 0]}>
              <meshBasicMaterial
                color={color}
                transparent
                opacity={isSelected || isFailed ? 0.95 : 0.45}
              />
            </mesh>
          </group>
        );
      })}

      {layout.outerNodes.length > 0 && (
        <instancedMesh
          ref={pulseRef}
          args={[layout.pulseGeo, layout.pulseMat, layout.outerNodes.length]}
          frustumCulled={false}
        />
      )}
    </group>
  );
}

export function AgentNetwork3D({
  agents = [],
  selectedAgentId = null,
  onSelectAgent = null,
  quality = 'high',
  reducedMotion = false,
}) {
  const webgl = useMemo(() => detectWebGLSupport(), []);

  if (!webgl.supported || quality === 'off' || reducedMotion) {
    return (
      <div className="w-full h-80 rounded-xl bg-[#090F1E] border border-slate-800 p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-slate-300">2D Swarm Topology Fallback</p>
          <span className="text-[11px] font-mono text-slate-500">Click an agent to inspect logs</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 my-auto">
          {agents.map((ag) => (
            <button
              key={ag.agentId}
              type="button"
              onClick={() => onSelectAgent?.(ag)}
              className={`p-3 rounded-lg border text-left transition-colors ${
                selectedAgentId === ag.agentId
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : ag.status === 'Failed'
                    ? 'border-red-500/50 bg-red-500/10'
                    : 'border-slate-800 bg-slate-900/70 hover:border-slate-600'
              }`}
            >
              <p className="text-xs font-semibold text-white truncate">{ag.shortName || ag.name}</p>
              <p className="mt-0.5 text-[11px] text-slate-400">{ag.status}</p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-80 rounded-xl overflow-hidden bg-[#070B14] border border-slate-800/80">
      <Canvas
        dpr={[1, webgl.isSoftwareGl ? 1 : 2]}
        camera={{ position: [0, 3.1, 6.2], fov: 44 }}
        gl={{ antialias: !webgl.isSoftwareGl, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.setClearColor('#070B14', 1);
          gl.toneMapping = THREE.ACESFilmicToneMapping;
        }}
      >
        <color attach="background" args={['#070B14']} />
        <hemisphereLight args={['#38BDF8', '#070B14', 0.85]} />
        <directionalLight position={[5, 6, 5]} intensity={1.3} color="#E0F2FE" />
        <NetworkGraph
          agents={agents}
          selectedAgentId={selectedAgentId}
          onSelectAgent={onSelectAgent}
        />
        <OrbitControls
          enablePan={false}
          minDistance={3.6}
          maxDistance={9.5}
          enableDamping={!webgl.isSoftwareGl}
        />
      </Canvas>
      <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-[#0D1424]/90 border border-slate-700/70 text-[11px] text-slate-300 pointer-events-none">
        Drag to orbit · Click any agent orb to open its logs
      </div>
    </div>
  );
}

export default AgentNetwork3D;
