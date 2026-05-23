import { db } from './firebase.js';
import { ref, update, onValue } from 'firebase/database';

const API_KEY = import.meta.env.VITE_WEATHER_KEY;
// Mumbai Coordinates
const LAT = 18.9220; // Wankhede Stadium approximation
const LON = 72.8277;

export const fetchWeather = async () => {
  try {
    const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${LAT}&lon=${LON}&appid=${API_KEY}&units=metric`);
    const data = await res.json();
    
    if (!data.weather || data.weather.length === 0) return null;

    const condition = data.weather[0].main;
    const weatherData = {
      temp: data.main.temp,
      condition: condition,
      description: data.weather[0].description,
      isRaining: condition.toLowerCase() === 'rain' || condition.toLowerCase() === 'drizzle',
      icon: data.weather[0].icon
    };

    const weatherRef = ref(db, 'weather');
    await update(weatherRef, weatherData);
    
    return weatherData;
  } catch (error) {
    console.error("Error fetching weather:", error);
    return null;
  }
};

export const getWeatherFromDB = (callback) => {
  const weatherRef = ref(db, 'weather');
  onValue(weatherRef, (snapshot) => {
    if (snapshot.exists()) {
      callback(snapshot.val());
    }
  });
};

export const startWeatherPolling = () => {
  fetchWeather();
  return setInterval(fetchWeather, 600000);
};
