import { useState, useEffect, useRef } from 'react';
import StadiumMap from '../components/StadiumMap';
import ZonePanel from '../components/ZonePanel';
import GeminiBrain from '../components/GeminiBrain';
import EmergencyBar from '../components/EmergencyBar';
import ZoneDetailModal from '../components/ZoneDetailModal';
import { db } from '../services/firebase';
import { ref, onValue } from 'firebase/database';
import { speak } from '../services/voiceService';
import { Volume2, VolumeX } from 'lucide-react';

const CommandCenter = () => {
  const [time, setTime] = useState(new Date().toLocaleTimeString());
  const [zones, setZones] = useState({});
  const [volunteers, setVolunteers] = useState({});
  const [selectedZone, setSelectedZone] = useState(null);
  const [muted, setMuted] = useState(localStorage.getItem('ccMuted') === 'true');

  // Refs to track previous values for change detection
  const prevRiskRef = useRef(null);
  const prevReasoningRef = useRef(null);
  const prevEmergencyRef = useRef(null);

  // Clock
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Zones + volunteers
  useEffect(() => {
    const zonesRef = ref(db, 'zones');
    onValue(zonesRef, (snapshot) => {
      if (snapshot.exists()) setZones(snapshot.val());
    });
    const volRef = ref(db, 'volunteers');
    onValue(volRef, (snapshot) => {
      if (snapshot.exists()) setVolunteers(snapshot.val());
    });
  }, []);

  // Voice: listen to lastAnalysis for critical risk
  useEffect(() => {
    const analysisRef = ref(db, 'lastAnalysis');
    const unsub = onValue(analysisRef, (snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.val();

      const riskChanged = data.risk_level !== prevRiskRef.current;
      const reasoningChanged = data.reasoning !== prevReasoningRef.current;

      if (
        !muted &&
        data.risk_level === 'critical' &&
        (riskChanged || reasoningChanged) &&
        data.reasoning
      ) {
        window.speechSynthesis.cancel();
        speak(`Alert. ${data.reasoning}`, { lang: 'en-IN', rate: 0.9 });
      }

      prevRiskRef.current = data.risk_level;
      prevReasoningRef.current = data.reasoning;
    });
    return () => unsub();
  }, [muted]);

  // Voice: listen to emergency
  useEffect(() => {
    const emergencyRef = ref(db, 'emergency');
    const unsub = onValue(emergencyRef, (snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.val();

      // Speak when emergency becomes newly active
      const key = `${data.type}-${data.zone}-${data.timestamp}`;
      if (!muted && data.active && key !== prevEmergencyRef.current) {
        prevEmergencyRef.current = key;
        window.speechSynthesis.cancel();
        speak(
          `Emergency. ${data.type} at ${data.zone}. All volunteers respond.`,
          { lang: 'en-IN', rate: 0.9, pitch: 1.0 }
        );
      }

      if (!data.active) prevEmergencyRef.current = null;
    });
    return () => unsub();
  }, [muted]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    localStorage.setItem('ccMuted', String(next));
  };

  const handleZoneClick = (zoneName) => setSelectedZone(zoneName);

  return (
    <div className="w-full h-full flex flex-col p-4 box-border">
      {/* Top bar */}
      <div className="flex justify-between items-center mb-4 glass-panel px-6 py-3 relative overflow-hidden">
        {/* Subtle gradient line under top bar */}
        <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-ops-cyan via-ops-cyan/30 to-transparent" />

        <div className="text-ops-cyan font-bold text-2xl tracking-wider drop-shadow-md">
          STADIUM<span className="text-white">IQ</span>
        </div>

        <div className="flex items-center space-x-3 text-sm font-medium tracking-widest text-gray-300">
          <span>IND vs AUS • IND 287/4 (42.3)</span>
          <span>•</span>
          <span>Wankhede Stadium • 48,320 IN STADIUM</span>
          <span>•</span>
          <div className="flex items-center text-ops-red font-bold">
            <div className="relative flex items-center justify-center mr-3 w-4 h-4">
              <div className="w-3 h-3 rounded-full bg-[#ff2d55] z-10 shadow-[0_0_8px_#ff2d55]" />
              <div className="absolute w-6 h-6 rounded-full border border-[#ff2d55] animate-double-ping-1 opacity-50" />
              <div className="absolute w-6 h-6 rounded-full border border-[#ff2d55] animate-double-ping-2 opacity-30" />
            </div>
            LIVE
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Mute toggle */}
          <button
            onClick={toggleMute}
            title={muted ? 'Unmute voice alerts' : 'Mute voice alerts'}
            className={`p-2 rounded-lg border transition-all cursor-pointer ${
              muted
                ? 'border-white/20 text-white/30 hover:text-white/60 bg-white/5'
                : 'border-ops-cyan/40 text-ops-cyan bg-ops-cyan/10 hover:bg-ops-cyan/20 shadow-[0_0_10px_rgba(0,212,255,0.2)]'
            }`}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          <div className="text-xl font-medium tracking-widest font-mono">{time}</div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="flex-1 flex gap-4 min-h-0 mb-20">
        <div className="w-[40%] h-full glass-panel overflow-hidden relative">
          <StadiumMap zones={zones} volunteers={volunteers} onZoneClick={handleZoneClick} />
        </div>
        <div className="w-[25%] h-full glass-panel overflow-y-auto flex flex-col custom-scrollbar">
          <ZonePanel />
        </div>
        <div className="w-[35%] h-full glass-panel overflow-hidden flex flex-col">
          <GeminiBrain />
        </div>
      </div>

      {/* Emergency bar */}
      <div className="fixed bottom-0 left-0 w-full p-4 z-50 pointer-events-none">
        <div className="pointer-events-auto">
          <EmergencyBar />
        </div>
      </div>

      {/* Zone detail modal */}
      {selectedZone && (
        <ZoneDetailModal
          zoneName={selectedZone}
          onClose={() => setSelectedZone(null)}
        />
      )}
    </div>
  );
};

export default CommandCenter;
