import { updateZone, db } from './firebase.js';
import { ref, update, get } from 'firebase/database';
import { analyzeStadium } from './gemini.js';

let intervalId = null;
let step = 0; // Each step is 30 seconds
let lastGeminiCall = 0;

// Base states
let gate1Density = 45;
let standEastDensity = 40;

const updateMatchPhase = async (phase) => {
  await update(ref(db), { matchPhase: phase });
};

export const startSimulation = () => {
  if (intervalId) return;
  
  // Set initial phase and resets
  updateMatchPhase("pre");
  step = 0;
  gate1Density = 45;
  standEastDensity = 40;

  intervalId = setInterval(async () => {
    step++;
    const timeElapsedSeconds = step * 30;

    let currentPhase = "pre";
    if (timeElapsedSeconds > 600) { // after 10 mins (2 + 5 + 3)
      currentPhase = "post";
    } else if (timeElapsedSeconds > 420) { // after 7 mins (2 + 5)
      currentPhase = "ending";
    } else if (timeElapsedSeconds > 120) { // after 2 mins
      currentPhase = "live";
    }

    await updateMatchPhase(currentPhase);

    // Gate1 climbs from 45% to 94% over 8 minutes. (480 seconds / 30 = 16 steps)
    // Needs to climb 49% total. 49 / 16 ≈ 3.06 per step.
    if (step <= 16) {
      gate1Density = Math.min(94, Math.floor(gate1Density + 3.06));
    }

    // StandNorth fluctuates between 55-75%
    const standNorthDensity = Math.floor(Math.random() * (75 - 55 + 1)) + 55;

    // Gate3 and Gate5 stay low 15-30%
    const gate3Density = Math.floor(Math.random() * (30 - 15 + 1)) + 15;
    const gate5Density = Math.floor(Math.random() * (30 - 15 + 1)) + 15;

    // StandSouth fluctuates 30-50%
    const standSouthDensity = Math.floor(Math.random() * (50 - 30 + 1)) + 30;
    
    // StandWest fluctuates 20-45%
    const standWestDensity = Math.floor(Math.random() * (45 - 20 + 1)) + 20;

    // StandEast slowly rises post "ending" match phase
    if (currentPhase === "ending" || currentPhase === "post") {
      standEastDensity = Math.min(100, standEastDensity + 2);
    }

    const updates = {
      gate1: { 
        density: gate1Density, 
        status: gate1Density > 80 ? "critical" : gate1Density > 60 ? "warning" : "safe" 
      },
      standNorth: { 
        density: standNorthDensity, 
        status: standNorthDensity > 80 ? "critical" : standNorthDensity > 60 ? "warning" : "safe" 
      },
      gate3: { 
        density: gate3Density, 
        status: "safe" 
      },
      gate5: { 
        density: gate5Density, 
        status: "safe" 
      },
      standEast: { 
        density: standEastDensity, 
        status: standEastDensity > 80 ? "critical" : standEastDensity > 60 ? "warning" : "safe" 
      },
      standSouth: {
        density: standSouthDensity,
        status: standSouthDensity > 80 ? "critical" : standSouthDensity > 60 ? "warning" : "safe"
      },
      standWest: {
        density: standWestDensity,
        status: standWestDensity > 80 ? "critical" : standWestDensity > 60 ? "warning" : "safe"
      }
    };

    let hasCritical = false;
    for (const [zoneId, data] of Object.entries(updates)) {
      await updateZone(zoneId, data);
      if (data.density > 75) {
        hasCritical = true;
      }
    }

    if (hasCritical) {
      if (Date.now() - lastGeminiCall > 300000) {
        lastGeminiCall = Date.now();
        const snapshot = await get(ref(db));
        if (snapshot.exists()) {
          const fullData = snapshot.val();
          await analyzeStadium(fullData.zones, fullData.weather || {}, fullData.matchPhase);
        }
      }
    }

  }, 30000); // 30 seconds
};

export const stopSimulation = () => {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
};
