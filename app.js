
const API_KEY = '4c751bb97c28be6e397f12a7324ed32a';


const searchForm = document.getElementById('searchForm');
const cityInput = document.getElementById('cityInput');
const geoBtn = document.getElementById('geoBtn');
const messageEl = document.getElementById('message');
const card = document.getElementById('card');

const temperatureEl = document.getElementById('temperature');
const descEl = document.getElementById('desc');
const locationEl = document.getElementById('location');
const feelsEl = document.getElementById('feels');
const humidityEl = document.getElementById('humidity');
const windEl = document.getElementById('wind');
const pressureEl = document.getElementById('pressure');
const iconEl = document.getElementById('icon');
const timeEl = document.getElementById('time');

let controller = null; 


function setMessage(text, isError = false) {
  messageEl.textContent = text;
  messageEl.style.color = isError ? '#ffb4b4' : '';
}
function formatTime(ts, tzOffsetSeconds = 0) {
  
  const date = new Date((ts + tzOffsetSeconds) * 1000);
  return date.toLocaleString();
}

function buildUrlByCity(city) {
  const q = encodeURIComponent(city.trim());
  return `https://api.openweathermap.org/data/2.5/weather?q=${q}&units=metric&appid=${API_KEY}`;
}

function buildUrlByCoords(lat, lon) {
  return `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`;
}


function renderWeather(data) {
  const { main, weather, wind, name, sys, dt, timezone, coord } = data;
  const w = weather && weather[0] ? weather[0] : null;
  temperatureEl.textContent = Math.round(main.temp);
  descEl.textContent = w ? w.description : 'Unknown';
  locationEl.textContent = `${name}${sys && sys.country ? ', ' + sys.country : ''}`;
  feelsEl.textContent = Math.round(main.feels_like);
  humidityEl.textContent = main.humidity;
  windEl.textContent = wind.speed;
  pressureEl.textContent = main.pressure;
  timeEl.textContent = `Updated: ${formatTime(dt, timezone)}`;
  
  if (w && w.icon) {
    const iconUrl = `https://openweathermap.org/img/wn/${w.icon}@4x.png`;
    iconEl.style.backgroundImage = `url("${iconUrl}")`;
  } else {
    iconEl.style.backgroundImage = '';
  }
  card.classList.remove('hidden');
}


async function fetchWithAbort(url) {
  if (controller) controller.abort();
  controller = new AbortController();
  const signal = controller.signal;
  const res = await fetch(url, { signal });
  if (!res.ok) {
    // Try to parse error message
    let errText = `${res.status} ${res.statusText}`;
    try {
      const j = await res.json();
      if (j && j.message) errText = j.message;
    } catch (e) { /* ignore */ }
    const err = new Error(errText);
    err.status = res.status;
    throw err;
  }
  return res.json();
}


async function getWeatherByCity(city) {
  if (!city || !city.trim()) {
    setMessage('Please type a city name.', true);
    return;
  }
  setMessage('Loading…');
  card.classList.add('hidden');
  try {
    const url = buildUrlByCity(city);
    const data = await fetchWithAbort(url);
    renderWeather(data);
    setMessage('');
  } catch (err) {
    console.error(err);
    setMessage(`Could not find weather for "${city}". (${err.message})`, true);
  }
}


async function getWeatherByGeolocation() {
  if (!navigator.geolocation) {
    setMessage('Geolocation not supported in this browser.', true);
    return;
  }
  setMessage('Getting your location…');
  card.classList.add('hidden');
  navigator.geolocation.getCurrentPosition(async (pos) => {
    const { latitude, longitude } = pos.coords;
    setMessage('Loading weather for your location…');
    try {
      const data = await fetchWithAbort(buildUrlByCoords(latitude, longitude));
      renderWeather(data);
      setMessage('');
    } catch (err) {
      console.error(err);
      setMessage(`Failed to fetch weather for your location. (${err.message})`, true);
    }
  }, (err) => {
    console.warn(err);
    setMessage('Permission denied or location unavailable.', true);
  }, { timeout: 10000 });
}


function debounce(fn, wait = 300) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}


searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const city = cityInput.value;
  getWeatherByCity(city);
});

geoBtn.addEventListener('click', () => getWeatherByGeolocation());


document.addEventListener('DOMContentLoaded', () => {
 
});
