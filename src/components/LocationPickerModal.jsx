import { useState, useEffect, useRef } from 'react';
import {
  MapPin,
  Search,
  LocateFixed,
  X,
  Check,
  Loader2,
  Navigation,
  Sparkles
} from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Custom SVG Pin Icon styled with FoodLoop Emerald Theme
const createPinIcon = () =>
  L.divIcon({
    className: 'custom-foodloop-pin',
    html: `
      <div style="
        position: relative;
        width: 38px;
        height: 38px;
        background: #10b981;
        border: 2.5px solid #ffffff;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        box-shadow: 0 8px 16px -2px rgba(16, 185, 129, 0.45), 0 4px 6px -2px rgba(0, 0, 0, 0.2);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <div style="
          transform: rotate(45deg);
          color: white;
          font-weight: 800;
          font-size: 14px;
        ">📍</div>
      </div>
    `,
    iconSize: [38, 38],
    iconAnchor: [19, 38],
    popupAnchor: [0, -38]
  });

// Quick city presets for instantaneous jump
const POPULAR_PRESETS = [
  { name: 'Indiranagar', lat: 12.9784, lon: 77.6408 },
  { name: 'Koramangala', lat: 12.9352, lon: 77.6245 },
  { name: 'MG Road / Central', lat: 12.9756, lon: 77.6066 },
  { name: 'Whitefield', lat: 12.9698, lon: 77.7500 },
  { name: 'Jayanagar', lat: 12.9308, lon: 77.5838 }
];

function parseCoords(locationString) {
  let initLat = 12.9716;
  let initLon = 77.5946;
  if (locationString) {
    const match = locationString.match(/(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
    if (match) {
      initLat = parseFloat(match[1]);
      initLon = parseFloat(match[2]);
    }
  }
  return { lat: initLat, lon: initLon };
}

export default function LocationPickerModal({
  isOpen,
  onClose,
  onSelectLocation,
  initialLocation = '',
  title = 'Pick Exact Location on Map'
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);

  const [coords, setCoords] = useState(() => parseCoords(initialLocation));
  const [address, setAddress] = useState(() => initialLocation || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [reverseLoading, setReverseLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Reverse geocode lat, lon -> readable address using OpenStreetMap Nominatim
  const fetchAddress = async (lat, lon) => {
    setReverseLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`,
        {
          headers: {
            'Accept-Language': 'en'
          }
        }
      );
      if (!res.ok) throw new Error('Failed to resolve address');
      const data = await res.json();
      if (data && data.display_name) {
        setAddress(data.display_name);
      } else {
        setAddress(`Location (${lat.toFixed(5)}, ${lon.toFixed(5)})`);
      }
    } catch {
      setAddress(`Pin at ${lat.toFixed(5)}, ${lon.toFixed(5)}`);
    } finally {
      setReverseLoading(false);
    }
  };

  // Search location name -> lat, lon
  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearching(true);
    setErrorMsg('');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          searchQuery.trim()
        )}&limit=1`,
        {
          headers: {
            'Accept-Language': 'en'
          }
        }
      );
      const data = await res.json();
      if (data && data.length > 0) {
        const item = data[0];
        const newLat = parseFloat(item.lat);
        const newLon = parseFloat(item.lon);
        updateLocation(newLat, newLon, item.display_name);
      } else {
        setErrorMsg('Location not found. Try searching a nearby landmark or street.');
      }
    } catch {
      setErrorMsg('Search request failed. Please check network connection.');
    } finally {
      setSearching(false);
    }
  };

  // Helper to move pin and center map
  const updateLocation = (lat, lon, overrideAddress = null) => {
    setCoords({ lat, lon });
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([lat, lon], 16, { animate: true });
    }
    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lon]);
    }
    if (overrideAddress) {
      setAddress(overrideAddress);
    } else {
      fetchAddress(lat, lon);
    }
  };

  // Use browser GPS Geolocation
  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Geolocation is not supported by your browser');
      return;
    }
    setGpsLoading(true);
    setErrorMsg('');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        updateLocation(latitude, longitude);
        setGpsLoading(false);
      },
      () => {
        setErrorMsg('Could not access current GPS location. Please allow location access.');
        setGpsLoading(false);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // Initialize Map when modal opens
  useEffect(() => {
    if (!isOpen) return;

    const { lat: initLat, lon: initLon } = parseCoords(initialLocation);

    // Small delay to ensure DOM is ready
    const timer = setTimeout(() => {
      if (!initialLocation) {
        fetchAddress(initLat, initLon);
      }

      if (!mapContainerRef.current) return;

      // Clean up previous instance if any
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
      }

      const map = L.map(mapContainerRef.current, {
        center: [initLat, initLon],
        zoom: 15,
        zoomControl: true
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
      }).addTo(map);

      const pinIcon = createPinIcon();
      const marker = L.marker([initLat, initLon], {
        icon: pinIcon,
        draggable: true
      }).addTo(map);

      // Handle marker drag
      marker.on('dragend', (evt) => {
        const pos = evt.target.getLatLng();
        setCoords({ lat: pos.lat, lon: pos.lng });
        fetchAddress(pos.lat, pos.lng);
      });

      // Handle map click
      map.on('click', (evt) => {
        const { lat, lng } = evt.latlng;
        marker.setLatLng([lat, lng]);
        setCoords({ lat, lon: lng });
        fetchAddress(lat, lng);
      });

      mapInstanceRef.current = map;
      markerRef.current = marker;

      // Invalidate size in case modal animated
      setTimeout(() => {
        map.invalidateSize();
      }, 200);
    }, 100);

    return () => {
      clearTimeout(timer);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [isOpen, initialLocation]);

  const handleConfirm = () => {
    const finalFormatted = address || `${coords.lat.toFixed(5)}, ${coords.lon.toFixed(5)}`;
    onSelectLocation({
      address: finalFormatted,
      lat: coords.lat,
      lon: coords.lon
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="flex w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary-soft text-primary">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-foreground">{title}</h2>
              <p className="text-xs text-muted-foreground">Click map or drag the pin to select exact coordinates</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search & Actions Bar */}
        <div className="border-b bg-muted/30 p-4 space-y-2.5">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search street, restaurant, building or locality..."
                className="flex h-10 w-full rounded-xl border border-input bg-card pl-9 pr-3 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>
            <button
              type="submit"
              disabled={searching || !searchQuery.trim()}
              className="btn-primary h-10 px-4 text-xs font-semibold"
            >
              {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Search'}
            </button>
            <button
              type="button"
              onClick={handleUseGPS}
              disabled={gpsLoading}
              className="btn-secondary h-10 gap-1.5 px-3.5 text-xs font-semibold text-primary"
              title="Locate my GPS position"
            >
              {gpsLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LocateFixed className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">My GPS</span>
            </button>
          </form>

          {/* Quick Area Presets */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Quick Areas:
            </span>
            {POPULAR_PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => updateLocation(p.lat, p.lon)}
                className="rounded-md border border-input bg-card px-2 py-0.5 text-[11px] font-medium text-foreground transition hover:bg-secondary hover:text-primary"
              >
                {p.name}
              </button>
            ))}
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-destructive pt-1">{errorMsg}</p>
          )}
        </div>

        {/* Map Viewport Container */}
        <div className="relative h-80 w-full bg-muted">
          <div ref={mapContainerRef} className="h-full w-full" />

          {/* Floating Crosshair Center Indicator */}
          <div className="pointer-events-none absolute bottom-3 right-3 rounded-lg border border-border/60 bg-card/90 px-2.5 py-1 text-[11px] font-mono text-muted-foreground shadow-sm backdrop-blur-xs">
            {coords.lat.toFixed(5)}, {coords.lon.toFixed(5)}
          </div>
        </div>

        {/* Selected Address Preview Strip */}
        <div className="border-t bg-card p-4">
          <div className="flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary-soft/30 p-3">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <Navigation className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                  Selected Pickup / Hub Address
                </span>
                {reverseLoading && <Loader2 className="h-3 w-3 animate-spin text-primary" />}
              </div>
              <p className="mt-0.5 text-xs font-semibold text-foreground leading-snug break-words">
                {reverseLoading ? 'Resolving street address...' : address || 'No address resolved'}
              </p>
              <p className="mt-0.5 text-[10px] text-muted-foreground font-mono">
                Coordinates: {coords.lat.toFixed(5)} N, {coords.lon.toFixed(5)} E
              </p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t bg-muted/20 px-6 py-4">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>Accurate to exact building & street</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary h-10 px-4 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={reverseLoading}
              className="btn-primary h-10 gap-1.5 px-5 text-xs font-semibold"
            >
              <Check className="h-4 w-4" />
              <span>Confirm & Use This Location</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
