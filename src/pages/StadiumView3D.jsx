import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, Html } from '@react-three/drei';
import { EffectComposer, Bloom, ChromaticAberration } from '@react-three/postprocessing';
import { listenToZones } from '../services/firebase';
import { Sphere, Box, Cylinder, Torus } from 'three';

// Helper components for geometry
const Field = ({ density }) => {
  const geometryRef = useRef();
  // Elliptical field using a stretched circle
  const scaleX = 200, scaleY = 120;
  return (
    <mesh position={[0, 0.1, 0]} scale={[scaleX, 1, scaleY]}>
      <cylinderGeometry args={[1, 1, 0.2, 64]} />
      <meshStandardMaterial color="#155724" />
    </mesh>
  );
};

const Stand = ({ position, size, density }) => {
  const color = density > 80 ? '#ff2d55' : density > 60 ? '#ff9500' : '#30d158';
  const emissive = density > 80 ? '#ff2d55' : density > 60 ? '#ff9500' : '#30d158';
  const ref = useRef();
  // animate height based on density
  useFrame(() => {
    if (ref.current) {
      ref.current.scale.y = 0.2 + density / 100 * 0.8; // min 0.2 max 1
    }
  });
  return (
    <mesh ref={ref} position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={density > 80 ? 1.5 : 0.5} />
    </mesh>
  );
};

const Gate = ({ position, density, label }) => {
  const color = density > 80 ? '#ff2d55' : density > 60 ? '#ff9500' : '#30d158';
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[2, 12, 6]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <Html distanceFactor={10} position={[0, 8, 0]} style={{ color: '#fff', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
        {label} | {density}%
      </Html>
      {density > 80 && (
        <mesh>
          <torusGeometry args={[4, 0.3, 16, 100]} />
          <meshStandardMaterial color={color} transparent opacity={0.6} />
        </mesh>
      )}
    </group>
  );
};

const Floodlight = ({ position }) => {
  const spotRef = useRef();
  useEffect(() => {
    if (spotRef.current) {
      spotRef.current.target.position.set(0, 0, 0);
    }
  }, []);
  return (
    <group position={position}>
      <mesh>
        <cylinderGeometry args={[0.5, 0.5, 15, 32]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      <spotLight ref={spotRef} intensity={1.2} angle={0.4} penumbra={0.5} castShadow distance={200} color="#00d4ff" />
    </group>
  );
};

const Scoreboard = () => (
  <Html center position={[0, 30, -170]} distanceFactor={10} occlude>
    <div className="bg-black/80 text-ops-cyan px-3 py-2 rounded border border-ops-cyan/30">
      <span className="text-xs">IND vs AUS</span><br />
      <span className="font-bold">IND 287/4 (42.3)</span>
    </div>
  </Html>
);

const OverlayUI = ({ zones }) => (
  <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between">
    <div className="flex justify-between items-center text-ops-cyan">
      <h1 className="text-2xl font-bold">3D STADIUM VIEW</h1>
      <button className="bg-ops-red text-white px-2 py-1 rounded" onClick={() => window.location.href = '/'}>Back</button>
    </div>
    <div className="flex justify-between text-sm text-white/70">
      <div>Live Zones</div>
      <div className="flex gap-2">
        {Object.entries(zones).map(([id, data]) => (
          <div key={id} className="bg-black/50 px-2 py-1 rounded">
            <span className="uppercase">{id}</span>: <span className={`${data.density > 80 ? 'text-ops-red' : data.density > 60 ? 'text-ops-amber' : 'text-ops-green'}`}>{data.density}%</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const StadiumView3D = () => {
  const [zones, setZones] = useState({});
  const idleTimer = useRef(null);
  const controlsRef = useRef();

  useEffect(() => {
    listenToZones(setZones);
    // idle auto‑rotate after 3 s of no interaction
    const resetIdle = () => {
      clearTimeout(idleTimer.current);
      idleTimer.current = setTimeout(() => {
        if (controlsRef.current) controlsRef.current.autoRotate = true;
      }, 3000);
    };
    window.addEventListener('pointerdown', resetIdle);
    return () => {
      window.removeEventListener('pointerdown', resetIdle);
      clearTimeout(idleTimer.current);
    };
  }, []);

  return (
    <div className="relative w-full h-full bg-ops-black">
      <Canvas shadows camera={{ position: [0, 80, 200], fov: 45 }}>
        <ambientLight intensity={0.3} />
        <directionalLight position={[100, 200, 100]} intensity={0.6} />
        {/* Floodlights */}
        <Floodlight position={[-120, 60, -150]} />
        <Floodlight position={[120, 60, -150]} />
        <Floodlight position={[-120, 60, 150]} />
        <Floodlight position={[120, 60, 150]} />
        {/* Stands – positions roughly around the field */}
        <Stand position={[-80, 0, 0]} size={[20, 40, 120]} density={zones.standNorth?.density || 0} />
        <Stand position={[80, 0, 0]} size={[20, 40, 120]} density={zones.standSouth?.density || 0} />
        <Stand position={[0, 0, -90]} size={[20, 40, 200]} density={zones.standWest?.density || 0} />
        <Stand position={[0, 0, 90]} size={[20, 40, 200]} density={zones.standEast?.density || 0} />
        {/* Field */}
        <Field />
        {/* Gates */}
        <Gate position={[-30, 0, -110]} density={zones.gate1?.density || 0} label="G1" />
        <Gate position={[30, 0, -110]} density={zones.gate3?.density || 0} label="G3" />
        <Gate position={[-30, 0, 110]} density={zones.gate5?.density || 0} label="G5" />
        <Gate position={[30, 0, 110]} density={zones.gate7?.density || 0} label="G7" />
        {/* Scoreboard */}
        <Scoreboard />
        {/* Controls */}
        <OrbitControls ref={controlsRef} enableZoom enablePan enableRotate autoRotateSpeed={0.5} minDistance={100} maxDistance={400} />
        {/* Post‑processing */}
        <EffectComposer>
          <Bloom luminanceThreshold={0} luminanceSmoothing={0.9} height={300} intensity={0.6} />
          <ChromaticAberration offset={[0.001, 0.001]} />
        </EffectComposer>
      </Canvas>
      <OverlayUI zones={zones} />
    </div>
  );
};

export default StadiumView3D;
