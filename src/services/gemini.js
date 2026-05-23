import { updateSignage, updateVolunteerInstruction, logAction, db } from './firebase.js';
import { ref, update } from 'firebase/database';

const GEMINI_KEY = import.meta.env.VITE_GEMINI_KEY;
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_KEY}`;

const SYSTEM_PROMPT = `You are an automated stadium safety AI for a cricket match at Wankhede Stadium Mumbai. You analyze real-time crowd density data and generate automated responses. You act autonomously — no human approval needed. Return ONLY valid JSON. No markdown. No explanation.`;

export const analyzeStadium = async (zones, weather, matchPhase) => {
  const prompt = `Current stadium data:
Zones: ${JSON.stringify(zones)}
Match phase: ${matchPhase}
Weather: ${JSON.stringify(weather)}

Return this exact JSON:
{
  "risk_level": "low/medium/critical",
  "predicted_surge_zone": "zoneName",
  "predicted_in_minutes": number,
  "reasoning": "one line why",
  "auto_actions": [
    {
      "zone": "zoneName",
      "action": "close_entry/redirect/monitor/evacuate",
      "signage_message": "exact text for stadium digital board",
      "volunteer_instruction": "exact spoken words for volunteer"
    }
  ]
}`;

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: SYSTEM_PROMPT }]
        },
        contents: [
          {
            parts: [{ text: prompt }]
          }
        ]
      })
    });

    const data = await response.json();
    if (!data.candidates || data.candidates.length === 0) return null;
    
    let textOutput = data.candidates[0].content.parts[0].text;
    
    // Parse JSON safely (strip backticks if present)
    textOutput = textOutput.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsedResponse = JSON.parse(textOutput);

    // Auto actions
    if (parsedResponse.auto_actions && Array.isArray(parsedResponse.auto_actions)) {
      for (const action of parsedResponse.auto_actions) {
        // Update signage
        if (action.signage_message) {
          await updateSignage(action.zone, action.signage_message);
        }
        
        // Update volunteer
        const zoneData = zones[action.zone];
        if (zoneData && zoneData.volunteerID && action.volunteer_instruction) {
          await updateVolunteerInstruction(zoneData.volunteerID, action.volunteer_instruction);
        }
        
        // Log action
        await logAction({
          ...action,
          type: "auto_action",
          reasoning: parsedResponse.reasoning,
          risk_level: parsedResponse.risk_level
        });
      }
    }

    // Write full response to /lastAnalysis
    await update(ref(db), { lastAnalysis: parsedResponse });

    return parsedResponse;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return null;
  }
};

export const analyzeEmergency = async (type, zone, zones) => {
  const prompt = `EMERGENCY ALERT: ${type} reported at ${zone}.
Current zones data: ${JSON.stringify(zones)}

Return this exact JSON:
{
  "risk_level": "critical",
  "predicted_surge_zone": "zoneName",
  "predicted_in_minutes": 0,
  "reasoning": "Emergency response required",
  "auto_actions": [
    {
      "zone": "zoneName",
      "action": "evacuate/redirect",
      "signage_message": "exact text for stadium digital board",
      "volunteer_instruction": "exact spoken words for volunteer"
    }
  ]
}`;

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: SYSTEM_PROMPT }]
        },
        contents: [
          {
            parts: [{ text: prompt }]
          }
        ]
      })
    });

    const data = await response.json();
    if (!data.candidates || data.candidates.length === 0) return null;

    let textOutput = data.candidates[0].content.parts[0].text;
    textOutput = textOutput.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsedResponse = JSON.parse(textOutput);

    if (parsedResponse.auto_actions && Array.isArray(parsedResponse.auto_actions)) {
      for (const action of parsedResponse.auto_actions) {
        if (action.signage_message) {
          await updateSignage(action.zone, action.signage_message);
        }
        
        const zoneData = zones[action.zone];
        if (zoneData && zoneData.volunteerID && action.volunteer_instruction) {
          await updateVolunteerInstruction(zoneData.volunteerID, action.volunteer_instruction);
        }
        
        await logAction({
          ...action,
          type: "emergency_action",
          emergency_type: type,
          reasoning: parsedResponse.reasoning
        });
      }
    }

    await update(ref(db), { lastAnalysis: parsedResponse });

    return parsedResponse;
  } catch (error) {
    console.error("Gemini Emergency API Error:", error);
    return null;
  }
};
