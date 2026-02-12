const HEUBACH_COORDS = [48.7905, 9.9417];
const TUEBINGEN_COORDS = [48.5141, 9.0665];

// Initialize Map
const map = L.map('map').setView([48.65, 9.5], 9);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap'
}).addTo(map);

// Add markers
L.marker(HEUBACH_COORDS).addTo(map).bindPopup('Start: Heubach').openPopup();
L.marker(TUEBINGEN_COORDS).addTo(map).bindPopup('Ziel: Tübingen');

// Fetch Route from OSRM
async function getRoute() {
    const start = HEUBACH_COORDS.slice().reverse().join(','); // OSRM uses lon,lat
    const end = TUEBINGEN_COORDS.slice().reverse().join(',');
    const url = `https://router.project-osrm.org/route/v1/driving/${start};${end}?overview=full&geometries=geojson`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.routes && data.routes.length > 0) {
            const route = data.routes[0];
            const geometry = route.geometry;
            const durationSeconds = route.duration;
            const distanceMeters = route.distance;

            // Draw route
            L.geoJSON(geometry, {
                style: { color: 'blue', weight: 5, opacity: 0.7 }
            }).addTo(map);

            // Display Info
            const durationMinutes = Math.round(durationSeconds / 60);
            const hours = Math.floor(durationMinutes / 60);
            const minutes = durationMinutes % 60;

            document.getElementById('travel-time').textContent = `${hours} Std ${minutes} Min`;
            document.getElementById('travel-distance').textContent = `${(distanceMeters / 1000).toFixed(1)} km`;
        }
    } catch (error) {
        console.error('Error fetching route:', error);
        document.getElementById('travel-time').textContent = 'Route konnte nicht geladen werden';
    }
}

// Open-Meteo API
async function getWeather(lat, lon, elementId, cityName) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;

    try {
        const response = await fetch(url);
        const data = await response.json();
        const weather = data.current_weather;

        const temp = weather.temperature;
        const code = weather.weathercode; // interpret wmo code later if needed

        // Simple icon mapping (partial)
        let icon = '☀️';
        if (code > 3) icon = '⛅';
        if (code > 40) icon = '🌧️';
        if (code > 70) icon = '❄️';

        document.getElementById(elementId).innerHTML = `
            <h3>${cityName}</h3>
            <div class="weather-icon">${icon}</div>
            <div class="temp">${temp}°C</div>
            <div>Wind: ${weather.windspeed} km/h</div>
        `;
    } catch (error) {
        console.error('Error fetching weather:', error);
    }
}

// Init
getRoute();
getWeather(HEUBACH_COORDS[0], HEUBACH_COORDS[1], 'weather-heubach', 'Heubach');
getWeather(TUEBINGEN_COORDS[0], TUEBINGEN_COORDS[1], 'weather-tuebingen', 'Tübingen');

// Service Worker Registration
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('SW registered'))
            .catch(err => console.log('SW registration failed', err));
    });
}
