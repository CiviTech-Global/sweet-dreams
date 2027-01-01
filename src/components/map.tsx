'use client';
import { useState } from 'react';
import { Icon } from './icons';
/** The map loads only when asked for, so nobody is tracked by a map they did not want. */
export function MapBox({ lat, lng }: { lat: number | null; lng: number | null }) {
  const [on, set] = useState(false);
  if (lat === null || lng === null)
    return (
      <div className="map">
        <Icon name="pin" size={34} />
        <p>
          <span className="ph">[map: add the shop's latitude and longitude in the store settings]</span>
        </p>
      </div>
    );
  const d = 0.006,
    box = [lng - d * 1.6, lat - d, lng + d * 1.6, lat + d].join(',');
  return (
    <div className="map">
      {on ? (
        <iframe
          title="Map showing the shop"
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(box)}&layer=mapnik&marker=${lat}%2C${lng}`}
        />
      ) : (
        <>
          <Icon name="pin" size={34} />
          <button type="button" className="btn soft" onClick={() => set(true)}>
            Show the map
          </button>
          <p className="small quiet">Loads from OpenStreetMap.</p>
        </>
      )}
    </div>
  );
}
