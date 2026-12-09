import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { buildGlobeArcCurve } from '../../utils/geo';

const _dummy = new THREE.Object3D();
const _pt = new THREE.Vector3();

export function DeliveryArcs({ arcs = [], radius = 2 }) {
  const pulseRef = useRef();

  const { curves, tubeGeometries, arcMat, pulseGeo, pulseMat } = useMemo(() => {
    const builtCurves = arcs.map((a, i) => ({
      curve: buildGlobeArcCurve(a.fromLat, a.fromLng, a.toLat, a.toLng, radius, 0.35),
      color: new THREE.Color(a.color || '#22D3EE'),
      speed: 0.22 + (i % 4) * 0.04,
      offset: (i * 0.27) % 1,
    }));

    const geos = builtCurves.map((c) => new THREE.TubeGeometry(c.curve, 36, 0.011, 6, false));
    const aMat = new THREE.MeshBasicMaterial({
      color: '#22D3EE',
      transparent: true,
      opacity: 0.45,
      toneMapped: false,
    });

    const pGeo = new THREE.SphereGeometry(0.038, 10, 10);
    const pMat = new THREE.MeshBasicMaterial({
      color: '#FB923C',
      toneMapped: false,
    });

    return { curves: builtCurves, tubeGeometries: geos, arcMat: aMat, pulseGeo: pGeo, pulseMat: pMat };
  }, [arcs, radius]);

  useEffect(() => {
    return () => {
      tubeGeometries.forEach((g) => g.dispose());
      arcMat.dispose();
      pulseGeo.dispose();
      pulseMat.dispose();
    };
  }, [tubeGeometries, arcMat, pulseGeo, pulseMat]);

  useEffect(() => {
    if (!pulseRef.current || curves.length === 0) return;
    curves.forEach((c, i) => {
      pulseRef.current.setColorAt(i, c.color);
    });
    if (pulseRef.current.instanceColor) pulseRef.current.instanceColor.needsUpdate = true;
  }, [curves]);

  useFrame(({ clock }) => {
    if (!pulseRef.current || curves.length === 0) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < curves.length; i += 1) {
      const c = curves[i];
      const u = (t * c.speed + c.offset) % 1;
      c.curve.getPointAt(u, _pt);
      _dummy.position.copy(_pt);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      pulseRef.current.setMatrixAt(i, _dummy.matrix);
    }
    pulseRef.current.instanceMatrix.needsUpdate = true;
  });

  if (curves.length === 0) return null;

  return (
    <group>
      {tubeGeometries.map((geo, idx) => (
        <mesh key={idx} geometry={geo} material={arcMat} />
      ))}
      <instancedMesh ref={pulseRef} args={[pulseGeo, pulseMat, curves.length]} frustumCulled={false} />
    </group>
  );
}

export default DeliveryArcs;
