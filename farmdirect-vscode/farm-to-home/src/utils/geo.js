/**
 * Geospatial distance and India service-boundary utilities.
 */

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

export const INDIA_POLYGON = [
  [35.5, 74.5],
  [37.1, 74.7],
  [35.5, 77.8],
  [34.5, 79.0],
  [32.5, 78.8],
  [31.2, 79.2],
  [30.2, 81.0],
  [28.7, 80.1],
  [27.5, 83.0],
  [27.1, 88.0],
  [28.1, 88.6],
  [27.0, 88.9],
  [27.9, 91.6],
  [29.3, 96.0],
  [27.8, 97.4],
  [25.7, 95.1],
  [23.8, 94.3],
  [21.9, 93.0],
  [23.0, 91.1],
  [24.2, 91.1],
  [24.5, 92.2],
  [25.1, 92.4],
  [25.2, 89.8],
  [26.6, 88.4],
  [25.8, 87.9],
  [25.15, 89.0],
  [24.8, 88.0],
  [24.2, 88.4],
  [23.3, 88.6],
  [22.8, 89.0],
  [21.6, 88.1],
  [19.75, 85.95],
  [17.7, 83.3],
  [17.0, 82.35],
  [16.45, 82.15],
  [15.8, 80.8],
  [13.1, 80.35],
  [10.3, 79.95],
  [8.0, 77.5],
  [8.5, 76.85],
  [8.85, 76.5],
  [9.5, 76.2],
  [11.9, 75.25],
  [12.4, 74.85],
  [13.0, 74.7],
  [15.4, 73.7],
  [17.0, 73.15],
  [18.6, 72.7],
  [19.0, 72.65],
  [19.8, 72.6],
  [20.8, 72.75],
  [21.6, 72.2],
  [20.6, 71.0],
  [20.85, 70.25],
  [21.6, 69.5],
  [22.4, 68.9],
  [23.8, 68.2],
  [24.7, 71.0],
  [26.9, 69.5],
  [28.0, 70.5],
  [30.0, 73.8],
  [32.4, 74.5],
  [34.0, 73.9]
];

function pointInPolygon(lat, lng, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [yi, xi] = polygon[i];
    const [yj, xj] = polygon[j];
    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Returns true when coordinates fall inside India's service area
 * (mainland + Andaman & Nicobar + Lakshadweep).
 */
export function isInsideIndia(lat, lng) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (pointInPolygon(lat, lng, INDIA_POLYGON)) return true;
  // Andaman & Nicobar Islands
  if (lat >= 6.7 && lat <= 13.7 && lng >= 92.1 && lng <= 94.0) return true;
  // Lakshadweep
  if (lat >= 8.2 && lat <= 12.4 && lng >= 71.6 && lng <= 73.8) return true;
  return false;
}

export const PRESET_LOCATIONS = [
  // South India
  { label: 'Indiranagar, Bengaluru', lat: 12.9784, lng: 77.6408 },
  { label: 'Koramangala, Bengaluru', lat: 12.9352, lng: 77.6245 },
  { label: 'Whitefield, Bengaluru', lat: 12.9698, lng: 77.75 },
  { label: 'Mysuru, Karnataka', lat: 12.2958, lng: 76.6394 },
  { label: 'Hubli, Karnataka', lat: 15.3647, lng: 75.124 },
  { label: 'Anna Nagar, Chennai', lat: 13.085, lng: 80.2101 },
  { label: 'Velachery, Chennai', lat: 12.9815, lng: 80.218 },
  { label: 'Coimbatore, Tamil Nadu', lat: 11.0168, lng: 76.9558 },
  { label: 'Madurai, Tamil Nadu', lat: 9.9252, lng: 78.1198 },
  { label: 'Ernakulam, Kochi', lat: 9.9816, lng: 76.2999 },
  { label: 'Thiruvananthapuram, Kerala', lat: 8.5241, lng: 76.9366 },
  { label: 'Kozhikode, Kerala', lat: 11.2588, lng: 75.7804 },
  { label: 'Banjara Hills, Hyderabad', lat: 17.4126, lng: 78.4482 },
  { label: 'Gachibowli, Hyderabad', lat: 17.4401, lng: 78.3489 },
  { label: 'Visakhapatnam, Andhra Pradesh', lat: 17.6868, lng: 83.2185 },
  // West India
  { label: 'Bandra, Mumbai', lat: 19.0596, lng: 72.8295 },
  { label: 'Andheri, Mumbai', lat: 19.1136, lng: 72.8697 },
  { label: 'Pune, Maharashtra', lat: 18.5204, lng: 73.8567 },
  { label: 'Nashik, Maharashtra', lat: 19.9975, lng: 73.7898 },
  { label: 'Nagpur, Maharashtra', lat: 21.1458, lng: 79.0882 },
  { label: 'Ahmedabad, Gujarat', lat: 23.0225, lng: 72.5714 },
  { label: 'Surat, Gujarat', lat: 21.1702, lng: 72.8311 },
  { label: 'Vadodara, Gujarat', lat: 22.3072, lng: 73.1812 },
  { label: 'Panaji, Goa', lat: 15.4909, lng: 73.8278 },
  // North India
  { label: 'Connaught Place, New Delhi', lat: 28.6315, lng: 77.2167 },
  { label: 'Dwarka, New Delhi', lat: 28.5921, lng: 77.046 },
  { label: 'Noida, Uttar Pradesh', lat: 28.5355, lng: 77.391 },
  { label: 'Gurgaon (Gurugram), Haryana', lat: 28.4595, lng: 77.0266 },
  { label: 'Chandigarh, Punjab', lat: 30.7333, lng: 76.7794 },
  { label: 'Amritsar, Punjab', lat: 31.634, lng: 74.8723 },
  { label: 'Lucknow, Uttar Pradesh', lat: 26.8467, lng: 80.9462 },
  { label: 'Jaipur, Rajasthan', lat: 26.9124, lng: 75.7873 },
  { label: 'Jodhpur, Rajasthan', lat: 26.2389, lng: 73.0243 },
  { label: 'Agra, Uttar Pradesh', lat: 27.1767, lng: 78.0081 },
  { label: 'Dehradun, Uttarakhand', lat: 30.3165, lng: 78.0322 },
  // East India
  { label: 'Salt Lake, Kolkata', lat: 22.5726, lng: 88.3639 },
  { label: 'Howrah, West Bengal', lat: 22.5958, lng: 88.2636 },
  { label: 'Bhubaneswar, Odisha', lat: 20.2961, lng: 85.8245 },
  { label: 'Patna, Bihar', lat: 25.5941, lng: 85.1376 },
  { label: 'Guwahati, Assam', lat: 26.1445, lng: 91.7362 },
  // Central India
  { label: 'Bhopal, Madhya Pradesh', lat: 23.2599, lng: 77.4126 },
  { label: 'Indore, Madhya Pradesh', lat: 22.7196, lng: 75.8577 },
  { label: 'Raipur, Chhattisgarh', lat: 21.2514, lng: 81.6296 }
];
