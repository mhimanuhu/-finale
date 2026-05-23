import { useState, useEffect } from 'react';
import { db } from '../services/firebase';
import { ref, onValue } from 'firebase/database';
import { analyzeEmergency } from '../services/gemini';
import { AlertTriangle, Flame, Activity, Users, ShieldAlert } from 'lucide-react';

const EmergencyBar = () => {
  const [emergency, setEmergency] = useState({ active: false, type: "", zone: "" });
  const [zonesData, setZonesData] = useState({});
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    const emRef = ref(db, 'emergency');
    onValue(emRef, (snapshot) => {
      if (snapshot.exists()) {
        setEmergency(snapshot.val());
      }
    });

    const zonesRef = ref(db, 'zones');
    onValue(zonesRef, (snapshot) => {
      if (snapshot.exists()) setZonesData(snapshot.val());
    });
  }, []);

  const trigger = async (type) => {
    if (processing) return;
    
    // For MVP, just pick highest density zone or default
    let targetZone = "gate1";
    let maxD = -1;
    for (const [z, data] of Object.entries(zonesData)) {
      if (data.density > maxD) {
        maxD = data.density;
        targetZone = z;
      }
    }

    setProcessing(true);
    await analyzeEmergency(type, targetZone, zonesData);
    setProcessing(false);
  };

  const buttons = [
    { id: 'medical', label: 'MEDICAL EMERGENCY', icon: Activity, color: 'text-white' },
    { id: 'fire', label: 'FIRE / SMOKE', icon: Flame, color: 'text-ops-amber' },
    { id: 'stampede', label: 'CROWD CRUSH', icon: Users, color: 'text-ops-red' },
    { id: 'evacuation', label: 'FULL EVACUATION', icon: ShieldAlert, color: 'text-ops-red' },
  ];

  return (
    <div className={`w-full max-w-5xl mx-auto rounded-xl overflow-hidden glass-panel border-2 transition-colors duration-500
      ${emergency.active ? 'border-ops-red bg-ops-red/10 shadow-[0_0_30px_rgba(255,45,85,0.3)] animate-pulse' : 'border-white/10 bg-black/60'}
    `}>
      {emergency.active && (
        <div className="bg-ops-red text-white text-center py-1 font-bold tracking-widest text-sm flex items-center justify-center gap-2">
          <AlertTriangle size={16} />
          EMERGENCY ACTIVE: {emergency.type.toUpperCase()} AT {emergency.zone.toUpperCase()}
          <AlertTriangle size={16} />
        </div>
      )}
      
      <div className="flex p-2 gap-2">
        {buttons.map((btn) => {
          const Icon = btn.icon;
          return (
            <button
              key={btn.id}
              onClick={() => trigger(btn.id)}
              disabled={processing}
              className={`flex-1 flex flex-col items-center justify-center py-3 rounded-lg border border-white/5 
                hover:bg-white/10 active:bg-white/20 transition-all cursor-pointer group relative overflow-hidden
                ${processing ? 'opacity-50 cursor-not-allowed' : ''}
              `}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <Icon className={`mb-1 ${btn.color} group-active:scale-90 transition-transform`} size={24} />
              <span className="text-[10px] font-bold tracking-widest text-white/70 group-hover:text-white uppercase">
                {btn.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default EmergencyBar;
