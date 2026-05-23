import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { listenToZones, db } from '../services/firebase';
import { getWeatherFromDB } from '../services/weather';
import { ref, onValue } from 'firebase/database';
import { ArrowLeft } from 'lucide-react';

const Stand3D = ({ x, y, width, length, density }) => {
  const height = 10 + (density / 100) * 80;
  const color = density > 80 ? '#ff2d55' : density > 60 ? '#ff9500' : '#30d158';
  const darkColor = density > 80 ? '#660011' : density > 60 ? '#663300' : '#003300';
  const isCritical = density > 80;

  return (
    <div style={{ position: 'absolute', left: x, top: y, width, height: length, transformStyle: 'preserve-3d' }}>
      {/* TOP */}
      <div 
        className="border border-white/20 flex items-center justify-center shadow-[0_0_15px_rgba(0,0,0,0.5)]"
        style={{ 
          position: 'absolute', width, height: length, background: color, 
          transform: `translateZ(${height}px)`, 
          transition: 'all 1s ease', opacity: 0.85 
        }}
      >
        <span className="text-white font-mono font-bold text-lg drop-shadow-md">{density}%</span>
      </div>
      {/* 3D Heat Particles (rising from critical stands) */}
      {isCritical && (
        <div style={{ position: 'absolute', width, height: length, transform: `translateZ(${height}px)`, transformStyle: 'preserve-3d', pointerEvents: 'none' }}>
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="absolute w-2 h-2 bg-[#ff2d55] rounded-full animate-heat-particle opacity-80"
              style={{
                left: `${15 + (i * 17) % 70}%`,
                top: `${15 + (i * 29) % 70}%`,
                animationDelay: `${i * 0.4}s`,
                boxShadow: '0 0 8px #ff2d55'
              }}
            />
          ))}
        </div>
      )}
      {/* FRONT (Bottom edge) */}
      <div 
        style={{ 
          position: 'absolute', width, height: height, bottom: 0, 
          transformOrigin: 'bottom', transform: 'rotateX(-90deg)', 
          background: darkColor, transition: 'all 1s ease', opacity: 0.9 
        }} 
      />
      {/* BACK (Top edge) */}
      <div 
        style={{ 
          position: 'absolute', width, height: height, top: 0, 
          transformOrigin: 'top', transform: 'rotateX(90deg)', 
          background: darkColor, transition: 'all 1s ease', opacity: 0.9 
        }} 
      />
      {/* RIGHT (Right edge) */}
      <div 
        style={{ 
          position: 'absolute', width: height, height: length, right: 0, 
          transformOrigin: 'right', transform: 'rotateY(90deg)', 
          background: darkColor, transition: 'all 1s ease', opacity: 0.7 
        }} 
      />
      {/* LEFT (Left edge) */}
      <div 
        style={{ 
          position: 'absolute', width: height, height: length, left: 0, 
          transformOrigin: 'left', transform: 'rotateY(-90deg)', 
          background: darkColor, transition: 'all 1s ease', opacity: 0.7 
        }} 
      />
    </div>
  );
};

const GatePin = ({ x, y, density, label }) => {
  const color = density > 80 ? '#ff2d55' : density > 60 ? '#ff9500' : '#30d158';
  return (
    <div style={{ position: 'absolute', left: x, top: y, transformStyle: 'preserve-3d' }}>
      <div 
        style={{
          position: 'absolute', width: 4, height: 60, background: color,
          transformOrigin: 'bottom', transform: 'rotateX(-90deg)',
          bottom: 0, left: -2, boxShadow: `0 0 15px ${color}`
        }}
      />
      <div 
        className="rounded-full border-[3px] bg-black flex items-center justify-center text-[10px] font-bold text-white"
        style={{
          position: 'absolute', width: 28, height: 28, left: -14, top: -14,
          transform: `translateZ(60px) rotateX(-55deg) rotateZ(45deg)`, // Counters stadium rotation roughly
          borderColor: color, boxShadow: `0 0 20px ${color}`
        }}
      >
        {label}
      </div>
    </div>
  );
};

const Jumbotron = ({ activeZone, signageText }) => {
  return (
    <div 
      className="absolute bg-[#05050a] border-4 border-[#00d4ff] flex flex-col items-center justify-center p-2 text-center overflow-hidden"
      style={{
        left: 250, top: 40, width: 300, height: 120, 
        transformOrigin: 'top',
        transform: 'translateZ(100px) rotateX(-90deg)',
        boxShadow: '0 0 50px rgba(0, 212, 255, 0.4), inset 0 0 30px rgba(0,212,255,0.2)',
        background: 'linear-gradient(rgba(0,212,255,0.1) 50%, #05050a 50%)',
        backgroundSize: '100% 6px'
      }}
    >
      {/* Slow horizontal scan line overlay */}
      <div className="absolute left-0 w-full h-[2px] bg-ops-cyan/50 shadow-[0_0_8px_#00d4ff] pointer-events-none z-10 animate-scan-line-jumbo" />

      <div className="text-[#00d4ff] text-2xl font-mono font-bold leading-none mb-3 uppercase px-4 drop-shadow-[0_0_8px_#00d4ff] z-0">
        {signageText || "STADIUMIQ LIVE"}
      </div>
      {activeZone && signageText && (
        <div className="bg-[#ff2d55] text-white text-[10px] tracking-widest font-bold px-3 py-1.5 uppercase rounded animate-pulse shadow-[0_0_15px_#ff2d55] z-0">
          {activeZone} — LIVE INSTRUCTION
        </div>
      )}
    </div>
  );
};

const ScoreBanner3D = () => {
  return (
    <div
      className="absolute bg-black/90 border border-[#00d4ff]/30 flex items-center justify-between px-4 py-2 font-mono"
      style={{
        left: 270, top: 165, width: 260, height: 40,
        transformOrigin: 'top',
        transform: 'translateZ(40px) rotateX(-90deg)',
        boxShadow: '0 0 20px rgba(0, 212, 255, 0.2)',
      }}
    >
      <span className="text-[10px] tracking-widest text-white/50 uppercase">IND vs AUS</span>
      <span className="text-ops-cyan font-bold text-sm tracking-wider">IND 287/4 (42.3)</span>
    </div>
  );
};

const DroneFeed = ({ gate1Density }) => {
  const d = gate1Density || 0;
  const isCritical = d > 80;
  const isWarning = d > 60;
  const speed = isCritical ? '0.5s' : isWarning ? '1s' : '2s';
  const c1 = isCritical ? 'rgba(255,45,85,0.9)' : isWarning ? 'rgba(255,149,0,0.9)' : 'rgba(0,212,255,0.9)';
  const c2 = isCritical ? 'rgba(255,45,85,0.1)' : isWarning ? 'rgba(255,149,0,0.1)' : 'rgba(0,212,255,0.1)';

  return (
    <div className="absolute top-6 right-[330px] w-56 glass-panel overflow-hidden border border-white/20 rounded-xl z-50 pointer-events-auto">
      <div className="bg-black/80 px-3 py-2 text-[10px] font-mono text-white/80 uppercase border-b border-white/10 flex items-center gap-2">
        <span>🚁 Drone Feed — G1</span>
        <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse ml-auto" />
      </div>
      <div className="relative h-36 bg-[#020205] flex items-center justify-center overflow-hidden">
        <style>{`
          @keyframes drone-pulse {
            0% { transform: scale(0.8); opacity: 0.8; }
            100% { transform: scale(1.5); opacity: 0; }
          }
        `}</style>
        <div 
          className="absolute rounded-full"
          style={{
            width: '100%', height: '100%',
            background: `radial-gradient(circle, ${c1} 0%, ${c2} 40%, transparent 70%)`,
            animation: `drone-pulse ${speed} infinite ease-out`
          }}
        />
        <div 
          className="absolute rounded-full"
          style={{
            width: '100%', height: '100%',
            background: `radial-gradient(circle, ${c1} 0%, ${c2} 40%, transparent 70%)`,
            animation: `drone-pulse ${speed} infinite ease-out`,
            animationDelay: isCritical ? '0.25s' : '0.5s'
          }}
        />
        {/* Reticle */}
        <div className="absolute inset-0 border border-white/5" />
        <div className="absolute top-1/2 left-0 w-full h-[1px] bg-white/10" />
        <div className="absolute left-1/2 top-0 w-[1px] h-full bg-white/10" />
        <div className="w-10 h-10 border-2 border-white/30 rounded-full flex items-center justify-center z-10">
          <div className="w-1.5 h-1.5 bg-white rounded-full shadow-[0_0_10px_white]" />
        </div>
      </div>
    </div>
  );
};

const VisualExperience = () => {
  const [zones, setZones] = useState({});
  const [lastAnalysis, setLastAnalysis] = useState(null);
  const [matchPhase, setMatchPhase] = useState("live");
  const [weather, setWeather] = useState(null);

  useEffect(() => {
    listenToZones((data) => {
      if (data) setZones(data);
    });
    getWeatherFromDB((data) => {
      if (data) setWeather(data);
    });
    const phaseRef = ref(db, 'matchPhase');
    onValue(phaseRef, (snap) => { if (snap.exists()) setMatchPhase(snap.val()); });
    const analysisRef = ref(db, 'lastAnalysis');
    onValue(analysisRef, (snap) => { if (snap.exists()) setLastAnalysis(snap.val()); });
  }, []);

  // Find most critical zone for Jumbotron
  let criticalZone = null;
  let signageMsg = "";
  let maxD = -1;
  Object.entries(zones).forEach(([zId, zData]) => {
    if (zData.density > maxD) {
      maxD = zData.density;
      if (zData.signage) {
        criticalZone = zId;
        signageMsg = zData.signage;
      }
    }
  });

  return (
    <div className="w-full h-full bg-ops-black overflow-hidden relative font-sans">
      <Link to="/" className="absolute top-6 left-6 z-50 text-white/50 hover:text-white flex items-center gap-2 font-mono text-sm tracking-widest pointer-events-auto bg-black/60 px-4 py-3 rounded-lg border border-white/10 hover:border-white/30 transition-all backdrop-blur-md">
        <ArrowLeft size={16} /> COMMAND CENTER
      </Link>

      <DroneFeed gate1Density={zones['gate1']?.density} />

      {/* Side Panel */}
      <div className="absolute right-0 top-0 bottom-0 w-[300px] glass-panel border-l border-white/10 bg-black/80 z-50 flex flex-col p-6 pointer-events-auto shadow-[-20px_0_50px_rgba(0,0,0,0.5)]">
        <h2 className="text-xl font-bold tracking-widest text-ops-cyan mb-8 border-b border-white/10 pb-4">VISUAL OPS</h2>
        
        <div className="flex-1 space-y-4">
          <div className="text-[10px] text-white/40 uppercase tracking-widest mb-2">Live Sensors</div>
          {Object.entries(zones).map(([zId, zData]) => (
            <div key={zId} className="flex justify-between items-center text-sm font-mono bg-white/5 px-3 py-2 rounded">
              <span className="uppercase text-white/70">{zId}</span>
              <span className={`font-bold ${zData.density > 80 ? 'text-ops-red' : zData.density > 60 ? 'text-ops-amber' : 'text-ops-green'}`}>
                {zData.density}%
              </span>
            </div>
          ))}
        </div>

        <div className="mt-auto space-y-4">
          <div className="bg-black/60 p-4 rounded-xl border border-white/10">
            <div className="text-[10px] text-white/40 uppercase mb-2 tracking-widest">AI Reasoning</div>
            <div className="text-sm text-white/90 font-mono leading-relaxed">{lastAnalysis?.reasoning || "System idle. Awaiting data..."}</div>
          </div>
          <div className="flex gap-2">
            <div className="flex-1 bg-black/60 p-3 rounded-xl text-center border border-white/10">
              <div className="text-[10px] text-white/40 uppercase tracking-widest">Phase</div>
              <div className="text-ops-cyan text-sm font-bold uppercase mt-1">{matchPhase}</div>
            </div>
            <div className="flex-1 bg-black/60 p-3 rounded-xl text-center border border-white/10">
              <div className="text-[10px] text-white/40 uppercase tracking-widest">Weather</div>
              <div className="text-white text-sm font-bold mt-1">{weather?.temp || '--'}°C</div>
            </div>
          </div>
        </div>
      </div>

      {/* 3D Cinematic View Wrapper */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none pr-[300px]" style={{ perspective: '1600px' }}>
        <motion.div
          className="relative w-[800px] h-[600px]"
          style={{ transformStyle: 'preserve-3d', transform: 'rotateX(55deg) scale(0.9)' }}
          animate={{ rotateZ: [-45, -35, -45] }}
          transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
        >
          {/* Ground shadow/glow beneath the structure */}
          <div 
            className="absolute inset-0 m-auto w-[650px] h-[550px] rounded-[50%] bg-[#0a0a1f] opacity-80 blur-2xl pointer-events-none"
            style={{ 
              transform: 'translateZ(-20px)', 
              boxShadow: '0 0 100px 30px rgba(0, 212, 255, 0.15)' 
            }} 
          />

          {/* Playing Field */}
          <div 
            className="absolute inset-0 m-auto w-[400px] h-[300px] rounded-[50%] bg-gradient-to-br from-[#1a3a1a] to-[#0a150a] shadow-[0_0_80px_#1a3a1a] border-4 border-[#30d158]/20" 
            style={{ transform: 'translateZ(0px)' }} 
          >
            {/* Pitch */}
            <div className="absolute inset-0 m-auto w-[80px] h-[80px] rounded-full bg-[#8B7355]/40 border border-white/10" />
            {/* Yard lines visual effect */}
            <div className="absolute inset-0 rounded-[50%] border-2 border-white/5 scale-75" />
            <div className="absolute inset-0 rounded-[50%] border border-white/5 scale-50" />
          </div>

          <Jumbotron activeZone={criticalZone} signageText={signageMsg} />
          <ScoreBanner3D />

          {/* Stands */}
          <Stand3D x={250} y={80} width={300} length={80} density={zones['standNorth']?.density || 0} />
          <Stand3D x={250} y={440} width={300} length={80} density={zones['standSouth']?.density || 0} />
          <Stand3D x={620} y={180} width={80} length={240} density={zones['standEast']?.density || 0} />
          <Stand3D x={100} y={180} width={80} length={240} density={zones['standWest']?.density || 0} />

          {/* Gates */}
          <GatePin x={380} y={20} density={zones['gate1']?.density || 0} label="G1" />
          <GatePin x={720} y={280} density={zones['gate3']?.density || 0} label="G3" />
          <GatePin x={380} y={560} density={zones['gate5']?.density || 0} label="G5" />
          <GatePin x={60} y={280} density={zones['gate7']?.density || 0} label="G7" />
          <GatePin x={120} y={80} density={zones['gate9']?.density || 0} label="G9" />
          
        </motion.div>
      </div>
    </div>
  );
};

export default VisualExperience;
