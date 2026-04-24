"use client";

import { useEffect, useRef, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { GeoPosition, TrailPoint } from "@/hooks/useLocation";

// Fix Leaflet's default icon path issue in Next.js bundling
const shoeIcon = L.divIcon({
  html: `<div style="
    width: 32px; height: 32px; 
    background: #22c55e; 
    border-radius: 50%; 
    border: 3px solid #fff;
    box-shadow: 0 0 12px rgba(34,197,94,0.6), 0 2px 8px rgba(0,0,0,0.3);
    display: flex; align-items: center; justify-content: center;
  ">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>
      <line x1="4" y1="22" x2="4" y2="15"/>
    </svg>
  </div>`,
  className: "",
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16],
});

/**
 * Props for the LocationMap component.
 */
export interface LocationMapProps {
  /** Current GPS position to center on */
  position: GeoPosition | null;
  /** Trail of past positions for the polyline path */
  trail?: TrailPoint[];
  /** Additional CSS classes */
  className?: string;
}

/**
 * Internal component to recenter the map when position changes.
 */
function MapRecenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom(), { animate: true });
  }, [lat, lng, map]);
  return null;
}

/**
 * Interactive map component displaying the shoe's current location.
 *
 * Features:
 * - OpenStreetMap tiles (free, no API key)
 * - Custom green marker for current position
 * - Accuracy circle overlay
 * - Polyline trail showing movement path
 * - Auto-recenters on position updates
 * - GPS accuracy indicator pill (top-right)
 * - Share Location button
 *
 * @param props - LocationMapProps
 * @returns An interactive Leaflet map element
 */
export function LocationMap({
  position,
  trail = [],
  className,
}: LocationMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const [copied, setCopied] = useState(false);

  // Default center (India) if no position yet
  const center: [number, number] = position
    ? [position.lat, position.lng]
    : [20.5937, 78.9629];
  const zoom = position ? 16 : 5;

  // Bounds for India
  const indiaBounds: L.LatLngBoundsExpression = [
    [6.5, 68], // Southwest coordinates
    [35.5, 97], // Northeast coordinates
  ];

  // Accuracy indicator color
  const accuracyColor = (() => {
    if (!position) return "bg-gray-500";
    if (position.accuracy < 15) return "bg-emerald-500";
    if (position.accuracy <= 50) return "bg-amber-500";
    return "bg-red-500";
  })();

  const handleShareLocation = () => {
    if (!position) return;
    const url = `https://maps.google.com/?q=${position.lat},${position.lng}`;
    navigator.clipboard
      .writeText(url)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {
        // Fallback: try to open in new tab
        window.open(url, "_blank");
      });
  };

  return (
    <div className={`relative ${className || ""}`}>
      <MapContainer
        center={center}
        zoom={zoom}
        minZoom={4} // Prevent zooming out to whole world
        maxBounds={indiaBounds} // Restrict panning to India
        maxBoundsViscosity={1.0} // Bounce back rigidly
        ref={mapRef}
        style={{ width: "100%", height: "100%", borderRadius: "1rem" }}
        zoomControl={false}
        attributionControl={false}
      >
        {/* Clean, health-app themed map tiles (Carto Voyager) */}
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />

        {/* Recenter on position change */}
        {position && <MapRecenter lat={position.lat} lng={position.lng} />}

        {/* Current position marker */}
        {position && (
          <>
            <Marker position={[position.lat, position.lng]} icon={shoeIcon}>
              <Popup>
                <div
                  style={{
                    color: "#111",
                    fontFamily: "monospace",
                    fontSize: "12px",
                  }}
                >
                  <strong>📍 Smart Shoe Location</strong>
                  <br />
                  Lat: {position.lat.toFixed(6)}
                  <br />
                  Lng: {position.lng.toFixed(6)}
                  <br />
                  Accuracy: ±{position.accuracy.toFixed(0)}m
                  <br />
                  {position.timestamp.toLocaleTimeString()}
                  {position.address && (
                    <>
                      <br />
                      <span style={{ fontSize: "10px", color: "#666" }}>
                        {position.address}
                      </span>
                    </>
                  )}
                </div>
              </Popup>
            </Marker>

            {/* Accuracy circle */}
            <Circle
              center={[position.lat, position.lng]}
              radius={position.accuracy}
              pathOptions={{
                color: "#22c55e",
                fillColor: "#22c55e",
                fillOpacity: 0.08,
                weight: 1,
                opacity: 0.3,
              }}
            />
          </>
        )}

        {/* Movement trail polyline */}
        {trail.length > 1 && (
          <Polyline
            positions={trail.map((p) => [p.lat, p.lng] as [number, number])}
            pathOptions={{
              color: "#22c55e",
              weight: 3,
              opacity: 0.6,
              dashArray: "8 4",
            }}
          />
        )}
      </MapContainer>

      {/* GPS Accuracy Indicator Pill (top-right) */}
      {position && (
        <div className="absolute top-3 right-3 z-[1000] flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-900/80 backdrop-blur-sm border border-gray-700 shadow-lg">
          <div className={`w-2 h-2 rounded-full ${accuracyColor}`} />
          <span className="text-[11px] font-mono text-gray-200">
            ±{position.accuracy.toFixed(0)}m
          </span>
        </div>
      )}

      {/* Share Location Button (below map) */}
      {position && (
        <button
          onClick={handleShareLocation}
          className="mt-3 flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-900 border border-gray-700 text-gray-200 hover:bg-gray-800 hover:border-teal-500/50 transition-all text-sm shadow-md"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
            <polyline points="16 6 12 2 8 6" />
            <line x1="12" y1="2" x2="12" y2="15" />
          </svg>
          {copied ? (
            <span className="text-emerald-400">Copied!</span>
          ) : (
            "Share Location"
          )}
        </button>
      )}
    </div>
  );
}
