import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';

// Fix for default marker icons in Leaflet with webpack/Next.js
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

interface CheckInLocation {
  employeeId: string;
  name: string;
  latitude: string;
  longitude: string;
  checkInTime: string;
}

interface MapComponentProps {
  locations: CheckInLocation[];
}

export default function MapComponent({ locations }: MapComponentProps) {
  // Filter out invalid coordinates
  const validLocations = locations.filter(loc => {
    const lat = parseFloat(loc.latitude);
    const lng = parseFloat(loc.longitude);
    return !isNaN(lat) && !isNaN(lng);
  });

  // Auto-fit bounds component
  function FitBounds({ validLocs }: { validLocs: CheckInLocation[] }) {
    const map = useMap();
    useEffect(() => {
      if (validLocs.length > 0) {
        const bounds = L.latLngBounds(validLocs.map(loc => [parseFloat(loc.latitude), parseFloat(loc.longitude)]));
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
      }
    }, [map, validLocs]);
    return null;
  }

  // Calculate initial center based on locations, or use a default
  let center: [number, number] = [37.7749, -122.4194]; // Default (San Francisco)
  if (validLocations.length > 0) {
    const firstLat = parseFloat(validLocations[0].latitude);
    const firstLng = parseFloat(validLocations[0].longitude);
    center = [firstLat, firstLng];
  }

  // Group locations by exact coordinate key (rounded to 5 decimal places)
  const groupedLocations: { [key: string]: CheckInLocation[] } = {};
  validLocations.forEach(loc => {
    const lat = parseFloat(loc.latitude).toFixed(5);
    const lng = parseFloat(loc.longitude).toFixed(5);
    const key = `${lat},${lng}`;
    if (!groupedLocations[key]) {
      groupedLocations[key] = [];
    }
    groupedLocations[key].push(loc);
  });

  return (
    <div className="w-full h-full min-h-[400px] rounded-lg overflow-hidden border border-border/50 relative z-0">
      <MapContainer center={center} zoom={13} style={{ height: '400px', width: '100%' }}>
        <FitBounds validLocs={validLocations} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {Object.entries(groupedLocations).map(([key, locs]) => {
          const [latStr, lngStr] = key.split(',');
          const lat = parseFloat(latStr);
          const lng = parseFloat(lngStr);

          if (locs.length === 1) {
            const loc = locs[0];
            const time = new Date(loc.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            return (
              <Marker key={loc.employeeId} position={[lat, lng]}>
                <Tooltip 
                  permanent 
                  direction="top" 
                  offset={[0, -40]} 
                  className="!bg-background !border-border/40 !shadow-xl !rounded-xl !p-3 !text-sm !whitespace-normal !text-foreground min-w-[150px]"
                >
                  <div className="font-bold text-foreground tracking-tight">{loc.name}</div>
                  <div className="text-muted-foreground mt-1 text-xs flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    Checked in: {time}
                  </div>
                </Tooltip>
              </Marker>
            );
          } else {
            // Multiple employees at the same coordinates
            return (
              <Marker key={key} position={[lat, lng]}>
                <Tooltip 
                  permanent 
                  direction="top" 
                  offset={[0, -40]} 
                  className="!bg-background !border-border/40 !shadow-xl !rounded-xl !p-3.5 !text-sm !whitespace-normal !text-foreground min-w-[220px]"
                >
                  <div className="font-bold text-foreground border-b border-border/30 pb-2 mb-2 flex items-center justify-between text-xs tracking-wider uppercase text-muted-foreground">
                    <span>Location Activity</span>
                    <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-full text-xxs font-bold lowercase tracking-normal">
                      {locs.length} active
                    </span>
                  </div>
                  <div className="max-h-[160px] overflow-y-auto space-y-2 pr-1 scrollbar-thin">
                    {locs.map(loc => {
                      const time = new Date(loc.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                      return (
                        <div key={loc.employeeId} className="flex flex-col gap-0.5 border-l-2 border-primary/20 pl-2 py-0.5 hover:border-primary transition-all duration-200">
                          <span className="font-semibold text-foreground text-xs">{loc.name}</span>
                          <span className="text-[10px] text-muted-foreground">Checked in: {time}</span>
                        </div>
                      );
                    })}
                  </div>
                </Tooltip>
              </Marker>
            );
          }
        })}
      </MapContainer>
    </div>
  );
}
