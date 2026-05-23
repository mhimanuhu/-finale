import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { db } from '../services/firebase';
import { ref, onValue } from 'firebase/database';
import { X, User, Activity, AlertTriangle, MessageSquare } from 'lucide-react';

const ZoneDetailModal = ({ zoneName, onClose }) => {
  const [zone, setZone] = useState(null);
  const [volunteer, setVolunteer] = useState(null);
  const [actions, setActions] = useState([]);

  useEffect(() => {
    if (!zoneName) return;

    const zoneRef = ref(db, `zones/${zoneName}`);
    const unsubZone = onValue(zoneRef, (snapshot) => {
      if (snapshot.exists()) {
        setZone(snapshot.val());
      }
    });

    const actionsRef = ref(db, 'actions');
    const unsubActions = onValue(actionsRef, (snapshot) => {
      if (snapshot.exists()) {
        const allActions = Object.values(snapshot.val());
        // Filter by this zone, sort by time desc
        const zoneActions = allActions
          .filter(a => a.zone === zoneName)
          .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
          .slice(0, 5); // last 5
        setActions(zoneActions);
      }
    });

    return () => {
      unsubZone();
      unsubActions();
    };
  }, [zoneName]);

  useEffect(() => {
    if (!zone?.volunteerID) {
      setVolunteer(null);
      return;
    }
    const volRef = ref(db, `volunteers/${zone.volunteerID}`);
    const unsubVol = onValue(volRef, (volSnap) => {
      if (volSnap.exists()) setVolunteer(volSnap.val());
    });
    return () => unsubVol();
  }, [zone?.volunteerID]);

  if (!zoneName) return null;

  const density = zone?.density || 0;
  
  const getColor = (d) => {
    if (d > 80) return 'text-ops-red bg-ops-red border-ops-red';
    if (d > 60) return 'text-ops-amber bg-ops-amber border-ops-amber';
    return 'text-ops-green bg-ops-green border-ops-green';
  };
  
  const getStatus = (d) => {
    if (d > 80) return 'CRITICAL';
    if (d > 60) return 'WARNING';
    return 'SAFE';
  };

  const colorClass = getColor(density);
  const [textColor, bgColor, borderColor] = colorClass.split(' ');

  // Simulated predicted peak time (just adds 10 mins)
  const peakTime = new Date(Date.now() + 10 * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <AnimatePresence>
      <div className="absolute inset-0 z-[100] flex items-end sm:items-center justify-center p-4 sm:p-0 pointer-events-none">
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm pointer-events-auto"
        />

        {/* Modal */}
        <motion.div 
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "100%", opacity: 0 }}
          transition={{ type: "spring", bounce: 0, duration: 0.4 }}
          className="relative w-full max-w-lg bg-[#0a0a0f] border border-white/10 shadow-2xl rounded-t-2xl sm:rounded-2xl overflow-hidden pointer-events-auto custom-scrollbar flex flex-col max-h-[85vh]"
        >
          {/* Header */}
          <div className="flex justify-between items-center p-5 border-b border-white/10 bg-black/40">
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold tracking-widest uppercase">{zoneName}</h2>
              <div className={`px-2 py-1 rounded text-[10px] font-bold tracking-wider uppercase border bg-black/50 ${textColor} ${borderColor}`}>
                {getStatus(density)}
              </div>
            </div>
            <button onClick={onClose} className="p-2 text-white/50 hover:text-white bg-white/5 hover:bg-white/10 rounded-full transition-colors cursor-pointer">
              <X size={20} />
            </button>
          </div>

          <div className="p-5 overflow-y-auto flex-1">
            {/* Density Gauge Section */}
            <div className="flex items-center justify-between bg-black/30 border border-white/5 rounded-xl p-4 mb-4 relative overflow-hidden">
              <div className={`absolute left-0 top-0 bottom-0 w-1 ${bgColor}`}></div>
              
              <div className="flex flex-col">
                <span className="text-white/50 text-xs font-mono uppercase mb-1">Current Density</span>
                <div className="flex items-end gap-2">
                  <span className={`text-4xl font-bold font-mono ${textColor}`}>{density}%</span>
                  <span className="text-white/40 text-sm mb-1">/ 100 max</span>
                </div>
              </div>

              <div className="text-right">
                <div className="text-white/50 text-xs font-mono uppercase mb-1">Incoming Flow</div>
                <div className="text-xl font-bold font-mono">+{Math.floor(density * 1.5)}/min</div>
                <div className="text-[10px] text-ops-amber mt-1">Est. peak at {peakTime}</div>
              </div>
            </div>

            {/* Volunteer & Signage */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div className="bg-black/30 border border-white/5 rounded-xl p-4">
                <div className="flex items-center gap-2 text-white/50 text-xs uppercase mb-3">
                  <User size={14} /> Assigned Staff
                </div>
                {volunteer ? (
                  <>
                    <div className="text-xl font-bold font-mono mb-2">{zone?.volunteerID}</div>
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${volunteer.acknowledged ? 'bg-ops-green' : 'bg-white/20'}`}></div>
                      <span className="text-xs text-white/70">
                        {volunteer.acknowledged ? 'Acknowledged last cmd' : 'Awaiting acknowledgment'}
                      </span>
                    </div>
                  </>
                ) : (
                  <span className="text-white/30 text-sm font-mono">No staff assigned</span>
                )}
              </div>

              <div className="bg-black/30 border border-white/5 rounded-xl p-4">
                <div className="flex items-center gap-2 text-white/50 text-xs uppercase mb-3">
                  <MessageSquare size={14} /> Active Signage
                </div>
                {zone?.signage ? (
                  <div className="text-ops-cyan font-mono text-sm leading-relaxed">
                    "{zone.signage}"
                  </div>
                ) : (
                  <span className="text-white/30 text-sm font-mono">Board is blank</span>
                )}
              </div>
            </div>

            {/* Action History */}
            <div>
              <div className="flex items-center gap-2 text-white/50 text-xs uppercase mb-3 px-1">
                <Activity size={14} /> Recent AI Actions
              </div>
              
              <div className="space-y-2">
                {actions.length > 0 ? (
                  actions.map((act, i) => (
                    <div key={i} className="bg-black/20 border border-white/5 rounded-lg p-3 text-sm flex justify-between items-center group hover:bg-black/40 transition-colors">
                      <div className="flex items-center gap-3">
                        <AlertTriangle size={14} className="text-ops-amber" />
                        <div>
                          <div className="font-bold uppercase text-white/90">{act.action}</div>
                          {act.signage_message && (
                            <div className="text-xs text-white/40 font-mono mt-0.5 truncate max-w-[200px]">
                              {act.signage_message}
                            </div>
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-mono text-white/30">
                        {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 border border-white/5 border-dashed rounded-lg text-white/20 text-sm font-mono">
                    No recent actions in this zone
                  </div>
                )}
              </div>
            </div>
            
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default ZoneDetailModal;
