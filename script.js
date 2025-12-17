// API Configuration
const API_KEY = '65c0e3e9007b4a2f96290843251412';
const BASE_URL = 'https://api.weatherapi.com/v1';

// DOM Elements
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const currentLocationBtn = document.getElementById('currentLocationBtn');
const favoritesBtn = document.getElementById('favoritesBtn');
const themeBtn = document.getElementById('themeBtn');
const units = document.querySelectorAll('.unit');
const favoritesModal = document.getElementById('favoritesModal');
const closeModal = document.querySelector('.close-modal');
const favoritesList = document.getElementById('favoritesList');
const noFavoritesMessage = document.getElementById('noFavoritesMessage');
const loadingSpinner = document.getElementById('loadingSpinner');

// Weather display elements
const cityName = document.getElementById('cityName');
const currentDate = document.getElementById('currentDate');
const currentTemp = document.getElementById('currentTemp');
const weatherIcon = document.getElementById('weatherIcon');
const weatherDesc = document.getElementById('weatherDesc');
const windSpeed = document.getElementById('windSpeed');
const humidity = document.getElementById('humidity');
const feelsLike = document.getElementById('feelsLike');
const visibility = document.getElementById('visibility');
const sunrise = document.getElementById('sunrise');
const sunset = document.getElementById('sunset');
const precipitation = document.getElementById('precipitation');
const pressure = document.getElementById('pressure');
const lastUpdated = document.getElementById('lastUpdated');
const hourlyForecast = document.getElementById('hourlyForecast');
const dailyForecast = document.getElementById('dailyForecast');

// State
let currentUnit = 'metric';
let isFahrenheit = false;
let favorites = JSON.parse(localStorage.getItem('weatherFavorites')) || [];
let currentCity = 'London';
let currentWeatherData = null;

// Weather condition icons mapping
const weatherIcons = {
    'Sunny': 'fa-sun',
    'Clear': 'fa-sun',
    'Partly cloudy': 'fa-cloud-sun',
    'Cloudy': 'fa-cloud',
    'Overcast': 'fa-cloud',
    'Mist': 'fa-smog',
    'Fog': 'fa-smog',
    'Patchy rain possible': 'fa-cloud-rain',
    'Light rain': 'fa-cloud-rain',
    'Moderate rain': 'fa-cloud-rain',
    'Heavy rain': 'fa-cloud-showers-heavy',
    'Patchy snow possible': 'fa-snowflake',
    'Light snow': 'fa-snowflake',
    'Moderate snow': 'fa-snowflake',
    'Heavy snow': 'fa-snowflake',
    'Thundery outbreaks possible': 'fa-bolt',
    'Thunderstorm': 'fa-bolt'
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    updateDateTime();
    fetchWeatherData('London'); // Default city
    updateFavoritesList();
    setInterval(updateDateTime, 60000); // Update time every minute
    
    // Check for saved theme preference
    if (localStorage.getItem('darkTheme') === 'true') {
        document.body.classList.add('dark-theme');
        const icon = themeBtn.querySelector('i');
        icon.className = 'fas fa-sun';
        themeBtn.setAttribute('title', 'Switch to light theme');
    }
});

// Theme Toggle
themeBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-theme');
    const icon = themeBtn.querySelector('i');
    
    if (document.body.classList.contains('dark-theme')) {
        icon.className = 'fas fa-sun';
        themeBtn.setAttribute('title', 'Switch to light theme');
        localStorage.setItem('darkTheme', 'true');
    } else {
        icon.className = 'fas fa-moon';
        themeBtn.setAttribute('title', 'Switch to dark theme');
        localStorage.setItem('darkTheme', 'false');
    }
});

// Search Functionality
searchBtn.addEventListener('click', handleSearch);

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        handleSearch();
    }
});

function handleSearch() {
    const city = cityInput.value.trim();
    if (city) {
        fetchWeatherData(city);
    }
}

// Current Location
currentLocationBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
        showLoading();
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    const { latitude, longitude } = position.coords;
                    await fetchWeatherData(`${latitude},${longitude}`);
                } catch (error) {
                    showError("Failed to fetch weather for your location");
                } finally {
                    hideLoading();
                }
            },
            (error) => {
                showError("Unable to retrieve your location. Please enable location services.");
                hideLoading();
            },
            { timeout: 10000 }
        );
    } else {
        showError("Geolocation is not supported by your browser.");
    }
});

// Favorites Modal
favoritesBtn.addEventListener('click', () => {
    favoritesModal.classList.add('active');
});

closeModal.addEventListener('click', () => {
    favoritesModal.classList.remove('active');
});

// Close modal when clicking outside
window.addEventListener('click', (e) => {
    if (e.target === favoritesModal) {
        favoritesModal.classList.remove('active');
    }
});

// Unit Toggle
units.forEach(unit => {
    unit.addEventListener('click', () => {
        if (!unit.classList.contains('active')) {
            units.forEach(u => u.classList.remove('active'));
            unit.classList.add('active');
            currentUnit = unit.dataset.unit;
            isFahrenheit = currentUnit === 'imperial';
            
            if (currentWeatherData) {
                displayWeatherData(currentWeatherData);
            }
        }
    });
});

// API Functions
async function fetchWeatherData(location) {
    showLoading();
    
    try {
        // Fetch current weather and forecast together
        const response = await fetch(
            `${BASE_URL}/forecast.json?key=${API_KEY}&q=${encodeURIComponent(location)}&days=5&aqi=yes&alerts=no`
        );
        
        if (!response.ok) {
            if (response.status === 400) {
                throw new Error('City not found. Please check the city name and try again.');
            } else if (response.status === 403) {
                throw new Error('API key error. Please check your API key.');
            } else {
                throw new Error(`API Error: ${response.status}`);
            }
        }
        
        const data = await response.json();
        
        // Process and store data
        const processedData = processWeatherData(data);
        currentWeatherData = processedData;
        currentCity = data.location.name;
        
        displayWeatherData(processedData);
        updateLastUpdated();
        cityInput.value = '';
        
    } catch (error) {
        console.error('Error fetching weather data:', error);
        showError(error.message || 'Failed to fetch weather data. Please try again.');
    } finally {
        hideLoading();
    }
}

function processWeatherData(data) {
    const current = data.current;
    const location = data.location;
    const forecast = data.forecast;
    
    // Get appropriate icon
    const condition = current.condition.text;
    let iconClass = weatherIcons[condition] || 'fa-cloud';
    
    // Adjust icon based on day/night
    if (current.is_day === 0) { // Night time
        if (iconClass === 'fa-sun') iconClass = 'fa-moon';
        if (iconClass === 'fa-cloud-sun') iconClass = 'fa-cloud-moon';
    }
    
    const processedData = {
        location: {
            name: location.name,
            country: location.country,
            localtime: location.localtime
        },
        current: {
            temp_c: Math.round(current.temp_c),
            temp_f: Math.round(current.temp_f),
            feelslike_c: Math.round(current.feelslike_c),
            feelslike_f: Math.round(current.feelslike_f),
            humidity: current.humidity,
            wind_kph: Math.round(current.wind_kph),
            wind_mph: Math.round(current.wind_mph),
            wind_dir: current.wind_dir,
            pressure_mb: current.pressure_mb,
            precip_mm: current.precip_mm,
            cloud: current.cloud,
            vis_km: Math.round(current.vis_km),
            vis_miles: Math.round(current.vis_miles),
            uv: current.uv,
            condition: condition,
            icon: iconClass,
            is_day: current.is_day
        },
        forecast: forecast ? forecast.forecastday : null
    };
    
    return processedData;
}

function displayWeatherData(data) {
    if (!data) return;
    
    // Update location
    cityName.textContent = `${data.location.name}, ${data.location.country}`;
    
    // Update date and time
    const localTime = new Date(data.location.localtime);
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    currentDate.textContent = localTime.toLocaleDateString('en-US', options);
    
    // Update temperature and other values based on unit
    if (isFahrenheit) {
        currentTemp.textContent = data.current.temp_f;
        feelsLike.textContent = `${data.current.feelslike_f}°F`;
        windSpeed.textContent = `${data.current.wind_mph} mph`;
        visibility.textContent = `${data.current.vis_miles} miles`;
        pressure.textContent = `${Math.round(data.current.pressure_mb * 0.02953)} inHg`;
    } else {
        currentTemp.textContent = data.current.temp_c;
        feelsLike.textContent = `${data.current.feelslike_c}°C`;
        windSpeed.textContent = `${data.current.wind_kph} km/h`;
        visibility.textContent = `${data.current.vis_km} km`;
        pressure.textContent = `${data.current.pressure_mb} hPa`;
    }
    
    // Update weather condition
    weatherIcon.className = `fas ${data.current.icon}`;
    weatherDesc.textContent = data.current.condition;
    
    // UPDATE WEATHER BACKGROUND BASED ON CONDITION
    updateWeatherBackground(data.current.condition, data.current.is_day);
    
    // Update other details
    humidity.textContent = `${data.current.humidity}%`;
    precipitation.textContent = `${isFahrenheit ? data.current.precip_mm * 0.03937 : data.current.precip_mm} ${isFahrenheit ? 'in' : 'mm'}`;
    
    // Update sunrise and sunset if forecast data is available
    if (data.forecast && data.forecast[0] && data.forecast[0].astro) {
        sunrise.textContent = data.forecast[0].astro.sunrise;
        sunset.textContent = data.forecast[0].astro.sunset;
    } else {
        // Fallback to estimated times
        const hour = new Date().getHours();
        if (hour < 6) {
            sunrise.textContent = '06:00 AM';
            sunset.textContent = '08:00 PM';
        } else if (hour < 12) {
            sunrise.textContent = 'Today at 06:30 AM';
            sunset.textContent = '08:30 PM';
        } else {
            sunrise.textContent = 'Tomorrow at 06:15 AM';
            sunset.textContent = 'Today at 08:15 PM';
        }
    }
    
    // Update hourly forecast if available
    updateHourlyForecast(data);
    
    // Update daily forecast if available
    updateDailyForecast(data);
    
    // Add to recent searches
    addToRecentSearches(data.location.name);
}

function updateHourlyForecast(data) {
    hourlyForecast.innerHTML = '';
    
    if (data.forecast && data.forecast[0] && data.forecast[0].hour) {
        const hours = data.forecast[0].hour;
        const currentTime = new Date();
        const currentHour = currentTime.getHours();
        
        // Show next 8 hours starting from current hour
        let displayedHours = 0;
        for (let i = 0; i < hours.length && displayedHours < 8; i++) {
            const hour = hours[i];
            const hourTime = new Date(hour.time);
            
            // Only show future hours and current hour
            if (hourTime.getHours() >= currentHour || displayedHours === 0) {
                const timeString = hourTime.getHours() === currentHour && displayedHours === 0 ? 'Now' : 
                                 `${hourTime.getHours()}:00`;
                
                // Get appropriate icon
                const condition = hour.condition.text;
                let iconClass = weatherIcons[condition] || 'fa-cloud';
                
                // Adjust for night time
                if (hour.is_day === 0) {
                    if (iconClass === 'fa-sun') iconClass = 'fa-moon';
                    if (iconClass === 'fa-cloud-sun') iconClass = 'fa-cloud-moon';
                }
                
                const hourElement = document.createElement('div');
                hourElement.className = 'hourly-item';
                hourElement.innerHTML = `
                    <p class="hour">${timeString}</p>
                    <i class="fas ${iconClass}"></i>
                    <p class="temp">${isFahrenheit ? Math.round(hour.temp_f) : Math.round(hour.temp_c)}°</p>
                `;
                hourlyForecast.appendChild(hourElement);
                displayedHours++;
            }
        }
        
        // If we don't have enough future hours, show some from tomorrow
        if (displayedHours < 8 && data.forecast[1] && data.forecast[1].hour) {
            const tomorrowHours = data.forecast[1].hour;
            for (let i = 0; i < tomorrowHours.length && displayedHours < 8; i++) {
                const hour = tomorrowHours[i];
                const hourTime = new Date(hour.time);
                const timeString = `${hourTime.getHours()}:00`;
                
                // Get appropriate icon
                const condition = hour.condition.text;
                let iconClass = weatherIcons[condition] || 'fa-cloud';
                
                // Adjust for night time
                if (hour.is_day === 0) {
                    if (iconClass === 'fa-sun') iconClass = 'fa-moon';
                    if (iconClass === 'fa-cloud-sun') iconClass = 'fa-cloud-moon';
                }
                
                const hourElement = document.createElement('div');
                hourElement.className = 'hourly-item';
                hourElement.innerHTML = `
                    <p class="hour">${timeString}</p>
                    <i class="fas ${iconClass}"></i>
                    <p class="temp">${isFahrenheit ? Math.round(hour.temp_f) : Math.round(hour.temp_c)}°</p>
                `;
                hourlyForecast.appendChild(hourElement);
                displayedHours++;
            }
        }
    } else {
        // Fallback to mock data if no forecast available
        const mockHours = ['Now', '1 PM', '2 PM', '3 PM', '4 PM', '5 PM', '6 PM', '7 PM'];
        mockHours.forEach((time, index) => {
            const hourElement = document.createElement('div');
            hourElement.className = 'hourly-item';
            const temp = isFahrenheit ? 
                Math.round((data.current.temp_c + index) * 9/5 + 32) : 
                data.current.temp_c + index;
            
            hourElement.innerHTML = `
                <p class="hour">${time}</p>
                <i class="fas fa-cloud-sun"></i>
                <p class="temp">${temp}°</p>
            `;
            hourlyForecast.appendChild(hourElement);
        });
    }
}

function updateDailyForecast(data) {
    dailyForecast.innerHTML = '';
    
    if (data.forecast) {
        const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        
        data.forecast.forEach((dayData, index) => {
            const date = new Date(dayData.date);
            const dayName = index === 0 ? 'Today' : daysOfWeek[date.getDay()];
            
            // Get appropriate icon
            const condition = dayData.day.condition.text;
            const iconClass = weatherIcons[condition] || 'fa-cloud';
            
            const dayElement = document.createElement('div');
            dayElement.className = 'daily-item';
            
            dayElement.innerHTML = `
                <div class="day-info">
                    <i class="fas ${iconClass}"></i>
                    <span>${dayName}</span>
                </div>
                <div class="temp-range">
                    <p class="high-temp">${isFahrenheit ? Math.round(dayData.day.maxtemp_f) : Math.round(dayData.day.maxtemp_c)}°</p>
                    <p class="low-temp">${isFahrenheit ? Math.round(dayData.day.mintemp_f) : Math.round(dayData.day.mintemp_c)}°</p>
                </div>
            `;
            dailyForecast.appendChild(dayElement);
        });
    } else {
        // Fallback to mock data
        const mockDays = [
            { day: 'Today', high: data.current.temp_c + 3, low: data.current.temp_c - 4, icon: data.current.icon },
            { day: 'Tue', high: data.current.temp_c + 2, low: data.current.temp_c - 3, icon: 'fa-cloud-sun' },
            { day: 'Wed', high: data.current.temp_c + 1, low: data.current.temp_c - 2, icon: 'fa-cloud' },
            { day: 'Thu', high: data.current.temp_c - 1, low: data.current.temp_c - 5, icon: 'fa-cloud-rain' },
            { day: 'Fri', high: data.current.temp_c - 2, low: data.current.temp_c - 6, icon: 'fa-cloud' }
        ];
        
        mockDays.forEach(day => {
            const dayElement = document.createElement('div');
            dayElement.className = 'daily-item';
            const highTemp = isFahrenheit ? Math.round((day.high * 9/5) + 32) : day.high;
            const lowTemp = isFahrenheit ? Math.round((day.low * 9/5) + 32) : day.low;
            
            dayElement.innerHTML = `
                <div class="day-info">
                    <i class="fas ${day.icon}"></i>
                    <span>${day.day}</span>
                </div>
                <div class="temp-range">
                    <p class="high-temp">${highTemp}°</p>
                    <p class="low-temp">${lowTemp}°</p>
                </div>
            `;
            dailyForecast.appendChild(dayElement);
        });
    }
}

function updateDateTime() {
    const now = new Date();
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    currentDate.textContent = now.toLocaleDateString('en-US', options);
}

function updateLastUpdated() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        second: '2-digit'
    });
    lastUpdated.textContent = timeString;
}

function updateFavoritesList() {
    favoritesList.innerHTML = '';
    
    if (favorites.length === 0) {
        noFavoritesMessage.style.display = 'block';
        return;
    }
    
    noFavoritesMessage.style.display = 'none';
    favorites.forEach((city, index) => {
        const li = document.createElement('li');
        li.innerHTML = `
            <span>${city}</span>
            <div>
                <button onclick="selectFavorite('${city}')" title="View weather">
                    <i class="fas fa-search"></i>
                </button>
                <button onclick="removeFavorite(${index})" title="Remove from favorites">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        favoritesList.appendChild(li);
    });
}

function selectFavorite(city) {
    fetchWeatherData(city);
    favoritesModal.classList.remove('active');
}

function addFavorite(city) {
    if (!favorites.includes(city)) {
        favorites.push(city);
        localStorage.setItem('weatherFavorites', JSON.stringify(favorites));
        updateFavoritesList();
        
        // Show notification
        showNotification(`${city} added to favorites!`);
    }
}

function removeFavorite(index) {
    const city = favorites[index];
    favorites.splice(index, 1);
    localStorage.setItem('weatherFavorites', JSON.stringify(favorites));
    updateFavoritesList();
    
    // Show notification
    showNotification(`${city} removed from favorites`);
}

function addToRecentSearches(city) {
    let recentSearches = JSON.parse(localStorage.getItem('recentSearches')) || [];
    
    // Remove if already exists
    recentSearches = recentSearches.filter(item => item !== city);
    
    // Add to beginning
    recentSearches.unshift(city);
    
    // Keep only last 5 searches
    recentSearches = recentSearches.slice(0, 5);
    
    localStorage.setItem('recentSearches', JSON.stringify(recentSearches));
}

function showLoading() {
    loadingSpinner.classList.add('active');
}

function hideLoading() {
    loadingSpinner.classList.remove('active');
}

function showError(message) {
    // Remove any existing error notifications first
    const existingErrors = document.querySelectorAll('.error-notification');
    existingErrors.forEach(error => error.remove());
    
    // Create error notification
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-notification';
    errorDiv.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(errorDiv);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        errorDiv.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.remove();
            }
        }, 300);
    }, 5000);
}

function showNotification(message) {
    // Remove any existing notifications first
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(notification => notification.remove());
    
    // Create notification
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notification);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 300);
    }, 3000);
}

// Add event listener for adding current city to favorites
document.querySelector('.weather-header').addEventListener('click', (e) => {
    if (e.target.closest('.fa-star') || e.target.closest('.fa-star-o')) {
        addFavorite(currentCity);
    }
});

// Add star icon to weather header for adding to favorites
const weatherHeader = document.querySelector('.weather-header');
if (!weatherHeader.querySelector('.favorite-star')) {
    const starBtn = document.createElement('button');
    starBtn.className = 'favorite-star';
    starBtn.innerHTML = '<i class="fas fa-star" title="Add to favorites"></i>';
    starBtn.style.cssText = `
        background: none;
        border: none;
        color: gold;
        font-size: 1.2rem;
        cursor: pointer;
        margin-left: 10px;
        transition: transform 0.2s ease;
    `;
    starBtn.onclick = () => addFavorite(currentCity);
    weatherHeader.querySelector('.location-info').appendChild(starBtn);
}

// Initialize with default data if no API response
if (!localStorage.getItem('weatherFavorites')) {
    favorites = ['London', 'New York', 'Tokyo', 'Paris', 'Sydney'];
    localStorage.setItem('weatherFavorites', JSON.stringify(favorites));
    updateFavoritesList();
}

// Test the API key by making a simple request
async function testAPI() {
    try {
        const response = await fetch(`${BASE_URL}/current.json?key=${API_KEY}&q=London`);
        if (!response.ok) {
            console.warn('API key might not be working properly. Status:', response.status);
        }
    } catch (error) {
        console.error('API test failed:', error);
    }
}

// Run API test on load
testAPI();

// =================================================================
// WEATHER BACKGROUND ANIMATION FUNCTIONS
// =================================================================

// Background Animation Functions
function updateWeatherBackground(weatherCondition, isDay = 1) {
    const background = document.getElementById('weatherBackground');
    const skyGradient = document.getElementById('skyGradient');
    
    // Clear existing weather elements
    clearWeatherBackground();
    
    // Set sky gradient based on weather and time
    setSkyGradient(skyGradient, weatherCondition, isDay);
    
    // Add weather-specific animations
    addWeatherAnimations(background, weatherCondition, isDay);
}

function clearWeatherBackground() {
    const background = document.getElementById('weatherBackground');
    const elementsToRemove = [
        '.sun', '.sun-rays', '.cloud', '.rain', '.snow', '.fog', 
        '.thunder', '.stars', '.rain-drop', '.snowflake', '.star'
    ];
    
    elementsToRemove.forEach(selector => {
        background.querySelectorAll(selector).forEach(el => el.remove());
    });
}

function setSkyGradient(skyGradient, weatherCondition, isDay) {
    // Reset all classes
    skyGradient.className = 'sky-gradient';
    
    const condition = weatherCondition.toLowerCase();
    
    // Check if it's night
    if (isDay === 0) {
        skyGradient.classList.add('night-sky');
        createStars();
        return;
    }
    
    // Daytime conditions
    if (condition.includes('sunny') || condition.includes('clear')) {
        skyGradient.classList.add('day-sky');
    } else if (condition.includes('rain') || condition.includes('drizzle')) {
        skyGradient.classList.add('rainy-sky');
    } else if (condition.includes('snow') || condition.includes('sleet') || condition.includes('blizzard')) {
        skyGradient.classList.add('snowy-sky');
    } else if (condition.includes('fog') || condition.includes('mist') || condition.includes('haze')) {
        skyGradient.classList.add('foggy-sky');
    } else if (condition.includes('cloud')) {
        skyGradient.classList.add('day-sky');
    } else if (condition.includes('thunder') || condition.includes('storm')) {
        skyGradient.classList.add('rainy-sky');
    } else {
        skyGradient.classList.add('day-sky');
    }
    
    // Special sunset effect during evening hours
    const hour = new Date().getHours();
    if (hour >= 16 && hour <= 19) {
        skyGradient.classList.add('sunset-sky');
    }
}

function addWeatherAnimations(background, weatherCondition, isDay) {
    const condition = weatherCondition.toLowerCase();
    
    // Always add some clouds for dynamic effect (except in clear night)
    if (!(condition.includes('clear') && isDay === 0)) {
        createClouds();
    }
    
    // Add sun for daytime clear/sunny conditions
    if ((condition.includes('sunny') || condition.includes('clear')) && isDay === 1) {
        createSun();
    }
    
    // Add rain for rainy conditions
    if (condition.includes('rain') || condition.includes('drizzle') || 
        condition.includes('shower')) {
        createRain();
    }
    
    // Add snow for snowy conditions
    if (condition.includes('snow') || condition.includes('sleet') || 
        condition.includes('blizzard') || condition.includes('ice')) {
        createSnow();
    }
    
    // Add fog for foggy conditions
    if (condition.includes('fog') || condition.includes('mist') || 
        condition.includes('haze')) {
        createFog();
    }
    
    // Add thunder for stormy conditions
    if (condition.includes('thunder') || condition.includes('storm')) {
        createThunder();
        createRain(); // Also add rain for thunderstorms
    }
}

function createStars() {
    const background = document.getElementById('weatherBackground');
    const starsContainer = document.createElement('div');
    starsContainer.className = 'stars';
    
    // Create 100 stars
    for (let i = 0; i < 100; i++) {
        const star = document.createElement('div');
        star.className = 'star';
        
        // Random position
        star.style.left = `${Math.random() * 100}%`;
        star.style.top = `${Math.random() * 100}%`;
        
        // Random size
        const size = 1 + Math.random() * 3;
        star.style.width = `${size}px`;
        star.style.height = `${size}px`;
        
        // Random twinkle delay
        star.style.animationDelay = `${Math.random() * 5}s`;
        
        starsContainer.appendChild(star);
    }
    
    background.appendChild(starsContainer);
}

function createSun() {
    const background = document.getElementById('weatherBackground');
    
    // Create sun
    const sun = document.createElement('div');
    sun.className = 'sun';
    background.appendChild(sun);
    
    // Create sun rays
    const sunRays = document.createElement('div');
    sunRays.className = 'sun-rays';
    background.appendChild(sunRays);
}

function createClouds() {
    const background = document.getElementById('weatherBackground');
    
    // Create multiple clouds
    const cloudTypes = ['cloud-1', 'cloud-2', 'cloud-3'];
    
    cloudTypes.forEach((cloudType, index) => {
        const cloud = document.createElement('div');
        cloud.className = `cloud ${cloudType}`;
        
        // Randomize animation delay for natural look
        cloud.style.animationDelay = `${index * 5}s`;
        
        background.appendChild(cloud);
    });
}

function createRain() {
    const background = document.getElementById('weatherBackground');
    const rainContainer = document.createElement('div');
    rainContainer.className = 'rain';
    
    // Create 100 raindrops
    for (let i = 0; i < 100; i++) {
        const drop = document.createElement('div');
        drop.className = 'rain-drop';
        
        // Random position
        drop.style.left = `${Math.random() * 100}%`;
        
        // Random animation duration (1-2 seconds)
        const duration = 1 + Math.random();
        drop.style.animationDuration = `${duration}s`;
        
        // Random animation delay
        drop.style.animationDelay = `${Math.random() * 2}s`;
        
        // Random length
        const length = 10 + Math.random() * 20;
        drop.style.height = `${length}px`;
        
        rainContainer.appendChild(drop);
    }
    
    background.appendChild(rainContainer);
}

function createSnow() {
    const background = document.getElementById('weatherBackground');
    const snowContainer = document.createElement('div');
    snowContainer.className = 'snow';
    
    // Create 150 snowflakes
    for (let i = 0; i < 150; i++) {
        const flake = document.createElement('div');
        flake.className = 'snowflake';
        
        // Random position
        flake.style.left = `${Math.random() * 100}%`;
        
        // Random animation duration (3-10 seconds)
        const duration = 3 + Math.random() * 7;
        flake.style.animationDuration = `${duration}s`;
        
        // Random animation delay
        flake.style.animationDelay = `${Math.random() * 5}s`;
        
        // Random size
        const size = 3 + Math.random() * 5;
        flake.style.width = `${size}px`;
        flake.style.height = `${size}px`;
        
        // Random horizontal movement
        flake.style.transform = `translateX(${Math.random() * 100 - 50}px)`;
        
        snowContainer.appendChild(flake);
    }
    
    background.appendChild(snowContainer);
}

function createFog() {
    const background = document.getElementById('weatherBackground');
    
    const fog = document.createElement('div');
    fog.className = 'fog';
    
    // Multiple fog layers for depth
    for (let i = 0; i < 3; i++) {
        const fogLayer = document.createElement('div');
        fogLayer.className = 'fog';
        fogLayer.style.opacity = 0.1 + (i * 0.1);
        fogLayer.style.animationDuration = `${20 + (i * 10)}s`;
        fogLayer.style.animationDelay = `${i * 5}s`;
        background.appendChild(fogLayer);
    }
}

function createThunder() {
    const background = document.getElementById('weatherBackground');
    
    const thunder = document.createElement('div');
    thunder.className = 'thunder';
    background.appendChild(thunder);
}

// Add CSS for the favorite star button if not already in CSS
if (!document.querySelector('#star-button-styles')) {
    const style = document.createElement('style');
    style.id = 'star-button-styles';
    style.textContent = `
        .favorite-star:hover {
            transform: scale(1.2);
        }
        
        .favorite-star i {
            transition: color 0.2s ease;
        }
        
        .favorite-star:hover i {
            color: #ffd700;
        }
    `;
    document.head.appendChild(style);
}

// Initialize with default background (sunny day)
updateWeatherBackground('Clear', 1);