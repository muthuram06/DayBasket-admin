import { useEffect } from "react";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export interface TrackingPoint {
  latitude: number;
  longitude: number;
  accuracyMeters?: number | null;
  recordedAt?: string | null;
}

interface DeliveryTrackingMapProps {
  customer?: TrackingPoint | null;
  pickup?: TrackingPoint | null;
  delivery?: TrackingPoint | null;
}

const createMarkerIcon = (color: string) =>
  L.divIcon({
    className: "custom-tracking-marker",
    html: `
      <div style="
        width: 30px;
        height: 30px;
        background: ${color};
        border: 3px solid white;
        border-radius: 50%;
        box-shadow: 0 2px 8px rgba(0,0,0,0.35);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 12px;
        font-weight: bold;
      ">●</div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15],
  });

const customerIcon = createMarkerIcon("#2563eb");
const pickupIcon = createMarkerIcon("#d97706");
const deliveryIcon = createMarkerIcon("#16a34a");

const MapBounds = ({
  points,
}: {
  points: TrackingPoint[];
}) => {
  const map = useMap();

  useEffect(() => {
    if (points.length === 0) return;

    if (points.length === 1) {
      map.setView(
        [points[0].latitude, points[0].longitude],
        15
      );
      return;
    }

    const bounds = L.latLngBounds(
      points.map((point) => [
        point.latitude,
        point.longitude,
      ])
    );

    map.fitBounds(bounds, {
      padding: [40, 40],
      maxZoom: 15,
    });
  }, [map, points]);

  return null;
};

const formatRecordedAt = (value?: string | null) => {
  if (!value) return "Not recorded";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const TrackingPopup = ({
  title,
  point,
}: {
  title: string;
  point: TrackingPoint;
}) => (
  <div className="min-w-40">
    <p className="font-semibold">{title}</p>

    <p className="mt-1 text-xs">
      Latitude: {point.latitude.toFixed(6)}
    </p>

    <p className="text-xs">
      Longitude: {point.longitude.toFixed(6)}
    </p>

    {point.accuracyMeters != null && (
      <p className="mt-1 text-xs">
        Accuracy: ±{point.accuracyMeters} m
      </p>
    )}

    {point.recordedAt && (
      <p className="mt-1 text-xs">
        Recorded: {formatRecordedAt(point.recordedAt)}
      </p>
    )}
  </div>
);

const DeliveryTrackingMap = ({
  customer,
  pickup,
  delivery,
}: DeliveryTrackingMapProps) => {
  const points = [customer, pickup, delivery].filter(
    (point): point is TrackingPoint =>
      point != null &&
      Number.isFinite(point.latitude) &&
      Number.isFinite(point.longitude) &&
      point.latitude >= -90 &&
      point.latitude <= 90 &&
      point.longitude >= -180 &&
      point.longitude <= 180
  );

  if (points.length === 0) {
    return (
      <div className="flex min-h-64 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
        <div>
          <p className="font-semibold text-slate-700">
            No GPS locations available
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Location markers will appear after GPS coordinates are recorded.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-slate-200">
        <MapContainer
          center={[
            points[0].latitude,
            points[0].longitude,
          ]}
          zoom={14}
          scrollWheelZoom
          style={{
            height: "380px",
            width: "100%",
            zIndex: 0,
          }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapBounds points={points} />

          {customer && (
            <Marker
              position={[
                customer.latitude,
                customer.longitude,
              ]}
              icon={customerIcon}
            >
              <Popup>
                <TrackingPopup
                  title="Customer Destination"
                  point={customer}
                />
              </Popup>
            </Marker>
          )}

          {pickup && (
            <Marker
              position={[
                pickup.latitude,
                pickup.longitude,
              ]}
              icon={pickupIcon}
            >
              <Popup>
                <TrackingPopup
                  title="Partner Pickup"
                  point={pickup}
                />
              </Popup>
            </Marker>
          )}

          {delivery && (
            <Marker
              position={[
                delivery.latitude,
                delivery.longitude,
              ]}
              icon={deliveryIcon}
            >
              <Popup>
                <TrackingPopup
                  title="Actual Delivery Location"
                  point={delivery}
                />
              </Popup>
            </Marker>
          )}
        </MapContainer>
      </div>

      <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-600">
        {customer && (
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-blue-600" />
            Customer destination
          </span>
        )}

        {pickup && (
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-amber-600" />
            Partner pickup
          </span>
        )}

        {delivery && (
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-green-600" />
            Actual delivery
          </span>
        )}
      </div>
    </div>
  );
};

export default DeliveryTrackingMap;