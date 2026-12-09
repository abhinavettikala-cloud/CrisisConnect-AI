import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { latLngToVector3 } from '../../utils/geo';

const TYPE_COLORS = {
  disaster: '#EF4444',
  warehouse: '#3B82F6',
  vehicle: '#FB923C',
};

const _dummy = new THREE.Object3D();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _dir = new THREE.Vector3();

export function MarkerPoints({ markers = [], radius = 2 }) {
  const pinRef = useRef();
  const ringRef = useRef();

  const { pinGeo, ringGeo, pinMat, ringMat, computed } = useMemo(() => {
    const pGeo = new THREE.SphereGeometry(0.055, 12, 12);
    const rGeo = new THREE.RingGeometry(0.07, 0.105, 24);
    rGeo.rotateX(-Math.PI / 2);

    const pMat = new THREE.MeshBasicMaterial({ toneMapped: false });
    const rMat = new THREE.MeshBasicMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      toneMapped: false,
    });

    const items = markers.map((m, idx) => {
      const pos = latLngToVector3(m.lat, m.lng, radius + 0.035);
      const normal = pos.clone().normalize();
      const color = new THREE.Color(TYPE_COLORS[m.type] || '#22D3EE');
      return { ...m, pos, normal, color, phase: idx * 0.65 };
    });

    return { pinGeo: pGeo, ringGeo: rGeo, pinMat: pMat, ringMat: rMat, computed: items };
  }, [markers, radius]);

  useEffect(() => {
    return () => {
      pinGeo.dispose();
      ringGeo.dispose();
      pinMat.dispose();
      ringMat.dispose();
    };
  }, [pinGeo, ringGeo, pinMat, ringMat]);

  useEffect(() => {
    if (!pinRef.current || !ringRef.current || computed.length === 0) return;
    computed.forEach((item, i) => {
      _dummy.position.copy(item.pos);
      _dummy.scale.setScalar(item.type === 'disaster' ? 1.2 : 0.95);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      pinRef.current.setMatrixAt(i, _dummy.matrix);
      pinRef.current.setColorAt(i, item.color);

      _dir.copy(item.normal);
      _quat.setFromUnitVectors(_up, _dir);
      _dummy.position.copy(item.pos);
      _dummy.quaternion.copy(_quat);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      ringRef.current.setMatrixAt(i, _dummy.matrix);
      ringRef.current.setColorAt(i, item.color);
    });
    pinRef.current.instanceMatrix.needsUpdate = true;
    if (pinRef.current.instanceColor) pinRef.current.instanceColor.needsUpdate = true;
    pinRef.current.computeBoundingSphere();

    ringRef.current.instanceMatrix.needsUpdate = true;
    if (ringRef.current.instanceColor) ringRef.current.instanceColor.needsUpdate = true;
    ringRef.current.computeBoundingSphere();
  }, [computed]);

  useFrame(({ clock }) => {
    if (!ringRef.current || computed.length === 0) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < computed.length; i += 1) {
      const item = computed[i];
      const pulse = 0.85 + 0.65 * ((Math.sin(t * 2.4 + item.phase) + 1) * 0.5);
      _dir.copy(item.normal);
      _quat.setFromUnitVectors(_up, _dir);
      _dummy.position.copy(item.pos);
      _dummy.quaternion.copy(_quat);
      _dummy.scale.setScalar(item.type === 'disaster' ? pulse * 1.25 : pulse * 0.9);
      _dummy.updateMatrix();
      ringRef.current.setMatrixAt(i, _dummy.matrix);
    }
    ringRef.current.instanceMatrix.needsUpdate = true;
  });

  if (computed.length === 0) return null;

  return (
    <group>
      <instancedMesh ref={pinRef} args={[pinGeo, pinMat, computed.length]} frustumCulled={false} />
      <instancedMesh ref={ringRef} args={[ringGeo, ringMat, computed.length]} frustumCulled={false} />
    </group>
  );
}

export default MarkerPoints;
