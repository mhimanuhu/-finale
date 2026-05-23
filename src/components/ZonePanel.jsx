import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { listenToZones, db } from '../services/firebase';
import { getWeatherFromDB } from '../services/weather';
import { ref, onValue } from 'firebase/database';
import { CloudRain, Sun, Cloud, Thermometer } from 'lucide-react';

const ZonePanel = () => {
  const [zones, setZones] = useState({});
  const [weather, setWeather] = useState(null);
  const [matchPhase, setMatchPhase] = useState("live");
  const [volunteers, setVolunteers] = useState({});

  useEffect(() => {
    listenToZones((data) => {
      if (data) setZones(data);
    });

    getWeatherFromDB((data) => {
      if (data) setWeather(data);
    });

    const phaseRef = ref(db, 'matchPhase');
    onValue(phaseRef, (snapshot) => {
      if (snapshot.exists()) setMatchPhase(snapshot.val());
    });

    const volRef = ref(db, 'volunteers');
    onValue(volRef, (snapshot) => {
      if (snapshot.exists()) setVolunteers(snapshot.val());
    });
  }, []);

  const getColor = (density) => {
    if (density > 80) return 'text-ops-red bg-ops-red';
    if (density > 60) return 'text-ops-amber bg-ops-amber';
    return 'text-ops-green bg-ops-green';
  };
  
  const getBorderColor = (density) => {
    if (density > 80) return 'border-ops-red/30 shadow-[0_0_15px_rgba(255,45,85,0.25)] border-l-4 border-l-ops-red';
    if (density > 60) return 'border-ops-amber/30 shadow-[0_0_15px_rgba(255,149,0,0.1)]';
    return 'border-ops-green/30';
  };

  const getStatus = (density) => {
    if (density > 80) return 'CRITICAL';
    if (density > 60) return 'WARNING';
    return 'SAFE';
  };

  return (
    <div className="flex flex-col h-full p-4 space-y-4">
      <div className="flex justify-between items-center mb-2">
        <h2 className="text-xl font-bold tracking-widest text-white/90">ZONE STATUS</h2>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
        {Object.entries(zones).map(([zoneId, zoneData]) => {
          const colorClasses = getColor(zoneData.density);
          const [textColor, bgColor] = colorClasses.split(' ');
          const volData = volunteers[zoneData.volunteerID];
          
          return (
            <div key={zoneId} className={`p-3 rounded-lg border bg-black/40 ${getBorderColor(zoneData.density)} transition-all duration-500`}>
              <div className="flex justify-between items-center mb-2">
                <span className="font-bold text-sm uppercase tracking-wider">{zoneId}</span>
                <span className={`text-xs font-bold px-2 py-1 rounded bg-black/50 border border-white/10 ${textColor}`}>
                  {getStatus(zoneData.density)}
                </span>
              </div>
              
              <div className="w-full h-3 bg-white/10 rounded-full mb-1 relative">
                <motion.div 
                  className={`h-full ${bgColor} rounded-full relative flex items-center justify-end pr-2`}
                  initial={{ width: 0 }}
                  animate={{ width: `${zoneData.density}%` }}
                  transition={{ type: "spring", stiffness: 50 }}
                >
                  {zoneData.density > 30 && (
                    <span className="text-[9px] font-bold text-black font-mono leading-none">
                      {zoneData.density}%
                    </span>
                  )}
                  {/* Tip Glow */}
                  {zoneData.density > 0 && (
                    <div 
                      className="absolute right-0 top-0 h-full w-1 rounded-full shadow-[0_0_12px_4px_currentColor]"
                      style={{ color: zoneData.density > 80 ? '#ff2d55' : zoneData.density > 60 ? '#ff9500' : '#30d158' }}
                    />
                  )}
                </motion.div>
              </div>
              {zoneData.density <= 30 ? (
                <div className="text-right text-xs font-mono mb-2 text-white/70">
                  {zoneData.density}%
                </div>
              ) : (
                <div className="h-2" />
              )}

              <div className="flex justify-between items-center text-xs text-white/50 bg-white/5 p-1.5 rounded">
                <div className="flex items-center gap-1">
                  <span className="opacity-70">VOL:</span>
                  <span className="text-white/90 font-mono">{zoneData.volunteerID}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="opacity-70">ACK:</span>
                  <div className={`w-2 h-2 rounded-full ${volData?.acknowledged ? 'bg-ops-green shadow-[0_0_5px_#30d158]' : 'bg-white/20'}`}></div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-auto border-t border-white/10 pt-4 flex justify-between gap-2">
        <div className="flex-1 bg-black/40 p-3 rounded-lg border border-white/5">
          <div className="text-xs text-white/50 mb-1 tracking-wider uppercase">Phase</div>
          <div className="font-bold text-ops-cyan capitalize flex items-center gap-2">
            <div className="w-2 h-2 bg-ops-cyan rounded-full animate-pulse"></div>
            {matchPhase}
          </div>
        </div>
        
        {weather && (
          <div className="flex-1 bg-black/40 p-3 rounded-lg border border-white/5 flex flex-col justify-center">
            <div className="flex justify-between items-center mb-1">
              <div className="text-xs text-white/50 tracking-wider uppercase">Weather</div>
              {weather.isRaining ? <CloudRain size={14} className="text-ops-cyan" /> : 
               weather.condition === 'Clear' ? <Sun size={14} className="text-yellow-400" /> : 
               <Cloud size={14} className="text-gray-400" />}
            </div>
            <div className="flex items-center gap-2">
              <Thermometer size={14} className="text-white/70"/>
              <span className="font-bold">{weather.temp}°C</span>
            </div>
            {weather.isRaining && (
              <div className="text-[10px] text-ops-cyan mt-1 font-bold animate-pulse">RAIN WARNING</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ZonePanel;
