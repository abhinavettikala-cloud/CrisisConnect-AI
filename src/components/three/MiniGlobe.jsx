import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import Globe from './Globe';
import MarkerPoints from './MarkerPoints';
import DeliveryArcs from './DeliveryArcs';
import { detectWebGLSupport } from './webglSupport';

export function MiniGlobe({
  markers = [],
  arcs = [],
  heightClass = 'h-64',
  interactive = false,
  quality = 'high',
  reducedMotion = false,
}) {
  const webgl = useMemo(() => detectWebGLSupport(), []);

  if (!webgl.supported || quality === 'off' || reducedMotion) {
    return (
      <div
        className={`w-full ${heightClass} rounded-xl bg-gradient-to-br from-[#0A1326] via-[#0D1A34] to-[#070B14] border border-cyan-500/20 flex flex-col items-center justify-center p-4 text-center`}
      >
        <div className="w-24 h-24 rounded-full border border-cyan-400/40 bg-radial from-cyan-500/20 via-blue-600/10 to-transparent flex items-center justify-center">
          <div className="w-12 h-12 rounded-full border border-blue-400/50" />
        </div>
        <p className="mt-3 text-xs font-medium text-slate-300">Static Globe Preview</p>
        <p className="mt-0.5 text-[11px] text-slate-500">
          {markers.length} operational markers · {arcs.length} supply arcs
        </p>
      </div>
    );
  }

  return (
    <div className={`w-full ${heightClass} rounded-xl overflow-hidden bg-[#070B14] border border-slate-800/80`}>
      <Canvas
        dpr={[1, webgl.isSoftwareGl ? 1 : 2]}
        camera={{ position: [0, 0.7, 5.1], fov: 42 }}
        gl={{ antialias: !webgl.isSoftwareGl, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.setClearColor('#070B14', 1);
          gl.toneMapping = THREE.ACESFilmicToneMapping;
        }}
      >
        <color attach="background" args={['#070B14']} />
        <hemisphereLight args={['#38BDF8', '#070B14', 0.8]} />
        <directionalLight position={[5, 4, 5]} intensity={1.25} color="#E0F2FE" />
        <Globe radius={1.75} rotationSpeed={interactive ? 0.04 : 0.14} quality={quality}>
          <MarkerPoints markers={markers} radius={1.75} />
          <DeliveryArcs arcs={arcs} radius={1.75} />
        </Globe>
        {interactive && (
          <OrbitControls
            enablePan={false}
            minDistance={3.2}
            maxDistance={8.0}
            enableDamping={!webgl.isSoftwareGl}
          />
        )}
      </Canvas>
    </div>
  );
}

export default MiniGlobe;
