/**
 * Coordinates, zoom levels, fallback cities, and primary fertile agricultural belt polygons
 * for Indian States and Union Territories.
 */

function createBeltPolygon(lat, lng, dLat = 0.55, dLng = 0.75) {
  return [
    [lat + dLat * 0.7, lng - dLng * 0.5],
    [lat + dLat, lng + dLng * 0.3],
    [lat + dLat * 0.2, lng + dLng],
    [lat - dLat * 0.7, lng + dLng * 0.6],
    [lat - dLat * 0.8, lng - dLng * 0.4],
    [lat - dLat * 0.1, lng - dLng * 0.9],
  ];
}

export const INDIA_STATES_GEO = {
  'Andhra Pradesh': {
    center: [15.9129, 79.74],
    zoom: 7,
    fallbackCity: 'Vijayawada',
    belts: [
      { name: 'Krishna-Godavari Delta Belt', polygon: createBeltPolygon(16.5, 80.8, 0.6, 0.75) },
      { name: 'Rayalaseema Groundnut Belt', polygon: createBeltPolygon(14.6, 78.2, 0.55, 0.7) },
    ],
  },
  'Arunachal Pradesh': {
    center: [28.218, 94.7278],
    zoom: 7,
    fallbackCity: 'Itanagar',
    belts: [
      { name: 'Siang & Lohit Foothill Valleys', polygon: createBeltPolygon(27.9, 95.3, 0.45, 0.65) },
    ],
  },
  Assam: {
    center: [26.2006, 92.9376],
    zoom: 7,
    fallbackCity: 'Guwahati',
    belts: [
      { name: 'Upper Brahmaputra Tea & Rice Belt', polygon: createBeltPolygon(26.9, 94.3, 0.45, 0.8) },
      { name: 'Lower Brahmaputra Alluvial Plain', polygon: createBeltPolygon(26.3, 91.2, 0.4, 0.85) },
    ],
  },
  Bihar: {
    center: [25.0961, 85.3131],
    zoom: 7,
    fallbackCity: 'Patna',
    belts: [
      { name: 'North Bihar Gandak-Kosi Plain', polygon: createBeltPolygon(26.1, 85.6, 0.45, 1.1) },
      { name: 'South Bihar Magadh Rice-Wheat Belt', polygon: createBeltPolygon(25.1, 84.8, 0.4, 0.95) },
    ],
  },
  Chhattisgarh: {
    center: [21.2787, 81.8661],
    zoom: 7,
    fallbackCity: 'Raipur',
    belts: [
      { name: 'Mahanadi Basin (Rice Bowl)', polygon: createBeltPolygon(21.2, 81.9, 0.7, 0.9) },
    ],
  },
  Goa: {
    center: [15.2993, 74.124],
    zoom: 9,
    fallbackCity: 'Panaji',
    belts: [
      { name: 'Coastal Konkan Paddy & Cashew Belt', polygon: createBeltPolygon(15.35, 74.02, 0.22, 0.16) },
    ],
  },
  Gujarat: {
    center: [22.2587, 71.1924],
    zoom: 7,
    fallbackCity: 'Ahmedabad',
    belts: [
      { name: 'Saurashtra Groundnut & Cotton Belt', polygon: createBeltPolygon(21.9, 70.6, 0.7, 0.9) },
      { name: 'Central Gujarat Charotar Tobacco-Dairy Belt', polygon: createBeltPolygon(22.6, 72.9, 0.55, 0.65) },
    ],
  },
  Haryana: {
    center: [29.0588, 76.0856],
    zoom: 7,
    fallbackCity: 'Karnal',
    belts: [
      { name: 'Karnal-Kurukshetra Basmati & Wheat Belt', polygon: createBeltPolygon(29.7, 76.9, 0.45, 0.5) },
      { name: 'Hisar-Sirsa Cotton & Mustard Belt', polygon: createBeltPolygon(29.3, 75.4, 0.45, 0.55) },
    ],
  },
  'Himachal Pradesh': {
    center: [31.1048, 77.1734],
    zoom: 7,
    fallbackCity: 'Shimla',
    belts: [
      { name: 'Kangra-Una Shivalik Valley', polygon: createBeltPolygon(31.9, 76.3, 0.35, 0.45) },
      { name: 'Shimla-Kullu Temperate Horticulture Belt', polygon: createBeltPolygon(31.4, 77.4, 0.35, 0.45) },
    ],
  },
  Jharkhand: {
    center: [23.6102, 85.2799],
    zoom: 7,
    fallbackCity: 'Ranchi',
    belts: [
      { name: 'Chotanagpur Plateau Paddy & Pulses Belt', polygon: createBeltPolygon(23.5, 85.3, 0.55, 0.85) },
    ],
  },
  Karnataka: {
    center: [15.3173, 75.7139],
    zoom: 7,
    fallbackCity: 'Bengaluru',
    belts: [
      { name: 'Tungabhadra-Krishna Black Soil Belt', polygon: createBeltPolygon(15.8, 75.9, 0.65, 0.85) },
      { name: 'Cauvery Basin Ragi & Sugarcane Belt', polygon: createBeltPolygon(12.6, 76.8, 0.55, 0.7) },
    ],
  },
  Kerala: {
    center: [10.8505, 76.2711],
    zoom: 7,
    fallbackCity: 'Kochi',
    belts: [
      { name: 'Palakkad-Kuttanad Rice & Coconut Belt', polygon: createBeltPolygon(10.5, 76.4, 0.5, 0.4) },
      { name: 'Idukki-Wayanad Spice & Plantation Belt', polygon: createBeltPolygon(10.1, 77.0, 0.45, 0.3) },
    ],
  },
  'Madhya Pradesh': {
    center: [23.4733, 77.9479],
    zoom: 6,
    fallbackCity: 'Bhopal',
    belts: [
      { name: 'Malwa Plateau Soybean & Wheat Belt', polygon: createBeltPolygon(23.2, 76.1, 0.85, 1.1) },
      { name: 'Narmada Valley Wheat & Pulses Belt', polygon: createBeltPolygon(22.9, 78.6, 0.65, 1.1) },
    ],
  },
  Maharashtra: {
    center: [19.7515, 75.7139],
    zoom: 6,
    fallbackCity: 'Pune',
    belts: [
      { name: 'Western Maharashtra Sugarcane & Onion Belt', polygon: createBeltPolygon(18.6, 74.4, 0.75, 0.75) },
      { name: 'Vidarbha Cotton & Orange Belt', polygon: createBeltPolygon(20.9, 78.4, 0.7, 1.0) },
      { name: 'Marathwada Soybean & Tur Belt', polygon: createBeltPolygon(19.2, 76.4, 0.65, 0.85) },
    ],
  },
  Manipur: {
    center: [24.6637, 93.9063],
    zoom: 8,
    fallbackCity: 'Imphal',
    belts: [
      { name: 'Imphal Valley Paddy Bowl', polygon: createBeltPolygon(24.75, 93.92, 0.28, 0.25) },
    ],
  },
  Meghalaya: {
    center: [25.467, 91.3662],
    zoom: 8,
    fallbackCity: 'Shillong',
    belts: [
      { name: 'Khasi-Garo Hills Spice & Rice Belt', polygon: createBeltPolygon(25.5, 91.3, 0.3, 0.65) },
    ],
  },
  Mizoram: {
    center: [23.1645, 92.9376],
    zoom: 8,
    fallbackCity: 'Aizawl',
    belts: [
      { name: 'Champhai-Aizawl Valley Horticulture Belt', polygon: createBeltPolygon(23.3, 92.9, 0.35, 0.3) },
    ],
  },
  Nagaland: {
    center: [26.1584, 94.5624],
    zoom: 8,
    fallbackCity: 'Kohima',
    belts: [
      { name: 'Dimapur-Kohima Terrace Rice Belt', polygon: createBeltPolygon(25.9, 94.1, 0.35, 0.35) },
    ],
  },
  Odisha: {
    center: [20.9517, 85.0985],
    zoom: 7,
    fallbackCity: 'Bhubaneswar',
    belts: [
      { name: 'Coastal Mahanadi Delta Rice Belt', polygon: createBeltPolygon(20.4, 86.1, 0.55, 0.65) },
      { name: 'Hirakud Irrigated Paddy Belt', polygon: createBeltPolygon(21.3, 83.8, 0.5, 0.6) },
    ],
  },
  Punjab: {
    center: [31.1471, 75.3412],
    zoom: 7,
    fallbackCity: 'Ludhiana',
    belts: [
      { name: 'Doaba-Majha Wheat & Paddy Heartland', polygon: createBeltPolygon(31.4, 75.4, 0.45, 0.75) },
      { name: 'Malwa Cotton & Wheat Belt', polygon: createBeltPolygon(30.3, 75.2, 0.45, 0.95) },
    ],
  },
  Rajasthan: {
    center: [27.0238, 74.2179],
    zoom: 6,
    fallbackCity: 'Jaipur',
    belts: [
      { name: 'Sri Ganganagar-Hanumangarh Canal Belt', polygon: createBeltPolygon(29.5, 74.1, 0.55, 0.85) },
      { name: 'Eastern Plains Mustard & Bajra Belt', polygon: createBeltPolygon(27.0, 76.2, 0.75, 0.95) },
    ],
  },
  Sikkim: {
    center: [27.533, 88.5122],
    zoom: 9,
    fallbackCity: 'Gangtok',
    belts: [
      { name: 'Organic Cardamom & Ginger Terraces', polygon: createBeltPolygon(27.35, 88.5, 0.22, 0.22) },
    ],
  },
  'Tamil Nadu': {
    center: [11.1271, 78.6569],
    zoom: 7,
    fallbackCity: 'Thanjavur',
    belts: [
      { name: 'Cauvery Delta Rice Granary', polygon: createBeltPolygon(10.8, 79.2, 0.45, 0.55) },
      { name: 'Kongu Upland Coconut & Cotton Belt', polygon: createBeltPolygon(11.1, 77.3, 0.5, 0.55) },
    ],
  },
  Telangana: {
    center: [18.1124, 79.0193],
    zoom: 7,
    fallbackCity: 'Hyderabad',
    belts: [
      { name: 'Godavari-Karimnagar Paddy & Cotton Belt', polygon: createBeltPolygon(18.6, 79.2, 0.6, 0.85) },
      { name: 'Nalgonda-Krishna Canal Belt', polygon: createBeltPolygon(17.1, 79.3, 0.5, 0.75) },
    ],
  },
  Tripura: {
    center: [23.9408, 91.9882],
    zoom: 8,
    fallbackCity: 'Agartala',
    belts: [
      { name: 'Gomati-Agartala Rice & Rubber Belt', polygon: createBeltPolygon(23.75, 91.55, 0.32, 0.32) },
    ],
  },
  'Uttar Pradesh': {
    center: [26.8467, 80.9462],
    zoom: 6,
    fallbackCity: 'Lucknow',
    belts: [
      { name: 'Western UP Sugarcane & Wheat Doab', polygon: createBeltPolygon(28.9, 77.9, 0.7, 0.9) },
      { name: 'Central Awadh Wheat-Paddy Plain', polygon: createBeltPolygon(26.9, 81.1, 0.65, 1.1) },
      { name: 'Purvanchal Rice & Pulses Belt', polygon: createBeltPolygon(25.8, 83.2, 0.6, 0.95) },
    ],
  },
  Uttarakhand: {
    center: [30.0668, 79.0193],
    zoom: 7,
    fallbackCity: 'Dehradun',
    belts: [
      { name: 'Udham Singh Nagar-Haridwar Terai Plain', polygon: createBeltPolygon(29.3, 79.1, 0.35, 0.85) },
    ],
  },
  'West Bengal': {
    center: [22.9868, 87.855],
    zoom: 7,
    fallbackCity: 'Kolkata',
    belts: [
      { name: 'Bardhaman-Hooghly Rice & Potato Bowl', polygon: createBeltPolygon(23.2, 87.9, 0.55, 0.7) },
      { name: 'North Bengal Terai Tea & Jute Belt', polygon: createBeltPolygon(26.5, 88.7, 0.4, 0.65) },
    ],
  },
  Delhi: {
    center: [28.7041, 77.1025],
    zoom: 10,
    fallbackCity: 'New Delhi',
    belts: [
      { name: 'Yamuna Floodplain & Najafgarh Peri-Urban Belt', polygon: createBeltPolygon(28.72, 77.05, 0.12, 0.15) },
    ],
  },
  'Jammu and Kashmir': {
    center: [33.7782, 76.5762],
    zoom: 7,
    fallbackCity: 'Srinagar',
    belts: [
      { name: 'Kashmir Valley Apple & Saffron Belt', polygon: createBeltPolygon(34.0, 74.8, 0.35, 0.45) },
      { name: 'Jammu Plains Basmati Belt', polygon: createBeltPolygon(32.65, 74.85, 0.25, 0.4) },
    ],
  },
  Ladakh: {
    center: [34.1526, 77.577],
    zoom: 7,
    fallbackCity: 'Leh',
    belts: [
      { name: 'Indus Valley High-Altitude Barley & Apricot Belt', polygon: createBeltPolygon(34.15, 77.55, 0.25, 0.45) },
    ],
  },
  Chandigarh: {
    center: [30.7333, 76.7794],
    zoom: 11,
    fallbackCity: 'Chandigarh',
    belts: [
      { name: 'Peri-Urban Green & Fodder Belt', polygon: createBeltPolygon(30.73, 76.78, 0.05, 0.06) },
    ],
  },
  Puducherry: {
    center: [11.9416, 79.8083],
    zoom: 10,
    fallbackCity: 'Puducherry',
    belts: [
      { name: 'Coastal Alluvial Paddy & Sugarcane Zone', polygon: createBeltPolygon(11.94, 79.78, 0.08, 0.08) },
    ],
  },
  'Andaman and Nicobar Islands': {
    center: [11.7401, 92.6586],
    zoom: 7,
    fallbackCity: 'Port Blair',
    belts: [
      { name: 'Coconut, Areca Nut & Spice Islands Belt', polygon: createBeltPolygon(11.7, 92.7, 0.4, 0.25) },
    ],
  },
  'Dadra and Nagar Haveli and Daman and Diu': {
    center: [20.1809, 73.0169],
    zoom: 10,
    fallbackCity: 'Silvassa',
    belts: [
      { name: 'Daman Ganga Paddy & Mango Belt', polygon: createBeltPolygon(20.22, 73.05, 0.1, 0.12) },
    ],
  },
  Lakshadweep: {
    center: [10.5667, 72.6417],
    zoom: 9,
    fallbackCity: 'Kavaratti',
    belts: [
      { name: 'Atoll Coconut & Tropical Garden Belt', polygon: createBeltPolygon(10.57, 72.64, 0.12, 0.12) },
    ],
  },
};

const STATE_ALIASES = {
  'nct of delhi': 'Delhi',
  'new delhi': 'Delhi',
  orissa: 'Odisha',
  pondicherry: 'Puducherry',
  uttaranchal: 'Uttarakhand',
  'jammu & kashmir': 'Jammu and Kashmir',
  'andaman & nicobar islands': 'Andaman and Nicobar Islands',
  'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu',
  'daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
};

/**
 * Resolves a Nominatim or user-supplied state name to a canonical entry in INDIA_STATES_GEO.
 *
 * @param {string} stateName
 * @returns {{ name: string, center: number[], zoom: number, fallbackCity: string, belts: Array } | null}
 */
export function getStateGeo(stateName) {
  if (!stateName || typeof stateName !== 'string') return null;
  const trimmed = stateName.trim();
  const lower = trimmed.toLowerCase();

  const aliasMatch = STATE_ALIASES[lower];
  const lookupKey = aliasMatch || trimmed;

  const exactKey = Object.keys(INDIA_STATES_GEO).find(
    (k) => k.toLowerCase() === lookupKey.toLowerCase()
  );

  if (!exactKey) return null;
  return {
    name: exactKey,
    ...INDIA_STATES_GEO[exactKey],
  };
}

export const INDIA_STATE_OPTIONS = Object.keys(INDIA_STATES_GEO).sort((a, b) =>
  a.localeCompare(b)
);
