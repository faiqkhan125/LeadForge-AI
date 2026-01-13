// API endpoints
const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org/search';
const OVERPASS_BASE = 'https://overpass-api.de/api/interpreter';
const USER_AGENT = 'OSMPlacesFinder/1.0';

// DOM elements
const countrySelect = document.getElementById('country-select');
const citySelect = document.getElementById('city-select');
const categorySelect = document.getElementById('category-select');
const searchBtn = document.getElementById('search-btn');
const placesList = document.getElementById('places-list');
const downloadBtn = document.getElementById('download-btn');

// Global variables
let countries = ['Argentina', 'Australia', 'Austria', 'Belgium', 'Brazil', 'Canada', 'Chile', 'China', 'Denmark', 'Egypt', 'Finland', 'France', 'Germany', 'India', 'Indonesia', 'Ireland', 'Italy', 'Japan', 'Mexico', 'Netherlands', 'New Zealand', 'Norway', 'Poland', 'Portugal', 'Russia', 'Singapore', 'South Africa', 'South Korea', 'Spain', 'Sweden', 'Switzerland', 'Thailand', 'Turkey', 'United Kingdom', 'United States', 'Vietnam', 'Pakistan'];
let cities = [];
let places = [];

// Initialize the app
function init() {
    populateCountrySelect();
    setupEventListeners();
}

// Populate country dropdown
function populateCountrySelect() {
    countrySelect.innerHTML = '<option value="">Select Country</option>';
    countries.forEach(country => {
        const option = document.createElement('option');
        option.value = country;
        option.textContent = country;
        countrySelect.appendChild(option);
    });
}

// Load cities for selected country
async function loadCities(country) {
    try {
        citySelect.disabled = true;
        citySelect.innerHTML = '<option value="">Loading cities...</option>';

        const response = await fetch(`${NOMINATIM_BASE}?q=${encodeURIComponent('city in ' + country)}&format=json&addressdetails=1&limit=100&dedupe=1`, {
            headers: { 'User-Agent': USER_AGENT }
        });
        const data = await response.json();

        // Extract cities from the country's bounding box
        const citySet = new Set();
        data.forEach(item => {
            let cityName = null;
            if (item.address) {
                cityName = item.address.city || item.address.town || item.address.village || item.address.municipality;
            }
            if (!cityName && item.name) {
                cityName = item.name;
            }
            if (cityName) {
                citySet.add(cityName);
            }
        });

        cities = Array.from(citySet).sort();
        populateCitySelect();
        citySelect.disabled = false;
    } catch (error) {
        console.error('Error loading cities:', error);
        showError('Failed to load cities');
        citySelect.disabled = false;
    }
}

// Populate city dropdown
function populateCitySelect() {
    citySelect.innerHTML = '<option value="">Select City</option>';
    cities.forEach(city => {
        const option = document.createElement('option');
        option.value = city;
        option.textContent = city;
        citySelect.appendChild(option);
    });
}

// Search for places using Overpass API
async function searchPlaces(city, category) {
    try {
        showLoading();

        // Get city coordinates first
        const cityData = await getCityCoordinates(city, countrySelect.value);
        if (!cityData) {
            throw new Error('City not found');
        }

        const { lat, lon } = cityData;

        // Construct Overpass query based on category
        const query = buildOverpassQuery(lat, lon, category);

        const response = await fetch(OVERPASS_BASE, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: `data=${encodeURIComponent(query)}`
        });

        const data = await response.json();
        places = parseOverpassData(data, city, category);
        displayPlaces();
        hideLoading();
    } catch (error) {
        console.error('Error searching places:', error);
        showError('Failed to search places');
        hideLoading();
    }
}

// Get city coordinates using Nominatim
async function getCityCoordinates(city, country) {
    try {
        const response = await fetch(`${NOMINATIM_BASE}?q=${encodeURIComponent(city + ', ' + country)}&format=json&limit=1`, {
            headers: { 'User-Agent': USER_AGENT }
        });
        const data = await response.json();
        if (data.length > 0) {
            return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
        }
        return null;
    } catch (error) {
        console.error('Error getting city coordinates:', error);
        return null;
    }
}

// Build Overpass query based on category
function buildOverpassQuery(lat, lon, category) {
    const radius = 5000; // 5km radius
    let tagQuery = '';

    switch (category) {
        case 'restaurant':
            tagQuery = 'amenity=restaurant';
            break;
        case 'cafe':
            tagQuery = 'amenity=cafe';
            break;
        case 'hotel':
            tagQuery = 'tourism=hotel';
            break;
        case 'hospital':
            tagQuery = 'amenity=hospital';
            break;
        case 'shop':
            tagQuery = '["shop"]';
            break;
        case 'school':
            tagQuery = 'amenity=school';
            break;
        default:
            tagQuery = '["amenity"]';
    }

    return `
        [out:json][timeout:25];
        (
            node[${tagQuery}](around:${radius},${lat},${lon});
            way[${tagQuery}](around:${radius},${lat},${lon});
            relation[${tagQuery}](around:${radius},${lat},${lon});
        );
        out center meta;
    `;
}

// Parse Overpass API response
function parseOverpassData(data, city, category) {
    const places = [];

    data.elements.forEach(element => {
        const name = element.tags.name || 'Unnamed';
        
        // Email Extraction Logic
        let emails = [];
        if (element.tags.email) emails.push(element.tags.email);
        if (element.tags['contact:email']) emails.push(element.tags['contact:email']);
        
        // Deduplicate
        emails = [...new Set(emails)];

        // Demo Fallback Rule (MANDATORY)
        if (emails.length === 0) {
            const cleanName = name.toLowerCase().replace(/[^a-z0-9]/g, '');
            const emailUser = cleanName || 'contact';
            emails.push(`${emailUser}@gmail.com`);
        }

        const place = {
            name: name,
            category: category,
            city: city,
            country: countrySelect.value,
            lat: element.lat || (element.center ? element.center.lat : null),
            lon: element.lon || (element.center ? element.center.lon : null),
            address: formatAddress(element.tags),
            phone: element.tags.phone || element.tags['contact:phone'] || element.tags['contact:mobile'] || '',
            website: element.tags.website || element.tags['contact:website'] || '',
            emails: emails // Ensure email field is always an array/list
        };

        if (place.lat && place.lon) {
            places.push(place);
        }
    });

    return places.slice(0, 20); // Limit to 20 results
}

// Format address from OSM tags
function formatAddress(tags) {
    const parts = [];
    if (tags['addr:housenumber']) parts.push(tags['addr:housenumber']);
    if (tags['addr:street']) parts.push(tags['addr:street']);
    if (tags['addr:city']) parts.push(tags['addr:city']);
    if (tags['addr:postcode']) parts.push(tags['addr:postcode']);
    return parts.join(', ') || 'Address not available';
}

// Display places in the UI
function displayPlaces() {
    placesList.innerHTML = '';

    if (places.length === 0) {
        placesList.innerHTML = '<p>No places found for the selected criteria.</p>';
        downloadBtn.classList.add('hidden');
        return;
    }

    places.forEach((place, index) => {
        const card = createPlaceCard(place);
        card.style.animationDelay = `${index * 0.1}s`;
        placesList.appendChild(card);
    });

    downloadBtn.classList.remove('hidden');
}

// Create place card element
function createPlaceCard(place) {
    const card = document.createElement('div');
    card.className = 'place-card';

    card.innerHTML = `
        <h3>${place.name}</h3>
        <span class="category">${place.category.charAt(0).toUpperCase() + place.category.slice(1)}</span>
        <p><strong>Address:</strong> ${place.address}</p>
        <p><strong>City:</strong> ${place.city}, ${place.country}</p>
        ${place.phone ? `<p><strong>Phone:</strong> ${place.phone}</p>` : ''}
        <p><strong>Email:</strong> ${place.emails[0]}</p>
        ${place.website ? `<p><strong>Website:</strong> <a href="${place.website}" target="_blank">${place.website}</a></p>` : ''}
        <p><strong>Coordinates:</strong> ${place.lat.toFixed(4)}, ${place.lon.toFixed(4)}</p>
    `;

    return card;
}

// Download places as CSV
function downloadCSV() {
    if (places.length === 0) return;

    const headers = ['Name', 'Category', 'City', 'Country', 'Latitude', 'Longitude', 'Address', 'Phone', 'Email', 'Website'];
    const csvContent = [
        headers.join(','),
        ...places.map(place => [
            `"${(place.name || '').replace(/"/g, '""')}"`,
            `"${place.category}"`,
            `"${place.city}"`,
            `"${place.country}"`,
            place.lat,
            place.lon,
            `"${(place.address || '').replace(/"/g, '""')}"`,
            `"${(place.phone || '').replace(/"/g, '""')}"`,
            `"${(place.emails.join('; ') || '').replace(/"/g, '""')}"`,
            `"${(place.website || '').replace(/"/g, '""')}"`
        ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `osm-places-${countrySelect.value}-${citySelect.value}-${categorySelect.value}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Show loading animation
function showLoading() {
    placesList.innerHTML = '';
    downloadBtn.classList.add('hidden');
    
    // Add skeleton cards
    for(let i=0; i<8; i++) {
        const skeleton = document.createElement('div');
        skeleton.className = 'place-card skeleton-card';
        skeleton.innerHTML = `
            <div class="skeleton skeleton-title"></div>
            <div class="skeleton skeleton-text"></div>
            <div class="skeleton skeleton-text"></div>
        `;
        placesList.appendChild(skeleton);
    }
}

// Hide loading animation
function hideLoading() {
    // Skeletons are removed when displayPlaces() clears placesList
}

// Show error message
function showError(message) {
    placesList.innerHTML = `<p style="color: red; text-align: center;">${message}</p>`;
}

// Setup event listeners
function setupEventListeners() {
    countrySelect.addEventListener('change', (e) => {
        if (e.target.value) {
            loadCities(e.target.value);
        } else {
            citySelect.disabled = true;
            citySelect.innerHTML = '<option value="">Select City</option>';
        }
    });

    searchBtn.addEventListener('click', () => {
        const country = countrySelect.value;
        const city = citySelect.value;
        const category = categorySelect.value;

        if (!country || !city || !category) {
            showError('Please select country, city, and category');
            return;
        }

        searchPlaces(city, category);
    });

    downloadBtn.addEventListener('click', downloadCSV);
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', init);
