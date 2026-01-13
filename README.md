# OSM Places Finder

A web application that discovers real places and businesses using OpenStreetMap data via Overpass API and Nominatim.

## Features

- 🌍 Dynamic country and city selection using Nominatim API
- 🏪 Real-time place discovery using Overpass API
- 📱 Responsive design with modern UI
- 🎨 Smooth animations and loading effects
- 📊 CSV export functionality
- 🚫 No API keys required
- 💯 Free and open-source

## Categories Supported

- Restaurants
- Cafes
- Hotels
- Hospitals
- Shops
- Schools

## How to Run

1. Clone or download this repository
2. Open `index.html` in your web browser
3. Start exploring places!

## Technical Details

### APIs Used

- **Nominatim**: For geocoding and reverse geocoding
  - Endpoint: `https://nominatim.openstreetmap.org/`
  - Used for fetching countries and cities

- **Overpass API**: For querying OSM data
  - Endpoint: `https://overpass-api.de/api/interpreter`
  - Used for fetching places based on location and category

### Technologies

- HTML5
- CSS3 (Modern CSS with animations)
- Vanilla JavaScript (ES6+)
- No external dependencies

### Project Structure

```
osm-places-finder/
├── index.html      # Main HTML file
├── styles.css      # CSS styles and animations
├── script.js       # JavaScript logic and API calls
└── README.md       # This file
```

## Usage Guidelines

- Respect API rate limits (Nominatim: 1 request/second, Overpass: reasonable usage)
- Include proper User-Agent headers (automatically handled)
- Data is fetched in real-time from OpenStreetMap
- Results are limited to 20 places per search for performance

## Browser Support

- Chrome 70+
- Firefox 65+
- Safari 12+
- Edge 79+

## Contributing

Feel free to submit issues and enhancement requests!

## License

This project uses OpenStreetMap data, which is available under the Open Database License.
