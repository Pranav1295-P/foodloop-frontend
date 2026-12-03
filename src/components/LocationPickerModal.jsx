import { useState, useEffect, useRef } from 'react';
import { Check, Loader2, LocateFixed, MapPin, Navigation, Search } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Modal from './ui/Modal';

const createPinIcon = () =>
  L.divIcon({
    className: 'custom-foodloop-pin',
    html: `<div class="fl-pin"><svg viewBox="0 0 44 54" fill="none">
      <path d="M22 52S4 34.5 4 21a18 18 0 1 1 36 0c0 13.5-18 31-18 31Z" fill="#0b1f18" stroke="#fff" stroke-width="2.5"/>
      <path d="M28.5 15.8A8.5 8.5 0 1 0 30.5 21" stroke="#ffb42e" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M31.5 11.5c.4 3-.8 4.9-3.8 5.4-.4-2.9.9-4.9 3.8-5.4Z" fill="#c9e56a"/>
    </svg></div>`,
    iconSize: [44, 54],
    iconAnchor: [22, 52],
    popupAnchor: [0, -52]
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
        if (mapInstanceRef.current === map) map.invalidateSize();
      }, 200);
    }, 100);

    return () => {
      clearTimeout(timer);
      if (mapInstanceRef.current) {
        // Leaflet finishes a zoom on a timer that remove() does not cancel.
        mapInstanceRef.current._animatingZoom = false;
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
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

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="sm:max-w-3xl"
      icon={MapPin}
      title={title}
      subtitle="Click map or drag the pin to select exact coordinates"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button type="button" onClick={handleConfirm} disabled={reverseLoading} className="btn btn-primary">
            <Check /><span>Confirm & Use This Location</span>
          </button>
        </>
      }
    >
      <div className="space-y-3 p-5 sm:px-7">
        <form onSubmit={handleSearch} className="flex flex-wrap gap-2.5">
          <div className="group relative min-w-0 flex-1 basis-60">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-[1.1rem] -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} aria-label="Search for a place" placeholder="Search street, restaurant, building or locality..." className="control !pl-11" />
          </div>
          <button type="submit" disabled={searching || !searchQuery.trim()} className="btn btn-primary">{searching ? <Loader2 className="animate-spin" /> : 'Search'}</button>
          <button type="button" onClick={handleUseGPS} disabled={gpsLoading} title="Locate my GPS position" className="btn btn-secondary">
            {gpsLoading ? <Loader2 className="animate-spin" /> : <LocateFixed />}<span>My GPS</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-muted-foreground">Quick areas</span>
          {POPULAR_PRESETS.map((p) => (
            <button key={p.name} type="button" onClick={() => updateLocation(p.lat, p.lon)} className="chip">{p.name}</button>
          ))}
        </div>
        {errorMsg && <p role="alert" className="shake text-sm font-medium text-destructive">{errorMsg}</p>}
      </div>

      <div className="fl-map relative isolate h-64 w-full bg-muted sm:h-80" data-lenis-prevent>
        <div ref={mapContainerRef} className="h-full w-full" />
        <div className="tnum pointer-events-none absolute right-3 top-3 z-[500] rounded-full bg-ink/85 px-3 py-1.5 text-sm font-semibold text-on-ink backdrop-blur">
          {coords.lat.toFixed(5)}, {coords.lon.toFixed(5)}
        </div>
      </div>

      <div className="flex items-start gap-3.5 p-5 sm:px-7">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">{reverseLoading ? <Loader2 className="size-5 animate-spin" /> : <Navigation className="size-5" />}</span>
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="label text-primary">Selected Pickup / Hub Address</p>
          <p className="font-semibold leading-snug text-foreground break-words">{reverseLoading ? 'Resolving street address...' : address || 'No address resolved'}</p>
          <p className="hint tnum mt-0.5">Coordinates: {coords.lat.toFixed(5)} N, {coords.lon.toFixed(5)} E</p>
        </div>
      </div>
    </Modal>
  );
}
