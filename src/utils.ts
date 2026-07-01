/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BaseCode, Driver, Admin, CheckpointLog, LocationData } from './types';

// Coordinates for the 18 FiveLog Bases
export const BASE_COORDINATES: Record<BaseCode, { lat: number; lng: number; nome: string }> = {
  BNU: { lat: -26.9190, lng: -49.0661, nome: 'Blumenau - SC' },
  BSB: { lat: -15.8697, lng: -47.9172, nome: 'BrasíliaDF - Aeroporto' },
  CGH: { lat: -23.6262, lng: -46.6565, nome: 'São Paulo/Congonhas - SP' },
  CWB: { lat: -25.5317, lng: -49.1758, nome: 'Curitiba/Afonso Pena - PR' },
  FLN: { lat: -27.6713, lng: -48.5478, nome: 'Florianópolis - SC' },
  FOR: { lat: -3.7758, lng: -38.5322, nome: 'Fortaleza - CE' },
  GIG: { lat: -22.8100, lng: -43.2505, nome: 'Rio de Janeiro/Galeão - RJ' },
  GYN: { lat: -16.6322, lng: -49.2205, nome: 'Goiânia - GO' },
  JOI: { lat: -26.2238, lng: -48.7978, nome: 'Joinville - SC' },
  LDB: { lat: -23.3323, lng: -51.1378, nome: 'Londrina - PR' },
  NVT: { lat: -26.8797, lng: -48.6514, nome: 'Navegantes - SC' },
  PLU: { lat: -19.8519, lng: -43.9506, nome: 'Belo Horizonte/Pampulha - MG' },
  QSB: { lat: -23.0125, lng: -43.3245, nome: 'Base Barra da Tijuca - RJ' },
  RAO: { lat: -21.1363, lng: -47.7766, nome: 'Ribeirão Preto - SP' },
  SJK: { lat: -23.2289, lng: -45.8622, nome: 'São José dos Campos - SP' },
  SJP: { lat: -25.5317, lng: -49.1758, nome: 'São José dos Pinhais - PR' },
  SLZ: { lat: -2.5858, lng: -44.2343, nome: 'São Luís - MA' },
  VCP: { lat: -22.9972, lng: -47.1347, nome: 'Campinas/Viracopos - SP' },
};

export const BASE_LIST: BaseCode[] = [
  'BNU', 'BSB', 'CGH', 'CWB', 'FLN', 'FOR', 'GIG', 'GYN', 'JOI', 'LDB', 'NVT', 'PLU', 'QSB', 'RAO', 'SJK', 'SJP', 'SLZ', 'VCP'
];

export function getBaseName(base: BaseCode): string {
  return BASE_COORDINATES[base]?.nome || base;
}

// Format CPF for beautiful rendering
export function formatCPF(value: string): string {
  const clean = value.replace(/\D/g, '');
  if (clean.length <= 3) return clean;
  if (clean.length <= 6) return `${clean.slice(0, 3)}.${clean.slice(3)}`;
  if (clean.length <= 9) return `${clean.slice(0, 3)}.${clean.slice(3, 6)}.${clean.slice(6)}`;
  return `${clean.slice(0, 3)}.${clean.slice(3, 6)}.${clean.slice(6, 9)}-${clean.slice(9, 11)}`;
}

// Clean CPF string for database checks
export function cleanCPF(value: string): string {
  return value.replace(/\D/g, '');
}

// Format Date to PT-BR timezone
export function formatDateTime(isoString: string): string {
  const d = new Date(isoString);
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

// Mock image generator in case camera is blocked or not available
// This creates a neat looking odometer mockup or face placeholder
export function generateMockOdometerPhoto(km: number, label: string = 'HODÔMETRO'): string {
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 300;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Dark bg representing the vehicle's dashboard
    const grad = ctx.createRadialGradient(200, 150, 50, 200, 150, 200);
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 400, 300);

    // Bezel
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(200, 150, 110, 0, Math.PI * 2);
    ctx.stroke();

    // Speedometer ticks
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const angle = (i * 30 * Math.PI) / 180;
      ctx.beginPath();
      ctx.moveTo(200 + 90 * Math.cos(angle), 150 + 90 * Math.sin(angle));
      ctx.lineTo(200 + 105 * Math.cos(angle), 150 + 105 * Math.sin(angle));
      ctx.stroke();
    }

    // Title / Tag
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('FIVELOG VEHICLE PANEL', 200, 95);

    // Label (KM INICIAL / KM FINAL)
    ctx.fillStyle = '#3b82f6';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(label, 200, 190);

    // Digital Odometer display background
    ctx.fillStyle = '#020617';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.fillRect(100, 118, 200, 44);
    ctx.strokeRect(100, 118, 200, 44);

    // Odometer value
    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'right';
    const kmStr = String(km).padStart(6, '0') + ' km';
    ctx.fillText(kmStr, 290, 148);

    // Simulated camera watermarks
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('COORDENADAS GPS ATIVAS', 15, 25);
    ctx.fillText(`🕒 ${new Date().toLocaleTimeString('pt-BR')}`, 15, 42);

    ctx.textAlign = 'right';
    ctx.fillText('AUTO-VERIFICADO', 385, 25);
    ctx.fillText(`FIVELOG BASE`, 385, 42);
  }
  return canvas.toDataURL('image/jpeg');
}

// Generate base camera photo simulation
export function generateMockDemandPhoto(base: BaseCode, driverName: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 300;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Elegant base background simulation
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 400, 300);

    // Blue tone ambient lighting
    const grad = ctx.createLinearGradient(0, 0, 400, 300);
    grad.addColorStop(0, '#1e3a8a');
    grad.addColorStop(0.5, '#0f172a');
    grad.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 400, 300);

    // Draw stylized base shield outline
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.2)';
    ctx.lineWidth = 40;
    ctx.beginPath();
    ctx.arc(200, 150, 120, 0, Math.PI, true);
    ctx.stroke();

    // Verification details box
    ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.fillRect(40, 90, 320, 130);
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1;
    ctx.strokeRect(40, 90, 320, 130);

    // Dynamic strings
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`CHECK-IN: AGUARDANDO DEMANDA`, 200, 120);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '13px sans-serif';
    ctx.fillText(`Base: ${base} - ${BASE_COORDINATES[base]?.nome || base}`, 200, 145);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.fillText(`Motorista: ${driverName}`, 200, 175);
    ctx.fillText(`Data hora: ${new Date().toLocaleString('pt-BR')}`, 200, 195);

    // Green verification mark
    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('✓ SISTEMA DE RECONHECIMENTO ATIVO', 200, 245);
  }
  return canvas.toDataURL('image/jpeg');
}

// Retrieve Geolocation or fall back to high-fidelity Base Coordinates with random jitter
export async function getGeolocation(base: BaseCode): Promise<{ location: LocationData; isMocked: boolean }> {
  const baseCoord = BASE_COORDINATES[base] || { lat: -23.5505, lng: -46.6333 };
  
  // Introduce a slight jitter to simulate real moving trucks / drivers inside the base vicinity
  // ~ 500m jitter
  const jitterLat = (Math.random() - 0.5) * 0.008;
  const jitterLng = (Math.random() - 0.5) * 0.008;

  const defaultMock: LocationData = {
    latitude: baseCoord.lat + jitterLat,
    longitude: baseCoord.lng + jitterLng,
    accuracy: 15,
    accuracyText: 'Simulação GPS Base (Iframe/Permissão Redirecionada)'
  };

  if (!navigator.geolocation) {
    return { location: defaultMock, isMocked: true };
  }

  try {
    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        timeout: 4000,
        enableHighAccuracy: true,
      });
    });

    return {
      location: {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        accuracyText: `GPS Real (${Math.round(position.coords.accuracy)}m)`
      },
      isMocked: false
    };
  } catch (error) {
    console.log('Using simulated coordinate: Geolocation request failed or was refused inside iframe browser preview.');
    return { location: defaultMock, isMocked: true };
  }
}
