import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom marker icons (created once, reused)
const deliveryIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-yellow.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});

const userIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});

const pickupIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});

const dropoffIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});

// Default center coordinates
const DEFAULT_CENTER = {
  lat: parseFloat(process.env.REACT_APP_MAP_DEFAULT_LAT) || 28.6139,
  lng: parseFloat(process.env.REACT_APP_MAP_DEFAULT_LNG) || 77.2090,
};

// Pure function — no closure deps, safe outside component
function normalizeDelivery(delivery) {
  if (!delivery) return null;
  if (delivery.sourceLocation?.lat) return delivery;

  const sourceLat = delivery.source_lat ?? delivery.sourceLocation?.lat;
  const sourceLng = delivery.source_lng ?? delivery.sourceLocation?.lng;
  const destLat = delivery.destination_lat ?? delivery.destinationLocation?.lat;
  const destLng = delivery.destination_lng ?? delivery.destinationLocation?.lng;

  if (!sourceLat || !sourceLng) return null;

  return {
    ...delivery,
    sourceLocation: {
      lat: sourceLat, lng: sourceLng,
      address: delivery.source_address || delivery.sourceLocation?.address || '',
    },
    destinationLocation: {
      lat: destLat || sourceLat, lng: destLng || sourceLng,
      address: delivery.destination_address || delivery.destinationLocation?.address || '',
    },
    itemName: delivery.item_name || delivery.itemName || 'Item',
    deliveryAmount: delivery.delivery_amount || delivery.deliveryAmount,
    timeLimit: delivery.time_limit || delivery.timeLimit,
  };
}

// Component that auto-fits bounds to all visible markers
const FitBounds = ({ points }) => {
  const map = useMap();

  useEffect(() => {
    if (!points || points.length === 0) return;

    const validPoints = points.filter(
      (p) => p && typeof p.lat === 'number' && typeof p.lng === 'number'
    );

    if (validPoints.length === 0) return;

    if (validPoints.length === 1) {
      map.setView([validPoints[0].lat, validPoints[0].lng], 14);
    } else {
      const bounds = L.latLngBounds(validPoints.map((p) => [p.lat, p.lng]));
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    }
  }, [points, map]);

  return null;
};

const DeliveryMap = ({
  deliveries = [],
  userLocation,
  onDeliverySelect,
  selectedDelivery,
  partnerLocation,
  height = '500px',
}) => {
  // Memoize normalized deliveries
  const normalizedDeliveries = useMemo(
    () => deliveries.map(normalizeDelivery).filter(Boolean),
    [deliveries]
  );

  const normalizedSelectedDelivery = useMemo(
    () => normalizeDelivery(selectedDelivery),
    [selectedDelivery]
  );

  // Collect all points that should be visible on the map
  const allPoints = useMemo(() => {
    const pts = [];
    if (userLocation?.lat && userLocation?.lng) pts.push(userLocation);
    if (partnerLocation?.lat && partnerLocation?.lng) pts.push(partnerLocation);

    normalizedDeliveries.forEach((d) => {
      if (d.sourceLocation?.lat) pts.push(d.sourceLocation);
    });

    if (normalizedSelectedDelivery?.sourceLocation?.lat)
      pts.push(normalizedSelectedDelivery.sourceLocation);
    if (normalizedSelectedDelivery?.destinationLocation?.lat)
      pts.push(normalizedSelectedDelivery.destinationLocation);

    return pts;
  }, [userLocation, partnerLocation, normalizedDeliveries, normalizedSelectedDelivery]);

  const center = userLocation?.lat ? userLocation : partnerLocation?.lat ? partnerLocation : DEFAULT_CENTER;

  return (
    <div style={{ height, borderRadius: '1rem', overflow: 'hidden', position: 'relative' }}>
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={13}
        style={{ height: '100%', width: '100%' }}
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <FitBounds points={allPoints} />

        {/* User location */}
        {userLocation?.lat && userLocation?.lng && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
            <Popup><p className="font-bold">Your Location</p></Popup>
          </Marker>
        )}

        {/* Partner location */}
        {partnerLocation?.lat && partnerLocation?.lng &&
         (!userLocation || userLocation.lat !== partnerLocation.lat || userLocation.lng !== partnerLocation.lng) && (
          <Marker position={[partnerLocation.lat, partnerLocation.lng]} icon={userIcon}>
            <Popup>
              <p className="font-bold">Delivery Partner</p>
              <p className="text-xs">Current location</p>
            </Popup>
          </Marker>
        )}

        {/* Delivery markers */}
        {normalizedDeliveries.map((normalized) => (
          <Marker
            key={normalized.id}
            position={[normalized.sourceLocation.lat, normalized.sourceLocation.lng]}
            icon={deliveryIcon}
            eventHandlers={{
              click: () => onDeliverySelect && onDeliverySelect(normalized),
            }}
          >
            <Popup>
              <div className="min-w-[200px]">
                <h3 className="font-bold mb-2">{normalized.itemName}</h3>
                <div className="space-y-1 text-sm">
                  {normalized.distance && (
                    <p><span className="font-medium">Distance:</span> {normalized.distance} km</p>
                  )}
                  {normalized.deliveryAmount && (
                    <p><span className="font-medium">Amount:</span> Rs. {normalized.deliveryAmount}</p>
                  )}
                  {normalized.timeLimit && (
                    <p><span className="font-medium">Time:</span> {normalized.timeLimit} min</p>
                  )}
                  {normalized.sourceLocation?.address && (
                    <p className="text-xs text-gray-600 mt-2">From: {normalized.sourceLocation.address}</p>
                  )}
                  {normalized.destinationLocation?.address && (
                    <p className="text-xs text-gray-600">To: {normalized.destinationLocation.address}</p>
                  )}
                </div>
                <button
                  onClick={() => onDeliverySelect && onDeliverySelect(normalized)}
                  className="w-full mt-3 bg-primary-500 text-dark px-4 py-2 rounded-lg font-medium hover:bg-primary-600 transition-colors"
                >
                  View Details
                </button>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Selected delivery route — pickup & destination markers */}
        {normalizedSelectedDelivery?.sourceLocation?.lat && normalizedSelectedDelivery?.destinationLocation?.lat && (
          <>
            <Marker
              position={[normalizedSelectedDelivery.sourceLocation.lat, normalizedSelectedDelivery.sourceLocation.lng]}
              icon={pickupIcon}
            >
              <Popup>
                <p className="font-bold">Pickup Location</p>
                {normalizedSelectedDelivery.sourceLocation.address && (
                  <p className="text-xs">{normalizedSelectedDelivery.sourceLocation.address}</p>
                )}
              </Popup>
            </Marker>
            <Marker
              position={[normalizedSelectedDelivery.destinationLocation.lat, normalizedSelectedDelivery.destinationLocation.lng]}
              icon={dropoffIcon}
            >
              <Popup>
                <p className="font-bold">Delivery Location</p>
                {normalizedSelectedDelivery.destinationLocation.address && (
                  <p className="text-xs">{normalizedSelectedDelivery.destinationLocation.address}</p>
                )}
              </Popup>
            </Marker>
          </>
        )}
      </MapContainer>
    </div>
  );
};

export default DeliveryMap;
