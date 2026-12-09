import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

/**
 * Rough procedural continent check so dotted globe points form recognizable continents
 * without relying on any external image textures or network files.
 */
function isApproxLand(lat, lng) {
  // North America
  if (lat > 14 && lat < 68 && lng > -132 && lng < -56) {
    if (lat < 30 && lng < -112) return false;
    if (lat > 52 && lng < -125) return false;
    return true;
  }
  // South America
  if (lat > -52 && lat < 12 && lng > -81 && lng < -35) {
    if (lat < -20 && lng > -48) return false;
    return true;
  }
  // Europe
  if (lat > 36 && lat < 66 && lng > -10 && lng < 40) return true;
  // Africa
  if (lat > -35 && lat < 35 && lng > -18 && lng < 51) {
    if (lat < 0 && lng < 9) return false;
    return true;
  }
  // Asia
  if (lat > 8 && lat < 68 && lng > 40 && lng < 146) {
    if (lat < 20 && lng > 125) return false;
    return true;
  }
  // Australia
  if (lat > -39 && lat < -11 && lng > 113 && lng < 154) return true;
  return false;
}

const ATMOSPHERE_VERTEX = `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ATMOSPHERE_FRAGMENT = `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  void main() {
    float intensity = pow(0.68 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
    gl_FragColor = vec4(uColor, clamp(intensity * uIntensity, 0.0, 0.9));
  }
`;

export function Globe({ radius = 2, rotationSpeed = 0.08, quality = 'high', children }) {
  const groupRef = useRef();

  const { coreGeo, wireGeo, atmoGeo, pointsGeo, atmoMat, coreMat, wireMat, pointsMat } = useMemo(() => {
    const segs = quality === 'low' ? 32 : 48;
    const coreG = new THREE.SphereGeometry(radius * 0.985, segs, segs);
    const wireG = new THREE.SphereGeometry(radius * 1.002, 24, 16);
    const atmoG = new THREE.SphereGeometry(radius * 1.15, segs, segs);

    // Procedural Fibonacci sphere points highlighting continents
    const totalSamples = quality === 'low' ? 1800 : 3800;
    const positions = [];
    const colors = [];
    const landColor = new THREE.Color('#22D3EE');
    const oceanColor = new THREE.Color('#1E3A8A');

    const goldenRatio = (1 + Math.sqrt(5)) / 2;
    for (let i = 0; i < totalSamples; i += 1) {
      const y = 1 - (i / (totalSamples - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = (2 * Math.PI * i) / goldenRatio;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;

      const lat = Math.asin(y) * (180 / Math.PI);
      const lng = Math.atan2(z, -x) * (180 / Math.PI) - 180;
      const normLng = ((lng + 540) % 360) - 180;
      const land = isApproxLand(lat, normLng);

      if (land || i % 3 === 0) {
        const rr = radius * (land ? 1.012 : 1.004);
        positions.push(x * rr, y * rr, z * rr);
        const c = land ? landColor : oceanColor;
        colors.push(c.r, c.g, c.b);
      }
    }

    const ptsG = new THREE.BufferGeometry();
    ptsG.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    ptsG.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const coreM = new THREE.MeshStandardMaterial({
      color: '#071226',
      roughness: 0.72,
      metalness: 0.25,
      emissive: '#091B3A',
      emissiveIntensity: 0.45,
    });

    const wireM = new THREE.MeshBasicMaterial({
      color: '#1D4ED8',
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    });

    const ptsM = new THREE.PointsMaterial({
      size: quality === 'low' ? 0.04 : 0.032,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true,
    });

    const atmoM = new THREE.ShaderMaterial({
      vertexShader: ATMOSPHERE_VERTEX,
      fragmentShader: ATMOSPHERE_FRAGMENT,
      uniforms: {
        uColor: { value: new THREE.Color('#22D3EE') },
        uIntensity: { value: 1.15 },
      },
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });

    return {
      coreGeo: coreG,
      wireGeo: wireG,
      atmoGeo: atmoG,
      pointsGeo: ptsG,
      coreMat: coreM,
      wireMat: wireM,
      pointsMat: ptsM,
      atmoMat: atmoM,
    };
  }, [radius, quality]);

  useEffect(() => {
    return () => {
      coreGeo.dispose();
      wireGeo.dispose();
      atmoGeo.dispose();
      pointsGeo.dispose();
      coreMat.dispose();
      wireMat.dispose();
      pointsMat.dispose();
      atmoMat.dispose();
    };
  }, [coreGeo, wireGeo, atmoGeo, pointsGeo, coreMat, wireMat, pointsMat, atmoMat]);

  useFrame((_, delta) => {
    if (groupRef.current && rotationSpeed) {
      groupRef.current.rotation.y += delta * rotationSpeed;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh geometry={coreGeo} material={coreMat} />
      <mesh geometry={wireGeo} material={wireMat} />
      <points geometry={pointsGeo} material={pointsMat} />
      <mesh geometry={atmoGeo} material={atmoMat} />
      {children}
    </group>
  );
}

export default Globe;
