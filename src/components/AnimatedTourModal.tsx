import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, X, ChevronRight, ChevronLeft, Shield, Smartphone, Clock, AlertTriangle, FileSpreadsheet, CheckCircle2, PlayCircle, MapPin, Camera } from 'lucide-react';

interface AnimatedTourModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: 'light' | 'dark';
}

interface TourStep {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  colorClass: string;
  badge: string;
  description: string;
  highlights: string[];
}

export default function AnimatedTourModal({ isOpen, onClose, theme }: AnimatedTourModalProps) {
  const [currentStep, setCurrentStep] = useState(0);

  if (!isOpen) return null;

  const steps: TourStep[] = [
    {
      title: 'Visão Global Corporativa',
      subtitle: 'Controle centralizado de frotas e bases operacionais',
      icon: <Shield className="h-8 w-8 text-indigo-500" />,
      colorClass: 'from-indigo-500/20 via-indigo-500/5 to-transparent border-indigo-500/30',
      badge: 'Torre de Controle',
      description: 'O FiveLog integra todas as filiais (ex: CGH, BSB, VCP) em um único painel inteligente em tempo real, eliminando planilhas manuais isoladas e atrasos na comunicação operacional.',
      highlights: [
        'Sincronização instantânea entre computadores e celulares no campo',
        'Filtro rápido por base operacional e status do motorista',
        'Indicadores de jornada e alertas críticos na tela inicial'
      ]
    },
    {
      title: 'Registro Antifraude via GPS',
      subtitle: 'Check-In e Check-Out validados com foto de hodômetro',
      icon: <Camera className="h-8 w-8 text-blue-500" />,
      colorClass: 'from-blue-500/20 via-blue-500/5 to-transparent border-blue-500/30',
      badge: 'Auditoria IA',
      description: 'Na 1ª e 2ª saída de cada jornada, o motorista captura a foto do painel do caminhão pelo celular. A Inteligência Artificial analisa os dígitos e geolocaliza a operação.',
      highlights: [
        'Captura de coordenadas GPS exatas no momento do registro',
        'Marcação automática de data, hora e quilometragem rodada',
        'Cálculo automático de KM percorrido entre check-in e check-out'
      ]
    },
    {
      title: 'Fila de Demanda na Base',
      subtitle: 'Gestão organizada por ordem de chegada (Aguardando)',
      icon: <Clock className="h-8 w-8 text-amber-500" />,
      colorClass: 'from-amber-500/20 via-amber-500/5 to-transparent border-amber-500/30',
      badge: 'Fila Inteligente',
      description: 'Posicionada estrategicamente entre a 1ª saída e a 2ª saída, a coluna de Fila (Aguardando) monitora o tempo exato em que o motorista permanece disponível na base aguardando nova carga.',
      highlights: [
        'Cronômetro de tempo de espera em tempo real na base',
        'Organização automática por ordem de prioridade e chegada',
        'Foto comprobatória de presença no pátio da unidade'
      ]
    },
    {
      title: 'Alertas Inteligentes de KM',
      subtitle: 'Detecção automática de divergências e saltos de hodômetro',
      icon: <AlertTriangle className="h-8 w-8 text-rose-500" />,
      colorClass: 'from-rose-500/20 via-rose-500/5 to-transparent border-rose-500/30',
      badge: 'Segurança & Auditoria',
      description: 'Se houver inconsistência na digitação do hodômetro ou salto suspeito na quilometragem do veículo, o sistema destaca a linha em alerta para auditoria imediata da base.',
      highlights: [
        'Notificação visual no painel do gestor sobre divergências',
        'Histórico imutável de edições com carimbo de usuário',
        'Proteção contra erros de digitação e fraudes de combustível'
      ]
    },
    {
      title: 'Planilhas Operacionais 360°',
      subtitle: 'Exportação avançada para Excel e CSV com filtros dinámicos',
      icon: <FileSpreadsheet className="h-8 w-8 text-emerald-500" />,
      colorClass: 'from-emerald-500/20 via-emerald-500/5 to-transparent border-emerald-500/30',
      badge: 'Relatórios Gerenciais',
      description: 'Todas as jornadas consolidadas com colunas estruturadas perfeitamente alinhadas: Check-In 1 ➔ Check-Out 1 ➔ Fila (Aguardando) ➔ Check-In 2 ➔ Check-Out 2 ➔ Totais.',
      highlights: [
        'Busca rápida por coluna (Base, Motorista, Placa ou Data)',
        'Exportação direta compatível com Microsoft Excel e sistemas ERP',
        'Cálculo consolidado de KM Total Diário e Tempo de Jornada'
      ]
    }
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onClose();
      setCurrentStep(0);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const stepData = steps[currentStep];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className={`w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl border flex flex-col ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header Bar */}
        <div className={`px-6 py-4 flex items-center justify-between border-b ${
          theme === 'dark' ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-500 animate-pulse">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight">Tour Animado de Funcionalidades</h2>
              <p className="text-[11px] text-slate-400">Conheça o fluxo inteligente do FiveLog</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body / Slide Area */}
        <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between min-h-[380px] relative overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-5"
            >
              {/* Badge & Step Counter */}
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/10 text-blue-500 border border-blue-500/20 font-mono">
                  {stepData.badge}
                </span>
                <span className="text-xs font-mono text-slate-400">
                  Passo {currentStep + 1} de {steps.length}
                </span>
              </div>

              {/* Title Card */}
              <div className={`p-6 rounded-2xl bg-gradient-to-br border flex items-start gap-4 shadow-lg ${stepData.colorClass}`}>
                <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 shadow-md shrink-0 border border-slate-200/20 dark:border-slate-800">
                  {stepData.icon}
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="text-xl font-extrabold tracking-tight">{stepData.title}</h3>
                  <p className="text-xs font-medium text-slate-400">{stepData.subtitle}</p>
                </div>
              </div>

              {/* Description */}
              <p className={`text-sm leading-relaxed ${theme === 'dark' ? 'text-slate-300' : 'text-slate-650'}`}>
                {stepData.description}
              </p>

              {/* Highlights List */}
              <div className="flex flex-col gap-2.5 mt-1">
                {stepData.highlights.map((item, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + idx * 0.08 }}
                    className="flex items-center gap-2.5 text-xs font-semibold"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span className={theme === 'dark' ? 'text-slate-200' : 'text-slate-700'}>{item}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer Navigation */}
        <div className={`px-6 sm:px-8 py-4 border-t flex items-center justify-between gap-4 ${
          theme === 'dark' ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}>
          {/* Dot Indicators */}
          <div className="flex items-center gap-2">
            {steps.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setCurrentStep(i)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  i === currentStep
                    ? 'w-6 bg-blue-500'
                    : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400 dark:hover:bg-slate-600'
                }`}
                title={`Ir para passo ${i + 1}`}
              />
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentStep === 0}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                theme === 'dark'
                  ? 'bg-slate-800 text-slate-300 hover:bg-slate-750'
                  : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
              }`}
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Anterior</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-[#0062E6] hover:bg-[#005bc4] active:scale-95 text-white shadow-md transition flex items-center gap-1.5 cursor-pointer"
            >
              <span>{currentStep === steps.length - 1 ? 'Concluir Tour' : 'Próximo'}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
