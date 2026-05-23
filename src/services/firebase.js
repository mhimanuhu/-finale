import { initializeApp } from "firebase/app";
import { getDatabase, ref, onValue, set, update, push, get } from "firebase/database";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DB_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

export const listenToZones = (callback) => {
  const zonesRef = ref(db, 'zones');
  onValue(zonesRef, (snapshot) => {
    if (snapshot.exists()) callback(snapshot.val());
  });
};

export const listenToVolunteer = (id, callback) => {
  const volunteerRef = ref(db, `volunteers/${id}`);
  onValue(volunteerRef, (snapshot) => {
    if (snapshot.exists()) callback(snapshot.val());
  });
};

export const listenToEmergency = (callback) => {
  const emergencyRef = ref(db, 'emergency');
  onValue(emergencyRef, (snapshot) => {
    if (snapshot.exists()) callback(snapshot.val());
  });
};

export const updateZone = (zoneId, data) => {
  const zoneRef = ref(db, `zones/${zoneId}`);
  return update(zoneRef, data);
};

export const updateVolunteerInstruction = (volunteerId, instruction) => {
  const volunteerRef = ref(db, `volunteers/${volunteerId}`);
  return update(volunteerRef, {
    instruction,
    lastUpdated: new Date().toISOString(),
    acknowledged: false
  });
};

export const updateSignage = (zoneId, message) => {
  const zoneRef = ref(db, `zones/${zoneId}`);
  return update(zoneRef, { signage: message });
};

export const logAction = (action) => {
  const actionsRef = ref(db, 'actions');
  const actionWithTimestamp = {
    ...action,
    timestamp: new Date().toISOString()
  };
  return push(actionsRef, actionWithTimestamp);
};

export const triggerEmergency = (type, zone) => {
  const emergencyRef = ref(db, 'emergency');
  return set(emergencyRef, {
    active: true,
    type,
    zone,
    timestamp: new Date().toISOString()
  });
};

export const acknowledgeVolunteer = (volunteerId) => {
  const volunteerRef = ref(db, `volunteers/${volunteerId}`);
  return update(volunteerRef, { acknowledged: true });
};

export const seedDatabase = async () => {
  const zonesRef = ref(db, 'zones');
  const snapshot = await get(zonesRef);
  
  if (!snapshot.exists()) {
    const initialData = {
      zones: {
        gate1: { density: 45, max: 100, volunteerID: "V4", status: "safe", signage: "" },
        gate3: { density: 20, max: 100, volunteerID: "V7", status: "safe", signage: "" },
        gate5: { density: 15, max: 100, volunteerID: "V2", status: "safe", signage: "" },
        standNorth: { density: 60, max: 100, volunteerID: "V1", status: "safe", signage: "" },
        standEast: { density: 40, max: 100, volunteerID: "V9", status: "safe", signage: "" }
      },
      matchPhase: "live",
      weather: {},
      actions: [],
      volunteers: {
        V4: { zone: "gate1", instruction: "", acknowledged: false, lastUpdated: "" },
        V7: { zone: "gate3", instruction: "", acknowledged: false, lastUpdated: "" },
        V2: { zone: "gate5", instruction: "", acknowledged: false, lastUpdated: "" },
        V1: { zone: "standNorth", instruction: "", acknowledged: false, lastUpdated: "" },
        V9: { zone: "standEast", instruction: "", acknowledged: false, lastUpdated: "" }
      },
      emergency: { active: false, type: "", zone: "", timestamp: "" }
    };
    const rootRef = ref(db);
    await update(rootRef, initialData);
  }
};

export { db };
