import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { listenToVolunteer, acknowledgeVolunteer, db } from '../services/firebase';
import { speak, stopSpeaking } from '../services/voiceService';
import { ref, onValue } from 'firebase/database';
import { motion } from 'framer-motion';
import { CheckCircle, Volume2 } from 'lucide-react';

const VolunteerView = () => {
  const { id } = useParams();
  const [volunteer, setVolunteer] = useState(null);
  const [zone, setZone] = useState(null);
  const [audioEnabled, setAudioEnabled] = useState(
    sessionStorage.getItem('audioEnabled') === 'true'
  );
  const lastSpokenRef = useRef('');

  // Main volunteer listener
  useEffect(() => {
    const unsub = listenToVolunteer(id, (data) => {
      if (!data) return;
      setVolunteer(data);

      // Auto-speak new instructions when audio is enabled
      if (
        data.instruction &&
        !data.acknowledged &&
        audioEnabled &&
        lastSpokenRef.current !== data.instruction
      ) {
        lastSpokenRef.current = data.instruction;
        window.speechSynthesis.cancel();
        speak(data.instruction, { lang: 'en-IN', rate: 0.85, pitch: 1.1, volume: 1 });
      }
    });
    return () => typeof unsub === 'function' && unsub();
  }, [id, audioEnabled]);

  // Zone density listener
  useEffect(() => {
    if (!volunteer?.zone) return;
    const zoneRef = ref(db, `zones/${volunteer.zone}`);
    const unsub = onValue(zoneRef, (snapshot) => {
      if (snapshot.exists()) setZone(snapshot.val());
    });
    return () => unsub();
  }, [volunteer?.zone]);

  const handleEnableAudio = () => {
    sessionStorage.setItem('audioEnabled', 'true');
    setAudioEnabled(true);
    // Speak current instruction immediately after user gesture
    if (volunteer?.instruction) {
      lastSpokenRef.current = volunteer.instruction;
      window.speechSynthesis.cancel();
      speak(volunteer.instruction, { lang: 'en-IN', rate: 0.85, pitch: 1.1, volume: 1 });
    }
  };

  const handleAcknowledge = async () => {
    stopSpeaking();
    await acknowledgeVolunteer(id);
  };

  if (!volunteer) {
    return (
      <div className="w-full h-full flex items-center justify-center text-white bg-ops-black">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-ops-cyan border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <div className="text-white/50 font-mono text-sm">Connecting to Firebase...</div>
        </div>
      </div>
    );
  }

  const density = zone?.density || 0;

  let statusColor, bleedColor, statusText, borderColor;
  if (density > 80) {
    statusColor = 'text-ops-red'; bleedColor = 'bg-ops-red/20'; statusText = 'CRITICAL'; borderColor = 'border-ops-red';
  } else if (density > 60) {
    statusColor = 'text-ops-amber'; bleedColor = 'bg-ops-amber/20'; statusText = 'WARNING'; borderColor = 'border-ops-amber';
  } else {
    statusColor = 'text-ops-green'; bleedColor = 'bg-ops-green/20'; statusText = 'SAFE'; borderColor = 'border-ops-green';
  }

  const isInstructionEmpty = !volunteer.instruction || volunteer.instruction.trim() === '';

  return (
    <div className="relative w-full h-full flex flex-col bg-ops-black text-white font-sans overflow-hidden">
      {/* Background color bleed */}
      <div className={`absolute inset-0 transition-colors duration-1000 ${bleedColor} pointer-events-none blur-3xl opacity-50`} />

      {/* Top Header */}
      <div className="relative z-10 flex flex-col items-center pt-10 pb-4">
        <div className="text-ops-cyan font-bold tracking-widest text-sm mb-4">
          STADIUM<span className="text-white">IQ</span> STAFF
        </div>
        <div className="text-white/50 text-xs font-mono uppercase">ID: {id}</div>
        <div className="text-2xl font-bold uppercase tracking-wider mt-1">{volunteer.zone}</div>
      </div>

      {/* Status Badge */}
      <div className="relative z-10 flex justify-center py-6">
        <motion.div
          animate={density > 80 ? { scale: [1, 1.06, 1] } : {}}
          transition={{ repeat: Infinity, duration: 0.9 }}
          className={`px-8 py-3 rounded-full border-2 bg-black/60 font-bold tracking-widest text-xl backdrop-blur ${statusColor} ${borderColor}`}
        >
          {statusText}
        </motion.div>
      </div>

      {/* Instruction Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
        {isInstructionEmpty ? (
          <div className="text-white/40 text-xl font-mono">Monitoring Zone — Stand by</div>
        ) : (
          <div className="text-2xl font-medium leading-relaxed">"{volunteer.instruction}"</div>
        )}
        {volunteer.lastUpdated && (
          <div className="text-xs font-mono text-white/30 mt-6">
            UPDATED: {new Date(volunteer.lastUpdated).toLocaleTimeString()}
          </div>
        )}
      </div>

      {/* Bottom section: signage + acknowledge */}
      <div className="relative z-10 p-6 flex flex-col gap-4">
        {zone?.signage && (
          <div className="bg-black/40 border border-ops-cyan/30 rounded p-4 text-center">
            <div className="text-[10px] text-ops-cyan/70 font-bold uppercase mb-2 tracking-widest">Active Signage Board</div>
            <div className="text-ops-cyan font-mono text-sm leading-tight">{zone.signage}</div>
          </div>
        )}

        <button
          onClick={handleAcknowledge}
          disabled={volunteer.acknowledged || isInstructionEmpty}
          className={`w-full py-5 rounded-xl font-bold tracking-widest text-lg transition-all flex items-center justify-center gap-2
            ${volunteer.acknowledged || isInstructionEmpty
              ? 'bg-white/10 text-white/30 cursor-not-allowed'
              : 'bg-ops-cyan text-black hover:bg-white hover:shadow-[0_0_20px_#00d4ff] active:scale-95'
            }`}
        >
          {volunteer.acknowledged ? (
            <><CheckCircle size={24} /> ACKNOWLEDGED</>
          ) : 'ACKNOWLEDGE'}
        </button>
      </div>

      {/* Full-screen overlay if audio not yet enabled */}
      {!audioEnabled && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md"
        >
          <div className="text-center px-10">
            <div className="w-24 h-24 rounded-full bg-ops-cyan/10 border-2 border-ops-cyan flex items-center justify-center mx-auto mb-8 shadow-[0_0_40px_#00d4ff]">
              <Volume2 size={40} className="text-ops-cyan" />
            </div>
            <div className="text-3xl font-bold mb-3 tracking-wider">TAP TO ENABLE VOICE</div>
            <div className="text-white/50 mb-10 text-base">
              StadiumIQ will read instructions out loud for hands-free operation.
            </div>
            <button
              onClick={handleEnableAudio}
              className="px-12 py-5 rounded-full bg-ops-cyan text-black text-xl font-bold tracking-widest shadow-[0_0_30px_#00d4ff] hover:bg-white transition-all active:scale-95"
            >
              TAP TO ENABLE VOICE
            </button>
            <div className="text-white/30 text-xs mt-6 font-mono">Required for browser audio policy</div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default VolunteerView;
