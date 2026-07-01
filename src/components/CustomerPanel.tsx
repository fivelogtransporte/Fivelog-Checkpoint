/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Driver, CheckpointLog, BaseCode, ClientUser } from '../types';
import { getBaseName, BASE_LIST, formatDateTime } from '../utils';
import Logo from './Logo';
import MapContainer from './MapContainer';
import { 
  ArrowLeft, 
  Search, 
  MapPin, 
  Calendar, 
  Filter, 
  Eye, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  Navigation,
  FileText,
  FileSpreadsheet,
  TrendingUp,
  SlidersHorizontal,
  X,
  Share2,
  Copy,
  ExternalLink,
  Compass,
  Camera,
  Plus,
  Minus,
  LogOut,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface CustomerPanelProps {
  drivers: Driver[];
  checkpoints: CheckpointLog[];
  onBackToLanding: () => void;
  onUpdateDriver: (driver: Driver) => void;
  theme?: 'light' | 'dark';
  onAddCheckpoint?: (log: CheckpointLog) => void;
  currentClient?: ClientUser | null;
}

export default function CustomerPanel({
  drivers,
  checkpoints,
  onBackToLanding,
  onUpdateDriver,
  theme = 'light',
  onAddCheckpoint,
  currentClient
}: CustomerPanelProps) {
  // Live ticking timer for rolling clock time elapsed
  const [currentTime, setCurrentTime] = useState(Date.now());
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const formatJourneyDuration = (startIso: string, endIso?: string) => {
    const start = new Date(startIso).getTime();
    const end = endIso ? new Date(endIso).getTime() : currentTime;
    const diffMs = end - start;
    if (diffMs <= 0) return '0 min';
    
    const totalMinutes = Math.floor(diffMs / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins} min`;
  };

  // Journey tracking interface for grouped checkpoints
  interface Journey {
    id: string;
    driverCpf: string;
    driverNome: string;
    driverPlaca: string;
    base: string;
    checkIn?: CheckpointLog;
    waiting?: CheckpointLog;
    checkOut?: CheckpointLog;
    isCompleted: boolean;
    date: string; // YYYY-MM-DD
    activeStatus?: 'EM_ANDAMENTO' | 'AGUARDANDO_BASE' | 'SEGUNDA_SAIDA' | 'CONCLUIDO';
    allCps?: CheckpointLog[];
  }

  // Filter States
  const [searchName, setSearchName] = useState('');
  const [selectedBase, setSelectedBase] = useState<string>('TODAS');
  const [selectedStatus, setSelectedStatus] = useState<string>('TODOS');
  const [selectedType, setSelectedType] = useState<string>('TODOS');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Tab State
  const [activeTab, setActiveTab] = useState<'realtime' | 'history' | 'spreadsheet'>('realtime');
  const [historyPage, setHistoryPage] = useState(1);
  const HISTORIES_PER_PAGE = 9;

  useEffect(() => {
    setHistoryPage(1);
  }, [searchName, selectedBase, startDate, endDate, activeTab]);

  // Selected Journey detail view modal
  const [inspectJourney, setInspectJourney] = useState<Journey | null>(null);

  // Selected photo for enlarged view
  const [previewPhoto, setPreviewPhoto] = useState<{ url: string; title: string } | null>(null);

  // Interface for grouped daily rows
  interface SpreadsheetRow {
    date: string; // YYYY-MM-DD
    driverCpf: string;
    driverNome: string;
    driverPlaca: string;
    base: string;
    driverTelefone?: string;
    
    ci1Date: string;
    ci1Time: string;
    ci1Km: string;
    
    waitDate: string;
    waitTime: string;
    
    co1Date: string;
    co1Time: string;
    co1Km: string;
    
    ci2Date: string;
    ci2Time: string;
    ci2Km: string;
    
    co2Date: string;
    co2Time: string;
    co2Km: string;
    
    kmTotalDiario: string;
    tempoJornada: string;
    
    originalCps: CheckpointLog[];
  }

  // Column-specific spreadsheet filters
  const [colWidth, setColWidth] = useState<number>(120);
  const [sheetFilters, setSheetFilters] = useState({
    base: '',
    motorista: '',
    cpf: '',
    placa: '',
    telefone: '',
    ci1Date: '',
    ci1Time: '',
    waitDate: '',
    waitTime: '',
    co1Date: '',
    co1Time: '',
    ci2Date: '',
    ci2Time: '',
    co2Date: '',
    co2Time: '',
  });

  // Helper date parsing (Local timezone-safe)
  const getCpsLocalDate = (timestampIso: string) => {
    try {
      const d = new Date(timestampIso);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch (e) {
      return timestampIso.split('T')[0];
    }
  };

  // Helper to determine departure index and name dynamically
  const getDepartureNumber = (checkpoint: CheckpointLog, allCps: CheckpointLog[]) => {
    const dateStr = getCpsLocalDate(checkpoint.timestamp);
    
    let assocCheckIn: CheckpointLog | undefined = undefined;
    if (checkpoint.type === 'CHECK_IN') {
      assocCheckIn = checkpoint;
    } else {
      assocCheckIn = [...allCps]
        .filter(
          (cp) =>
            cp.driverCpf === checkpoint.driverCpf &&
            cp.type === 'CHECK_IN' &&
            new Date(cp.timestamp).getTime() <= new Date(checkpoint.timestamp).getTime()
        )
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
    }

    if (!assocCheckIn) {
      return 1;
    }

    const assocDateStr = getCpsLocalDate(assocCheckIn.timestamp);
    const dailyCheckIns = [...allCps]
      .filter(
        (cp) =>
          cp.driverCpf === assocCheckIn!.driverCpf &&
          cp.type === 'CHECK_IN' &&
          getCpsLocalDate(cp.timestamp) === assocDateStr
      )
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    const idx = dailyCheckIns.findIndex((cp) => cp.id === assocCheckIn!.id);
    if (idx === -1) {
      return assocCheckIn.secondDeparture ? 2 : 1;
    }

    if (idx === 0 && assocCheckIn.secondDeparture) {
      return 2;
    }

    return idx + 1;
  };

  const getDepartureLabelText = (num: number) => {
    if (num === 1) return 'Primeira Saída';
    if (num === 2) return 'Segunda Saída';
    if (num === 3) return 'Terceira Saída';
    if (num === 4) return 'Quarta Saída';
    return `${num}ª Saída`;
  };

  const getJourneyStatus = (j: Journey) => {
    if (j.checkOut) return 'CHECK_OUT';
    if (j.waiting) return 'AGUARDANDO_DEMANDA';
    return 'CHECK_IN';
  };

  // Group checkpoints into full journeys
  const allJourneys = React.useMemo(() => {
    const cpfs = Array.from(new Set(checkpoints.map((cp) => cp.driverCpf)));
    const journeysList: Journey[] = [];

    cpfs.forEach((cpf) => {
      const driverLogs = checkpoints
        .filter((cp) => cp.driverCpf === cpf)
        // Sort chronologically ascending to trace start-to-finish steps
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

      let currentJourney: Partial<Journey> | null = null;

      driverLogs.forEach((cp) => {
        if (cp.type === 'CHECK_IN') {
          // If a previous journey wasn't closed with a CHECK_OUT, save it as in-progress
          if (currentJourney) {
            journeysList.push({
              id: currentJourney.id || `J-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
              driverCpf: currentJourney.driverCpf!,
              driverNome: currentJourney.driverNome!,
              driverPlaca: currentJourney.driverPlaca!,
              base: currentJourney.base!,
              checkIn: currentJourney.checkIn,
              waiting: currentJourney.waiting,
              isCompleted: false,
              date: getCpsLocalDate(currentJourney.checkIn!.timestamp)
            });
          }
          currentJourney = {
            id: `J-${cp.id}`,
            driverCpf: cp.driverCpf,
            driverNome: cp.driverNome,
            driverPlaca: cp.driverPlaca,
            base: cp.base,
            checkIn: cp,
          };
        } else if (cp.type === 'AGUARDANDO_DEMANDA') {
          if (currentJourney) {
            currentJourney.waiting = cp;
          } else {
            // Orphan waiting event from a split session
            journeysList.push({
              id: `J-${cp.id}`,
              driverCpf: cp.driverCpf,
              driverNome: cp.driverNome,
              driverPlaca: cp.driverPlaca,
              base: cp.base,
              waiting: cp,
              isCompleted: false,
              date: getCpsLocalDate(cp.timestamp)
            });
          }
        } else if (cp.type === 'CHECK_OUT') {
          if (currentJourney) {
            currentJourney.checkOut = cp;
            currentJourney.isCompleted = true;
            journeysList.push({
              id: currentJourney.id!,
              driverCpf: currentJourney.driverCpf!,
              driverNome: currentJourney.driverNome!,
              driverPlaca: currentJourney.driverPlaca!,
              base: currentJourney.base!,
              checkIn: currentJourney.checkIn,
              waiting: currentJourney.waiting,
              checkOut: cp,
              isCompleted: true,
              date: getCpsLocalDate(cp.timestamp)
            });
            currentJourney = null;
          } else {
            // Orphan checkout event
            journeysList.push({
              id: `J-${cp.id}`,
              driverCpf: cp.driverCpf,
              driverNome: cp.driverNome,
              driverPlaca: cp.driverPlaca,
              base: cp.base,
              checkOut: cp,
              isCompleted: true,
              date: getCpsLocalDate(cp.timestamp)
            });
          }
        }
      });

      // If at the end, currentJourney is still open, save it as incomplete
      if (currentJourney) {
        journeysList.push({
          id: currentJourney.id!,
          driverCpf: currentJourney.driverCpf!,
          driverNome: currentJourney.driverNome!,
          driverPlaca: currentJourney.driverPlaca!,
          base: currentJourney.base!,
          checkIn: currentJourney.checkIn,
          waiting: currentJourney.waiting,
          isCompleted: false,
          date: getCpsLocalDate(currentJourney.checkIn!.timestamp)
        });
      }
    });

    // Sort descending by latest checkpoint timestamp
    return journeysList.sort((a, b) => {
      const getLatestTime = (j: Journey) => {
        const t1 = j.checkOut ? new Date(j.checkOut.timestamp).getTime() : 0;
        const t2 = j.waiting ? new Date(j.waiting.timestamp).getTime() : 0;
        const t3 = j.checkIn ? new Date(j.checkIn.timestamp).getTime() : 0;
        return Math.max(t1, t2, t3);
      };
      return getLatestTime(b) - getLatestTime(a);
    });
  }, [checkpoints]);

  const todayDateStr = getCpsLocalDate(new Date().toISOString());

  // Map each active driver today to exactly one status based on their latest checkpoint log, preventing duplication
  const activeJourneys = React.useMemo(() => {
    const activeList: Journey[] = [];

    drivers.forEach((driver) => {
      const driverLogs = checkpoints
        .filter((cp) => cp.driverCpf === driver.cpf)
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

      if (driverLogs.length === 0) return;

      const latestLog = driverLogs[driverLogs.length - 1];
      const isLatestLogToday = getCpsLocalDate(latestLog.timestamp) === todayDateStr;

      // Active driver means their latest log is today, OR is still open (Check-in or Aguardando, even if from earlier)
      if (isLatestLogToday || latestLog.type !== 'CHECK_OUT') {
        let activeStatus: 'EM_ANDAMENTO' | 'AGUARDANDO_BASE' | 'SEGUNDA_SAIDA' | 'CONCLUIDO' = 'EM_ANDAMENTO';
        
        let checkIn: CheckpointLog | undefined = undefined;
        let waiting: CheckpointLog | undefined = undefined;
        let checkOut: CheckpointLog | undefined = undefined;

        if (latestLog.type === 'CHECK_IN') {
          if (getDepartureNumber(latestLog, checkpoints) > 1) {
            activeStatus = 'SEGUNDA_SAIDA';
          } else {
            activeStatus = 'EM_ANDAMENTO';
          }
          checkIn = latestLog;
          
          waiting = [...driverLogs]
            .reverse()
            .filter((cp) => new Date(cp.timestamp).getTime() < new Date(latestLog.timestamp).getTime())
            .find((cp) => cp.type === 'AGUARDANDO_DEMANDA');
        } else if (latestLog.type === 'AGUARDANDO_DEMANDA') {
          activeStatus = 'AGUARDANDO_BASE';
          waiting = latestLog;
          
          checkIn = [...driverLogs]
            .reverse()
            .filter((cp) => new Date(cp.timestamp).getTime() < new Date(latestLog.timestamp).getTime())
            .find((cp) => cp.type === 'CHECK_IN');
            
          checkOut = [...driverLogs]
            .reverse()
            .filter((cp) => new Date(cp.timestamp).getTime() < new Date(latestLog.timestamp).getTime())
            .find((cp) => cp.type === 'CHECK_OUT');
        } else if (latestLog.type === 'CHECK_OUT') {
          activeStatus = 'CONCLUIDO';
          checkOut = latestLog;
          
          checkIn = [...driverLogs]
            .reverse()
            .filter((cp) => new Date(cp.timestamp).getTime() < new Date(latestLog.timestamp).getTime())
            .find((cp) => cp.type === 'CHECK_IN');
            
          waiting = [...driverLogs]
            .reverse()
            .filter((cp) => new Date(cp.timestamp).getTime() < new Date(latestLog.timestamp).getTime())
            .find((cp) => cp.type === 'AGUARDANDO_DEMANDA');
        }

        activeList.push({
          id: `active-${driver.cpf}`,
          driverCpf: driver.cpf,
          driverNome: driver.nomeCompleto,
          driverPlaca: driver.placa,
          base: latestLog.base,
          checkIn,
          waiting,
          checkOut,
          isCompleted: latestLog.type === 'CHECK_OUT',
          date: getCpsLocalDate(latestLog.timestamp),
          activeStatus
        });
      }
    });

    return activeList;
  }, [drivers, checkpoints, todayDateStr]);

  // Historical completed checkouts strictly prior to today or today's completed checkouts, grouped as a single summary per driver and date
  const historicalJourneys = React.useMemo(() => {
    const grouped: { [key: string]: Journey } = {};

    checkpoints.forEach((cp) => {
      const cpDate = getCpsLocalDate(cp.timestamp);
      if (cpDate > todayDateStr) return; // ignore future

      const key = `${cp.driverCpf}_${cpDate}`;

      if (!grouped[key]) {
        grouped[key] = {
          id: `hist-${cp.driverCpf}-${cpDate}`,
          driverCpf: cp.driverCpf,
          driverNome: cp.driverNome,
          driverPlaca: cp.driverPlaca,
          base: cp.base,
          date: cpDate,
          isCompleted: false, // will update if we see CHECK_OUT
          allCps: []
        };
      }

      if (grouped[key].allCps) {
        grouped[key].allCps!.push(cp);
      }

      if (cp.type === 'CHECK_OUT') {
        grouped[key].isCompleted = true;
      }
    });

    const list = Object.values(grouped)
      .filter((j) => j.isCompleted) // Only completed routes (has checkout)
      .map((j) => {
        const sortedCps = [...(j.allCps || [])].sort(
          (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        );

        const checkIn = sortedCps.find((cp) => cp.type === 'CHECK_IN');
        const checkOut = [...sortedCps].reverse().find((cp) => cp.type === 'CHECK_OUT');
        const waiting = sortedCps.find((cp) => cp.type === 'AGUARDANDO_DEMANDA');

        return {
          ...j,
          allCps: sortedCps,
          checkIn,
          checkOut,
          waiting,
          base: checkIn?.base || checkOut?.base || j.base
        };
      });

    return list.sort((a, b) => b.date.localeCompare(a.date));
  }, [checkpoints, todayDateStr]);

  // Filtered lists for rendering active/history sections
  const filteredActiveJourneys = React.useMemo(() => {
    return activeJourneys.filter((j) => {
      if (searchName && !j.driverNome.toLowerCase().includes(searchName.toLowerCase())) return false;
      if (selectedBase !== 'TODAS' && j.base !== selectedBase) return false;
      if (selectedStatus !== 'TODOS') {
        const status = j.activeStatus;
        if (selectedStatus === 'EM_ANDAMENTO' && status !== 'EM_ANDAMENTO') return false;
        if (selectedStatus === 'AGUARDANDO_BASE' && status !== 'AGUARDANDO_BASE') return false;
        if (selectedStatus === 'SEGUNDA_SAIDA' && status !== 'SEGUNDA_SAIDA') return false;
        if (selectedStatus === 'CONCLUIDO' && status !== 'CONCLUIDO') return false;
      }
      return true;
    });
  }, [activeJourneys, searchName, selectedBase, selectedStatus]);

  const filteredHistoricalJourneys = React.useMemo(() => {
    return historicalJourneys.filter((j) => {
      if (searchName && !j.driverNome.toLowerCase().includes(searchName.toLowerCase())) return false;
      if (selectedBase !== 'TODAS' && j.base !== selectedBase) return false;
      
      const checkoutDate = j.checkOut ? getCpsLocalDate(j.checkOut.timestamp) : '';
      if (startDate && checkoutDate < startDate) return false;
      if (endDate && checkoutDate > endDate) return false;
      
      return true;
    });
  }, [historicalJourneys, searchName, selectedBase, startDate, endDate]);

  const totalHistoryPages = Math.max(1, Math.ceil(filteredHistoricalJourneys.length / HISTORIES_PER_PAGE));
  const currentHistoryPage = Math.min(historyPage, totalHistoryPages);
  const paginatedHistoricalJourneys = React.useMemo(() => {
    return filteredHistoricalJourneys.slice(
      (currentHistoryPage - 1) * HISTORIES_PER_PAGE,
      currentHistoryPage * HISTORIES_PER_PAGE
    );
  }, [filteredHistoricalJourneys, currentHistoryPage]);

  // Group filtered results into the 4 boards
  const emAndamentoGrid = React.useMemo(() => filteredActiveJourneys.filter(j => j.activeStatus === 'EM_ANDAMENTO'), [filteredActiveJourneys]);
  const aguardandoGrid = React.useMemo(() => filteredActiveJourneys.filter(j => j.activeStatus === 'AGUARDANDO_BASE'), [filteredActiveJourneys]);
  const segundaSaidaGrid = React.useMemo(() => filteredActiveJourneys.filter(j => j.activeStatus === 'SEGUNDA_SAIDA'), [filteredActiveJourneys]);
  const concluidoGrid = React.useMemo(() => filteredActiveJourneys.filter(j => j.activeStatus === 'CONCLUIDO'), [filteredActiveJourneys]);

  // Top overall counters based on today's active dashboard, fully equivalent to Admin Panel
  const getDriverCurrentStatus = React.useCallback((driverCpf: string) => {
    const driverCps = checkpoints.filter(c => c.driverCpf === driverCpf);
    if (driverCps.length === 0) return 'UNKNOWN';
    const sorted = [...driverCps].sort((a,b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    return sorted[sorted.length - 1].type;
  }, [checkpoints]);

  const activeCpfs = React.useMemo(() => {
    return Array.from(new Set(checkpoints.map(c => c.driverCpf)));
  }, [checkpoints]);

  const clientChekIn = React.useMemo(() => {
    return activeCpfs.filter(cpf => getDriverCurrentStatus(cpf) === 'CHECK_IN').length;
  }, [activeCpfs, getDriverCurrentStatus]);

  const clientAguardando = React.useMemo(() => {
    return activeCpfs.filter(cpf => getDriverCurrentStatus(cpf) === 'AGUARDANDO_DEMANDA').length;
  }, [activeCpfs, getDriverCurrentStatus]);

  const clientCheckOut = React.useMemo(() => {
    return activeCpfs.filter(cpf => getDriverCurrentStatus(cpf) === 'CHECK_OUT').length;
  }, [activeCpfs, getDriverCurrentStatus]);

  const totalDriversInDB = drivers.length;
  const countEmAndamento = React.useMemo(() => activeJourneys.filter(j => j.activeStatus === 'EM_ANDAMENTO').length, [activeJourneys]);
  const countAguardando = React.useMemo(() => activeJourneys.filter(j => j.activeStatus === 'AGUARDANDO_BASE').length, [activeJourneys]);
  const countSegundaSaida = React.useMemo(() => activeJourneys.filter(j => j.activeStatus === 'SEGUNDA_SAIDA').length, [activeJourneys]);
  const countConcluido = React.useMemo(() => activeJourneys.filter(j => j.activeStatus === 'CONCLUIDO').length, [activeJourneys]);

  // Modal extraction variables (tied dynamically to selected Journey)
  const inspectCheckpoint = inspectJourney ? (inspectJourney.checkOut || inspectJourney.waiting || inspectJourney.checkIn || null) : null;
  const modalCheckIn = inspectJourney?.checkIn || null;
  const modalCheckOut = inspectJourney?.checkOut || null;
  const modalAguardando = inspectJourney?.waiting || null;

  const modalDriverLogs = React.useMemo(() => {
    if (!inspectJourney) return [];
    return [inspectJourney.checkOut, inspectJourney.waiting, inspectJourney.checkIn].filter(Boolean) as CheckpointLog[];
  }, [inspectJourney]);

  const getDriverDailyJourneyTime = React.useCallback((driverCpf: string, dateStr: string) => {
    const dailyCps = checkpoints
      .filter((cp) => cp.driverCpf === driverCpf && getCpsLocalDate(cp.timestamp) === dateStr)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    let totalMs = 0;
    let currentIn: CheckpointLog | null = null;
    let hasCheckIn = false;

    dailyCps.forEach((cp) => {
      if (cp.type === 'CHECK_IN') {
        currentIn = cp;
        hasCheckIn = true;
      } else if (cp.type === 'CHECK_OUT' && currentIn) {
        totalMs += new Date(cp.timestamp).getTime() - new Date(currentIn.timestamp).getTime();
        currentIn = null;
      }
    });

    if (currentIn) {
      totalMs += Math.max(0, currentTime - new Date(currentIn.timestamp).getTime());
    }

    if (!hasCheckIn) return '--';

    const totalMinutes = Math.floor(totalMs / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins} min`;
  }, [checkpoints, currentTime]);

  const totalJourneyTimeText = React.useMemo(() => {
    if (!inspectJourney || !inspectCheckpoint) return 'Não iniciada';
    return getDriverDailyJourneyTime(inspectCheckpoint.driverCpf, inspectJourney.date);
  }, [inspectJourney, inspectCheckpoint, getDriverDailyJourneyTime]);

  const getDriverDailyKm = React.useCallback((driverCpf: string, dateStr: string) => {
    const dailyCps = checkpoints
      .filter((cp) => cp.driverCpf === driverCpf && getCpsLocalDate(cp.timestamp) === dateStr)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    let totalKm = 0;
    let currentIn: CheckpointLog | null = null;
    dailyCps.forEach((cp) => {
      if (cp.type === 'CHECK_IN') {
        currentIn = cp;
      } else if (cp.type === 'CHECK_OUT' && currentIn) {
        totalKm += Math.max(0, cp.km - currentIn.km);
        currentIn = null;
      }
    });
    return totalKm;
  }, [checkpoints]);

  const totalJourneyKm = React.useMemo(() => {
    if (!inspectJourney || !inspectCheckpoint) return 0;
    return getDriverDailyKm(inspectCheckpoint.driverCpf, inspectJourney.date);
  }, [inspectJourney, inspectCheckpoint, getDriverDailyKm]);

  // Helper: Retrieve all checkpoints for a specific driver (retained for backward compatibility / fallback)
  const getDriverCheckpoints = (cpf: string) => {
    return checkpoints
      .filter((cp) => cp.driverCpf === cpf)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  };

  const handleCopyShareLink = (log: CheckpointLog) => {
    const text = `📊 *Rastreamento FiveLog - ${log.driverNome}*
🚚 Placa: ${log.driverPlaca}
📍 Base Operacional: ${log.base} (${getBaseName(log.base)})
🕒 Última Atualização: ${formatDateTime(log.timestamp)}
📌 Tipo: ${
      log.type === 'CHECK_IN'
        ? 'Em Andamento (Viagem Iniciada)'
        : log.type === 'AGUARDANDO_DEMANDA'
        ? 'Aguardando Demanda na Base'
        : 'Checkout Concluído (Viagem Encerrada)'
    }
🔋 Status: GPS verificado`;
    navigator.clipboard.writeText(text);
    alert('Informações de monitoramento copiadas para compartilhar!');
  };

  const formatDateAndTime = (isoString: string | undefined): { date: string; time: string } => {
    if (!isoString) return { date: '-', time: '-' };
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return { date: '-', time: '-' };
      const dateStr = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
      const timeStr = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      return { date: dateStr, time: timeStr };
    } catch (e) {
      return { date: '-', time: '-' };
    }
  };

  const getSpreadsheetRows = (allCps: CheckpointLog[]) => {
    const groups: Record<string, CheckpointLog[]> = {};
    allCps.forEach((cp) => {
      const cpDate = getCpsLocalDate(cp.timestamp);
      const key = `${cp.driverCpf}_${cpDate}`;
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(cp);
    });

    return Object.keys(groups).map((key) => {
      const cps = groups[key].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      const firstCp = cps[0];
      const cpDate = getCpsLocalDate(firstCp.timestamp);

      let ci1Date = '-';
      let ci1Time = '-';
      let ci1Km = '-';

      let co1Date = '-';
      let co1Time = '-';
      let co1Km = '-';

      let ci2Date = '-';
      let ci2Time = '-';
      let ci2Km = '-';

      let co2Date = '-';
      let co2Time = '-';
      let co2Km = '-';

      let waitDate = '-';
      let waitTime = '-';

      cps.forEach((cp) => {
        const depNum = getDepartureNumber(cp, allCps);
        const { date, time } = formatDateAndTime(cp.timestamp);

        if (cp.type === 'CHECK_IN') {
          if (depNum === 1) {
            ci1Date = date;
            ci1Time = time;
            ci1Km = cp.km > 0 ? `${cp.km} km` : '0 km';
          } else if (depNum === 2) {
            ci2Date = date;
            ci2Time = time;
            ci2Km = cp.km > 0 ? `${cp.km} km` : '0 km';
          }
        } else if (cp.type === 'CHECK_OUT') {
          if (depNum === 1) {
            co1Date = date;
            co1Time = time;
            co1Km = cp.km > 0 ? `${cp.km} km` : '0 km';
          } else if (depNum === 2) {
            co2Date = date;
            co2Time = time;
            co2Km = cp.km > 0 ? `${cp.km} km` : '0 km';
          }
        } else if (cp.type === 'AGUARDANDO_DEMANDA') {
          waitDate = date;
          waitTime = time;
        }
      });

      const driver = drivers.find(d => d.cpf === firstCp.driverCpf);
      const tel = driver ? driver.telefone : '-';

      // Calculate totals
      const checkIns = cps.filter(cp => cp.type === 'CHECK_IN');
      const checkOuts = cps.filter(cp => cp.type === 'CHECK_OUT');

      // KM Total Diário
      let totalKmValue = 0;
      let hasValidKmSegment = false;

      // Trip 1
      const ci1 = checkIns.find(cp => getDepartureNumber(cp, checkpoints) === 1) || checkIns[0];
      const co1 = checkOuts.find(cp => getDepartureNumber(cp, checkpoints) === 1) || checkOuts[0];
      if (ci1 && co1 && co1.km >= ci1.km && ci1.km > 0) {
        totalKmValue += (co1.km - ci1.km);
        hasValidKmSegment = true;
      }

      // Trip 2
      const ci2 = checkIns.find(cp => getDepartureNumber(cp, checkpoints) === 2);
      const co2 = checkOuts.find(cp => getDepartureNumber(cp, checkpoints) === 2);
      if (ci2 && co2 && co2.km >= ci2.km && ci2.km > 0) {
        totalKmValue += (co2.km - ci2.km);
        hasValidKmSegment = true;
      }

      const kmTotalDiario = hasValidKmSegment ? `${totalKmValue} km` : '-';

      // Tempo de Jornada Total
      let tempoJornada = '-';
      if (checkIns.length > 0 && checkOuts.length > 0) {
        const firstCheckIn = [...checkIns].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())[0];
        const lastCheckOut = [...checkOuts].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
        
        const startMs = new Date(firstCheckIn.timestamp).getTime();
        const endMs = new Date(lastCheckOut.timestamp).getTime();
        if (endMs > startMs) {
          const diffMs = endMs - startMs;
          const hours = Math.floor(diffMs / (1000 * 60 * 60));
          const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
          tempoJornada = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}h`;
        }
      } else if (checkIns.length > 0) {
        tempoJornada = 'Em andamento';
      }

      return {
        date: cpDate,
        driverCpf: firstCp.driverCpf,
        driverNome: firstCp.driverNome,
        driverPlaca: firstCp.driverPlaca,
        base: firstCp.base,
        driverTelefone: tel,
        ci1Date,
        ci1Time,
        ci1Km,
        waitDate,
        waitTime,
        co1Date,
        co1Time,
        co1Km,
        ci2Date,
        ci2Time,
        ci2Km,
        co2Date,
        co2Time,
        co2Km,
        kmTotalDiario,
        tempoJornada,
        originalCps: cps,
      };
    });
  };

  const filteredSpreadsheetRows = React.useMemo(() => {
    const allRows = getSpreadsheetRows(checkpoints);
    return allRows.filter((row) => {
      // Global Base filter
      if (selectedBase !== 'TODAS' && row.base !== selectedBase) return false;

      // Global Search filter
      if (searchName) {
        const s = searchName.toLowerCase();
        const match =
          row.driverNome.toLowerCase().includes(s) ||
          row.driverPlaca.toLowerCase().includes(s) ||
          row.driverCpf.includes(s) ||
          row.base.toLowerCase().includes(s);
        if (!match) return false;
      }

      // Global Date Range filters
      if (startDate && row.date < startDate) return false;
      if (endDate && row.date > endDate) return false;

      // Global Type Filter
      if (selectedType !== 'TODOS') {
        if (selectedType === 'CHECK_IN' && row.ci1Date === '-') return false;
        if (selectedType === 'AGUARDANDO_DEMANDA' && row.waitDate === '-') return false;
        if (selectedType === 'CHECK_OUT' && row.co1Date === '-') return false;
      }

      // Column-specific spreadsheet filters
      if (sheetFilters.base && !row.base.toLowerCase().includes(sheetFilters.base.toLowerCase())) return false;
      if (sheetFilters.motorista && !row.driverNome.toLowerCase().includes(sheetFilters.motorista.toLowerCase())) return false;
      if (sheetFilters.cpf && !row.driverCpf.includes(sheetFilters.cpf)) return false;
      if (sheetFilters.placa && !row.driverPlaca.toLowerCase().includes(sheetFilters.placa.toLowerCase())) return false;
      if (sheetFilters.telefone && row.driverTelefone && !row.driverTelefone.toLowerCase().includes(sheetFilters.telefone.toLowerCase())) return false;
      
      if (sheetFilters.ci1Date && !row.ci1Date.toLowerCase().includes(sheetFilters.ci1Date.toLowerCase())) return false;
      if (sheetFilters.ci1Time && !row.ci1Time.toLowerCase().includes(sheetFilters.ci1Time.toLowerCase())) return false;
      
      if (sheetFilters.waitDate && !row.waitDate.toLowerCase().includes(sheetFilters.waitDate.toLowerCase())) return false;
      if (sheetFilters.waitTime && !row.waitTime.toLowerCase().includes(sheetFilters.waitTime.toLowerCase())) return false;
      
      if (sheetFilters.co1Date && !row.co1Date.toLowerCase().includes(sheetFilters.co1Date.toLowerCase())) return false;
      if (sheetFilters.co1Time && !row.co1Time.toLowerCase().includes(sheetFilters.co1Time.toLowerCase())) return false;
      
      if (sheetFilters.ci2Date && !row.ci2Date.toLowerCase().includes(sheetFilters.ci2Date.toLowerCase())) return false;
      if (sheetFilters.ci2Time && !row.ci2Time.toLowerCase().includes(sheetFilters.ci2Time.toLowerCase())) return false;
      
      if (sheetFilters.co2Date && !row.co2Date.toLowerCase().includes(sheetFilters.co2Date.toLowerCase())) return false;
      if (sheetFilters.co2Time && !row.co2Time.toLowerCase().includes(sheetFilters.co2Time.toLowerCase())) return false;

      return true;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [checkpoints, searchName, selectedBase, selectedType, startDate, endDate, sheetFilters]);

  const handleExportCSV = () => {
    const headers = [
      'Base',
      'Nome do Motorista',
      'Placa',
      'Data Check-In 1',
      'Hora Check-In 1',
      'KM Check-In 1',
      'Data Check-Out 1',
      'Hora Check-Out 1',
      'KM Check-Out 1',
      'Data Fila (Aguardando)',
      'Hora Fila (Aguardando)',
      'Data Check-In 2',
      'Hora Check-In 2',
      'KM Check-In 2',
      'Data Check-Out 2',
      'Hora Check-Out 2',
      'KM Check-Out 2',
      'KM Total Diário',
      'Tempo de Jornada Total'
    ];

    const rows = filteredSpreadsheetRows.map((row) => [
      row.base,
      row.driverNome,
      row.driverPlaca,
      row.ci1Date,
      row.ci1Time,
      row.ci1Km,
      row.co1Date,
      row.co1Time,
      row.co1Km,
      row.waitDate,
      row.waitTime,
      row.ci2Date,
      row.ci2Time,
      row.ci2Km,
      row.co2Date,
      row.co2Time,
      row.co2Km,
      row.kmTotalDiario,
      row.tempoJornada
    ]);

    const csvContent = "\uFEFF" + [
      headers.join(';'),
      ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(';'))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `planilha_fivelog_grupo_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className={`min-h-screen w-full flex flex-col font-sans transition-colors duration-300 ${
      theme === 'dark' ? 'bg-[#0b0f19] text-slate-100' : 'bg-slate-50 text-slate-900'
    }`} id="customer-panel-root">
      
      {/* Header Bar */}
      <header className={`sticky top-0 z-30 px-4 py-3 border-b flex flex-wrap items-center justify-between gap-4 transition-all ${
        theme === 'dark' ? 'bg-slate-900/90 border-slate-800 backdrop-blur-md' : 'bg-white/94 border-slate-200 backdrop-blur-md shadow-xs'
      }`}>
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToLanding}
            type="button"
            className={`p-2 rounded-xl transition border hover:scale-97 flex items-center justify-center cursor-pointer ${
              theme === 'dark' 
                ? 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800' 
                : 'bg-white border-slate-200 text-slate-650 hover:bg-slate-100'
            }`}
            title="Voltar para a página de acesso"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </button>
          
          <div className="flex items-center gap-2">
            <Logo size="sm" />
            <span className="h-4 w-px bg-slate-300 dark:bg-slate-700 hidden sm:inline" />
            <span className={`text-[11px] font-extrabold tracking-widest uppercase border px-2 py-0.5 rounded-lg hidden sm:inline ${
              theme === 'dark' ? 'bg-blue-950/40 border-blue-900/60 text-blue-400' : 'bg-blue-50 border-blue-200 text-blue-600'
            }`}>
              Painel do Cliente
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right text-xs hidden md:block">
            <p className="font-semibold text-slate-500 dark:text-slate-400">Canal de Pesquisa Púbico</p>
            <p className="text-[10px] text-emerald-500 font-medium">● Conexão com bases logística em tempo real</p>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-6 space-y-6">
        
        {/* Banner Informational */}
        <div className={`p-4 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div>
            <h1 className="text-lg md:text-xl font-bold font-sans tracking-tight">Monitoramento Geral de Motoristas</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              Consulte e visualize as localizações, períodos de operação, hodômetros e fotos dos motoristas da frota corporativa.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-xs px-3.5 py-1.5 rounded-xl">
            <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />
            <span className="font-bold">Apenas Leitura / Visualização Ativa</span>
          </div>
        </div>

        {/* Quantities Metrics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className={`p-5 rounded-2xl border transition-colors flex items-center gap-4 ${
            theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-xs'
          }`}>
            <div className="h-12 w-12 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/60 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center shrink-0">
              <CheckCircle className="h-6 w-6" />
            </div>
            <div className="text-left">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Check-ins Realizados</p>
              <p className="text-2xl font-black font-sans tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">{clientChekIn}</p>
            </div>
          </div>

          <div className={`p-5 rounded-2xl border transition-colors flex items-center gap-4 ${
            theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-xs'
          }`}>
            <div className="h-12 w-12 bg-orange-50 dark:bg-orange-950/40 border border-orange-100 dark:border-orange-900/60 text-orange-600 dark:text-orange-400 rounded-xl flex items-center justify-center shrink-0">
              <Clock className="h-6 w-6" />
            </div>
            <div className="text-left">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Aguardando Demanda</p>
              <p className="text-2xl font-black font-sans tracking-tight text-orange-600 mt-0.5">{clientAguardando}</p>
            </div>
          </div>

          <div className={`p-5 rounded-2xl border transition-colors flex items-center gap-4 ${
            theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-xs'
          }`}>
            <div className="h-12 w-12 bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center shrink-0">
              <LogOut className="h-6 w-6" />
            </div>
            <div className="text-left">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Check-outs Efetuados</p>
              <p className="text-2xl font-black font-sans tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">{clientCheckOut}</p>
            </div>
          </div>
        </div>

        {/* Tab Switcher Navigation */}
        <div className="flex flex-wrap border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => {
              setActiveTab('realtime');
              setSelectedStatus('TODOS');
            }}
            className={`px-5 py-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 -mb-[2px] cursor-pointer flex items-center gap-2 ${
              activeTab === 'realtime'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400 font-extrabold'
                : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-250'
            }`}
          >
            <Navigation className="h-4 w-4" />
            <span>Painel Ativo (Tempo Real)</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('history');
              setSelectedStatus('TODOS');
            }}
            className={`px-5 py-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 -mb-[2px] cursor-pointer flex items-center gap-2 ${
              activeTab === 'history'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400 font-extrabold'
                : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-250'
            }`}
          >
            <Calendar className="h-4 w-4" />
            <span>Checkout Concluído (Dias Anteriores)</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('spreadsheet');
              setSelectedStatus('TODOS');
            }}
            className={`px-5 py-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 -mb-[2px] cursor-pointer flex items-center gap-2 ${
              activeTab === 'spreadsheet'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400 font-extrabold'
                : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-250'
            }`}
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-500 animate-pulse" />
            <span>Planilha Integrada</span>
          </button>
        </div>

        {/* Filter Toolbar */}
        <div className={`p-5 rounded-2xl border transition-colors ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <div className="flex items-center gap-2 mb-4">
            <SlidersHorizontal className="h-4 w-4 text-blue-500" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {activeTab === 'realtime' 
                ? 'Filtros do Painel Ativo' 
                : activeTab === 'history' 
                  ? 'Filtros de Histórico de Checkouts' 
                  : 'Filtros da Planilha Integrada'}
            </h2>
          </div>

          <div className={`grid grid-cols-1 gap-4 ${
            activeTab === 'spreadsheet' 
              ? 'sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5' 
              : 'sm:grid-cols-2 lg:grid-cols-4'
          }`}>
            {/* Find Name input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Motorista</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Search className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  placeholder="Nome ou CPF..."
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  className={`w-full rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-blue-500 transition border ${
                    theme === 'dark'
                      ? 'bg-slate-950 border-slate-850 text-slate-100 placeholder:text-slate-600'
                      : 'bg-white border-slate-200 text-slate-900'
                  }`}
                />
              </div>
            </div>

            {/* Base select */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Base Operacional</label>
              <select
                value={selectedBase}
                onChange={(e) => setSelectedBase(e.target.value)}
                className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500 transition border ${
                  theme === 'dark'
                    ? 'bg-slate-950 border-slate-850 text-slate-200'
                    : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                <option value="TODAS">TODAS</option>
                {BASE_LIST.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>

            {/* Render conditional filters based on active tab */}
            {activeTab === 'history' ? (
              <>
                {/* Start date */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Período: Inicial</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <Calendar className="h-4 w-4" />
                    </span>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className={`w-full rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-blue-500 transition border ${
                        theme === 'dark'
                          ? 'bg-slate-950 border-slate-850 text-slate-200'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    />
                  </div>
                </div>

                {/* End date */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Período: Final</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <Calendar className="h-4 w-4" />
                    </span>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className={`w-full rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-blue-500 transition border ${
                        theme === 'dark'
                          ? 'bg-slate-950 border-slate-850 text-slate-200'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    />
                  </div>
                </div>
              </>
            ) : activeTab === 'spreadsheet' ? (
              <>
                {/* Type of registration filter for spreadsheet */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Tipo de Registro</label>
                  <select
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value)}
                    className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500 transition border ${
                      theme === 'dark'
                        ? 'bg-slate-950 border-slate-850 text-slate-200'
                        : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  >
                    <option value="TODOS">TODOS OS REGISTROS</option>
                    <option value="CHECK_IN">CHECK-IN</option>
                    <option value="AGUARDANDO_DEMANDA">FILA (AGUARDANDO)</option>
                    <option value="CHECK_OUT">CHECK-OUT</option>
                  </select>
                </div>

                {/* Start date for spreadsheet */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Data Inicial</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <Calendar className="h-4 w-4" />
                    </span>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className={`w-full rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-blue-500 transition border ${
                        theme === 'dark'
                          ? 'bg-slate-950 border-slate-850 text-slate-200'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    />
                  </div>
                </div>

                {/* End date for spreadsheet */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Data Final</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <Calendar className="h-4 w-4" />
                    </span>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className={`w-full rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-blue-500 transition border ${
                        theme === 'dark'
                          ? 'bg-slate-950 border-slate-850 text-slate-200'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    />
                  </div>
                </div>
              </>
            ) : (
              /* Status filtering only in Realtime view */
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Status Atual (Filtro Rápido)</label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500 transition border ${
                    theme === 'dark'
                      ? 'bg-slate-950 border-slate-850 text-slate-200'
                      : 'bg-white border-slate-200 text-slate-800'
                  }`}
                >
                  <option value="TODOS">TODAS AS ETAPAS</option>
                  <option value="EM_ANDAMENTO">🔵 EM ANDAMENTO (1ª SAÍDA)</option>
                  <option value="AGUARDANDO_BASE">🟡 AGUARDANDO NA BASE (FILA)</option>
                  <option value="SEGUNDA_SAIDA">🟣 SEGUNDA SAÍDA (EM ROTA)</option>
                  <option value="CONCLUIDO">🟢 CHECKOUT CONCLUÍDO HOJE</option>
                </select>
              </div>
            )}
          </div>

          {/* Reset Filters button if anything is set */}
          {(searchName || selectedBase !== 'TODAS' || selectedStatus !== 'TODOS' || selectedType !== 'TODOS' || startDate || endDate) && (
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setSearchName('');
                  setSelectedBase('TODAS');
                  setSelectedStatus('TODOS');
                  setSelectedType('TODOS');
                  setStartDate('');
                  setEndDate('');
                }}
                className="text-[11px] font-bold text-red-500 hover:text-red-750 flex items-center gap-1 transition cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Limpar Todos os Limites de Busca
              </button>
            </div>
          )}
        </div>

        {/* DISPLAY TABS CONTENT CONTAINER */}
        {activeTab === 'realtime' ? (
          /* Kanban Board Layout Column Grids for Realtime */
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6" id="realtime-board-grid">
            
            {/* Column 1: Em Andamento */}
            <div className="flex flex-col gap-4">
              <div className={`p-3.5 border-b-2 border-blue-500 flex items-center justify-between font-bold text-sm ${
                theme === 'dark' ? 'bg-slate-900/50 rounded-t-xl' : 'bg-white rounded-t-xl shadow-xs'
              }`}>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-blue-500 animate-ping" />
                  <span className="text-slate-800 dark:text-slate-100">Em Andamento</span>
                </div>
                <span className="bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 text-[11px] px-2.5 py-0.5 rounded-full font-extrabold">
                  {emAndamentoGrid.length}
                </span>
              </div>

              <div className="space-y-3.5 max-h-[75vh] overflow-y-auto pr-1">
                {emAndamentoGrid.length === 0 ? (
                  <div className="p-8 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-400">
                    Nenhum motorista nesta etapa atualmente.
                  </div>
                ) : (
                  emAndamentoGrid.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setInspectJourney(item)}
                      className={`p-4 rounded-xl border group hover:border-blue-500 transition-all duration-200 cursor-pointer text-left flex flex-col gap-3 relative ${
                        theme === 'dark' ? 'bg-slate-900 border-slate-800 hover:bg-slate-850' : 'bg-white border-slate-200 hover:bg-slate-50/50 shadow-xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div>
                          <h4 className="font-bold text-xs uppercase text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                            {item.driverNome}
                          </h4>
                        </div>
                        <span className="font-bold font-mono text-[10px] uppercase bg-slate-150 dark:bg-slate-850 px-2 py-0.5 rounded text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 tracking-wider font-sans">
                          {item.driverPlaca}
                        </span>
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-950/60 rounded-lg p-2.5 space-y-1 text-[11px] border border-slate-100 dark:border-slate-900">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Base Ativa:</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-350">{item.base}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Check-in:</span>
                          <span className="font-mono text-slate-500 dark:text-slate-400 font-bold">
                            {item.checkIn ? formatDateTime(item.checkIn.timestamp).split(',')[1] : '--'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 font-medium font-sans">Hodômetro Inicial:</span>
                          <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                            {item.checkIn?.km && item.checkIn.km > 0 ? `${item.checkIn.km} km` : 'Lançado s/ Km'}
                          </span>
                        </div>
                        {item.checkIn && (
                          <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-900/40 text-[10px]">
                            <span className="text-slate-400">Jornada Diária Total:</span>
                            <span className="font-bold text-emerald-600">{getDriverDailyJourneyTime(item.driverCpf, item.date)}</span>
                          </div>
                        )}
                      </div>

                      {item.checkIn?.photoBase64 && (
                        <div className="h-20 w-full rounded-lg overflow-hidden border border-slate-200/50 dark:border-slate-800/80 relative bg-slate-950">
                          <img 
                            src={item.checkIn.photoBase64} 
                            alt="Hodômetro inicial" 
                            className="w-full h-full object-cover brightness-95 hover:scale-105 transition-all duration-300"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900 to-transparent p-1.5">
                            <span className="text-[8px] font-mono text-white tracking-widest font-bold">📷 HODÔMETRO INICIAL</span>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-850">
                        <span className="flex items-center gap-1 font-semibold text-emerald-500">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Rastreador Ativo
                        </span>
                        <span className="text-slate-400 text-[9px] uppercase font-bold tracking-wider">Ver Ficha Completa</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Column 2: Aguardando na Base */}
            <div className="flex flex-col gap-4">
              <div className={`p-3.5 border-b-2 border-amber-500 flex items-center justify-between font-bold text-sm ${
                theme === 'dark' ? 'bg-slate-900/50 rounded-t-xl' : 'bg-white rounded-t-xl shadow-xs'
              }`}>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  <span className="text-slate-800 dark:text-slate-100">Aguardando na Base</span>
                </div>
                <span className="bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 text-[11px] px-2.5 py-0.5 rounded-full font-extrabold">
                  {aguardandoGrid.length}
                </span>
              </div>

              <div className="space-y-3.5 max-h-[75vh] overflow-y-auto pr-1">
                {aguardandoGrid.length === 0 ? (
                  <div className="p-8 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-400">
                    Nenhum motorista aguardando demanda.
                  </div>
                ) : (
                  aguardandoGrid.map((item) => {
                    const journeyDuration = getDriverDailyJourneyTime(item.driverCpf, item.date);
                    const waitingLocation = item.waiting?.location;

                    return (
                      <div
                        key={item.id}
                        onClick={() => setInspectJourney(item)}
                        className={`p-4 rounded-xl border group hover:border-amber-500 transition-all duration-200 cursor-pointer text-left flex flex-col gap-3 relative ${
                          theme === 'dark' ? 'bg-slate-900 border-slate-800 hover:bg-slate-850' : 'bg-white border-slate-200 hover:bg-slate-50/50 shadow-xs'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <div>
                            <h4 className="font-bold text-xs uppercase text-slate-800 dark:text-slate-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                              {item.driverNome}
                            </h4>
                          </div>
                          <span className="font-bold font-mono text-[10px] uppercase bg-slate-150 dark:bg-slate-850 px-2 py-0.5 rounded text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 tracking-wider font-sans">
                            {item.driverPlaca}
                          </span>
                        </div>

                        <div className="bg-slate-50 dark:bg-slate-950/60 rounded-lg p-2.5 space-y-1.5 text-[11px] border border-slate-100 dark:border-slate-900">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">Base Atendida:</span>
                            <span className="font-bold text-slate-700 dark:text-slate-350">{item.base}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">Fila desde:</span>
                            <span className="font-mono text-slate-500 dark:text-slate-400 font-bold">
                              {item.waiting ? formatDateTime(item.waiting.timestamp).split(',')[1] : '--'}
                            </span>
                          </div>

                          {/* Location details */}
                          {waitingLocation && (
                            <div className="pt-1.5 border-t border-slate-200/50 dark:border-slate-800/80 flex flex-col gap-0.5 text-[10px]">
                              <span className="font-bold text-slate-400 uppercase text-[8px] tracking-wide">📍 Coordenadas de Entrada:</span>
                              <span className="font-mono text-slate-600 dark:text-slate-350 bg-slate-100 dark:bg-slate-900 p-1 rounded font-extrabold text-[9px] block">
                                Lat: {waitingLocation.latitude.toFixed(5)} | Lng: {waitingLocation.longitude.toFixed(5)}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Journey elapsed clock */}
                        <div className="flex flex-col gap-2">
                          {item.checkIn && (
                            <div className="flex items-center gap-1.5 bg-amber-500/10 text-amber-700 dark:text-amber-400 px-2.5 py-1.5 rounded-lg border border-amber-500/20 text-[11px] font-semibold">
                              <Clock className="h-3.5 w-3.5 text-amber-500 animate-[spin_6s_linear_infinite]" />
                              <span>Tempo Total de Jornada: {journeyDuration}</span>
                            </div>
                          )}
                          {(() => {
                            const driverObj = drivers.find(d => d.cpf === item.driverCpf);
                            const isPendingLV = driverObj?.pendingMessage === 'Liberado Vazio';
                            
                            if (isPendingLV) {
                              return (
                                <div className="bg-amber-500/10 text-amber-700 dark:text-amber-400 px-2.5 py-2 rounded-lg border border-amber-500/20 text-[11px] font-bold mt-1 text-center flex flex-col gap-1 items-center justify-center animate-pulse">
                                  <span className="flex items-center gap-1.5">
                                    <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
                                    Aguardando Confirmação do Motorista
                                  </span>
                                  <span className="text-[9px] text-slate-400 font-normal italic">
                                    Liberado Vazio por: {driverObj?.releasedBy || 'Cliente'}
                                  </span>
                                </div>
                              );
                            }

                            return (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const driver = drivers.find(d => d.cpf === item.driverCpf);
                                  if (driver && window.confirm(`Deseja liberar o motorista ${item.driverNome} como 'Liberado Vazio'?`)) {
                                    // Notify driver in their app panel by setting pendingMessage to 'Liberado Vazio'
                                    const clientInfo = currentClient 
                                      ? `${currentClient.nome} (${currentClient.empresa})`
                                      : 'Cliente';
                                    onUpdateDriver({ 
                                      ...driver, 
                                      pendingMessage: 'Liberado Vazio',
                                      releasedBy: clientInfo
                                    });
                                  }
                                }}
                                className="w-full py-2 px-3 bg-emerald-600 text-white rounded-lg text-xs font-bold uppercase hover:bg-emerald-700 transition flex items-center justify-center gap-1.5 shadow-sm active:scale-95"
                              >
                                <CheckCircle className="h-3.5 w-3.5" />
                                Liberar Motorista
                              </button>
                            );
                          })()}
                        </div>

                        {/* Photographic evidence check-in + waiting */}
                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex flex-col gap-1">
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tight">Km Inicial:</span>
                            <div className="h-14 w-full rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 relative bg-slate-900">
                              {item.checkIn?.photoBase64 ? (
                                <img 
                                  src={item.checkIn.photoBase64} 
                                  alt="Hodômetro Inicial" 
                                  className="w-full h-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[8px] text-slate-550 p-1 text-center bg-slate-50 dark:bg-slate-950">
                                  Sem foto Km
                                </div>
                              )}
                              <div className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-center text-[7px] font-bold text-white uppercase truncate">
                                HODÔMETRO INIC
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col gap-1">
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tight">Veículo na Base:</span>
                            <div className="h-14 w-full rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 relative bg-slate-900">
                              {item.waiting?.photoBase64 ? (
                                <img 
                                  src={item.waiting.photoBase64} 
                                  alt="Veículo na Base" 
                                  className="w-full h-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[8px] text-slate-550 p-1 text-center bg-slate-50 dark:bg-slate-950">
                                  Sem foto base
                                </div>
                              )}
                              <div className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-center text-[7px] font-bold text-white uppercase truncate">
                                PRESENÇA VEÍCUL
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-850">
                          <span className="flex items-center gap-1 font-bold text-amber-500">
                            Disponível / Fila Ativa
                          </span>
                          <span className="text-slate-400 text-[9px] uppercase font-bold tracking-wider">Ver Ficha Completa</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Column 3: Segunda Saída (Em rota) */}
            <div className="flex flex-col gap-4">
              <div className={`p-3.5 border-b-2 border-indigo-500 flex items-center justify-between font-bold text-sm ${
                theme === 'dark' ? 'bg-slate-900/50 rounded-t-xl' : 'bg-white rounded-t-xl shadow-xs'
              }`}>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />
                  <span className="text-slate-800 dark:text-slate-100">Segunda Saída (Em Rota)</span>
                </div>
                <span className="bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 text-[11px] px-2.5 py-0.5 rounded-full font-extrabold">
                  {segundaSaidaGrid.length}
                </span>
              </div>

              <div className="space-y-3.5 max-h-[75vh] overflow-y-auto pr-1">
                {segundaSaidaGrid.length === 0 ? (
                  <div className="p-8 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-400">
                    Nenhum motorista em rota de segunda saída.
                  </div>
                ) : (
                  segundaSaidaGrid.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setInspectJourney(item)}
                      className={`p-4 rounded-xl border group hover:border-indigo-500 transition-all duration-200 cursor-pointer text-left flex flex-col gap-3 relative ${
                        theme === 'dark' ? 'bg-slate-900 border-slate-800 hover:bg-slate-850' : 'bg-white border-slate-200 hover:bg-slate-50/50 shadow-xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div>
                          <h4 className="font-bold text-xs uppercase text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                            {item.driverNome}
                          </h4>
                        </div>
                        <span className="font-bold font-mono text-[10px] uppercase bg-slate-150 dark:bg-slate-850 px-2 py-0.5 rounded text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 tracking-wider">
                          {item.driverPlaca}
                        </span>
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-950/60 rounded-lg p-2.5 space-y-1 text-[11px] border border-slate-100 dark:border-slate-900">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-455">Base Ativa:</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-350">{item.base}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-450">Início 2ª Saída:</span>
                          <span className="font-mono text-slate-500 dark:text-slate-400 font-bold">
                            {item.checkIn ? formatDateTime(item.checkIn.timestamp).split(',')[1] : '--'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-450 font-medium font-sans">Hodômetro 2ª Saída:</span>
                          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            {item.checkIn?.km && item.checkIn.km > 0 ? `${item.checkIn.km} km` : 'Lançado s/ Km'}
                          </span>
                        </div>
                        {item.checkIn && (
                          <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-900/40 text-[10px]">
                            <span className="text-slate-400">Jornada Diária Total:</span>
                            <span className="font-bold text-emerald-600">{getDriverDailyJourneyTime(item.driverCpf, item.date)}</span>
                          </div>
                        )}
                      </div>

                      {item.checkIn?.photoBase64 && (
                        <div className="h-20 w-full rounded-lg overflow-hidden border border-slate-200/50 dark:border-slate-800/80 relative bg-slate-950">
                          <img 
                            src={item.checkIn.photoBase64} 
                            alt="Hodômetro Segunda Saída" 
                            className="w-full h-full object-cover brightness-95 hover:scale-105 transition-all duration-300"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900 to-transparent p-1.5">
                            <span className="text-[8px] font-mono text-white tracking-widest font-bold">📷 HODÔMETRO SEGUNDA SAÍDA</span>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-850">
                        <span className="flex items-center gap-1 font-semibold text-indigo-500">
                          <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
                          Segunda Saída Ativa
                        </span>
                        <span className="text-slate-400 text-[9px] uppercase font-bold tracking-wider">Ver Ficha Completa</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Column 4: Checkout Concluído de Hoje */}
            <div className="flex flex-col gap-4">
              <div className={`p-3.5 border-b-2 border-emerald-500 flex items-center justify-between font-bold text-sm ${
                theme === 'dark' ? 'bg-slate-900/50 rounded-t-xl' : 'bg-white rounded-t-xl shadow-xs'
              }`}>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="text-slate-800 dark:text-slate-100">Checkout Concluído (Hoje)</span>
                </div>
                <span className="bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 text-[11px] px-2.5 py-0.5 rounded-full font-extrabold">
                  {concluidoGrid.length}
                </span>
              </div>

              <div className="space-y-3.5 max-h-[75vh] overflow-y-auto pr-1">
                {concluidoGrid.length === 0 ? (
                  <div className="p-8 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-400">
                    Nenhum motorista com checkout concluído hoje.
                  </div>
                ) : (
                  concluidoGrid.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setInspectJourney(item)}
                      className={`p-4 rounded-xl border group hover:border-emerald-500 transition-all duration-200 cursor-pointer text-left flex flex-col gap-3 relative ${
                        theme === 'dark' ? 'bg-slate-900 border-slate-800 hover:bg-slate-850' : 'bg-white border-slate-200 hover:bg-slate-50/50 shadow-xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div>
                          <h4 className="font-bold text-xs uppercase text-slate-800 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                            {item.driverNome}
                          </h4>
                        </div>
                        <span className="font-bold font-mono text-[10px] uppercase bg-slate-150 dark:bg-slate-850 px-2 py-0.5 rounded text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 tracking-wider">
                          {item.driverPlaca}
                        </span>
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-950/60 rounded-lg p-2.5 space-y-1 text-[11px] border border-slate-100 dark:border-slate-900">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Base Atendida:</span>
                          <span className="font-bold text-slate-700 dark:text-slate-350">{item.base}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Concluído em:</span>
                          <span className="font-mono text-slate-650 dark:text-slate-400 font-bold">
                            {item.checkOut ? formatDateTime(item.checkOut.timestamp).split(',')[1] : '--'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 font-medium font-sans">Km Final Odo:</span>
                          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {item.checkOut?.km && item.checkOut.km > 0 ? `${item.checkOut.km} km` : 'Lançado s/ Km'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800/40 text-[10px]">
                          <span className="text-slate-400">Jornada Diária Total:</span>
                          <span className="font-bold text-indigo-600 dark:text-indigo-400">
                            {getDriverDailyJourneyTime(item.driverCpf, item.date)}
                          </span>
                        </div>
                      </div>

                      {item.checkOut?.photoBase64 && (
                        <div className="h-20 w-full rounded-lg overflow-hidden border border-slate-200/50 dark:border-slate-800/80 relative bg-slate-950">
                          <img 
                            src={item.checkOut.photoBase64} 
                            alt="Hodômetro final" 
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900 to-transparent p-1.5">
                            <span className="text-[8px] font-mono text-white tracking-widest font-bold">📷 HODÔMETRO FINAL DETAC</span>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-850">
                        <span className="flex items-center gap-1 font-bold text-indigo-500">
                          Serviço Concluído Hoje
                        </span>
                        <span className="text-slate-400 text-[9px] uppercase font-bold tracking-wider">Ver Ficha Completa</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : activeTab === 'history' ? (
          <div className="space-y-4" id="historical-checkout-list-container">
            <div className="flex items-center justify-between border-b pb-3 border-slate-200 dark:border-slate-800 flex-wrap gap-2">
              <div>
                <h3 className="text-sm font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider">Resultados das Viagens Passadas</h3>
                <p className="text-xs text-slate-455">Histórico unificado de rotas concluídas em períodos anteriores</p>
              </div>
              <span className="px-3 py-1 bg-slate-100 dark:bg-slate-900 text-[11px] font-black font-sans text-slate-650 dark:text-slate-350 rounded-full border border-slate-200 dark:border-slate-850">
                Pág. {currentHistoryPage}/{totalHistoryPages} ({filteredHistoricalJourneys.length} registros)
              </span>
            </div>

            {filteredHistoricalJourneys.length === 0 ? (
              <div className="p-16 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl bg-white dark:bg-slate-900/40">
                <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto mb-3" />
                <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">Nenhum Checkout nos Dias Anteriores</h4>
                <p className="text-xs text-slate-450 mt-1 max-w-sm mx-auto">
                  Tente reajustar seu filtro de datas, buscar por outro nome de motorista, ou selecionar outra base operacional.
                </p>
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {paginatedHistoricalJourneys.map((j) => {
                    const durationText = getDriverDailyJourneyTime(j.driverCpf, j.date);
                    const elapsedKm = getDriverDailyKm(j.driverCpf, j.date);

                    return (
                      <div
                        key={j.id}
                        onClick={() => setInspectJourney(j)}
                        className={`p-5 rounded-2xl border hover:border-blue-500 hover:shadow-sm hover:scale-[1.01] transition-all duration-200 cursor-pointer flex flex-col justify-between gap-4 text-left ${
                          theme === 'dark' 
                            ? 'bg-slate-900/60 border-slate-805 hover:bg-slate-850' 
                            : 'bg-white border-slate-200 hover:bg-slate-50 shadow-xs'
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                                Checkout Concluído
                              </span>
                              {(() => {
                                const routesCount = j.allCps?.filter(cp => cp.type === 'CHECK_OUT').length || 1;
                                const label = routesCount > 1 ? `${routesCount} Rotas Concluídas` : `1 Rota Concluída`;
                                return (
                                  <span className="bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-400 dark:border-blue-900 text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider font-sans border">
                                    {label}
                                  </span>
                                );
                              })()}
                            </div>
                            <span className="text-[10px] text-slate-455 font-semibold font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                              📅 {j.checkOut ? formatDateTime(j.checkOut.timestamp).split(',')[0] : j.date}
                            </span>
                          </div>

                          <div>
                            <h4 className="font-extrabold text-sm uppercase text-slate-800 dark:text-slate-100">
                              {j.driverNome}
                            </h4>
                            <p className="text-[11px] text-slate-455 flex items-center gap-1.5 mt-0.5">
                              <span>Placa: <strong className="font-mono font-extrabold text-slate-650 dark:text-slate-300">{j.driverPlaca}</strong></span>
                              <span>•</span>
                              <span>Base: <strong>{j.base}</strong></span>
                            </p>
                          </div>

                          {/* Journey Summary Stats details */}
                          <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-xl border border-slate-150/40 dark:border-slate-900 text-[10px] leading-relaxed">
                            <div>
                              <span className="block text-[8px] text-slate-400 font-bold uppercase tracking-wide">Primeira Saída</span>
                              <span className="font-bold text-slate-750 dark:text-slate-350">
                                🕒 {j.checkIn ? formatDateTime(j.checkIn.timestamp).split(',')[1] : '--'}
                              </span>
                            </div>
                            <div>
                              <span className="block text-[8px] text-slate-400 font-bold uppercase tracking-wide">Última Chegada</span>
                              <span className="font-bold text-slate-750 dark:text-slate-350">
                                🕒 {j.checkOut ? formatDateTime(j.checkOut.timestamp).split(',')[1] : '--'}
                              </span>
                            </div>
                            <div className="pt-1.5 border-t border-slate-150/40 dark:border-slate-800">
                              <span className="block text-[8px] text-slate-400 font-bold uppercase tracking-wide">Tempo Total</span>
                              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                                {durationText}
                              </span>
                            </div>
                            <div className="pt-1.5 border-t border-slate-150/40 dark:border-slate-800">
                              <span className="block text-[8px] text-slate-400 font-bold uppercase tracking-wide">Deslocamento</span>
                              <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                                {elapsedKm > 0 ? `${elapsedKm} km` : 'Lançado s/ Km'}
                              </span>
                            </div>
                          </div>

                          {/* Unified Daily Timeline of Statuses */}
                          <div className="space-y-1 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-xl border border-slate-150/40 dark:border-slate-900 text-[10px]">
                            <span className="block text-[8px] text-slate-400 font-bold uppercase tracking-wider mb-2">
                              Registros e Status de Hoje ({j.allCps?.length || 0})
                            </span>
                            <div className="flex flex-col gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
                              {j.allCps?.map((cp) => {
                                const time = formatDateTime(cp.timestamp).split(',')[1];
                                const typeText = cp.type === 'CHECK_IN' 
                                  ? 'Saída (Check-In)' 
                                  : cp.type === 'AGUARDANDO_DEMANDA' 
                                    ? 'Aguardando Demanda' 
                                    : 'Chegada (Check-Out)';
                                const dotColor = cp.type === 'CHECK_IN' 
                                  ? 'bg-blue-500' 
                                  : cp.type === 'AGUARDANDO_DEMANDA' 
                                    ? 'bg-amber-500' 
                                    : 'bg-emerald-500';
                                
                                return (
                                  <div key={cp.id} className="relative flex items-center gap-2">
                                    {/* bullet dot */}
                                    <span className={`absolute -left-[11px] h-1.5 w-1.5 rounded-full ${dotColor} ring-2 ring-white dark:ring-slate-900`} />
                                    <span className="font-extrabold text-slate-500 dark:text-slate-400 font-mono w-9 shrink-0">{time}</span>
                                    <span className="font-bold text-slate-700 dark:text-slate-300 truncate">{typeText}</span>
                                    <span className="text-[9px] font-mono text-slate-400 ml-auto flex items-center gap-1 shrink-0">
                                      <span className="bg-slate-200 dark:bg-slate-800 px-1 py-0.2 rounded text-[8px] font-semibold">{cp.base}</span>
                                      {cp.km > 0 && <span className="font-semibold text-slate-500">• {cp.km}km</span>}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        {/* Photo Thumbnail previews side by side if available */}
                        {j.checkOut?.photoBase64 && (
                          <div className="h-16 w-full rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 relative bg-slate-950">
                            <img
                              src={j.checkOut.photoBase64}
                              alt="Hodômetro Final"
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent flex items-end p-1">
                              <span className="text-[7.5px] font-mono text-white tracking-widest font-bold">VERIFICAÇÃO COMPROVANTE</span>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between text-[10px] border-t border-slate-100 dark:border-slate-850 pt-2 text-slate-455 mt-1">
                          <span className="text-slate-400">Auditoria veridência</span>
                          <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-blue-500 hover:text-white rounded-lg transition text-xs font-bold text-blue-600 dark:text-blue-400">
                            Ver Ficha
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pagination Controls Footer */}
                {totalHistoryPages > 1 && (
                  <div className={`mt-6 p-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-3 select-none ${
                    theme === 'dark' 
                      ? 'bg-slate-900/40 border-slate-805 text-slate-400' 
                      : 'bg-white border-slate-200 text-slate-500 shadow-xs'
                  }`}>
                    <div className="text-xs font-medium">
                      Mostrando <span className="font-bold text-slate-700 dark:text-slate-300">{((currentHistoryPage - 1) * HISTORIES_PER_PAGE) + 1}</span> a <span className="font-bold text-slate-700 dark:text-slate-300">{Math.min(currentHistoryPage * HISTORIES_PER_PAGE, filteredHistoricalJourneys.length)}</span> de <span className="font-bold text-slate-700 dark:text-slate-300">{filteredHistoricalJourneys.length}</span> resumos
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={currentHistoryPage === 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          setHistoryPage(prev => Math.max(1, prev - 1));
                        }}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-bold transition disabled:opacity-40 disabled:pointer-events-none cursor-pointer ${
                          theme === 'dark'
                            ? 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        <span>Anterior</span>
                      </button>

                      <div className="flex items-center gap-1 px-1">
                        {Array.from({ length: totalHistoryPages }, (_, i) => i + 1).map((p) => {
                          if (totalHistoryPages > 5) {
                            const isNearCurrent = Math.abs(p - currentHistoryPage) <= 1;
                            const isEdge = p === 1 || p === totalHistoryPages;
                            if (!isNearCurrent && !isEdge) {
                              if (p === 2 || p === totalHistoryPages - 1) {
                                return <span key={p} className="text-slate-400 text-xs px-1">...</span>;
                              }
                              return null;
                            }
                          }

                          return (
                            <button
                              key={p}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setHistoryPage(p);
                              }}
                              className={`h-7 w-7 rounded-md text-xs font-bold flex items-center justify-center transition cursor-pointer ${
                                p === currentHistoryPage
                                  ? 'bg-blue-600 text-white'
                                  : theme === 'dark'
                                    ? 'text-slate-400 hover:bg-slate-800'
                                    : 'text-slate-650 hover:bg-slate-100'
                              }`}
                            >
                              {p}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        disabled={currentHistoryPage === totalHistoryPages}
                        onClick={(e) => {
                          e.stopPropagation();
                          setHistoryPage(prev => Math.min(totalHistoryPages, prev + 1));
                        }}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-bold transition disabled:opacity-40 disabled:pointer-events-none cursor-pointer ${
                          theme === 'dark'
                            ? 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span>Próximo</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Spreadsheet View */
          <div className="space-y-4" id="spreadsheet-view-container">
            {/* Spreadsheet Actions / Info */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3 border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider">Planilha Integrada de Auditoria</h3>
                <p className="text-xs text-slate-400">Visualização tabular detalhada de jornadas (uma linha por motorista/data) e exportação direta de registros</p>
              </div>
              
              <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
                <div className="flex items-center gap-2.5 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-200/50 dark:border-slate-800/50 text-[11px]">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">Largura das Colunas:</span>
                  <div className="flex items-center gap-2">
                    <button 
                      type="button"
                      onClick={() => setColWidth(w => Math.max(80, w - 15))}
                      className="p-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 font-bold transition-all flex items-center justify-center cursor-pointer"
                      title="Diminuir"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <input 
                      type="range" 
                      min="85" 
                      max="250" 
                      value={colWidth} 
                      onChange={(e) => setColWidth(Number(e.target.value))}
                      className="w-20 sm:w-28 accent-blue-500 h-1 rounded-lg cursor-pointer bg-slate-200 dark:bg-slate-800"
                    />
                    <button 
                      type="button"
                      onClick={() => setColWidth(w => Math.min(250, w + 15))}
                      className="p-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 font-bold transition-all flex items-center justify-center cursor-pointer"
                      title="Aumentar"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <span className="font-mono text-[10px] w-10 text-right text-slate-500 dark:text-slate-400 font-bold">{colWidth}px</span>
                  </div>
                </div>

                <span className="px-3 py-1.5 bg-slate-100 dark:bg-slate-900 text-[11px] font-black font-sans text-slate-650 dark:text-slate-350 rounded-xl border border-slate-200 dark:border-slate-850">
                  {filteredSpreadsheetRows.length} linhas filtradas
                </span>
                
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  <span>Exportar Planilha (Excel/CSV)</span>
                </button>
              </div>
            </div>

            {/* Interactive Grid Spreadsheet */}
            <div className={`border rounded-2xl overflow-hidden transition-colors ${
              theme === 'dark' ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}>
              {/* Spreadsheet layout headers: A, B, C, D, etc. to look like an authentic Excel/Sheets spreadsheet */}
              <div className="overflow-auto w-full max-h-[750px] md:max-h-[850px] min-h-[500px] scrollbar-thin">
                <table className="w-full text-left border-collapse table-auto text-xs" style={{ minWidth: 'max-content' }}>
                  {/* Grid Letter Indicators Header Row */}
                  <thead className={`sticky top-0 z-20 ${
                    theme === 'dark' ? 'bg-slate-900 border-slate-850 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-800'
                  } border-b shadow-sm`}>
                    <tr className="divide-x divide-slate-250 dark:divide-slate-800">
                             <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500" style={{ minWidth: `${colWidth * 0.7}px` }}>A</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500" style={{ minWidth: `${colWidth * 1.5}px` }}>B</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500" style={{ minWidth: `${colWidth * 0.8}px` }}>C</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500 bg-blue-500/10 text-blue-650 dark:text-blue-300" colSpan={3}>1ª SAÍDA (CHECK-IN)</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500 bg-emerald-500/10 text-emerald-650 dark:text-emerald-300" colSpan={3}>1ª SAÍDA (CHECK-OUT)</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500 bg-amber-500/10 text-amber-650 dark:text-amber-300" colSpan={2}>FILA (AGUARDANDO)</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500 bg-purple-500/10 text-purple-650 dark:text-purple-300" colSpan={3}>2ª SAÍDA (CHECK-IN)</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500 bg-pink-500/10 text-pink-650 dark:text-pink-300" colSpan={3}>2ª SAÍDA (CHECK-OUT)</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-indigo-650 dark:text-indigo-300 bg-indigo-500/10" colSpan={2}>TOTAIS</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500 w-24" style={{ minWidth: `${colWidth * 1.3}px` }}>Actions</th>
                    </tr>
                    {/* Human readable descriptions Row */}
                    <tr className={`divide-x divide-slate-250 dark:divide-slate-800 ${
                      theme === 'dark' ? 'bg-slate-900 text-slate-300' : 'bg-slate-50 text-slate-600 font-bold'
                    } border-b text-[10px] text-center`}>
                      <th className="w-10 px-2 py-2 text-center text-[9px] font-mono text-slate-400" style={{ minWidth: '40px' }}>#</th>
                      <th className="px-2 py-2 text-left" style={{ minWidth: `${colWidth * 0.7}px` }}>Base</th>
                      <th className="px-2 py-2 text-left" style={{ minWidth: `${colWidth * 1.5}px` }}>Motorista</th>
                      <th className="px-2 py-2 text-left" style={{ minWidth: `${colWidth * 0.8}px` }}>Placa</th>
                      
                      {/* Check-In 1 */}
                      <th className="px-2 py-2 bg-blue-500/5 text-blue-600 dark:text-blue-400" style={{ minWidth: `${colWidth}px` }}>Data</th>
                      <th className="px-2 py-2 bg-blue-500/5 text-blue-600 dark:text-blue-400" style={{ minWidth: `${colWidth}px` }}>Hora</th>
                      <th className="px-2 py-2 bg-blue-500/5 text-blue-600 dark:text-blue-400" style={{ minWidth: `${colWidth}px` }}>KM</th>
                      
                      {/* Check-Out 1 */}
                      <th className="px-2 py-2 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400" style={{ minWidth: `${colWidth}px` }}>Data</th>
                      <th className="px-2 py-2 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400" style={{ minWidth: `${colWidth}px` }}>Hora</th>
                      <th className="px-2 py-2 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400" style={{ minWidth: `${colWidth}px` }}>KM</th>
                      
                      {/* Aguardando Demanda */}
                      <th className="px-2 py-2 bg-amber-500/5 text-amber-600 dark:text-amber-400" style={{ minWidth: `${colWidth}px` }}>Data</th>
                      <th className="px-2 py-2 bg-amber-500/5 text-amber-600 dark:text-amber-400" style={{ minWidth: `${colWidth}px` }}>Hora</th>
                      
                      {/* Check-In 2 */}
                      <th className="px-2 py-2 bg-purple-500/5 text-purple-600 dark:text-purple-400" style={{ minWidth: `${colWidth}px` }}>Data</th>
                      <th className="px-2 py-2 bg-purple-500/5 text-purple-600 dark:text-purple-400" style={{ minWidth: `${colWidth}px` }}>Hora</th>
                      <th className="px-2 py-2 bg-purple-500/5 text-purple-600 dark:text-purple-400" style={{ minWidth: `${colWidth}px` }}>KM</th>
                      
                      {/* Check-Out 2 */}
                      <th className="px-2 py-2 bg-pink-500/5 text-pink-600 dark:text-pink-400" style={{ minWidth: `${colWidth}px` }}>Data</th>
                      <th className="px-2 py-2 bg-pink-500/5 text-pink-600 dark:text-pink-400" style={{ minWidth: `${colWidth}px` }}>Hora</th>
                      <th className="px-2 py-2 bg-pink-500/5 text-pink-600 dark:text-pink-400" style={{ minWidth: `${colWidth}px` }}>KM</th>
                      
                      {/* Totais */}
                      <th className="px-2 py-2 bg-indigo-500/5 text-indigo-600 dark:text-indigo-400" style={{ minWidth: `${colWidth * 1.1}px` }}>Km Diário</th>
                      <th className="px-2 py-2 bg-indigo-500/5 text-indigo-600 dark:text-indigo-400" style={{ minWidth: `${colWidth * 1.1}px` }}>Tempo Jornada</th>
                      
                      <th className="px-2 py-2 text-center" style={{ minWidth: `${colWidth * 1.3}px` }}>Ações</th>
                    </tr>

                    {/* Column Search Filter Inputs Row */}
                    <tr className={`divide-x divide-slate-200 dark:divide-slate-800 ${
                      theme === 'dark' ? 'bg-slate-900' : 'bg-slate-100'
                    } border-b`}>
                      <td className="w-10 px-1 py-1 text-center bg-slate-500/5" style={{ minWidth: '40px' }}></td>
                      <td className="px-1 py-1" style={{ minWidth: `${colWidth * 0.7}px` }}>
                        <input 
                          type="text" 
                          placeholder="Filtro" 
                          value={sheetFilters.base} 
                          onChange={(e) => setSheetFilters({ ...sheetFilters, base: e.target.value })}
                          className={`w-full text-[10px] p-1 border rounded focus:outline-none focus:border-blue-500 bg-transparent ${
                            theme === 'dark' ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'
                          }`}
                        />
                      </td>
                      <td className="px-1 py-1" style={{ minWidth: `${colWidth * 1.5}px` }}>
                        <input 
                          type="text" 
                          placeholder="Filtro" 
                          value={sheetFilters.motorista} 
                          onChange={(e) => setSheetFilters({ ...sheetFilters, motorista: e.target.value })}
                          className={`w-full text-[10px] p-1 border rounded focus:outline-none focus:border-blue-500 bg-transparent ${
                            theme === 'dark' ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'
                          }`}
                        />
                      </td>
                      <td className="px-1 py-1" style={{ minWidth: `${colWidth * 0.8}px` }}>
                        <input 
                          type="text" 
                          placeholder="Filtro" 
                          value={sheetFilters.placa} 
                          onChange={(e) => setSheetFilters({ ...sheetFilters, placa: e.target.value })}
                          className={`w-full text-[10px] p-1 border rounded focus:outline-none focus:border-blue-500 bg-transparent ${
                            theme === 'dark' ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'
                          }`}
                        />
                      </td>
                      
                      {/* Check-In 1 Date/Time */}
                      <td className="px-1 py-1 bg-blue-500/5" style={{ minWidth: `${colWidth}px` }}>
                        <input 
                          type="text" 
                          placeholder="Data" 
                          value={sheetFilters.ci1Date} 
                          onChange={(e) => setSheetFilters({ ...sheetFilters, ci1Date: e.target.value })}
                          className={`w-full text-[10px] p-1 border rounded focus:outline-none focus:border-blue-500 bg-transparent ${
                            theme === 'dark' ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'
                          }`}
                        />
                      </td>
                      <td className="px-1 py-1 bg-blue-500/5" style={{ minWidth: `${colWidth}px` }}>
                        <input 
                          type="text" 
                          placeholder="Hora" 
                          value={sheetFilters.ci1Time} 
                          onChange={(e) => setSheetFilters({ ...sheetFilters, ci1Time: e.target.value })}
                          className={`w-full text-[10px] p-1 border rounded focus:outline-none focus:border-blue-500 bg-transparent ${
                            theme === 'dark' ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'
                          }`}
                        />
                      </td>
                      <td className="px-1 py-1 bg-blue-500/5" style={{ minWidth: `${colWidth}px` }}></td>

                      {/* Check-Out 1 Date/Time */}
                      <td className="px-1 py-1 bg-emerald-500/5" style={{ minWidth: `${colWidth}px` }}>
                        <input 
                          type="text" 
                          placeholder="Data" 
                          value={sheetFilters.co1Date} 
                          onChange={(e) => setSheetFilters({ ...sheetFilters, co1Date: e.target.value })}
                          className={`w-full text-[10px] p-1 border rounded focus:outline-none focus:border-blue-500 bg-transparent ${
                            theme === 'dark' ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'
                          }`}
                        />
                      </td>
                      <td className="px-1 py-1 bg-emerald-500/5" style={{ minWidth: `${colWidth}px` }}>
                        <input 
                          type="text" 
                          placeholder="Hora" 
                          value={sheetFilters.co1Time} 
                          onChange={(e) => setSheetFilters({ ...sheetFilters, co1Time: e.target.value })}
                          className={`w-full text-[10px] p-1 border rounded focus:outline-none focus:border-blue-500 bg-transparent ${
                            theme === 'dark' ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'
                          }`}
                        />
                      </td>
                      <td className="px-1 py-1 bg-emerald-500/5" style={{ minWidth: `${colWidth}px` }}></td>

                      {/* Aguardando Demanda Date/Time */}
                      <td className="px-1 py-1 bg-amber-500/5" style={{ minWidth: `${colWidth}px` }}>
                        <input 
                          type="text" 
                          placeholder="Data" 
                          value={sheetFilters.waitDate} 
                          onChange={(e) => setSheetFilters({ ...sheetFilters, waitDate: e.target.value })}
                          className={`w-full text-[10px] p-1 border rounded focus:outline-none focus:border-blue-500 bg-transparent ${
                            theme === 'dark' ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'
                          }`}
                        />
                      </td>
                      <td className="px-1 py-1 bg-amber-500/5" style={{ minWidth: `${colWidth}px` }}>
                        <input 
                          type="text" 
                          placeholder="Hora" 
                          value={sheetFilters.waitTime} 
                          onChange={(e) => setSheetFilters({ ...sheetFilters, waitTime: e.target.value })}
                          className={`w-full text-[10px] p-1 border rounded focus:outline-none focus:border-blue-500 bg-transparent ${
                            theme === 'dark' ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'
                          }`}
                        />
                      </td>

                      {/* Check-In 2 Date/Time */}
                      <td className="px-1 py-1 bg-purple-500/5" style={{ minWidth: `${colWidth}px` }}>
                        <input 
                          type="text" 
                          placeholder="Data" 
                          value={sheetFilters.ci2Date} 
                          onChange={(e) => setSheetFilters({ ...sheetFilters, ci2Date: e.target.value })}
                          className={`w-full text-[10px] p-1 border rounded focus:outline-none focus:border-blue-500 bg-transparent ${
                            theme === 'dark' ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'
                          }`}
                        />
                      </td>
                      <td className="px-1 py-1 bg-purple-500/5" style={{ minWidth: `${colWidth}px` }}>
                        <input 
                          type="text" 
                          placeholder="Hora" 
                          value={sheetFilters.ci2Time} 
                          onChange={(e) => setSheetFilters({ ...sheetFilters, ci2Time: e.target.value })}
                          className={`w-full text-[10px] p-1 border rounded focus:outline-none focus:border-blue-500 bg-transparent ${
                            theme === 'dark' ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'
                          }`}
                        />
                      </td>
                      <td className="px-1 py-1 bg-purple-500/5" style={{ minWidth: `${colWidth}px` }}></td>

                      {/* Check-Out 2 Date/Time */}
                      <td className="px-1 py-1 bg-pink-500/5" style={{ minWidth: `${colWidth}px` }}>
                        <input 
                          type="text" 
                          placeholder="Data" 
                          value={sheetFilters.co2Date} 
                          onChange={(e) => setSheetFilters({ ...sheetFilters, co2Date: e.target.value })}
                          className={`w-full text-[10px] p-1 border rounded focus:outline-none focus:border-blue-500 bg-transparent ${
                            theme === 'dark' ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'
                          }`}
                        />
                      </td>
                      <td className="px-1 py-1 bg-pink-500/5" style={{ minWidth: `${colWidth}px` }}>
                        <input 
                          type="text" 
                          placeholder="Hora" 
                          value={sheetFilters.co2Time} 
                          onChange={(e) => setSheetFilters({ ...sheetFilters, co2Time: e.target.value })}
                          className={`w-full text-[10px] p-1 border rounded focus:outline-none focus:border-blue-500 bg-transparent ${
                            theme === 'dark' ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'
                          }`}
                        />
                      </td>
                      <td className="px-1 py-1 bg-pink-500/5" style={{ minWidth: `${colWidth}px` }}></td>
                      
                      {/* Totais (Blank filters) */}
                      <td className="px-1 py-1 bg-indigo-500/5" style={{ minWidth: `${colWidth * 1.1}px` }}></td>
                      <td className="px-1 py-1 bg-indigo-500/5" style={{ minWidth: `${colWidth * 1.1}px` }}></td>
                      
                      <td className="px-1 py-1 text-center" style={{ minWidth: `${colWidth * 1.3}px` }}>
                        <button
                          type="button"
                          onClick={() => setSheetFilters({
                            base: '', motorista: '', cpf: '', placa: '', telefone: '',
                            ci1Date: '', ci1Time: '', waitDate: '', waitTime: '',
                            co1Date: '', co1Time: '', ci2Date: '', ci2Time: '',
                            co2Date: '', co2Time: ''
                          })}
                          className="text-[9px] text-red-500 hover:underline font-bold"
                        >
                          Limpar
                        </button>
                      </td>
                    </tr>
                  </thead>
                  
                  {/* Spreadsheet Grid Body */}
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-850">
                    {filteredSpreadsheetRows.length === 0 ? (
                      <tr>
                        <td colSpan={21} className="p-12 text-center text-slate-400">
                          <AlertTriangle className="h-6 w-6 text-amber-500 mx-auto mb-2" />
                          <p className="font-bold">Nenhum registro encontrado na planilha.</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">Tente limpar ou ajustar seus filtros de busca acima.</p>
                        </td>
                      </tr>
                    ) : (
                      filteredSpreadsheetRows.map((row, index) => {
                        // Group the row as a temporary Journey for inspectJourney detail modal compatibility
                        const associatedJourney: Journey = {
                          id: `sheet-inspect-${row.driverCpf}-${row.date}`,
                          driverCpf: row.driverCpf,
                          driverNome: row.driverNome,
                          driverPlaca: row.driverPlaca,
                          base: row.base,
                          isCompleted: row.co1Date !== '-' || row.co2Date !== '-',
                          date: row.date,
                          checkIn: row.originalCps.find(cp => cp.type === 'CHECK_IN' && getDepartureNumber(cp, checkpoints) === 1) || row.originalCps.find(cp => cp.type === 'CHECK_IN'),
                          waiting: row.originalCps.find(cp => cp.type === 'AGUARDANDO_DEMANDA'),
                          checkOut: row.originalCps.find(cp => cp.type === 'CHECK_OUT' && getDepartureNumber(cp, checkpoints) === 1) || row.originalCps.find(cp => cp.type === 'CHECK_OUT')
                        };

                        return (
                          <tr 
                            key={associatedJourney.id}
                            className={`divide-x divide-slate-200 dark:divide-slate-850 hover:bg-blue-50/30 dark:hover:bg-blue-950/20 transition-colors ${
                              index % 2 === 0 
                                ? theme === 'dark' ? 'bg-slate-900/10' : 'bg-slate-50/40'
                                : theme === 'dark' ? 'bg-slate-900/30' : 'bg-white'
                            }`}
                          >
                            {/* Row number index */}
                            <td className="px-2 py-2 text-center font-mono text-[10px] text-slate-400 bg-slate-100/30 dark:bg-slate-900/20" style={{ minWidth: '40px' }}>
                              {index + 1}
                            </td>
                            {/* Base */}
                            <td className="px-2 py-2 font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap" style={{ minWidth: `${colWidth * 0.7}px` }}>
                              {row.base}
                            </td>
                            {/* Motorista */}
                            <td className="px-2 py-2 font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap" style={{ minWidth: `${colWidth * 1.5}px` }}>
                              {row.driverNome}
                            </td>
                            {/* Placa */}
                            <td className="px-2 py-2 font-mono text-xs font-bold tracking-wider uppercase text-slate-700 dark:text-slate-300" style={{ minWidth: `${colWidth * 0.8}px` }}>
                              {row.driverPlaca}
                            </td>

                            {/* Check-In 1 */}
                            <td className="px-2 py-2 font-mono text-center text-slate-650 dark:text-slate-350 bg-blue-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.ci1Date}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-650 dark:text-slate-350 bg-blue-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.ci1Time}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-450 bg-blue-500/5 whitespace-nowrap font-bold" style={{ minWidth: `${colWidth}px` }}>{row.ci1Km}</td>

                            {/* Check-Out 1 */}
                            <td className="px-2 py-2 font-mono text-center text-slate-650 dark:text-slate-350 bg-emerald-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.co1Date}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-650 dark:text-slate-350 bg-emerald-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.co1Time}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-450 bg-emerald-500/5 whitespace-nowrap font-bold" style={{ minWidth: `${colWidth}px` }}>{row.co1Km}</td>

                            {/* Aguardando Demanda */}
                            <td className="px-2 py-2 font-mono text-center text-slate-650 dark:text-slate-350 bg-amber-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.waitDate}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-650 dark:text-slate-350 bg-amber-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.waitTime}</td>

                            {/* Check-In 2 */}
                            <td className="px-2 py-2 font-mono text-center text-slate-650 dark:text-slate-350 bg-purple-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.ci2Date}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-650 dark:text-slate-350 bg-purple-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.ci2Time}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-450 bg-purple-500/5 whitespace-nowrap font-bold" style={{ minWidth: `${colWidth}px` }}>{row.ci2Km}</td>

                            {/* Check-Out 2 */}
                            <td className="px-2 py-2 font-mono text-center text-slate-650 dark:text-slate-350 bg-pink-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.co2Date}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-650 dark:text-slate-350 bg-pink-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.co2Time}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-450 bg-pink-500/5 whitespace-nowrap font-bold" style={{ minWidth: `${colWidth}px` }}>{row.co2Km}</td>

                            {/* Totais */}
                            <td className="px-2 py-2 font-mono text-center text-indigo-700 dark:text-indigo-300 bg-indigo-500/5 whitespace-nowrap font-bold" style={{ minWidth: `${colWidth * 1.1}px` }}>{row.kmTotalDiario}</td>
                            <td className="px-2 py-2 font-mono text-center text-indigo-700 dark:text-indigo-300 bg-indigo-500/5 whitespace-nowrap font-bold" style={{ minWidth: `${colWidth * 1.1}px` }}>{row.tempoJornada}</td>

                            {/* Actions */}
                            <td className="px-2 py-2 text-center whitespace-nowrap" style={{ minWidth: `${colWidth * 1.3}px` }}>
                              <div className="flex items-center gap-2 justify-center">
                                <button
                                  type="button"
                                  onClick={() => setInspectJourney(associatedJourney)}
                                  className="px-2 py-1 bg-blue-50 hover:bg-blue-500 text-blue-600 hover:text-white dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-600 dark:hover:text-white rounded-lg transition-all text-[11px] font-bold border border-blue-200/40 dark:border-blue-900/40 cursor-pointer inline-flex items-center gap-1"
                                >
                                  <Eye className="h-3 w-3" />
                                  <span>Ficha</span>
                                </button>
                                <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />
                                <div className="flex items-center gap-1">
                                  {row.originalCps.map((cp) => {
                                    if (!cp.photoBase64) return null;
                                    let label = 'Foto';
                                    if (cp.type === 'CHECK_IN') {
                                      label = getDepartureNumber(cp, checkpoints) === 1 ? 'CI 1' : 'CI 2';
                                    } else if (cp.type === 'CHECK_OUT') {
                                      label = getDepartureNumber(cp, checkpoints) === 1 ? 'CO 1' : 'CO 2';
                                    } else if (cp.type === 'AGUARDANDO_DEMANDA') {
                                      label = 'Fila';
                                    }
                                    return (
                                      <button
                                        key={cp.id}
                                        type="button"
                                        onClick={() => setPreviewPhoto({ url: cp.photoBase64!, title: `Foto ${label} - ${cp.driverNome}` })}
                                        className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 rounded text-[9px] font-mono font-bold border border-slate-200 dark:border-slate-750 transition cursor-pointer"
                                      >
                                        {label}
                                      </button>
                                    );
                                  })}
                                  {row.originalCps.every(cp => !cp.photoBase64) && (
                                    <span className="text-[10px] text-slate-400 italic">Sem mídias</span>
                                  )}
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Visualizer Inspector Detail Modal */}
      {inspectCheckpoint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto animate-fade-in text-slate-800 font-sans">
          <div className="bg-white border border-slate-200 max-w-4xl w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col my-8 max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-900 border-b border-slate-850 flex items-center justify-between text-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 bg-emerald-950/80 border border-emerald-500 rounded-lg flex items-center justify-center text-emerald-400 shrink-0">
                  <CheckCircle className="h-5 w-5" />
                </div>
                <div className="text-left">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block leading-none">Resumo Integrado</span>
                  <h3 className="text-base font-bold text-slate-100 mt-1">Conclusão de Turno - {inspectCheckpoint.driverNome}</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectJourney(null)}
                className="text-slate-400 hover:text-white font-semibold text-xs bg-slate-800 hover:bg-slate-750 px-4 py-2 rounded-lg transition"
              >
                Fechar Resumo
              </button>
            </div>

            {/* Modal Scroll Content */}
            <div className="p-6 bg-slate-50 overflow-y-auto flex-1 flex flex-col gap-6 text-left">
              
              {/* Meta and Key stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-150 rounded-xl p-4 shadow-sm">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Motorista</span>
                  <p className="text-sm font-extrabold text-slate-800 mt-1">{inspectCheckpoint.driverNome}</p>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">Placa: {inspectCheckpoint.driverPlaca}</p>
                  {inspectJourney?.checkIn?.secondDeparture && (
                    <span className="mt-1.5 inline-block bg-purple-100 text-purple-700 border border-purple-200 text-[10px] px-2 py-0.5 rounded font-bold uppercase font-mono">
                      Segunda Saída
                    </span>
                  )}
                </div>
                <div className="bg-white border border-slate-150 rounded-xl p-4 shadow-sm">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Base Atendimento</span>
                  <p className="text-sm font-extrabold text-slate-800 mt-1">{inspectCheckpoint.base}</p>
                </div>
                <div className="bg-white border border-slate-150 rounded-xl p-4 shadow-sm border-l-4 border-l-blue-500">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-500 flex items-center gap-1 flex-row">
                    <Clock className="h-3 w-3" /> Tempo de Jornada Total
                  </span>
                  <p className="text-xl font-black text-blue-600 mt-1">{totalJourneyTimeText}</p>
                  <p className="text-xs text-slate-404 mt-0.5">Todas saídas acumuladas hoje</p>
                </div>
                <div className="bg-white border border-slate-150 rounded-xl p-4 shadow-sm border-l-4 border-l-emerald-500">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 flex items-center gap-1">
                    <Compass className="h-3 w-3" /> Total Percorrido
                  </span>
                  <p className="text-xl font-black text-emerald-600 mt-1">{totalJourneyKm > 0 ? `${totalJourneyKm} km` : '0 km'}</p>
                  <p className="text-xs text-slate-404 mt-0.5">Estágios acumulados hoje</p>
                </div>
              </div>

              {(() => {
                const releaseLog = checkpoints.find(
                  (cp) =>
                    cp.driverCpf === inspectCheckpoint.driverCpf &&
                    getCpsLocalDate(cp.timestamp) === inspectJourney.date &&
                    cp.type === 'CHECK_OUT' &&
                    cp.releasedBy
                );
                if (!releaseLog) return null;
                return (
                  <div className="bg-emerald-50 p-4 rounded-xl border-2 border-emerald-500/20 text-left flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-black uppercase text-emerald-800 tracking-wider">Liberação Sem Carga (Liberado Vazio)</p>
                      <p className="text-xs font-bold text-emerald-700 mt-1">
                        Este motorista foi liberado sem necessidade de carga por: <span className="underline font-black text-emerald-950">{releaseLog.releasedBy}</span>
                      </p>
                      <p className="text-[10px] text-emerald-600 font-semibold mt-1">
                        Confirmado pelo motorista em: {new Date(releaseLog.timestamp).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* Dynamic Journey Stages Flow (Mapping all check-ins, check-outs, and waitings logged on this specific day) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {(() => {
                  const journeyCps = checkpoints
                    .filter(
                      (cp) =>
                        cp.driverCpf === inspectCheckpoint.driverCpf &&
                        getCpsLocalDate(cp.timestamp) === inspectJourney.date
                    )
                    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

                  if (journeyCps.length === 0) {
                    return (
                      <div className="col-span-full py-12 text-center text-slate-400 italic bg-white border border-slate-200 rounded-2xl">
                        Nenhum registro de checkpoint localizado para esta jornada.
                      </div>
                    );
                  }

                  const checkIns = journeyCps.filter(c => c.type === 'CHECK_IN');
                  const checkOuts = journeyCps.filter(c => c.type === 'CHECK_OUT');

                  return journeyCps.map((cp, idx) => {
                    const depNum = getDepartureNumber(cp, checkpoints);
                    const depLabel = getDepartureLabelText(depNum);

                    if (cp.type === 'CHECK_IN') {
                      return (
                        <div key={cp.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col gap-4 text-left">
                          <div className="flex items-center justify-between border-b pb-2.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                              <span className="text-[10px] font-extrabold text-blue-600 uppercase tracking-widest">Início (Check-In)</span>
                              <span className={`text-[8px] font-bold px-1.5 py-0.2 rounded-full uppercase border ${depNum > 1 ? 'bg-purple-100 text-purple-700 border-purple-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                                {depLabel}
                              </span>
                            </div>
                            <span className="text-[9px] font-mono text-slate-400 uppercase font-black bg-slate-100 px-1.5 py-0.5 rounded">Etapa {idx + 1}</span>
                          </div>

                          <div className="flex-1 flex flex-col justify-between gap-4">
                            <div className="space-y-3.5">
                              {/* Map Point check-in */}
                              {cp.location && (
                                <div>
                                  <span className="text-[10px] text-slate-500 font-semibold mb-1 block">Localização inicial no mapa:</span>
                                  <div className="h-32 w-full rounded-xl overflow-hidden border border-slate-200 relative bg-slate-100">
                                    <iframe
                                      title="Admin Check-In Map"
                                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${cp.location.longitude - 0.005}%2C${cp.location.latitude - 0.004}%2C${cp.location.longitude + 0.005}%2C${cp.location.latitude + 0.004}&layer=mapnik&marker=${cp.location.latitude}%2C${cp.location.longitude}`}
                                      className="absolute -top-[45px] left-0 w-full h-[calc(100%+115px)] border-none"
                                      loading="lazy"
                                    />
                                  </div>
                                  <span className="text-[9px] font-mono text-slate-400 block mt-1">
                                    Lat: {cp.location.latitude.toFixed(5)}, Lon: {cp.location.longitude.toFixed(5)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const lat = cp.location?.latitude ?? -23.5505;
                                      const lng = cp.location?.longitude ?? -46.6333;
                                      window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`, '_blank');
                                    }}
                                    className="mt-1.5 w-full py-1.5 px-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg text-[10px] flex items-center justify-center gap-1 transition-all border border-blue-100 cursor-pointer"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                    <span>Abrir Mapa Ampliado</span>
                                  </button>
                                </div>
                              )}

                              <div className="space-y-2 text-slate-750 text-[11px] text-left">
                                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                  <span className="text-[8px] text-slate-400 font-bold block uppercase tracking-wider">DATA / HORA:</span>
                                  <span className="font-bold text-slate-800">{formatDateTime(cp.timestamp)}</span>
                                </div>
                                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                  <span className="text-[8px] text-slate-400 font-bold block uppercase tracking-wider">HODÔMETRO INICIAL:</span>
                                  <span className="font-bold text-blue-600 font-mono text-xs">{cp.km > 0 ? `${cp.km} km` : 'Lançado s/ Km'}</span>
                                </div>
                                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                  <span className="text-[8px] text-slate-400 font-bold block uppercase tracking-wider">CORREÇÃO ACURÁCIA:</span>
                                  <span className="text-emerald-600 font-sans font-bold text-[10px]">{cp.location?.accuracyText ?? 'Verificado via GPS'}</span>
                                </div>
                              </div>
                            </div>

                            {/* Check-In Image with Zoom button */}
                            {cp.photoBase64 && (
                              <div className="flex flex-col gap-1.5">
                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Foto do Hodômetro Inicial</span>
                                <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-50 border border-slate-200 group">
                                  <img
                                    src={cp.photoBase64}
                                    alt="Foto Hodômetro Check-In"
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewPhoto({
                                        url: cp.photoBase64!,
                                        title: `Check-In Inicial - ${cp.driverNome} (KM: ${cp.km > 0 ? cp.km : 'Sem KM'})`
                                      })
                                    }
                                    className="absolute bottom-2 right-2 bg-black/80 hover:bg-black text-white text-[10px] px-2 py-1.5 rounded-lg flex items-center gap-1 transition-all cursor-pointer font-bold"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>Ver foto</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    } else if (cp.type === 'AGUARDANDO_DEMANDA') {
                      return (
                        <div key={cp.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col gap-4 text-left">
                          <div className="flex items-center justify-between border-b pb-2.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                              <span className="text-[10px] font-extrabold text-amber-550 uppercase tracking-widest font-sans">Na Base Aguardando</span>
                              <span className={`text-[8px] font-bold px-1.5 py-0.2 rounded-full uppercase border ${depNum > 1 ? 'bg-purple-100 text-purple-700 border-purple-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                                {depLabel}
                              </span>
                            </div>
                            <span className="text-[9px] font-mono text-slate-400 uppercase font-black bg-slate-100 px-1.5 py-0.5 rounded">Etapa {idx + 1}</span>
                          </div>

                          <div className="flex-1 flex flex-col justify-between gap-4">
                            <div className="space-y-3.5">
                              {/* Map Point waiting */}
                              {cp.location && (
                                <div>
                                  <span className="text-[10px] text-slate-500 font-semibold mb-1 block">Localização pto. base informado:</span>
                                  <div className="h-32 w-full rounded-xl overflow-hidden border border-slate-200 relative bg-slate-100">
                                    <iframe
                                      title="Admin Waiting Map"
                                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${cp.location.longitude - 0.005}%2C${cp.location.latitude - 0.004}%2C${cp.location.longitude + 0.005}%2C${cp.location.latitude + 0.004}&layer=mapnik&marker=${cp.location.latitude}%2C${cp.location.longitude}`}
                                      className="absolute -top-[45px] left-0 w-full h-[calc(100%+115px)] border-none"
                                      loading="lazy"
                                    />
                                  </div>
                                  <span className="text-[9px] font-mono text-slate-400 block mt-1">
                                    Lat: {cp.location.latitude.toFixed(5)}, Lon: {cp.location.longitude.toFixed(5)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const lat = cp.location?.latitude ?? -23.5505;
                                      const lng = cp.location?.longitude ?? -46.6333;
                                      window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`, '_blank');
                                    }}
                                    className="mt-1.5 w-full py-1.5 px-2.5 bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold rounded-lg text-[10px] flex items-center justify-center gap-1 transition-all border border-amber-100 cursor-pointer"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                    <span>Abrir Mapa Ampliado</span>
                                  </button>
                                </div>
                              )}

                              <div className="space-y-2 text-slate-755 text-[11px] text-left">
                                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                  <span className="text-[8px] text-slate-400 font-bold block uppercase tracking-wider">DATA / HORA REGISTRO:</span>
                                  <span className="font-bold text-slate-800">{formatDateTime(cp.timestamp)}</span>
                                </div>
                                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                  <span className="text-[8px] text-slate-400 font-bold block uppercase tracking-wider">LOCALIZAÇÃO FIXADA:</span>
                                  <span className="font-bold text-amber-600 truncate block">Base {cp.base}</span>
                                </div>
                                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                  <span className="text-[8px] text-slate-400 font-bold block uppercase tracking-wider">CORREÇÃO ACURÁCIA:</span>
                                  <span className="text-emerald-600 font-sans font-bold text-[10px]">{cp.location?.accuracyText ?? 'Confirmado via Pátio'}</span>
                                </div>
                              </div>
                            </div>

                            {/* Photo Comprovante with Zoom button */}
                            {cp.photoBase64 && (
                              <div className="flex flex-col gap-1.5">
                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Foto Comprovante Base / Veículo</span>
                                <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-50 border border-slate-200 group">
                                  <img
                                    src={cp.photoBase64}
                                    alt="Foto Comprovante Base"
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewPhoto({
                                        url: cp.photoBase64!,
                                        title: `Comprovante Base - ${cp.driverNome} (Base: ${cp.base})`
                                      })
                                    }
                                    className="absolute bottom-2 right-2 bg-black/80 hover:bg-black text-white text-[10px] px-2 py-1.5 rounded-lg flex items-center gap-1 transition-all cursor-pointer font-bold"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>Ver foto</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    } else {
                      // CHECK_OUT
                      const isLast = checkOuts.indexOf(cp) === checkOuts.length - 1 && checkOuts.length > 1;
                      const isSecond = cp.secondDeparture || checkOuts.indexOf(cp) > 0;
                      let stepLabelCheckout = isLast ? "Checkout Final" : isSecond ? "Fim Segunda Saída" : "Fim (Check-Out 1ª Saída)";

                      return (
                        <div key={cp.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col gap-4 text-left">
                          <div className="flex items-center justify-between border-b pb-2.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                              <span className="text-[10px] font-extrabold text-emerald-600 uppercase tracking-widest">{stepLabelCheckout}</span>
                              <span className={`text-[8px] font-bold px-1.5 py-0.2 rounded-full uppercase border ${depNum > 1 ? 'bg-purple-100 text-purple-700 border-purple-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                                {depLabel}
                              </span>
                            </div>
                            <span className="text-[9px] font-mono text-slate-400 uppercase font-black bg-slate-100 px-1.5 py-0.5 rounded">Etapa {idx + 1}</span>
                          </div>

                          <div className="flex-1 flex flex-col justify-between gap-4">
                            <div className="space-y-3.5">
                              {/* Map Point check-out */}
                              {cp.location && (
                                <div>
                                  <span className="text-[10px] text-slate-500 font-semibold mb-1 block">Localização de encerramento:</span>
                                  <div className="h-32 w-full rounded-xl overflow-hidden border border-slate-200 relative bg-slate-100">
                                    <iframe
                                      title="Admin Check-Out Map"
                                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${cp.location.longitude - 0.005}%2C${cp.location.latitude - 0.004}%2C${cp.location.longitude + 0.005}%2C${cp.location.latitude + 0.004}&layer=mapnik&marker=${cp.location.latitude}%2C${cp.location.longitude}`}
                                      className="absolute -top-[45px] left-0 w-full h-[calc(100%+115px)] border-none"
                                      loading="lazy"
                                    />
                                  </div>
                                  <span className="text-[9px] font-mono text-slate-400 block mt-1">
                                    Lat: {cp.location.latitude.toFixed(5)}, Lon: {cp.location.longitude.toFixed(5)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const lat = cp.location?.latitude ?? -23.5505;
                                      const lng = cp.location?.longitude ?? -46.6333;
                                      window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`, '_blank');
                                    }}
                                    className="mt-1.5 w-full py-1.5 px-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-lg text-[10px] flex items-center justify-center gap-1 transition-all border border-emerald-100 cursor-pointer"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                    <span>Abrir Mapa Ampliado</span>
                                  </button>
                                </div>
                              )}

                              <div className="space-y-2 text-slate-750 text-[11px] text-left">
                                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                  <span className="text-[8px] text-slate-400 font-bold block uppercase tracking-wider">DATA / HORA:</span>
                                  <span className="font-bold text-slate-800">{formatDateTime(cp.timestamp)}</span>
                                </div>
                                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                  <span className="text-[8px] text-slate-400 font-bold block uppercase tracking-wider">HODÔMETRO FINAL:</span>
                                  <span className="font-bold text-emerald-600 font-mono text-xs">{cp.km > 0 ? `${cp.km} km` : 'Lançado s/ Km'}</span>
                                </div>
                                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-105">
                                  <span className="text-[8px] text-slate-400 font-bold block uppercase tracking-wider">CORREÇÃO ACURÁCIA:</span>
                                  <span className="text-emerald-600 font-sans font-bold text-[10px]">{cp.location?.accuracyText ?? 'Finalizado via GPS'}</span>
                                </div>
                                {cp.releasedBy && (
                                  <div className="bg-emerald-50/60 p-2.5 rounded-lg border border-emerald-100">
                                    <span className="text-[8px] text-emerald-600 font-bold block uppercase tracking-wider">LIBERAÇÃO SEM CARGA:</span>
                                    <span className="font-extrabold text-emerald-800 text-[10px]">Liberado Vazio por: {cp.releasedBy}</span>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Check-Out Image with Zoom button */}
                            {cp.photoBase64 && (
                              <div className="flex flex-col gap-1.5">
                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Foto do Hodômetro Final</span>
                                <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-50 border border-slate-200 group">
                                  <img
                                    src={cp.photoBase64}
                                    alt="Foto Hodômetro Check-Out"
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewPhoto({
                                        url: cp.photoBase64!,
                                        title: `Check-Out Final - ${cp.driverNome} (KM: ${cp.km > 0 ? cp.km : 'Sem KM'})`
                                      })
                                    }
                                    className="absolute bottom-2 right-2 bg-black/80 hover:bg-black text-white text-[10px] px-2 py-1.5 rounded-lg flex items-center gap-1 transition-all cursor-pointer font-bold"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>Ver foto</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    }
                  });
                })()}
              </div>

              {/* Tracking History Timeline in modal footer to fulfill detailed journey track! */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col">
                <div className="mb-3 text-left">
                  <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest block font-sans">Linha do Tempo Completa</span>
                  <h4 className="text-sm font-black text-slate-800 mt-0.5">Histórico de Registros do Motorista nesta Jornada</h4>
                </div>

                <div className="space-y-4 overflow-y-auto max-h-[22vh]">
                  {(() => {
                    const journeyCps = checkpoints
                      .filter((cp) => cp.driverCpf === inspectCheckpoint.driverCpf && getCpsLocalDate(cp.timestamp) === inspectJourney.date)
                      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

                    const checkIns = journeyCps.filter(c => c.type === 'CHECK_IN');
                    const checkOuts = journeyCps.filter(c => c.type === 'CHECK_OUT');

                    return journeyCps.map((historyLog, index) => {
                      let label = '';
                      let colorClass = '';

                      if (historyLog.type === 'CHECK_IN') {
                        const isSecond = historyLog.secondDeparture || checkIns.indexOf(historyLog) > 0;
                        label = isSecond ? "Início Segunda Saída" : "Início (Check-In 1ª Saída)";
                        colorClass = "bg-blue-600 text-white border-blue-500";
                      } else if (historyLog.type === 'AGUARDANDO_DEMANDA') {
                        label = "Na Base Aguardando";
                        colorClass = "bg-amber-500 text-white border-amber-500 animate-pulse";
                      } else if (historyLog.type === 'CHECK_OUT') {
                        if (historyLog.releasedBy) {
                          label = "Liberado Vazio";
                          colorClass = "bg-emerald-600 text-white border-emerald-500";
                        } else {
                          const isLast = checkOuts.indexOf(historyLog) === checkOuts.length - 1 && checkOuts.length > 1;
                          const isSecond = historyLog.secondDeparture || checkOuts.indexOf(historyLog) > 0;
                          if (isLast) {
                            label = "Checkout Final";
                          } else if (isSecond) {
                            label = "Fim Segunda Saída";
                          } else {
                            label = "Fim (Check-Out 1ª Saída)";
                          }
                          colorClass = "bg-emerald-600 text-white border-emerald-500";
                        }
                      }

                      return (
                        <div key={historyLog.id} className="flex gap-4.5 text-left items-start">
                          <div className="flex flex-col items-center select-none">
                            <div className={`h-7.5 w-7.5 rounded-full flex items-center justify-center font-bold text-[9px] shrink-0 border shadow-xs ${colorClass}`}>
                              {index + 1}
                            </div>
                            {index < journeyCps.length - 1 && (
                              <div className="w-0.5 bg-slate-150 flex-1 min-h-[24px]" />
                            )}
                          </div>
                          <div className="flex-1 pb-1">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-800 font-sans">
                                {label}
                              </span>
                              <span className="text-[10px] font-mono text-slate-450">{formatDateTime(historyLog.timestamp)}</span>
                            </div>
                            <p className="text-[10px] text-slate-500 mt-1 leading-relaxed font-sans">
                              Registrado na base *{historyLog.base}*{historyLog.km > 0 ? ` com hodômetro ${historyLog.km} km` : ' sem preenchimento de Km'}. {activeTab !== 'realtime' && historyLog.location ? `Localização confirmada Lat: ${historyLog.location.latitude.toFixed(4)}, Lng: ${historyLog.location.longitude.toFixed(4)}.` : ''}
                            </p>
                            {historyLog.releasedBy && (
                              <div className="mt-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-100 rounded-lg text-emerald-800 font-bold text-[10px] inline-flex items-center gap-1.5">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                Liberado Vazio por: <span className="underline">{historyLog.releasedBy}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

            </div>

            {/* Modal Footer Controls */}
            <div className="px-6 py-4 bg-slate-100 border-t border-slate-200 flex flex-wrap justify-between items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handleCopyShareLink(inspectCheckpoint)}
                className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <Share2 className="h-4 w-4 text-slate-500" />
                <span>Copiar Link de Rastreamento</span>
              </button>

              <button
                type="button"
                onClick={() => setInspectJourney(null)}
                className="px-6 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-xs"
              >
                Fechar Visualização
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Picture Zoom Modal */}
      {previewPhoto && (
        <div
          id="photo-zoom-overlay"
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-55 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm cursor-zoom-out animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 max-w-2xl w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col cursor-default text-slate-800"
          >
            <div className="px-5 py-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-left">
              <h4 className="text-xs font-bold text-slate-800">{previewPhoto.title}</h4>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="text-slate-600 hover:text-slate-900 font-extrabold text-xs bg-slate-200 hover:bg-slate-300 px-3 py-1.5 rounded-lg cursor-pointer"
              >
                Fechar
              </button>
            </div>
            <div className="p-1 aspect-video w-full bg-slate-100 flex items-center justify-center">
              <img
                src={previewPhoto.url}
                alt="Enlarged visualization"
                className="max-h-[70vh] w-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
