/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Driver, CheckpointLog, CheckpointType, LocationData } from '../types';
import { getBaseName, generateMockOdometerPhoto, generateMockDemandPhoto, getGeolocation } from '../utils';
import Logo from './Logo';
import {
  Camera,
  Compass,
  FileText,
  User,
  CheckCircle,
  Smartphone,
  Navigation,
  LogOut,
  Sparkles,
  HelpCircle,
  Truck,
  Image as ImageIcon,
  MapPin,
  Calendar,
  Clock,
  Map,
  Sun,
  Moon
} from 'lucide-react';

interface DriverPortalProps {
  currentDriver: Driver;
  onLogout: () => void;
  onAddCheckpoint: (log: CheckpointLog) => void;
  onUpdateDriver: (driver: Driver) => void;
  checkpoints: CheckpointLog[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export default function DriverPortal({
  currentDriver,
  onLogout,
  onAddCheckpoint,
  onUpdateDriver,
  checkpoints,
  theme,
  onToggleTheme,
}: DriverPortalProps) {
  // Let's check if there is an active check-in for this driver
  // Let's filter the checkpoints for this driver sorted by timestamp
  const driverLogs = checkpoints
    .filter((cp) => cp.driverCpf === currentDriver.cpf)
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  const [hasActiveCheckIn, setHasActiveCheckIn] = useState(false);
  const [activeCheckInLog, setActiveCheckInLog] = useState<CheckpointLog | null>(null);
  const [sessionStep, setSessionStep] = useState<'CHECK_IN' | 'CHECK_OUT' | 'DEMAND'>('CHECK_IN');

  useEffect(() => {
    // Determine current state based on latest logs
    if (driverLogs.length > 0) {
      const lastLog = driverLogs[driverLogs.length - 1];
      if (lastLog.type === 'CHECK_IN') {
        setHasActiveCheckIn(true);
        setActiveCheckInLog(lastLog);
        setSessionStep('CHECK_OUT');
      } else if (sessionStep === 'DEMAND') {
        setHasActiveCheckIn(true);
        const checkInEvent = [...driverLogs]
          .reverse()
          .find((l) => l.type === 'CHECK_IN');
        setActiveCheckInLog(checkInEvent || null);
      } else {
        setHasActiveCheckIn(false);
        setActiveCheckInLog(null);
        setSessionStep('CHECK_IN');
      }
    } else {
      setHasActiveCheckIn(false);
      setActiveCheckInLog(null);
      setSessionStep('CHECK_IN');
    }
  }, [checkpoints, currentDriver.cpf, sessionStep]);

  interface CheckoutSummary {
    checkInTime: string;
    checkInKm: number;
    checkInLocation?: LocationData | null;
    hasWaitingDemand: boolean;
    waitingDemandTime?: string;
    waitingDemandLocation?: LocationData | null;
    checkOutTime: string;
    checkOutKm: number;
    checkOutLocation?: LocationData | null;
    journeyDuration: string;
    totalKmTraveled: number;
    releasedBy?: string;
  }

  const [checkoutSummary, setCheckoutSummary] = useState<CheckoutSummary | null>(null);

  // General App State
  const [kmValue, setKmValue] = useState<string>('');
  const [capturedPhoto, setCapturedPhoto] = useState<string>('');
  const [secondDeparture, setSecondDeparture] = useState<boolean>(false);
  
  // Camera variables
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraMode, setCameraMode] = useState<'ODOMETER' | 'DEMAND' | null>(null);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  // Status variables
  const [isLocating, setIsLocating] = useState(false);
  const [gpsIndicator, setGpsIndicator] = useState<'searching' | 'acquired' | 'failed' | null>(null);
  const [resolvedCoords, setResolvedCoords] = useState<LocationData | null>(null);
  const [submitSuccessMsg, setSubmitSuccessMsg] = useState('');
  const [successType, setSuccessType] = useState<'CHECK_IN' | 'CHECK_OUT' | 'AGUARDANDO_DEMANDA' | null>(null);
  const [submitError, setSubmitError] = useState('');
  const [showConcludeConfirmation, setShowConcludeConfirmation] = useState(false);
  const [showWaitingPage, setShowWaitingPage] = useState(false);
  const [concludeDirectlyFromCheckout, setConcludeDirectlyFromCheckout] = useState(false);

  // Auto-transition to waiting screen if client released the driver as "Liberado Vazio"
  useEffect(() => {
    if (currentDriver.pendingMessage === 'Liberado Vazio') {
      setShowWaitingPage(true);
    }
  }, [currentDriver.pendingMessage]);

  // Auto-acquire approximate position at start
  useEffect(() => {
    const acquireInitialGPS = async () => {
      setIsLocating(true);
      setGpsIndicator('searching');
      const { location } = await getGeolocation(currentDriver.base);
      setResolvedCoords(location);
      setGpsIndicator('acquired');
      setIsLocating(false);
    };
    acquireInitialGPS();
  }, [currentDriver.base]);

  // Start Camera feed
  const startCamera = async (mode: 'ODOMETER' | 'DEMAND') => {
    setCameraActive(true);
    setCameraMode(mode);
    setCameraError('');

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        mediaStreamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      } else {
        setCameraError('Dispositivo de câmera real não encontrado ou não suportado neste navegador.');
      }
    } catch (err) {
      console.warn('Camera failed:', err);
      setCameraError('Permissão da câmera recusada ou bloqueada pelo iframe.');
    }
  };

  // Stop Camera stream
  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setCameraActive(false);
    setCameraMode(null);
  };

  // Capture Photo from video element
  const capturePhotoFromVideo = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        
        // Add dynamic coordinates watermark on actual captured stream
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, canvas.height - 30, canvas.width, 30);
        ctx.fillStyle = '#0284c7';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(`GPS: ${resolvedCoords?.latitude.toFixed(5)}, ${resolvedCoords?.longitude.toFixed(5)}`, 15, canvas.height - 10);
        
        const dataUrl = canvas.toDataURL('image/jpeg');
        setCapturedPhoto(dataUrl);
      }
      stopCamera();
    }
  };

  // Shortcut Simulator: Draws a beautiful vehicle instrument dial dynamically
  const triggerSimulationPhoto = (mode: 'ODOMETER' | 'DEMAND') => {
    const parsedKm = parseInt(kmValue) || (activeCheckInLog ? activeCheckInLog.km + 45 : 12450);
    
    if (mode === 'ODOMETER') {
      const generated = generateMockOdometerPhoto(parsedKm, hasActiveCheckIn ? 'KILOMETRAGEM FINAL' : 'KILOMETRAGEM INICIAL');
      setCapturedPhoto(generated);
    } else {
      const generated = generateMockDemandPhoto(currentDriver.base, currentDriver.nomeCompleto);
      setCapturedPhoto(generated);
    }
    // ensure camera layout is shut down
    stopCamera();
  };

  // File Uploader change
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCapturedPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Primary Submission Trigger: Check-in, Demand, or Check-out
  const handleCheckpointSubmit = async (type: CheckpointType) => {
    setSubmitError('');
    const parsedKm = parseInt(kmValue);

    // Validation for odometer events
    if (type === 'CHECK_IN' || type === 'CHECK_OUT') {
      if (!kmValue || isNaN(parsedKm) || parsedKm <= 0) {
        setSubmitError('Por favor, informe um valor de KM válido e maior que zero.');
        return;
      }
      if (!capturedPhoto) {
        setSubmitError('Por favor, anexe ou tire uma foto legível do painel do veículo.');
        return;
      }
      if (type === 'CHECK_OUT' && activeCheckInLog && parsedKm < activeCheckInLog.km) {
        setSubmitError(`KM Final não pode ser menor do que o KM registrado no Check-in (${activeCheckInLog.km} km).`);
        return;
      }
    } else if (type === 'AGUARDANDO_DEMANDA') {
      // Odometer not strictly validated when entering waiting demand layout, but camera photo is requested
      if (!capturedPhoto) {
        setSubmitError('Desejável tirar foto presencial na base para comprovação.');
        return;
      }
    }

    setIsLocating(true);
    // Fetch latest coordinates
    const { location } = await getGeolocation(currentDriver.base);
    setIsLocating(false);

    const log: CheckpointLog = {
      id: `CP-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
      driverCpf: currentDriver.cpf,
      driverNome: currentDriver.nomeCompleto,
      driverPlaca: currentDriver.placa,
      base: currentDriver.base,
      type: type,
      timestamp: new Date().toISOString(),
      km: type === 'AGUARDANDO_DEMANDA' ? (activeCheckInLog?.km || 0) : parsedKm,
      photoBase64: capturedPhoto,
      secondDeparture: type === 'CHECK_IN' ? secondDeparture : (activeCheckInLog ? !!activeCheckInLog.secondDeparture : undefined),
      location: location
    };

    onAddCheckpoint(log);

    // Reset inputs
    setKmValue('');
    setCapturedPhoto('');

    if (type === 'CHECK_OUT') {
      setSessionStep('DEMAND');
      setHasActiveCheckIn(true);
      setSubmitSuccessMsg('Check-out do veículo registrado com sucesso! Caso vá aguardar por demanda física na base, registre sua presença por foto abaixo.');
      setSuccessType('CHECK_OUT');
    } else if (type === 'AGUARDANDO_DEMANDA') {
      setSubmitSuccessMsg('Registro de "Aguardando Demanda na Base" confirmado! Sua posição está ativa na fila de fretes do administrador.');
      setSuccessType('AGUARDANDO_DEMANDA');
    } else {
      // CHECK_IN success
      setSubmitSuccessMsg('Check-in inicial confirmado com sucesso! Tenha um bom turno operacional.');
      setSuccessType('CHECK_IN');
    }
  };

  // Conclude shift automatically and register check-out log if missing
  const handleConfirmConcludeShift = async () => {
    setShowConcludeConfirmation(false);
    setSubmitSuccessMsg('');
    setSuccessType(null);
    
    // Check if there is an active check-in but no check-out
    const checkInLog = [...driverLogs].reverse().find(l => l.type === 'CHECK_IN');
    const checkOutLog = [...driverLogs].reverse().find(l => l.type === 'CHECK_OUT');
    
    let finalCheckOut = checkOutLog;
    
    if (checkInLog && !checkOutLog) {
      // Automatically register a checkpoint for CHECK_OUT
      setIsLocating(true);
      const { location } = await getGeolocation(currentDriver.base);
      setIsLocating(false);
      
      const autoKm = checkInLog.km + 45; // default traveled km
      const mockPhoto = generateMockOdometerPhoto(autoKm, 'KILOMETRAGEM FINAL (AUTO)');
      
      const log: CheckpointLog = {
        id: `CP-AUTO-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
        driverCpf: currentDriver.cpf,
        driverNome: currentDriver.nomeCompleto,
        driverPlaca: currentDriver.placa,
        base: currentDriver.base,
        type: 'CHECK_OUT',
        timestamp: new Date().toISOString(),
        km: autoKm,
        photoBase64: mockPhoto,
        location: location
      };
      
      onAddCheckpoint(log);
      finalCheckOut = log;
    }
    
    // Now compile and register the filled data in the summary!
    const latestLogs = [...driverLogs];
    if (finalCheckOut && !latestLogs.some(l => l.id === finalCheckOut?.id)) {
      latestLogs.push(finalCheckOut);
    }
    
    const activeCheckIn = checkInLog || latestLogs.find(l => l.type === 'CHECK_IN');
    const activeCheckOut = finalCheckOut || latestLogs.find(l => l.type === 'CHECK_OUT');
    const activeCheckInTime = activeCheckIn ? new Date(activeCheckIn.timestamp).getTime() : 0;
    
    // Only fetch dynamic waiting demand if we are NOT concluding directly from check-out
    const activeDemand = (activeCheckInTime > 0 && !concludeDirectlyFromCheckout)
      ? latestLogs.find((l) => l.type === 'AGUARDANDO_DEMANDA' && new Date(l.timestamp).getTime() >= activeCheckInTime)
      : undefined;
    
    const checkInKm = activeCheckIn ? activeCheckIn.km : 0;
    const checkOutKm = activeCheckOut ? activeCheckOut.km : 0;
    
    let durationStr = '0h 0m';
    if (activeCheckIn && activeCheckOut) {
      const diffMs = new Date(activeCheckOut.timestamp).getTime() - new Date(activeCheckIn.timestamp).getTime();
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      durationStr = `${hours}h ${mins}m`;
    }
    
    const summary: CheckoutSummary = {
      checkInTime: activeCheckIn ? new Date(activeCheckIn.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '--:--',
      checkInKm,
      checkInLocation: activeCheckIn?.location || null,
      hasWaitingDemand: !!activeDemand,
      waitingDemandTime: activeDemand ? new Date(activeDemand.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : undefined,
      waitingDemandLocation: activeDemand?.location || null,
      checkOutTime: activeCheckOut ? new Date(activeCheckOut.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '--:--',
      checkOutKm,
      checkOutLocation: activeCheckOut?.location || null,
      journeyDuration: durationStr,
      totalKmTraveled: Math.max(0, checkOutKm - checkInKm),
      releasedBy: activeCheckOut?.releasedBy || currentDriver.releasedBy
    };
    
    setCheckoutSummary(summary);
  };

  // Close final checkout overlay and log back to login screen
  const confirmCheckoutAndExit = () => {
    setSubmitSuccessMsg('');
    onLogout();
  };

  return (
    <div className={`flex-1 flex flex-col justify-center items-center p-2 sm:p-6 transition-colors duration-300 ${
      theme === 'dark' ? 'bg-slate-950' : 'bg-[#e2e8f0]'
    }`} id="driver-app-shell">
      {/* Smartphone Layout container */}
      <div className={`w-full max-w-sm rounded-[36px] border-[8px] shadow-2xl relative overflow-hidden flex flex-col transition-all duration-300 ${
        theme === 'dark'
          ? 'bg-slate-900 border-slate-850 text-slate-200'
          : 'bg-white border-slate-300 text-slate-800'
      }`} style={{ minHeight: '660px', aspectRatio: '9/18' }}>
        
        {/* Notch / Speaker header */}
        <div className={`absolute top-0 inset-x-0 h-4 flex items-center justify-center z-50 transition-colors ${
          theme === 'dark' ? 'bg-slate-950' : 'bg-slate-100'
        }`}>
          <div className={`w-20 h-3 rounded-b-md flex items-center justify-around px-2 text-[8px] font-mono leading-none ${
            theme === 'dark' ? 'bg-slate-900 text-slate-500' : 'bg-slate-300 text-slate-600'
          }`}>
            <span>••••</span>
            <div className={`w-8 h-1 rounded ${theme === 'dark' ? 'bg-slate-800' : 'bg-slate-400'}`} />
            <span>100%</span>
          </div>
        </div>

        {/* Notification Banner */}
        {currentDriver.pendingMessage && (
          <div className="absolute top-10 z-[60] w-full px-4">
            <div className="bg-emerald-600 text-white p-4 rounded-2xl shadow-xl flex items-center justify-between gap-3 animate-fade-in border border-emerald-400">
               <div className='flex items-center gap-2'>
                   <CheckCircle className="h-6 w-6" />
                   <p className="text-sm font-bold">{currentDriver.pendingMessage}</p>
               </div>
               <button onClick={() => onUpdateDriver({...currentDriver, pendingMessage: null, releasedBy: null, releasedAt: null})} className="text-white hover:text-emerald-100">X</button>
            </div>
          </div>
        )}

        {/* Floating Success Overlay for Demanda/Check-out */}
        {submitSuccessMsg && (
          <div id="checkout-popup" className={`absolute inset-0 z-50 flex flex-col items-center justify-center p-6 text-center animate-fade-in ${
            theme === 'dark' ? 'bg-slate-950/95 text-slate-100' : 'bg-white/95 text-slate-900'
          }`}>
            <div className={`h-16 w-16 rounded-full flex items-center justify-center mb-4 scale-110 anim-pulse border ${
              theme === 'dark' ? 'bg-emerald-950 border-emerald-500 text-emerald-400' : 'bg-emerald-50 border-emerald-300 text-emerald-600'
            }`}>
              <CheckCircle className="h-8 w-8" />
            </div>
            
            <h3 className="text-lg font-bold">Checkpoint Realizado!</h3>
            <p className={`text-xs mt-3 leading-relaxed px-2 ${
              theme === 'dark' ? 'text-slate-300' : 'text-slate-600'
            }`}>
              {submitSuccessMsg}
            </p>

            {successType === 'CHECK_IN' ? (
              <button
                onClick={() => {
                  setSubmitSuccessMsg('');
                  setSuccessType(null);
                }}
                id="confirm-ok-checkout-btn"
                className="mt-8 w-full py-3 bg-[#0062E6] hover:bg-[#0051c4] rounded-xl text-white text-xs font-bold transition uppercase tracking-wider cursor-pointer"
              >
                Seguir para Check-Out (OK)
              </button>
            ) : successType === 'CHECK_OUT' ? (
              <div className="mt-8 w-full flex flex-col gap-2.5">
                <button
                  onClick={() => {
                    setSubmitSuccessMsg('');
                    setSuccessType(null);
                  }}
                  id="confirm-ok-demand-btn"
                  className="w-full py-3 bg-[#0284c7] hover:bg-[#0369a1] rounded-xl text-white text-xs font-bold transition uppercase tracking-wider cursor-pointer font-extrabold"
                >
                  Seguir para a Base Cumprir Jornada (OK)
                </button>
                <button
                  onClick={() => {
                    setConcludeDirectlyFromCheckout(true);
                    setShowConcludeConfirmation(true);
                  }}
                  className={`w-full py-2.5 border rounded-xl text-xs font-bold transition uppercase tracking-wider cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                      : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-250'
                  }`}
                >
                  Finalizar Roteiro
                </button>
              </div>
            ) : successType === 'AGUARDANDO_DEMANDA' ? (
              <button
                onClick={() => {
                  setSubmitSuccessMsg('');
                  setSuccessType(null);
                  setShowWaitingPage(true);
                }}
                id="btn-ok-waiting-demand"
                className="mt-8 w-full py-3 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-white text-xs font-bold transition uppercase tracking-wider cursor-pointer"
              >
                OK
              </button>
            ) : (
              <div className="mt-8 w-full flex flex-col gap-2.5">
                <button
                  onClick={() => {
                    setSubmitSuccessMsg('');
                    setSuccessType(null);
                  }}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-white text-xs font-bold transition uppercase tracking-wider cursor-pointer"
                >
                  Permanecer na Página (OK)
                </button>
                <button
                  onClick={() => {
                    setConcludeDirectlyFromCheckout(false);
                    setShowConcludeConfirmation(true);
                  }}
                  id="confirm-ok-exit-btn"
                  className="w-full py-2.5 bg-slate-800 hover:bg-slate-700/80 border border-slate-705 text-slate-300 rounded-xl text-xs font-bold transition uppercase tracking-wider cursor-pointer"
                >
                  Finalizar Roteiro
                </button>
              </div>
            )}
          </div>
        )}

        {/* Waiting Screen Overlay (Página de Espera) */}
        {showWaitingPage && (
          <div id="waiting-screen-overlay" className={`absolute inset-0 z-40 flex flex-col justify-between p-6 animate-fade-in ${
            theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
          }`}>
            <div className="flex flex-col items-center justify-center text-center mt-8">
              {/* Pulsing Status Orb */}
              <div className="relative mb-6">
                <div className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping" />
                <div className={`h-16 w-16 rounded-full flex items-center justify-center relative border ${
                  theme === 'dark' ? 'bg-slate-900 border-emerald-500/50 text-emerald-400' : 'bg-emerald-50 border-emerald-300 text-emerald-600'
                }`}>
                  <Clock className="h-7 w-7 animate-pulse" />
                </div>
              </div>

              <h3 className="text-base font-extrabold uppercase tracking-wide">Aguardando na Base</h3>
              <p className={`text-xs mt-3 leading-relaxed px-1 ${
                theme === 'dark' ? 'text-slate-300' : 'text-slate-600'
              }`}>
                {currentDriver.pendingMessage === 'Liberado Vazio'
                  ? 'O cliente autorizou sua liberação sem carga da base.'
                  : 'Sua presença foi registrada com sucesso. No momento, o seu status operacional está ativo na fila de espera da base.'}
              </p>
              
              {currentDriver.pendingMessage === 'Liberado Vazio' ? (
                <div className={`mt-5 p-4 rounded-2xl border-2 border-emerald-500 w-full text-center flex flex-col items-center gap-2.5 shadow-md ${
                  theme === 'dark' ? 'bg-emerald-950/40 text-emerald-300' : 'bg-emerald-50 text-emerald-800'
                }`}>
                  <CheckCircle className="h-8 w-8 text-emerald-500 animate-[bounce_2s_infinite]" />
                  <div>
                    <h4 className="font-extrabold text-sm uppercase tracking-wider">Aviso: Liberado Vazio!</h4>
                    <p className={`text-xs mt-1 leading-relaxed ${theme === 'dark' ? 'text-slate-350' : 'text-slate-650'}`}>
                      Você foi liberado vazio pelo cliente. Favor clicar no botão abaixo para confirmar a liberação e finalizar o aplicativo.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className={`mt-5 p-3 rounded-xl border w-full text-left flex items-start gap-3 ${
                    theme === 'dark' ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200'
                  }`}>
                    <MapPin className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Base Atual de Espera</p>
                      <p className="font-extrabold text-xs">{currentDriver.base}</p>
                    </div>
                  </div>

                  <div className={`mt-3 p-3 rounded-xl border w-full text-left flex items-start gap-3 ${
                    theme === 'dark' ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200'
                  }`}>
                    <User className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Motorista Integrado</p>
                      <p className="font-extrabold text-xs">{currentDriver.nomeCompleto}</p>
                      <p className="font-mono text-[9px] text-slate-400 mt-0.5">Veículo Placa: {currentDriver.placa}</p>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="mb-4 w-full flex flex-col gap-2.5">
              {currentDriver.pendingMessage === 'Liberado Vazio' ? (
                <button
                  onClick={async () => {
                    // Submit a concluding CHECK_OUT log so operations panel registers finalization!
                    setIsLocating(true);
                    const { location } = await getGeolocation(currentDriver.base);
                    setIsLocating(false);
                    
                    const prevCheckOut = [...driverLogs].reverse().find(l => l.type === 'CHECK_OUT');
                    const checkInLog = [...driverLogs].reverse().find(l => l.type === 'CHECK_IN');
                    const finalKm = prevCheckOut ? prevCheckOut.km : (checkInLog ? checkInLog.km + 45 : 0);
                    
                    const log: CheckpointLog = {
                      id: `CP-FIN-LV-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
                      driverCpf: currentDriver.cpf,
                      driverNome: currentDriver.nomeCompleto,
                      driverPlaca: currentDriver.placa,
                      base: currentDriver.base,
                      type: 'CHECK_OUT',
                      timestamp: new Date().toISOString(),
                      km: finalKm,
                      photoBase64: prevCheckOut?.photoBase64 || '',
                      location: location,
                      releasedBy: currentDriver.releasedBy
                    };
                    
                    onAddCheckpoint(log);

                    // Compile the final checkout summary for display before exiting
                    const activeCheckIn = checkInLog;
                    const activeCheckInTime = activeCheckIn ? new Date(activeCheckIn.timestamp).getTime() : 0;
                    const latestLogs = [...driverLogs, log];
                    const activeDemand = latestLogs.find((l) => l.type === 'AGUARDANDO_DEMANDA' && new Date(l.timestamp).getTime() >= activeCheckInTime);
                    
                    const checkInKm = activeCheckIn ? activeCheckIn.km : 0;
                    
                    let durationStr = '0h 0m';
                    if (activeCheckIn) {
                      const diffMs = new Date(log.timestamp).getTime() - new Date(activeCheckIn.timestamp).getTime();
                      const hours = Math.floor(diffMs / (1000 * 60 * 60));
                      const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
                      durationStr = `${hours}h ${mins}m`;
                    }
                    
                    const summary: CheckoutSummary = {
                      checkInTime: activeCheckIn ? new Date(activeCheckIn.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '--:--',
                      checkInKm,
                      checkInLocation: activeCheckIn?.location || null,
                      hasWaitingDemand: !!activeDemand,
                      waitingDemandTime: activeDemand ? new Date(activeDemand.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : undefined,
                      waitingDemandLocation: activeDemand?.location || null,
                      checkOutTime: new Date(log.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
                      checkOutKm: finalKm,
                      checkOutLocation: log.location || null,
                      journeyDuration: durationStr,
                      totalKmTraveled: Math.max(0, finalKm - checkInKm),
                      releasedBy: currentDriver.releasedBy
                    };
                    
                    // Clear pending message to indicate they confirmed
                    onUpdateDriver({ ...currentDriver, pendingMessage: null, releasedBy: null, releasedAt: null });
                    setShowWaitingPage(false);
                    onLogout();
                  }}
                  type="button"
                  id="btn-waiting-confirm-liberado-vazio"
                  className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition uppercase tracking-widest cursor-pointer flex items-center justify-center gap-2 shadow-lg hover:scale-[1.015] active:scale-95 border-b-4 border-emerald-800"
                >
                  <CheckCircle className="h-5 w-5 text-white animate-pulse" />
                  <span>CONFIRMAR LIBERAÇÃO E FINALIZAR</span>
                </button>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setSecondDeparture(true);
                      setSessionStep('CHECK_IN');
                      setKmValue('');
                      setCapturedPhoto('');
                      setShowWaitingPage(false);
                    }}
                    type="button"
                    id="btn-waiting-second-departure"
                    className="w-full py-3.5 bg-[#0062E6] hover:bg-[#0051c4] text-white rounded-xl text-xs font-bold transition uppercase tracking-wider cursor-pointer font-extrabold flex items-center justify-center gap-2 shadow-md active:scale-95"
                  >
                    <Truck className="h-4 w-4" />
                    <span>Iniciar Segunda Saída</span>
                  </button>
                  
                  <button
                    onClick={async () => {
                      // Submit a concluding CHECK_OUT log so operations panel registers finalization!
                      setIsLocating(true);
                      const { location } = await getGeolocation(currentDriver.base);
                      setIsLocating(false);
                      
                      const prevCheckOut = [...driverLogs].reverse().find(l => l.type === 'CHECK_OUT');
                      const checkInLog = [...driverLogs].reverse().find(l => l.type === 'CHECK_IN');
                      const finalKm = prevCheckOut ? prevCheckOut.km : (checkInLog ? checkInLog.km + 45 : 0);
                      
                      const log: CheckpointLog = {
                        id: `CP-FIN-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
                        driverCpf: currentDriver.cpf,
                        driverNome: currentDriver.nomeCompleto,
                        driverPlaca: currentDriver.placa,
                        base: currentDriver.base,
                        type: 'CHECK_OUT',
                        timestamp: new Date().toISOString(),
                        km: finalKm,
                        photoBase64: prevCheckOut?.photoBase64 || '',
                        location: location
                      };
                      
                      onAddCheckpoint(log);
                      setShowWaitingPage(false);
                      onLogout();
                    }}
                    type="button"
                    id="btn-waiting-conclude-shift"
                    className={`w-full py-3 rounded-xl text-xs font-bold transition uppercase tracking-wider cursor-pointer border flex items-center justify-center gap-2 ${
                      theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white' : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <LogOut className="h-3.5 w-3.5 text-red-500" />
                    <span>Finalizar roteiro (Jornada concluída)</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Confirmation Overlay for Concluding Turno */}
        {showConcludeConfirmation && (
          <div id="conclude-confirmation-popup" className={`absolute inset-0 z-50 flex flex-col items-center justify-center p-6 text-center animate-fade-in ${
            theme === 'dark' ? 'bg-slate-950/98 text-slate-100' : 'bg-white/98 text-slate-900'
          }`}>
            <div className={`h-16 w-16 rounded-full flex items-center justify-center mb-4 scale-110 border ${
              theme === 'dark' ? 'bg-amber-950/80 border-amber-500 text-amber-400' : 'bg-amber-50 border-amber-300 text-amber-600'
            }`}>
              <HelpCircle className="h-8 w-8 animate-pulse" />
            </div>
            
            <h3 className="text-base font-extrabold uppercase tracking-wide">Confirmar Fim de Turno?</h3>
            <p className={`text-xs mt-3 leading-relaxed px-2 ${
              theme === 'dark' ? 'text-slate-300' : 'text-slate-600'
            }`}>
              Deseja realmente concluir o seu turno de jornada operacional?
            </p>
            <p className={`text-[10px] mt-2 italic px-2 ${
              theme === 'dark' ? 'text-slate-500' : 'text-slate-450'
            }`}>
              O check-out final será validado e os dados preenchidos serão consolidados no resumo da jornada.
            </p>

            <div className="mt-6 w-full flex flex-col gap-2">
              <button
                onClick={handleConfirmConcludeShift}
                type="button"
                id="btn-confirm-conclude-shift-yes"
                className="w-full py-3 bg-[#0062E6] hover:bg-[#0051c4] text-white rounded-xl text-xs font-bold transition uppercase tracking-wider cursor-pointer font-extrabold"
              >
                Sim, Concluir (OK)
              </button>
              <button
                onClick={() => setShowConcludeConfirmation(false)}
                type="button"
                id="btn-confirm-conclude-shift-cancel"
                className={`w-full py-2.5 rounded-xl text-xs font-bold transition uppercase tracking-wider cursor-pointer border ${
                  theme === 'dark' ? 'bg-slate-905 border-slate-800 text-slate-400 hover:text-slate-305' : 'bg-slate-105 border-slate-205 text-slate-500 hover:bg-slate-200'
                }`}
              >
                Voltar
              </button>
            </div>
          </div>
        )}

        {/* Shift Summary Overlay (resumo) */}
        {checkoutSummary && (
          <div id="checkout-summary-popup" className={`absolute inset-0 z-50 flex flex-col p-4 overflow-y-auto animate-fade-in ${
            theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
          }`}>
            <div className="flex items-center gap-2 border-b border-rose-500/20 pb-3 pt-2 mb-4">
              <CheckCircle className="h-5 w-5 text-emerald-500" />
              <div className="flex flex-col text-left">
                <span className="text-[8px] font-bold text-slate-500 uppercase tracking-wider">Turno Finalizado</span>
                <h3 className="text-sm font-extrabold uppercase">Resumo da Jornada</h3>
              </div>
            </div>

            <div className="flex-1 flex flex-col gap-3.5 text-left text-xs">
              {/* Profile card */}
              <div className={`p-3 rounded-xl border ${
                theme === 'dark' ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200'
              }`}>
                <p className="text-[10px] text-slate-500 uppercase font-bold">Motorista</p>
                <p className="font-extrabold text-sm">{currentDriver.nomeCompleto}</p>
                <p className="font-mono text-[10px] text-slate-400 mt-0.5">CPF: {currentDriver.cpf} | Placa: {currentDriver.placa}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Base: {currentDriver.base}</p>
              </div>

              {checkoutSummary.releasedBy && (
                <div className={`p-3 rounded-xl border-2 border-emerald-500/30 text-left ${
                  theme === 'dark' ? 'bg-emerald-950/20 text-emerald-300' : 'bg-emerald-50/70 text-emerald-800'
                }`}>
                  <p className="text-[9px] text-emerald-600 dark:text-emerald-400 uppercase font-black tracking-wider flex items-center gap-1">
                    <CheckCircle className="h-3 w-3" /> Liberação Sem Carga (Liberado Vazio)
                  </p>
                  <p className="font-extrabold text-xs mt-1">
                    Liberado por: <span className="underline">{checkoutSummary.releasedBy}</span>
                  </p>
                </div>
              )}

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className={`p-3 rounded-xl border ${
                  theme === 'dark' ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200'
                }`}>
                  <p className="text-[10px] text-slate-500 font-bold uppercase">Tempo Total</p>
                  <p className="text-base font-black text-blue-500 mt-0.5">{checkoutSummary.journeyDuration}</p>
                </div>
                <div className={`p-3 rounded-xl border ${
                  theme === 'dark' ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200'
                }`}>
                  <p className="text-[10px] text-slate-500 font-bold uppercase">Distância</p>
                  <p className="text-base font-black text-emerald-500 mt-0.5">{checkoutSummary.totalKmTraveled} km</p>
                </div>
              </div>

              {/* Checkpoints Timeline */}
              <div className="flex flex-col gap-2 mt-1">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Linha do Tempo Completa</p>
                
                {(() => {
                  const driverCpsToday = checkpoints
                    .filter(
                      (cp) =>
                        cp.driverCpf === currentDriver.cpf &&
                        new Date(cp.timestamp).toLocaleDateString('pt-BR') === new Date().toLocaleDateString('pt-BR')
                    )
                    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

                  const checkIns = driverCpsToday.filter(c => c.type === 'CHECK_IN');
                  const checkOuts = driverCpsToday.filter(c => c.type === 'CHECK_OUT');

                  return driverCpsToday.map((cp, idx) => {
                    let label = '';
                    let colorClass = '';

                    if (cp.type === 'CHECK_IN') {
                      const isSecond = cp.secondDeparture || checkIns.indexOf(cp) > 0;
                      label = isSecond ? "Inicio Segunda Saída" : "Inicio (Check-In 1ª Saída)";
                      colorClass = "bg-blue-500";
                    } else if (cp.type === 'AGUARDANDO_DEMANDA') {
                      label = "Na Base Aguardando";
                      colorClass = "bg-amber-500";
                    } else if (cp.type === 'CHECK_OUT') {
                      if (cp.releasedBy) {
                        label = "Liberado Vazio";
                        colorClass = "bg-emerald-500";
                      } else {
                        const isLast = checkOuts.indexOf(cp) === checkOuts.length - 1 && checkOuts.length > 1;
                        const isSecond = cp.secondDeparture || checkOuts.indexOf(cp) > 0;
                        if (isLast) {
                          label = "Checkout Final";
                        } else if (isSecond) {
                          label = "Fim Segunda Saída";
                        } else {
                          label = "Fim (Check-Out 1ª Saída)";
                        }
                        colorClass = "bg-red-500";
                      }
                    }

                    const timeStr = new Date(cp.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

                    return (
                      <div key={cp.id} className="flex gap-2.5 items-start">
                        <div className="flex flex-col items-center">
                          <div className={`h-4 w-4 rounded-full ${colorClass} flex items-center justify-center text-[7px] text-white font-black shrink-0 mt-0.5`}>
                            {idx + 1}
                          </div>
                          {idx < driverCpsToday.length - 1 && (
                            <div className={`w-[1px] h-10 mt-0.5 ${theme === 'dark' ? 'bg-slate-805' : 'bg-slate-200'}`} />
                          )}
                        </div>
                        <div>
                          <h4 className="font-bold text-xs">{label} ({timeStr})</h4>
                          {cp.type === 'AGUARDANDO_DEMANDA' ? (
                            <p className="text-[10px] text-slate-400 leading-normal">Fila de espera na base {cp.base} ativada.</p>
                          ) : (
                            <p className="text-[10px] text-slate-400 font-mono">KM: {cp.km} km</p>
                          )}
                          {cp.releasedBy && (
                            <p className="text-[10px] font-bold text-emerald-500 mt-0.5">
                              Liberado Vazio por: {cp.releasedBy}
                            </p>
                          )}
                          {cp.location && (
                            <p className="text-[9px] text-slate-550 font-mono">📍 Lat: {cp.location.latitude.toFixed(4)}, Lng: {cp.location.longitude.toFixed(4)}</p>
                          )}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            <button
              onClick={() => {
                setCheckoutSummary(null);
                onLogout();
              }}
              type="button"
              className="mt-6 w-full py-3 bg-[#0062E6] hover:bg-[#0051c4] text-white text-xs font-bold transition uppercase tracking-wider rounded-xl cursor-pointer shadow-lg font-extrabold"
            >
              Concluir Turno & Sair (OK)
            </button>
          </div>
        )}

        {/* Interactive Camera HUD Overlay */}
        {cameraActive && (
          <div className="absolute inset-0 bg-slate-950 z-40 flex flex-col justify-between p-4 animate-fade-in" id="fullscreen-cam-layout">
            <div className="flex items-center justify-between text-slate-200 pt-3">
              <p className="text-xs font-bold font-mono tracking-widest text-blue-400">
                {cameraMode === 'DEMAND' ? 'CÂMERA DE VERIFICAÇÃO BASE' : 'CÂMERA: FOTO DO HODÔMETRO'}
              </p>
              <button
                onClick={stopCamera}
                className="bg-slate-850 hover:bg-slate-800 text-[11px] text-slate-300 px-3 py-1 rounded-lg transition cursor-pointer font-bold"
              >
                Voltar
              </button>
            </div>

            {/* Video Viewport with custom focus layout */}
            <div className="my-4 flex-1 bg-slate-900 border border-slate-800 rounded-2xl relative overflow-hidden flex items-center justify-center">
              {cameraError ? (
                <div className="p-5 text-center text-slate-400 flex flex-col items-center">
                  <span className="text-amber-500 text-2xl font-bold mb-2">📸</span>
                  <p className="text-xs font-semibold">Câmera indisponível</p>
                  <p className="text-[10px] text-slate-500 mt-2 px-2 max-w-[240px] leading-relaxed">
                    Por favor, verifique se as permissões de câmera estão ativas no seu navegador para realizar a captura da foto.
                  </p>
                </div>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    className="absolute inset-0 w-full h-full object-cover"
                    playsInline
                    muted
                  />
                  
                  {/* High-fidelity Focus Viewfinder HUD overlay */}
                  <div className="absolute inset-0 flex flex-col pointer-events-none select-none z-10">
                    {/* Top Dim Layer with instruction */}
                    <div className="flex-1 bg-slate-950/60 flex flex-col justify-end items-center pb-3">
                      <span className={`text-[9px] font-black tracking-widest px-2.5 py-1 rounded-full uppercase shadow-md animate-pulse ${
                        cameraMode === 'ODOMETER' ? 'bg-emerald-500 text-slate-950' : 'bg-cyan-500 text-slate-950'
                      }`}>
                        {cameraMode === 'ODOMETER' ? 'Foco do Painel' : 'Enquadramento do Veículo'}
                      </span>
                    </div>

                    {/* Middle Row with cutout - Increased height for larger framing */}
                    <div className="h-80 sm:h-[360px] flex">
                      {/* Left Dim Layer - Narrower to make cutout wider */}
                      <div className="w-3 sm:w-6 bg-slate-950/60" />

                      {/* Cutout area with corner highlights */}
                      <div className="flex-1 relative flex items-center justify-center">
                        {cameraMode === 'ODOMETER' ? (
                          <div className="absolute inset-0 border-2 border-emerald-500/80 rounded-2xl shadow-[0_0_30px_rgba(16,185,129,0.5)] bg-emerald-950/5 flex flex-col justify-between overflow-hidden">
                            {/* Dashboard Odometer Viewfinder */}
                            {/* Retro tech corners */}
                            <div className="absolute -top-1.5 -left-1.5 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg" />
                            <div className="absolute -top-1.5 -right-1.5 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg" />
                            <div className="absolute -bottom-1.5 -left-1.5 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg" />
                            <div className="absolute -bottom-1.5 -right-1.5 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-lg" />

                            {/* Left and Right Gauge arcs to simulate cockpit feeling */}
                            <div className="absolute -left-10 top-1/2 -translate-y-1/2 w-20 h-20 border-2 border-emerald-500/20 rounded-full border-r-transparent pointer-events-none" />
                            <div className="absolute -right-10 top-1/2 -translate-y-1/2 w-20 h-20 border-2 border-emerald-500/20 rounded-full border-l-transparent pointer-events-none" />

                            {/* Info text at the top of the box */}
                            <div className="w-full text-center pt-2 bg-gradient-to-b from-slate-950/80 to-transparent">
                              <span className="text-[9px] font-black tracking-widest text-emerald-400 drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.9)] uppercase">
                                Alinhamento do Hodômetro
                              </span>
                            </div>

                            {/* Centered Odometer Digit Slots simulator */}
                            <div className="flex flex-col items-center justify-center gap-1.5 px-4 my-auto">
                              {/* Odometer Roll Grid */}
                              <div className="flex items-center gap-1 bg-slate-950/90 p-1.5 rounded-lg border border-emerald-500/30 shadow-inner">
                                {[1, 2, 3, 4, 5, 6].map((i) => (
                                  <div key={i} className="w-5 h-8 border border-emerald-500/30 rounded flex items-center justify-center relative bg-gradient-to-b from-slate-900 to-slate-950 overflow-hidden">
                                    {/* Tick mark line in middle */}
                                    <div className="absolute inset-x-0 top-1/2 h-[1px] bg-emerald-500/20" />
                                    {/* Dummy number lines to guide */}
                                    <span className="text-[10px] font-mono text-emerald-400/40 select-none">-</span>
                                  </div>
                                ))}
                                {/* Decimals or KM label */}
                                <div className="w-6 h-8 bg-emerald-500 text-slate-950 rounded flex items-center justify-center font-mono font-black text-xs">
                                  KM
                                </div>
                              </div>
                              <span className="text-[8px] font-bold text-slate-300 tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] text-center">
                                Enquadre os números pretos e vermelhos do painel
                              </span>
                            </div>

                            {/* Laser scanning line */}
                            <div className="absolute left-0 right-0 h-[1.5px] bg-emerald-400/85 shadow-[0_0_10px_rgba(16,185,129,0.8)] top-1/2 -translate-y-1/2 animate-bounce" />

                            {/* Bottom instruction bar */}
                            <div className="w-full text-center pb-2 bg-gradient-to-t from-slate-950/80 to-transparent">
                              <span className="text-[8px] font-medium text-emerald-300 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
                                Evite reflexos de luz direta no vidro do painel
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="absolute inset-0 border-2 border-cyan-500/80 rounded-2xl shadow-[0_0_30px_rgba(6,182,212,0.5)] bg-cyan-950/5 flex flex-col justify-between overflow-hidden">
                            {/* Vehicle Base Viewfinder */}
                            <div className="absolute -top-1.5 -left-1.5 w-6 h-6 border-t-4 border-l-4 border-cyan-400 rounded-tl-lg" />
                            <div className="absolute -top-1.5 -right-1.5 w-6 h-6 border-t-4 border-r-4 border-cyan-400 rounded-tr-lg" />
                            <div className="absolute -bottom-1.5 -left-1.5 w-6 h-6 border-b-4 border-l-4 border-cyan-400 rounded-bl-lg" />
                            <div className="absolute -bottom-1.5 -right-1.5 w-6 h-6 border-b-4 border-r-4 border-cyan-400 rounded-br-lg" />

                            {/* Top title */}
                            <div className="w-full text-center pt-2 bg-gradient-to-b from-slate-950/80 to-transparent">
                              <span className="text-[9px] font-black tracking-widest text-cyan-400 drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.9)] uppercase">
                                Enquadramento do Veículo + Base
                              </span>
                            </div>

                            {/* Center vehicle / environment silhouette */}
                            <div className="relative flex-1 flex flex-col items-center justify-center">
                              {/* Beautiful dynamic CSS layout of a truck or vehicle silhouette front */}
                              <svg className="w-16 h-16 text-cyan-500/35 animate-pulse" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124l-.17-2.707a1.95 1.95 0 0 0-1.903-1.829l-3.232-.046m-9.453 0H21m-10.5 0v-4.5c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v4.5m-6-4.5h6" />
                              </svg>
                              
                              <div className="absolute bottom-2 inset-x-4 border-t border-dashed border-cyan-500/40 flex items-center justify-between text-[7px] text-cyan-400/60 font-mono tracking-widest uppercase">
                                <span>[ Linha do Chão ]</span>
                                <span>[ Solo ]</span>
                              </div>
                            </div>

                            {/* Central guidelines */}
                            <div className="absolute inset-x-8 inset-y-6 border border-dashed border-cyan-500/20 rounded pointer-events-none flex items-center justify-center">
                              <div className="w-10 h-[1px] bg-cyan-400/30" />
                              <div className="h-10 w-[1px] bg-cyan-400/30" />
                            </div>

                            {/* Bottom bar */}
                            <div className="w-full text-center pb-2 bg-gradient-to-t from-slate-950/80 to-transparent">
                              <span className="text-[8px] font-bold text-slate-300 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
                                Mostre a placa do veículo e a identificação do pátio
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Right Dim Layer - Narrower to match the left side and make cutout wider */}
                      <div className="w-3 sm:w-6 bg-slate-950/60" />
                    </div>

                    {/* Bottom Dim Layer */}
                    <div className="flex-1 bg-slate-950/60 flex flex-col items-center pt-4 px-4 text-center">
                      <p className="text-[10px] font-bold text-cyan-300 bg-slate-950/60 px-3 py-1.5 rounded-lg border border-cyan-500/10 shadow-lg">
                        {cameraMode === 'ODOMETER'
                          ? 'Aproxime bem o celular para que os números fiquem grandes e nítidos.'
                          : 'Mostre o veículo enquadrado com o pátio da base ao fundo.'}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Camera Actions controls */}
            <div className="flex flex-col gap-2.5 pb-4">
              {!cameraError && (
                <button
                  onClick={capturePhotoFromVideo}
                  className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-750 text-white font-bold text-xs shadow-lg uppercase cursor-pointer animate-pulse"
                >
                  📸 Capturar Foto Real
                </button>
              )}
            </div>
          </div>
        )}

        {/* App Shell header */}
        <div className={`border-b pt-7 pb-3.5 px-4 flex items-center justify-between shrink-0 transition-colors ${
          theme === 'dark' ? 'bg-slate-950 border-slate-850 text-slate-200' : 'bg-slate-100 border-slate-250 text-slate-900'
        }`}>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <div className="flex flex-col">
              <span className={`text-[8px] font-bold uppercase tracking-widest leading-none ${
                theme === 'dark' ? 'text-slate-500' : 'text-slate-500'
              }`}>Motorista</span>
              <span className="text-[11px] font-bold truncate max-w-[120px]">{currentDriver.nomeCompleto}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Theme inline switch icon */}
            <button
              onClick={onToggleTheme}
              type="button"
              className={`p-1.5 rounded transition flex items-center justify-center cursor-pointer ${
                theme === 'dark' ? 'hover:bg-slate-850 text-amber-400' : 'hover:bg-slate-200 text-amber-600'
              }`}
              title={theme === 'dark' ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              onClick={onLogout}
              className={`p-1.5 rounded transition cursor-pointer ${
                theme === 'dark' ? 'text-slate-400 hover:text-red-400 hover:bg-slate-850' : 'text-slate-500 hover:text-red-600 hover:bg-slate-200'
              }`}
              title="Sair do App"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Content Area - Scrollable */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 text-left">
          {/* Company branding inside mobile app */}
          <Logo size="sm" className="mb-1" />

          {submitSuccessMsg && !hasActiveCheckIn && (
            <div className={`border text-xs p-3 rounded-xl animate-fade-in flex items-start gap-2 ${
              theme === 'dark' ? 'bg-emerald-950/40 border-emerald-900/40 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}>
              <CheckCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{submitSuccessMsg}</span>
            </div>
          )}

          {submitError && (
            <div className={`border text-xs p-3 rounded-xl animate-fade-in ${
              theme === 'dark' ? 'bg-red-950/40 border-red-900/40 text-red-400' : 'bg-red-50 border-red-200 text-red-800'
            }`}>
              {submitError}
            </div>
          )}

          {/* IDENTITY CARD */}
          <div className={`rounded-2xl border overflow-hidden transition-colors ${
            theme === 'dark' ? 'bg-slate-950 border-slate-850' : 'bg-slate-50 border-slate-250'
          }`}>
            <div className={`px-3.5 py-1.5 border-b flex items-center justify-between ${
              theme === 'dark' ? 'bg-slate-900/60 border-slate-850' : 'bg-slate-100 border-slate-200'
            }`}>
              <span className={`text-[9px] font-bold uppercase tracking-wider ${
                theme === 'dark' ? 'text-slate-400' : 'text-slate-600'
              }`}>Identificação</span>
              <span className="bg-[#0062E6] text-[8px] text-white font-extrabold px-1.5 py-0.5 rounded font-mono uppercase tracking-widest">Veículo</span>
            </div>
            
            <div className="p-3 grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className={`text-[10px] ${theme === 'dark' ? 'text-slate-500' : 'text-slate-500'}`}>Placa</p>
                <p className={`font-mono text-sm font-bold mt-0.5 ${
                  theme === 'dark' ? 'text-slate-200' : 'text-slate-800'
                }`}>{currentDriver.placa}</p>
              </div>
              <div>
                <p className={`text-[10px] ${theme === 'dark' ? 'text-slate-500' : 'text-slate-500'}`}>Base</p>
                <p className={`text-xs font-bold mt-0.5 ${
                  theme === 'dark' ? 'text-slate-200' : 'text-slate-800'
                }`}>{currentDriver.base}</p>
              </div>
            </div>
          </div>

          {/* RENDER DYNAMIC OPERATIONAL STATE LAYOUTS */}

          {/* PATH 1: DRIVER OFF-DUTY (REQUIRES CHECK-IN) */}
          {sessionStep === 'CHECK_IN' ? (
            <div className="flex flex-col gap-4 animate-fade-in" id="mobile-checkin-layout">
              <div className={`border rounded-2xl p-4 flex flex-col gap-3.5 transition-colors ${
                theme === 'dark' ? 'bg-blue-950/10 border-blue-900/30' : 'bg-blue-50/40 border-blue-200'
              }`}>
                <div className="flex items-center gap-1.5">
                  <Truck className="h-5 w-5 text-blue-500" />
                  <h4 className={`text-sm font-extrabold ${theme === 'dark' ? 'text-slate-100' : 'text-slate-800'}`}>Iniciar Nova Jornada</h4>
                </div>
                
                {/* KM Input */}
                <div className="flex flex-col gap-1.5">
                  <label className={`text-xs font-semibold ${
                    theme === 'dark' ? 'text-slate-400' : 'text-slate-650'
                  }`} htmlFor="field-km-inicial">Digitar KM Inicial *</label>
                  <input
                    type="number"
                    id="field-km-inicial"
                    placeholder="Ex: 12450"
                    value={kmValue}
                    onChange={(e) => setKmValue(e.target.value)}
                    className={`w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 transition font-mono border ${
                      theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-250' : 'bg-white border-slate-250 text-slate-900'
                    }`}
                  />
                </div>

                {/* Photo Trigger */}
                <div className="flex flex-col gap-1.5">
                  <label className={`text-xs font-semibold ${
                    theme === 'dark' ? 'text-slate-400' : 'text-slate-650'
                  }`} htmlFor="btn-camera-odometer-checkin">Foto do Hodômetro (Painel) *</label>
                  
                  {capturedPhoto ? (
                    <div className={`relative rounded-xl border overflow-hidden aspect-[4/3] flex items-center justify-center ${
                      theme === 'dark' ? 'bg-slate-950 border-slate-850' : 'bg-slate-200 border-slate-300'
                    }`}>
                      <img src={capturedPhoto} alt="Odometer" className="w-full h-full object-cover" />
                      <button
                        onClick={() => setCapturedPhoto('')}
                        type="button"
                        className="absolute top-2 right-2 bg-black/80 hover:bg-black text-[10px] text-red-400 px-2.5 py-1 rounded-md transition cursor-pointer"
                      >
                        Refazer
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      id="btn-camera-odometer-checkin"
                      onClick={() => startCamera('ODOMETER')}
                      className={`w-full p-5 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition group cursor-pointer ${
                        theme === 'dark'
                          ? 'border-slate-800 bg-slate-900/40 text-slate-300 hover:border-blue-500 hover:bg-slate-900/80'
                          : 'border-slate-300 bg-slate-50 text-slate-700 hover:border-blue-500 hover:bg-slate-100'
                      }`}
                    >
                      <Camera className="h-5 w-5 text-blue-500 group-hover:scale-110 transition-transform" />
                      <div className="text-center">
                        <span className={`text-[11px] font-bold block ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>Tirar Foto do Hodômetro</span>
                        <span className={`text-[9px] block mt-0.5 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-450'}`}>Clique para abrir a câmera</span>
                      </div>
                    </button>
                  )}
                </div>

                {/* Option "Segunda saída" */}
                <div className={`border rounded-xl p-3 flex items-center justify-between ${
                  theme === 'dark' ? 'bg-slate-950 border-slate-850' : 'bg-slate-100 border-slate-200'
                }`}>
                  <div className="flex flex-col">
                    <span className={`text-xs font-bold ${theme === 'dark' ? 'text-slate-300' : 'text-slate-800'}`}>Segunda Saída</span>
                    <span className={`text-[9px] ${theme === 'dark' ? 'text-slate-500' : 'text-slate-500'}`}>Marcar caso seja o segundo turno diário</span>
                  </div>
                  <input
                    type="checkbox"
                    id="chk-segunda-saida"
                    checked={secondDeparture}
                    onChange={(e) => setSecondDeparture(e.target.checked)}
                    className="h-5 w-5 rounded border-slate-400 bg-slate-950 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Master Trigger Check-In Button */}
              <button
                onClick={() => handleCheckpointSubmit('CHECK_IN')}
                id="btn-master-checkin"
                className="w-full mt-2 py-4 bg-[#0062E6] hover:bg-[#0051c4] active:scale-95 transition-all text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl shadow-lg border-b-4 border-blue-800 flex items-center justify-center gap-2 cursor-pointer"
                style={{ height: '48px' }}
              >
                <CheckCircle className="h-4.5 w-4.5" />
                <span>CONFIRMAR CHECK-IN OPERACIONAL</span>
              </button>
            </div>
          ) : (
            /* PATH 2: DRIVER ON-DUTY (SEQUENTIAL CHECK-OUT THEN WAITING FOR DEMAND) */
            <div className="flex flex-col gap-4 animate-fade-in" id="mobile-duty-stepper-layout">
              
              {/* Active Duty Progress Stepper */}
              <div className={`grid grid-cols-3 gap-1 p-1 rounded-xl border text-[10px] font-bold transition-colors ${
                theme === 'dark' ? 'bg-slate-950/80 border-slate-850' : 'bg-slate-55 border-slate-250'
              }`}>
                <div className="flex flex-col items-center justify-center py-1 text-emerald-500">
                  <span className="flex items-center gap-0.5"><CheckCircle className="h-3 w-3 text-emerald-500" /> 1. Check-In</span>
                  <span className={`text-[8px] font-mono ${theme === 'dark' ? 'text-slate-500' : 'text-slate-500'}`}>Realizado</span>
                </div>
                
                <div className={`flex flex-col items-center justify-center rounded-lg py-1 px-1 border transition-colors ${
                  sessionStep === 'CHECK_OUT'
                    ? theme === 'dark'
                      ? 'bg-[#0062E6]/20 text-blue-400 border-[#0062E6]/40'
                      : 'bg-blue-100 text-blue-800 border-blue-300'
                    : 'text-emerald-500 border-transparent'
                }`}>
                  <span className="flex items-center gap-0.5">
                    {sessionStep === 'DEMAND' ? <CheckCircle className="h-3 w-3 text-emerald-500" /> : null}
                    2. Check-Out
                  </span>
                  <span className={`text-[8px] font-mono ${theme === 'dark' ? 'text-slate-500' : 'text-slate-450'}`}>
                    {sessionStep === 'DEMAND' ? 'Finalizado ✓' : 'Em aberto'}
                  </span>
                </div>

                <div className={`flex flex-col items-center justify-center rounded-lg py-1 px-1 border transition-colors ${
                  sessionStep === 'DEMAND'
                    ? theme === 'dark'
                      ? 'bg-[#0062E6]/20 text-blue-400 border-[#0062E6]/40'
                      : 'bg-blue-100 text-blue-800 border-blue-300'
                    : 'text-slate-400 border-transparent'
                }`}>
                  <span>3. Demanda</span>
                  <span className={`text-[8px] font-mono ${theme === 'dark' ? 'text-slate-550' : 'text-slate-500'}`}>
                    {sessionStep === 'DEMAND' ? 'Espere na Base' : 'Bloqueado'}
                  </span>
                </div>
              </div>

              {/* DYNAMIC SCREEN CONTENT BASED ON SEQUENCE */}
              {sessionStep === 'DEMAND' ? (
                <div className="flex flex-col gap-4 animate-fade-in" id="mobile-waiting-demand-page">
                  {/* Summary of checkout */}
                  <div className={`border rounded-2xl p-3 flex items-center gap-3 transition-colors ${
                    theme === 'dark' ? 'bg-emerald-950/10 border-emerald-900/30' : 'bg-emerald-50/80 border-emerald-200'
                  }`}>
                    <div className={`h-8 w-8 rounded-lg flex items-center justify-center font-bold font-mono text-xs ${
                      theme === 'dark' ? 'bg-emerald-900/30 text-emerald-400' : 'bg-emerald-100 text-emerald-700'
                    }`}>
                      CO
                    </div>
                    <div className="text-xs">
                      <p className={`font-bold ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-800'}`}>Check-Out Realizado!</p>
                      <p className={`text-[10px] font-mono mt-0.5 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                        Veículo liberado e KM registrado.
                      </p>
                    </div>
                  </div>

                  {/* Dedicated waiting card */}
                  <div className={`border rounded-2xl p-4 flex flex-col gap-3.5 transition-all ${
                    theme === 'dark' ? 'bg-slate-950 border-slate-850' : 'bg-slate-50 border-slate-250'
                  }`}>
                    <div className={`flex items-center gap-1.5 border-b pb-2 ${theme === 'dark' ? 'border-slate-850' : 'border-slate-200'}`}>
                      <div className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                      <h4 className={`text-xs font-bold uppercase tracking-widest ${theme === 'dark' ? 'text-slate-350' : 'text-slate-700'}`}>3. Aguardando Demanda na Base</h4>
                    </div>

                    {/* Operational explanation */}
                    <div className={`border p-3 rounded-xl text-xs leading-relaxed ${
                      theme === 'dark' ? 'bg-amber-950/10 border-amber-900/35 text-amber-200/90' : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}>
                      <p className="font-bold mb-1">Entrar na Fila de Frete Físico</p>
                      Se você vai permanecer estacionado na base aguardando novos carregamentos ou fretes futuros, faça a comprovação por foto do pátio para ativar sua posição preferencial na fila.
                    </div>

                    <div className="flex flex-col gap-3.5">
                      <div className="flex flex-col gap-1.5">
                        <label className={`text-xs font-semibold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`} htmlFor="btn-waiting-demand">
                          Registrar Presença na Base (Foto)
                        </label>
                        
                        {capturedPhoto ? (
                          <div className={`relative rounded-xl border overflow-hidden aspect-[4/3] flex items-center justify-center ${
                            theme === 'dark' ? 'bg-slate-900 border-slate-850' : 'bg-white border-slate-350'
                          }`}>
                            <img src={capturedPhoto} alt="Base Check" className="w-full h-full object-cover" />
                            <button
                              onClick={() => setCapturedPhoto('')}
                              type="button"
                              className="absolute top-2 right-2 bg-black/80 hover:bg-black text-[10px] text-red-400 px-2.5 py-1 rounded-md transition cursor-pointer"
                            >
                              Refazer
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            id="btn-waiting-demand"
                            onClick={() => startCamera('DEMAND')}
                            className={`w-full p-5 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition group cursor-pointer ${
                              theme === 'dark'
                                ? 'border-slate-800 bg-slate-900/30 text-slate-300 hover:border-blue-500 hover:bg-slate-900/80'
                                : 'border-slate-300 bg-white text-slate-700 hover:border-blue-500 hover:bg-slate-50'
                            }`}
                          >
                            <Camera className="h-5 w-5 text-amber-500 group-hover:scale-110 transition-transform" />
                            <div className="text-center">
                              <span className={`text-[11px] font-bold block ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>Tirar Foto do Pátio / Base</span>
                              <span className={`text-[9px] block mt-0.5 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-450'}`}>Clique para comprovação presencial</span>
                            </div>
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCheckpointSubmit('AGUARDANDO_DEMANDA')}
                        disabled={!capturedPhoto}
                        className="w-full py-3.5 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-slate-950 font-extrabold text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-1.5 shadow-md active:scale-95 cursor-pointer"
                      >
                        <CheckCircle className="h-4 w-4" />
                        <span>REGISTRAR ENTRADA EM ESPERA</span>
                      </button>

                      {/* Explicit Conclude Shift shortcut key */}
                      <div className={`mt-2 border-t pt-3 flex flex-col items-center justify-center gap-1.5 ${
                        theme === 'dark' ? 'border-slate-900' : 'border-slate-200'
                      }`}>
                        <button
                          type="button"
                          onClick={() => {
                            setConcludeDirectlyFromCheckout(false);
                            setShowConcludeConfirmation(true);
                          }}
                          className="w-full py-2.5 border border-red-500 hover:bg-red-500/10 text-red-500 text-xs font-extrabold uppercase rounded-xl transition cursor-pointer"
                        >
                          Concluir Turno
                        </button>
                        <span className={`text-[9px] italic text-center ${theme === 'dark' ? 'text-slate-500' : 'text-slate-450'}`}>
                          Clique para finalizar o turno e ver o resumo de check-out.
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* CHECK-OUT SCREEN CONTENT (STEP 2 IN OPERATIONAL FLOW) */
                <div className="flex flex-col gap-4 animate-fade-in" id="mobile-checkout-page">
                  {/* Summary of check-in */}
                  <div className={`border rounded-2xl p-3 flex items-center gap-3 transition-colors ${
                    theme === 'dark' ? 'bg-blue-950/10 border-blue-900/30' : 'bg-blue-50/50 border-blue-200'
                  }`}>
                    <div className={`h-8 w-8 rounded-lg flex items-center justify-center font-bold font-mono text-xs ${
                      theme === 'dark' ? 'bg-blue-900/30 text-blue-400' : 'bg-blue-100 text-blue-700'
                    }`}>
                      CI
                    </div>
                    <div className="text-xs">
                      <p className={`font-bold ${theme === 'dark' ? 'text-blue-400' : 'text-blue-800'}`}>Jornada Ativa na Base</p>
                      <p className={`text-[10px] font-mono mt-0.5 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-650'}`}>
                        KM de Check-In: {activeCheckInLog?.km} km
                      </p>
                    </div>
                  </div>

                  {/* CHECK-OUT INPUT CARD */}
                  <div className={`border rounded-2xl p-4 flex flex-col gap-3.5 transition-colors ${
                    theme === 'dark' ? 'bg-slate-950 border-slate-850' : 'bg-slate-50 border-slate-250'
                  }`}>
                    <div className={`flex items-center gap-1.5 border-b pb-2 ${theme === 'dark' ? 'border-slate-850' : 'border-slate-200'}`}>
                      <div className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
                      <h4 className={`text-xs font-bold uppercase tracking-widest ${theme === 'dark' ? 'text-slate-350' : 'text-slate-700'}`}>2. Encerramento (Check-Out)</h4>
                    </div>

                    {/* Final KM input */}
                    <div className="flex flex-col gap-1.5">
                      <label className={`text-xs font-semibold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-650'}`} htmlFor="field-km-final">
                        Digitar KM Final *
                      </label>
                      <input
                        type="number"
                        id="field-km-final"
                        placeholder={`Maior ou igual a ${activeCheckInLog?.km ?? 0}`}
                        value={kmValue}
                        onChange={(e) => setKmValue(e.target.value)}
                        className={`w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 transition font-mono border ${
                          theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-250 text-slate-900'
                        }`}
                      />
                    </div>

                    {/* Camera Trigger */}
                    <div className="flex flex-col gap-1.5">
                      <label className={`text-xs font-semibold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-650'}`} htmlFor="btn-camera-odometer-checkout">
                        Foto do Hodômetro Final *
                      </label>
                      
                      {capturedPhoto ? (
                        <div className={`relative rounded-xl border overflow-hidden aspect-[4/3] flex items-center justify-center ${
                          theme === 'dark' ? 'bg-slate-900 border-slate-850' : 'bg-white border-slate-300'
                        }`}>
                          <img src={capturedPhoto} alt="Odometer Final" className="w-full h-full object-cover" />
                          <button
                            onClick={() => setCapturedPhoto('')}
                            type="button"
                            className="absolute top-2 right-2 bg-black/80 hover:bg-black text-[10px] text-red-400 px-2.5 py-1 rounded-md transition cursor-pointer"
                          >
                            Refazer
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          id="btn-camera-odometer-checkout"
                          onClick={() => startCamera('ODOMETER')}
                          className={`w-full p-5 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition group cursor-pointer ${
                            theme === 'dark'
                              ? 'border-slate-800 bg-slate-900/30 text-slate-300 hover:border-blue-500 hover:bg-slate-900/80'
                              : 'border-slate-300 bg-white text-slate-700 hover:border-blue-500 hover:bg-slate-50'
                          }`}
                        >
                          <Camera className="h-5 w-5 text-blue-500 group-hover:scale-110 transition-transform" />
                          <div className="text-center">
                            <span className={`text-[11px] font-bold block ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>Tirar Foto do Hodômetro Final</span>
                            <span className={`text-[9px] block mt-0.5 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-450'}`}>Clique para abrir a câmera</span>
                          </div>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Master Checkout Button */}
                  <button
                    type="button"
                    onClick={() => handleCheckpointSubmit('CHECK_OUT')}
                    id="btn-master-checkout"
                    className="w-full mt-2 py-4 bg-red-600 hover:bg-red-700 active:scale-95 transition-all text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl shadow-lg border-b-4 border-red-800 flex items-center justify-center gap-2 cursor-pointer"
                    style={{ height: '48px' }}
                  >
                    <LogOut className="h-4.5 w-4.5" />
                    <span>REGISTRAR CHECK-OUT VEÍCULO</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer / Operating system notch */}
        <div className={`h-5 flex items-center justify-center py-2 shrink-0 border-t ${
          theme === 'dark' ? 'bg-slate-950 border-slate-900' : 'bg-slate-100 border-slate-250'
        }`}>
          <div className="w-28 h-1 rounded-full bg-slate-400" />
        </div>
      </div>
    </div>
  );
}
