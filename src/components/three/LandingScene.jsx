import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import Globe from './Globe';
import MarkerPoints from './MarkerPoints';
import DeliveryArcs from './DeliveryArcs';
import AgentSwarm from './AgentSwarm';
import { detectWebGLSupport } from './webglSupport';

const DEMO_MARKERS = [
  { lat: 26.1845, lng: 91.7458, type: 'disaster', label: 'Riverbend Flood' },
  { lat: 38.7421, lng: -120.5114, type: 'disaster', label: 'Pinecrest Wildfire' },
  { lat: 19.8135, lng: 85.8312, type: 'disaster', label: 'Harborview Cyclone' },
  { lat: 30.3165, lng: 78.0322, type: 'disaster', label: 'Northpass Landslide' },
  { lat: 37.0662, lng: 37.3833, type: 'disaster', label: 'Eastgate Tremor' },
  { lat: 10.0452, lng: 105.7469, type: 'disaster', label: 'Southbank Flood' },
  { lat: 26.1445, lng: 91.7362, type: 'warehouse', label: 'WH-01' },
  { lat: 30.2895, lng: 78.0081, type: 'warehouse', label: 'WH-02' },
  { lat: 20.2961, lng: 85.8245, type: 'warehouse', label: 'WH-03' },
  { lat: 38.5816, lng: -121.4944, type: 'warehouse', label: 'WH-04' },
  { lat: 37.0412, lng: 37.3521, type: 'warehouse', label: 'WH-05' },
  { lat: 10.0851, lng: 105.7119, type: 'warehouse', label: 'WH-06' },
  { lat: 26.169, lng: 91.742, type: 'vehicle', label: 'VEH-02' },
  { lat: 20.054, lng: 85.829, type: 'vehicle', label: 'VEH-04' },
  { lat: 38.665, lng: -120.985, type: 'vehicle', label: 'VEH-05' },
];

const DEMO_ARCS = [
  { fromLat: 26.1445, fromLng: 91.7362, toLat: 26.1845, toLng: 91.7458, color: '#22D3EE' },
  { fromLat: 20.2961, fromLng: 85.8245, toLat: 19.8135, toLng: 85.8312, color: '#3B82F6' },
  { fromLat: 38.5816, fromLng: -121.4944, toLat: 38.7421, toLng: -120.5114, color: '#FB923C' },
  { fromLat: 37.0412, fromLng: 37.3521, toLat: 37.0662, toLng: 37.3833, color: '#22D3EE' },
  { fromLat: 10.0851, fromLng: 105.7119, toLat: 10.0452, toLng: 105.7469, color: '#38BDF8' },
  { fromLat: 30.2895, fromLng: 78.0081, toLat: 26.1845, toLng: 91.7458, color: '#22D3EE' },
];

const CAMERA_PRESETS = {
  hero: { pos: [0.9, 0.4, 6.4], target: [0.3, 0, 0] },
  problem: { pos: [-1.4, 1.1, 3.9], target: [-0.2, 0.35, 0] },
  swarm: { pos: [0.0, 2.3, 7.6], target: [0, 0, 0] },
  howitworks: { pos: [2.2, 1.9, 6.8], target: [0.2, 0, 0] },
  demo: { pos: [-2.4, 0.6, 7.2], target: [-0.3, 0, 0] },
  features: { pos: [0.6, -0.6, 8.2], target: [0, 0, 0] },
};

const _targetPos = new THREE.Vector3();
const _lookAt = new THREE.Vector3();

function Starfield({ count = 450 }) {
  const { geo, mat } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const r = 14 + Math.random() * 18;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const m = new THREE.PointsMaterial({
      color: '#93C5FD',
      size: 0.055,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true,
    });
    return { geo: g, mat: m };
  }, [count]);

  useEffect(() => {
    return () => {
      geo.dispose();
      mat.dispose();
    };
  }, [geo, mat]);

  return <points geometry={geo} material={mat} />;
}

function CameraChoreographer({ activeSection, mouseRef }) {
  const { camera } = useThree();
  const currentLook = useRef(new THREE.Vector3(0, 0, 0));

  useFrame((_, delta) => {
    const preset = CAMERA_PRESETS[activeSection] || CAMERA_PRESETS.hero;
    const parallaxX = activeSection === 'hero' ? mouseRef.current.x * 0.45 : mouseRef.current.x * 0.15;
    const parallaxY = activeSection === 'hero' ? mouseRef.current.y * 0.3 : mouseRef.current.y * 0.1;

    _targetPos.set(preset.pos[0] + parallaxX, preset.pos[1] + parallaxY, preset.pos[2]);
    _lookAt.set(preset.target[0], preset.target[1], preset.target[2]);

    camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 3.2, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 3.2, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 3.2, delta);

    currentLook.current.x = THREE.MathUtils.damp(currentLook.current.x, _lookAt.x, 3.5, delta);
    currentLook.current.y = THREE.MathUtils.damp(currentLook.current.y, _lookAt.y, 3.5, delta);
    currentLook.current.z = THREE.MathUtils.damp(currentLook.current.z, _lookAt.z, 3.5, delta);

    camera.lookAt(currentLook.current);
  });

  return null;
}

export function LandingScene({
  activeSection = 'hero',
  highlightedAgentId = null,
  activeStepIndex = -1,
  quality = 'high',
  onSelectAgent = null,
}) {
  const webgl = useMemo(() => detectWebGLSupport(), []);
  const mouseRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e) => {
      mouseRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseRef.current.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  const showCenterCoordinator = activeSection === 'swarm' || activeSection === 'howitworks';
  const globeScale = showCenterCoordinator ? 0.52 : 1.0;
  const enableBloom = quality === 'high' && !webgl.isSoftwareGl;

  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      <Canvas
        dpr={[1, webgl.isSoftwareGl ? 1 : 2]}
        camera={{ position: [0.9, 0.4, 6.4], fov: 44, near: 0.1, far: 100 }}
        gl={{
          antialias: !webgl.isSoftwareGl,
          powerPreference: 'high-performance',
          alpha: false,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor('#070B14', 1);
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
      >
        <color attach="background" args={['#070B14']} />
        <fog attach="fog" args={['#070B14', 10, 28]} />

        <hemisphereLight args={['#38BDF8', '#070B14', 0.75]} />
        <directionalLight position={[6, 5, 6]} intensity={1.3} color="#E0F2FE" />
        <directionalLight position={[-6, -3, -4]} intensity={0.55} color="#3B82F6" />

        <Starfield count={quality === 'low' ? 220 : 520} />

        <group scale={globeScale}>
          <Globe radius={2} rotationSpeed={0.075} quality={quality}>
            <MarkerPoints markers={DEMO_MARKERS} radius={2} />
            <DeliveryArcs arcs={DEMO_ARCS} radius={2} />
          </Globe>
        </group>

        <AgentSwarm
          orbitRadius={showCenterCoordinator ? 2.65 : 3.25}
          highlightedAgentId={highlightedAgentId}
          activeStepIndex={activeStepIndex}
          showCenterCoordinator={showCenterCoordinator}
          onSelectAgent={onSelectAgent}
        />

        <CameraChoreographer activeSection={activeSection} mouseRef={mouseRef} />

        {enableBloom && (
          <EffectComposer multisampling={0}>
            <Bloom
              luminanceThreshold={0.75}
              luminanceSmoothing={0.3}
              intensity={0.45}
              mipmapBlur
            />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}

export default LandingScene;
