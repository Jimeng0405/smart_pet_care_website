// A map of pins with a switch between the TomTom map (default , needs VITE_TOMTOM_API_KEY)
// and Leaflet + OpenStreetMap (free , no key).
//   markers : [{ id , lat , lng , title , subtitle? , color? }]
//   onSelect(id) : a pin was clicked

import { useEffect, useMemo, useRef, useState } from 'react';
import { Empty, Segmented } from 'antd';
import { useTranslation } from 'react-i18next';
import tt from '@tomtom-international/web-sdk-maps';
import '@tomtom-international/web-sdk-maps/dist/maps.css';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const TOMTOM_KEY = import.meta.env.VITE_TOMTOM_API_KEY;
// Kuala Lumpur , when there is nothing to show
const DEFAULT_CENTER = { lat: 3.139, lng: 101.6869 };

function validMarkers(markers) {
  return markers.filter((m) => Number.isFinite(Number(m.lat)) && Number.isFinite(Number(m.lng)));
}

function TomTomMap({ markers, onSelect, height }) {
  const container = useRef(null);
  const mapRef = useRef(null);
  const pins = useRef([]);

  useEffect(() => {
    const map = tt.map({
      key: TOMTOM_KEY,
      container: container.current,
      center: [DEFAULT_CENTER.lng, DEFAULT_CENTER.lat],
      zoom: 10,
    });
    map.addControl(new tt.NavigationControl());
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    pins.current.forEach((p) => p.remove());
    pins.current = markers.map((m) => {
      const popup = new tt.Popup({ offset: 30 }).setText(m.subtitle ? `${m.title} — ${m.subtitle}` : m.title);
      const marker = new tt.Marker({ color: m.color || '#1677ff' })
        .setLngLat([Number(m.lng), Number(m.lat)])
        .setPopup(popup)
        .addTo(map);
      marker.getElement().addEventListener('click', () => onSelect?.(m.id));
      return marker;
    });
    if (markers.length === 1) {
      map.setCenter([Number(markers[0].lng), Number(markers[0].lat)]);
      map.setZoom(14);
    } else if (markers.length > 1) {
      const bounds = new tt.LngLatBounds();
      markers.forEach((m) => bounds.extend([Number(m.lng), Number(m.lat)]));
      map.fitBounds(bounds, { padding: 40, maxZoom: 15, duration: 0 });
    }
  }, [markers, onSelect]);

  return <div ref={container} style={{ height, width: '100%', borderRadius: 8 }} />;
}

function FitBounds({ markers }) {
  const map = useMap();
  useEffect(() => {
    if (markers.length === 1) map.setView([Number(markers[0].lat), Number(markers[0].lng)], 14);
    else if (markers.length > 1) {
      map.fitBounds(
        markers.map((m) => [Number(m.lat), Number(m.lng)]),
        { padding: [30, 30], maxZoom: 15 },
      );
    }
  }, [markers, map]);
  return null;
}

function LeafletMap({ markers, onSelect, height }) {
  return (
    <MapContainer
      center={[DEFAULT_CENTER.lat, DEFAULT_CENTER.lng]}
      zoom={10}
      style={{ height, width: '100%', borderRadius: 8 }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {markers.map((m) => (
        <CircleMarker
          key={m.id}
          center={[Number(m.lat), Number(m.lng)]}
          radius={8}
          pathOptions={{ color: m.color || '#1677ff', fillOpacity: 0.8 }}
          eventHandlers={{ click: () => onSelect?.(m.id) }}
        >
          <Popup>
            <strong>{m.title}</strong>
            {m.subtitle && <div>{m.subtitle}</div>}
          </Popup>
        </CircleMarker>
      ))}
      <FitBounds markers={markers} />
    </MapContainer>
  );
}

export default function MapView({ markers, onSelect, height = 420 }) {
  const { t } = useTranslation();
  const [provider, setProvider] = useState(TOMTOM_KEY ? 'tomtom' : 'leaflet');
  const pins = useMemo(() => validMarkers(markers || []), [markers]);

  return (
    <div>
      <div className="no-print" style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <Segmented
          value={provider}
          onChange={setProvider}
          options={[
            { label: 'TomTom', value: 'tomtom', disabled: !TOMTOM_KEY },
            { label: 'OpenStreetMap', value: 'leaflet' },
          ]}
        />
        <span style={{ opacity: 0.65 }}>{t('map.pins', { count: pins.length })}</span>
      </div>
      {pins.length === 0 ? (
        <Empty description={t('map.empty')} style={{ padding: 40 }} />
      ) : provider === 'tomtom' ? (
        <TomTomMap markers={pins} onSelect={onSelect} height={height} />
      ) : (
        <LeafletMap markers={pins} onSelect={onSelect} height={height} />
      )}
    </div>
  );
}
