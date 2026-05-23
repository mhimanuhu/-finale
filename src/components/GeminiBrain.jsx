import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { db } from '../services/firebase';
import { ref, onValue } from 'firebase/database';
import { Brain, CheckCircle2, AlertTriangle, AlertCircle, Info } from 'lucide-react';

const TypewriterText = ({ text }) => {
  const [displayedText, setDisplayedText] = useState('');
  const prevText = React.useRef('');

  useEffect(() => {
    let i = 0;
    if (!text || text === prevText.current) return;
    prevText.current = text;
    
    const intervalId = setInterval(() => {
      setDisplayedText(text.slice(0, i));
      i++;
      if (i > text.length) clearInterval(intervalId);
    }, 30);
    return () => clearInterval(intervalId);
  }, [text]);

  return <span>{displayedText}</span>;
};

const GeminiBrain = () => {
  const [lastAnalysis, setLastAnalysis] = useState(null);
  const [actions, setActions] = useState([]);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    const analysisRef = ref(db, 'lastAnalysis');
    onValue(analysisRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setLastAnalysis(data);
        if (data.predicted_in_minutes) {
          setCountdown(data.predicted_in_minutes * 60);
        }
      }
    });

    const actionsRef = ref(db, 'actions');
    onValue(actionsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        // Convert object to array, sort by timestamp desc
        const actionsArray = Object.values(data).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setActions(actionsArray.slice(0, 50)); // keep last 50
      }
    });
  }, []);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setInterval(() => setCountdown(prev => prev - 1), 1000);
      return () => clearInterval(timer);
    }
  }, [countdown]);

  const getRiskColor = (level) => {
    if (level === 'critical') return 'text-ops-red shadow-[0_0_10px_#ff2d55] border-ops-red';
    if (level === 'medium') return 'text-ops-amber shadow-[0_0_10px_#ff9500] border-ops-amber';
    return 'text-ops-green shadow-[0_0_10px_#30d158] border-ops-green';
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const getActionIcon = (type) => {
    if (type?.includes('evacuate') || type?.includes('close')) return <AlertTriangle size={14} className="text-ops-red" />;
    if (type?.includes('redirect')) return <AlertCircle size={14} className="text-ops-amber" />;
    if (type?.includes('monitor')) return <Info size={14} className="text-ops-cyan" />;
    return <CheckCircle2 size={14} className="text-ops-green" />;
  };

  return (
    <div className="flex flex-col h-full relative overflow-hidden">
      {/* High-tech scanning line */}
      <div className="absolute left-0 right-0 w-full h-[2px] bg-gradient-to-r from-transparent via-ops-cyan/35 to-transparent pointer-events-none z-20 animate-scan-line" style={{ top: 0 }} />

      <div className="p-4 border-b border-white/10 bg-black/20">
        <div className="flex items-center gap-3 mb-3">
          <Brain className="text-ops-cyan animate-pulse" size={24} />
          <h2 className="text-xl font-bold tracking-widest text-ops-cyan">GEMINI OS</h2>
          
          <div className="flex items-center gap-1.5 bg-[#30d158]/10 border border-[#30d158]/30 px-2 py-0.5 rounded text-[10px] text-[#30d158] font-bold">
            <div className="w-1.5 h-1.5 rounded-full bg-[#30d158] animate-pulse" />
            SYSTEM ACTIVE
          </div>
          
          {lastAnalysis?.risk_level && (
            <div className={`ml-auto px-3 py-1 rounded text-xs font-bold uppercase border bg-black/50 ${getRiskColor(lastAnalysis.risk_level)}`}>
              {lastAnalysis.risk_level} RISK
            </div>
          )}
        </div>
        
        <div className="bg-black/40 p-3 rounded border border-white/5 min-h-[60px] font-mono text-sm text-white/80 leading-relaxed">
          {lastAnalysis?.reasoning ? (
            <TypewriterText text={lastAnalysis.reasoning} />
          ) : (
            <span className="text-white/30">Awaiting data stream...</span>
          )}
        </div>
      </div>

      <div className="flex-1 p-4 overflow-y-auto custom-scrollbar">
        <h3 className="text-xs text-white/50 tracking-wider mb-3 uppercase">Autonomous Action Log</h3>
        <div className="space-y-3">
          <AnimatePresence>
            {actions.map((action, i) => (
              <motion.div 
                key={action.timestamp + i}
                initial={{ x: 50, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                className="bg-black/30 border border-white/5 rounded p-3 text-sm flex flex-col gap-2 relative overflow-hidden group"
              >
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-white/10 group-hover:bg-ops-cyan transition-colors"></div>
                
                <div className="flex justify-between items-start pl-2">
                  <div className="flex items-center gap-2 font-bold">
                    {getActionIcon(action.action)}
                    <span className="uppercase text-white/90">{action.action}</span>
                    <span className="text-white/50 text-xs px-1.5 py-0.5 rounded bg-white/10">{action.zone}</span>
                  </div>
                  <span className="text-xs font-mono text-white/40">
                    {new Date(action.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                
                {action.signage_message && (
                  <div className="pl-2 flex gap-2">
                    <span className="text-[10px] text-white/40 uppercase mt-0.5">BOARD:</span>
                    <span className="text-ops-cyan font-mono text-xs">"{action.signage_message}"</span>
                  </div>
                )}
                {action.volunteer_instruction && (
                  <div className="pl-2 flex gap-2">
                    <span className="text-[10px] text-white/40 uppercase mt-0.5">STAFF:</span>
                    <span className="text-white/90 font-mono text-xs">"{action.volunteer_instruction}"</span>
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
          
          {actions.length === 0 && (
            <div className="text-center text-white/20 text-sm py-10 font-mono">
              No actions required. System nominal.
            </div>
          )}
        </div>
      </div>

      {lastAnalysis?.predicted_surge_zone && (
        <div className="p-4 border-t border-white/10 bg-black/40">
          <div className="flex justify-between items-center">
            <div className="text-sm">
              <span className="text-white/50">Next surge predicted: </span>
              <span className="font-bold text-ops-amber">{lastAnalysis.predicted_surge_zone}</span>
            </div>
            {countdown > 0 && (
              <div className="font-mono text-ops-amber font-bold flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-ops-amber rounded-full animate-pulse"></div>
                in {formatTime(countdown)}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default GeminiBrain;
