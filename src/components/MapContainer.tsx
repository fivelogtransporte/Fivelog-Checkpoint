/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { LocationData } from '../types';
import { MapPin, ExternalLink, RefreshCw } from 'lucide-react';

interface MapContainerProps {
  location?: LocationData;
  driverName?: string;
  baseCode?: string;
  interactive?: boolean;
  compact?: boolean;
  onClick?: () => void;
}

export const MapContainer: React.FC<MapContainerProps> = ({
  location,
  driverName = 'Motorista',
  baseCode = 'BASE',
  interactive = true,
  compact = false,
  onClick,
}) => {
  // Default fallback if no coordinates are sent
  const lat = location?.latitude ?? -23.5505;
  const lng = location?.longitude ?? -46.6333;
  const accuracyText = location?.accuracyText ?? 'Coordenadas Aproximadas';

  // Build secure OpenStreetMap embed URL
  const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.008}%2C${lat - 0.006}%2C${lng + 0.008}%2C${lat + 0.006}&layer=mapnik&marker=${lat}%2C${lng}`;

  // Build external Google Maps redirection URL
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  if (compact) {
    const handleCompactClick = onClick || (() => {
      window.open(googleMapsUrl, '_blank');
    });

    return (
      <div
        id={`compact-map-${baseCode}`}
        onClick={handleCompactClick}
        className="group relative cursor-pointer overflow-hidden rounded-xl bg-slate-50 border border-slate-200 aspect-[4/3] flex flex-col hover:border-blue-500 hover:shadow-md transition-all duration-300 w-full h-full"
      >
        {/* Simple map cover image / mini preview */}
        <div className="absolute inset-0 bg-slate-100 flex items-center justify-center opacity-70 group-hover:opacity-100 transition-opacity overflow-hidden">
          <iframe
            title={`Compact Map ${driverName}`}
            src={osmUrl}
            className="absolute -top-[45px] left-0 w-full h-[calc(100%+115px)] pointer-events-none border-none select-none scale-105"
            loading="lazy"
          />
        </div>

        {/* Shadow Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/10 to-transparent flex flex-col justify-end p-2.5" />

        {/* Floating text / Pin details */}
        <div className="absolute top-2 left-2 bg-blue-600 text-white text-[10px] uppercase font-bold px-1.5 py-0.5 rounded shadow">
          {baseCode}
        </div>

        <div className="relative p-2 text-white z-10 text-left">
          <div className="flex items-center gap-1">
            <MapPin className="h-3 w-3 text-red-400 shrink-0" />
            <p className="text-xs font-bold truncate">{driverName}</p>
          </div>
          <p className="text-[9px] text-slate-300 font-mono truncate">
            {lat.toFixed(5)}, {lng.toFixed(5)}
          </p>
        </div>

        {/* Centered click suggestion helper */}
        <div className="absolute inset-0 bg-blue-900/40 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-300">
          <div className="bg-white/95 text-slate-900 px-3 py-1.5 rounded-lg text-[11px] font-bold shadow-lg flex items-center gap-1">
            <ExternalLink className="h-3.5 w-3.5 text-blue-600" />
            <span>Ver no Google Maps</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col rounded-xl bg-white border border-slate-200 overflow-hidden shadow-sm" id="map-interactive-view">
      {/* Map Header details */}
      <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100">
            <MapPin className="h-4 w-4 text-blue-600" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              Localização {driverName ? `- ${driverName}` : ''}
            </h4>
            <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
              <span>{lat.toFixed(6)}, {lng.toFixed(6)}</span>
              <span className="h-1 w-1 rounded-full bg-slate-300" />
              <span className="text-blue-600 font-medium">{accuracyText}</span>
            </div>
          </div>
        </div>

        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0062E6] hover:bg-[#0052c4] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors duration-200"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>Ver no Google Maps</span>
        </a>
      </div>

      {/* Actual IFrame map representation */}
      <div className="relative w-full aspect-[16/9] md:aspect-[21/9] bg-slate-100 overflow-hidden" style={{ minHeight: '260px' }}>
        {interactive ? (
          <iframe
            title="Localização do Motorista"
            src={osmUrl}
            className="absolute -top-[45px] left-0 w-full h-[calc(100%+115px)] border-none"
            allowFullScreen
            loading="lazy"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 p-4">
            <MapPin className="h-12 w-12 text-slate-300 mb-2 animate-bounce" />
            <p className="text-sm text-center">Visualização estática ativada</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MapContainer;
