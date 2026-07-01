/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Driver, Admin, CheckpointLog, BaseCode, ClientUser } from '../types';
import { BASE_LIST, getBaseName, formatCPF, formatDateTime } from '../utils';
import Logo from './Logo';
import MapContainer from './MapContainer';
import {
  Users,
  ShieldAlert,
  ClipboardList,
  LogOut,
  Plus,
  Minus,
  Search,
  Filter,
  CheckCircle,
  HelpCircle,
  Clock,
  Camera,
  MapPin,
  Trash2,
  Lock,
  Smartphone,
  Eye,
  Calendar,
  Compass,
  FileSpreadsheet,
  Upload,
  AlertTriangle,
  Sun,
  Moon,
  Download,
  Key,
  Edit,
  ExternalLink,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface AdminPortalProps {
  currentAdmin: Admin;
  onLogout: () => void;
  checkpoints: CheckpointLog[];
  drivers: Driver[];
  admins: Admin[];
  clients: ClientUser[];
  onAddDriver: (driver: Driver) => void;
  onDeleteDriver: (cpf: string) => void;
  onAddAdmin: (admin: Admin) => void;
  onDeleteAdmin: (cpf: string) => void;
  onAddClient: (client: ClientUser) => void;
  onDeleteClient: (id: string) => void;
  onDeleteCheckpoint?: (id: string) => void;
  onDeleteCheckpoints?: (ids: string[]) => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onUpdateDriver?: (driver: Driver) => void;
  onUpdateAdmin?: (admin: Admin, oldCpf?: string) => void;
  onUpdateClient?: (client: ClientUser) => void;
}

export default function AdminPortal({
  currentAdmin,
  onLogout,
  checkpoints,
  drivers,
  admins,
  clients = [],
  onAddDriver,
  onDeleteDriver,
  onAddAdmin,
  onDeleteAdmin,
  onAddClient,
  onDeleteClient,
  onDeleteCheckpoint,
  onDeleteCheckpoints,
  theme = 'light',
  onToggleTheme,
  onUpdateDriver,
  onUpdateAdmin,
  onUpdateClient,
}: AdminPortalProps) {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<'monitoramento' | 'motoristas' | 'administradores' | 'planilha'>('monitoramento');

  // Theme support helpers
  const isDark = theme === 'dark';
  const bgCard = isDark ? 'bg-slate-900 border-slate-800 text-slate-100 shadow-xl' : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const bgCardSecondary = isDark ? 'bg-slate-950/60 border-slate-900/60 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800';
  const textTitle = isDark ? 'text-slate-100' : 'text-slate-900';
  const textSub = isDark ? 'text-slate-400 font-medium' : 'text-slate-500';
  const bgInputClass = isDark ? 'bg-slate-950 border-slate-800 text-slate-200 placeholder:text-slate-600 focus:ring-blue-900/40 focus:border-blue-500' : 'bg-white border-slate-200 text-slate-800 placeholder:text-slate-405 focus:ring-blue-100 focus:border-blue-500';
  const borderTheme = isDark ? 'border-slate-800' : 'border-slate-200';
  const tabItemClass = (tab: typeof activeTab) => {
    const active = activeTab === tab;
    if (active) {
      return isDark 
        ? 'border-blue-500 text-blue-400 bg-blue-950/30' 
        : 'border-blue-600 text-blue-700 bg-blue-50/60';
    } else {
      return isDark
        ? 'border-transparent text-slate-400 hover:text-slate-205 hover:bg-slate-850/40'
        : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-250/40';
    }
  };

  // Filters for Monitoring
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBase, setSelectedBase] = useState<string>('TODAS');
  const [filterDriverName, setFilterDriverName] = useState('');
  const [selectedType, setSelectedType] = useState<string>('TODOS');

  // Selected Checkpoint for focus maps
  const [focusedCheckpoint, setFocusedCheckpoint] = useState<CheckpointLog | null>(null);

  // Selected checkpoint IDs for bulk actions
  const [selectedCheckpointIds, setSelectedCheckpointIds] = useState<string[]>([]);
  // Individual checkpoint scheduled for deletion
  const [checkpointToDelete, setCheckpointToDelete] = useState<CheckpointLog | null>(null);
  // Flag to trigger bulk delete confirmation overlay
  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = useState(false);

  // Spreadsheet Tab States
  const [sheetSearch, setSheetSearch] = useState('');
  const [sheetBase, setSheetBase] = useState('TODAS');
  const [sheetType, setSheetType] = useState('TODOS');
  const [sheetStart, setSheetStart] = useState('');
  const [sheetEnd, setSheetEnd] = useState('');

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

  // Modal for looking at Photos closely
  const [previewPhoto, setPreviewPhoto] = useState<{ url: string; title: string } | null>(null);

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

  // Form States - Driver
  const [drvNome, setDrvNome] = useState('');
  const [drvCpf, setDrvCpf] = useState('');
  const [drvPlaca, setDrvPlaca] = useState('');
  const [drvTelefone, setDrvTelefone] = useState('');
  const [drvBase, setDrvBase] = useState<BaseCode>('CGH');
  const [drvPassword, setDrvPassword] = useState('');
  const [drvError, setDrvError] = useState('');
  const [drvSuccess, setDrvSuccess] = useState('');

  // Filters for Registered Drivers list
  const [driverFilterNome, setDriverFilterNome] = useState('');
  const [driverFilterPlaca, setDriverFilterPlaca] = useState('');
  const [driverFilterCpf, setDriverFilterCpf] = useState('');
  const [driverFilterBase, setDriverFilterBase] = useState('TODAS');
  const [driverPage, setDriverPage] = useState(1);
  const DRIVERS_PER_PAGE = 10;

  useEffect(() => {
    setDriverPage(1);
  }, [driverFilterNome, driverFilterPlaca, driverFilterCpf, driverFilterBase]);

  // Selected driver for details popup
  const [selectedDriverInfo, setSelectedDriverInfo] = useState<Driver | null>(null);

  // Individual driver scheduled for deletion
  const [driverToDelete, setDriverToDelete] = useState<Driver | null>(null);

  // Driver scheduled for password change & password recovery
  const [driverToChangePassword, setDriverToChangePassword] = useState<Driver | null>(null);
  const [driverToRecoverPassword, setDriverToRecoverPassword] = useState<Driver | null>(null);
  const [newPasswordValue, setNewPasswordValue] = useState('');
  const [passwordChangeSuccess, setPasswordChangeSuccess] = useState('');
  const [passwordChangeError, setNewPasswordChangeError] = useState('');

  // Individual admin scheduled for deletion
  const [adminToDelete, setAdminToDelete] = useState<Admin | null>(null);

  // Admin scheduled for full field editing & password recovery
  const [adminToEdit, setAdminToEdit] = useState<Admin | null>(null);
  const [editAdminNome, setEditAdminNome] = useState('');
  const [editAdminEmail, setEditAdminEmail] = useState('');
  const [editAdminCpf, setEditAdminCpf] = useState('');
  const [editAdminSenha, setEditAdminSenha] = useState('');
  const [editAdminError, setEditAdminError] = useState('');
  const [editAdminSuccess, setEditAdminSuccess] = useState('');

  const [adminToRecoverPassword, setAdminToRecoverPassword] = useState<Admin | null>(null);

  // Flag to alert same admin account deletion error
  const [showAdminSelfDeleteAlert, setShowAdminSelfDeleteAlert] = useState(false);

  // Bulk Driver Enrollment States
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkInputText, setBulkInputText] = useState('');
  const [bulkSuccessMsg, setBulkSuccessMsg] = useState('');
  const [bulkErrorMsg, setBulkErrorMsg] = useState('');
  const [parsedRows, setParsedRows] = useState<{
    status: 'valido' | 'erro';
    errorMsg?: string;
    driver?: Driver;
  }[]>([]);

  // Reactive Excel / Spreadsheet CSV and Copy-Paste Tabular TSV parser
  useEffect(() => {
    if (!bulkInputText.trim()) {
      setParsedRows([]);
      return;
    }

    const lines = bulkInputText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length === 0) {
      setParsedRows([]);
      return;
    }

    // Determine separator: Tab is Google Sheets/Excel default copy-paste, Semicolon is default PT-BR Excel CSV export, Comma is normal CSV
    const firstLine = lines[0];
    let separator = ',';
    if (firstLine.includes('\t')) {
      separator = '\t';
    } else if (firstLine.includes(';')) {
      separator = ';';
    }

    // Header validation check
    let startIdx = 0;
    const lowerHeader = firstLine.toLowerCase();
    const hasHeaders = 
      lowerHeader.includes('nome') || 
      lowerHeader.includes('cpf') || 
      lowerHeader.includes('placa') || 
      lowerHeader.includes('base') || 
      lowerHeader.includes('senha') || 
      lowerHeader.includes('telefone');

    if (hasHeaders) {
      startIdx = 1;
    }

    const results: {
      status: 'valido' | 'erro';
      errorMsg?: string;
      driver?: Driver;
    }[] = [];

    const processedCpfs = new Set<string>();

    const splitCsvLine = (line: string, sep: string): string[] => {
      const res: string[] = [];
      let cur = '';
      let quotes = false;
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === '"') {
          quotes = !quotes;
        } else if (c === sep && !quotes) {
          res.push(cur);
          cur = '';
        } else {
          cur += c;
        }
      }
      res.push(cur);
      return res;
    };

    for (let i = startIdx; i < lines.length; i++) {
      const rawLine = lines[i];
      const cols = splitCsvLine(rawLine, separator);

      // We need at least Nome, CPF, Placa
      if (cols.length < 3) {
        results.push({
          status: 'erro',
          errorMsg: `Linha ${i + 1}: Colunas insuficientes. Deve conter no mínimo: Nome, CPF e Placa.`,
        });
        continue;
      }

      const nomeVal = cols[0]?.trim() || '';
      const cpfVal = cols[1]?.trim() || '';
      const placaVal = cols[2]?.trim() || '';
      const telVal = cols[3]?.trim() || '(11) 99999-9999';
      const baseVal = cols[4]?.toUpperCase().trim() || 'CGH';
      const senhaVal = cols[5]?.trim() || '123456';

      const cleanC = cpfVal.replace(/\D/g, '');
      const cleanP = placaVal.toUpperCase().trim();

      if (!nomeVal) {
        results.push({
          status: 'erro',
          errorMsg: `Linha ${i + 1}: Nome do motorista está ausente.`,
        });
        continue;
      }

      if (!cleanC || cleanC.length !== 11) {
        results.push({
          status: 'erro',
          errorMsg: `Linha ${i + 1}: CPF inválido ("${cpfVal}"). Precisa conter 11 dígitos numéricos.`,
        });
        continue;
      }

      const formattedC = formatCPF(cleanC);

      if (!cleanP) {
        results.push({
          status: 'erro',
          errorMsg: `Linha ${i + 1}: Placa do veículo está ausente.`,
        });
        continue;
      }

      // Check if driver CPF already exist in registered db
      const alreadyInSystem = drivers.some((d) => d.cpf.replace(/\D/g, '') === cleanC);
      if (alreadyInSystem) {
        results.push({
          status: 'erro',
          errorMsg: `Linha ${i + 1}: Motorista com este CPF ${formattedC} já está cadastrado no sistema.`,
        });
        continue;
      }

      // Pre-validation duplication in same file
      if (processedCpfs.has(cleanC)) {
        results.push({
          status: 'erro',
          errorMsg: `Linha ${i + 1}: CPF ${formattedC} está duplicado na planilha enviada.`,
        });
        continue;
      }
      processedCpfs.add(cleanC);

      // Map base code safely
      const validBases: BaseCode[] = ['BNU', 'BSB', 'CGH', 'CWB', 'FLN', 'FOR', 'GIG', 'GYN', 'JOI', 'LDB', 'NVT', 'PLU', 'QSB', 'RAO', 'SJK', 'SJP', 'SLZ', 'VCP'];
      const finalBase = validBases.includes(baseVal as BaseCode) ? (baseVal as BaseCode) : 'CGH';

      results.push({
        status: 'valido',
        driver: {
          nomeCompleto: nomeVal.toUpperCase().trim(),
          cpf: formattedC,
          placa: cleanP.toUpperCase().trim(),
          telefone: telVal,
          base: finalBase,
          senhaAcesso: senhaVal,
          createdAt: new Date().toISOString()
        }
      });
    }

    setParsedRows(results);
  }, [bulkInputText, drivers]);

  const handleBulkFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setBulkErrorMsg('');
    setBulkSuccessMsg('');

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text === 'string') {
        setBulkInputText(text);
      }
    };
    reader.onerror = () => {
      setBulkErrorMsg('Ocorreu um erro ao ler o arquivo de dados contendo a planilha.');
    };
    reader.readAsText(file);
  };

  const handleImportBulkDrivers = () => {
    setBulkErrorMsg('');
    setBulkSuccessMsg('');

    const validDrivers = parsedRows
      .filter((row) => row.status === 'valido' && row.driver)
      .map((row) => row.driver!);

    if (validDrivers.length === 0) {
      setBulkErrorMsg('Nenhum registro de motorista no formato válido está pronto para importação.');
      return;
    }

    // Call state callback
    validDrivers.forEach((drv) => {
      onAddDriver(drv);
    });

    setBulkSuccessMsg(`${validDrivers.length} motorista(s) cadastrado(s) com sucesso em massa através de planilha!`);
    setBulkInputText('');
    setParsedRows([]);
  };

  // Form States - Admin
  const [admNome, setAdmNome] = useState('');
  const [admCpf, setAdmCpf] = useState('');
  const [admEmail, setAdmEmail] = useState('');
  const [admPassword, setAdmPassword] = useState('');
  const [admError, setAdmError] = useState('');
  const [admSuccess, setAdmSuccess] = useState('');

  // Form States - Client
  const [cliNome, setCliNome] = useState('');
  const [cliEmpresa, setCliEmpresa] = useState('');
  const [cliEmail, setCliEmail] = useState('');
  const [cliPassword, setCliPassword] = useState('');
  const [cliError, setCliError] = useState('');
  const [cliSuccess, setCliSuccess] = useState('');

  // Modals / Editing States for Client
  const [clientToDelete, setClientToDelete] = useState<ClientUser | null>(null);
  const [clientToEdit, setClientToEdit] = useState<ClientUser | null>(null);
  const [editClientNome, setEditClientNome] = useState('');
  const [editClientEmpresa, setEditClientEmpresa] = useState('');
  const [editClientEmail, setEditClientEmail] = useState('');
  const [editClientSenha, setEditClientSenha] = useState('');
  const [editClientError, setEditClientError] = useState('');
  const [editClientSuccess, setEditClientSuccess] = useState('');

  // Auto-focus first log if available
  useEffect(() => {
    if (checkpoints.length > 0 && !focusedCheckpoint) {
      setFocusedCheckpoint(checkpoints[0]);
    }
  }, [checkpoints, focusedCheckpoint]);

  // Checkout journey summary modal states
  const [selectedJourneyCheckout, setSelectedJourneyCheckout] = useState<CheckpointLog | null>(null);
  const [lastKnownCheckpointsCount, setLastKnownCheckpointsCount] = useState<number>(checkpoints.length);

  // Monitor real-time submissions of CHECK_OUT
  useEffect(() => {
    if (checkpoints.length > lastKnownCheckpointsCount) {
      const newestCp = checkpoints[0];
      if (newestCp && newestCp.type === 'CHECK_OUT') {
        setSelectedJourneyCheckout(newestCp);
        setFocusedCheckpoint(newestCp);
      }
    }
    setLastKnownCheckpointsCount(checkpoints.length);
  }, [checkpoints, lastKnownCheckpointsCount]);

  // Handlers - Drivers
  const handleRegisterDriver = (e: React.FormEvent) => {
    e.preventDefault();
    setDrvError('');
    setDrvSuccess('');

    const cleanC = drvCpf.replace(/\D/g, '');
    if (!drvNome || !cleanC || !drvPlaca || !drvTelefone || !drvPassword) {
      setDrvError('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    if (cleanC.length !== 11) {
      setDrvError('CPF inválido. Deve conter 11 dígitos.');
      return;
    }

    // Check pre-existing
    if (drivers.some((d) => d.cpf.replace(/\D/g, '') === cleanC)) {
      setDrvError('Este motorista (CPF) já está cadastrado no sistema.');
      return;
    }

    const newDriver: Driver = {
      nomeCompleto: drvNome.toUpperCase().trim(),
      cpf: formatCPF(cleanC),
      placa: drvPlaca.toUpperCase().trim(),
      telefone: drvTelefone,
      base: drvBase,
      senhaAcesso: drvPassword.trim(),
      createdAt: new Date().toISOString(),
    };

    onAddDriver(newDriver);
    setDrvSuccess(`Motorista ${drvNome} cadastrado com sucesso!`);
    
    // reset form
    setDrvNome('');
    setDrvCpf('');
    setDrvPlaca('');
    setDrvTelefone('');
    setDrvPassword('');
  };

  // Handlers - Admin
  const handleRegisterAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    setAdmError('');
    setAdmSuccess('');

    const cleanC = admCpf.replace(/\D/g, '');
    if (!admNome || !cleanC || !admEmail || !admPassword) {
      setAdmError('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    if (cleanC.length !== 11) {
      setAdmError('CPF inválido. Deve conter 11 dígitos.');
      return;
    }

    if (!admEmail.includes('@')) {
      setAdmError('Endereço de e-mail inválido.');
      return;
    }

    if (admins.some((a) => a.cpf.replace(/\D/g, '') === cleanC)) {
      setAdmError('Este administrador (CPF) já está cadastrado.');
      return;
    }

    if (admins.some((a) => a.email.toLowerCase().trim() === admEmail.toLowerCase().trim())) {
      setAdmError('Este e-mail administrativo já está cadastrado.');
      return;
    }

    const newAdmin: Admin = {
      nome: admNome,
      cpf: formatCPF(cleanC),
      email: admEmail.toLowerCase().trim(),
      senhaAcesso: admPassword,
      createdAt: new Date().toISOString(),
    };

    onAddAdmin(newAdmin);
    setAdmSuccess(`Administrador ${admNome} cadastrado com sucesso!`);
    
    // reset form
    setAdmNome('');
    setAdmCpf('');
    setAdmEmail('');
    setAdmPassword('');
  };

  const handleRegisterClient = (e: React.FormEvent) => {
    e.preventDefault();
    setCliError('');
    setCliSuccess('');

    if (!cliNome || !cliEmpresa || !cliEmail || !cliPassword) {
      setCliError('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    if (!cliEmail.includes('@')) {
      setCliError('Endereço de e-mail inválido.');
      return;
    }

    if (clients.some((c) => c.email.toLowerCase().trim() === cliEmail.toLowerCase().trim())) {
      setCliError('Este e-mail de cliente já está cadastrado.');
      return;
    }

    const newClient: ClientUser = {
      id: 'CL-' + Date.now().toString(),
      nome: cliNome,
      empresa: cliEmpresa,
      email: cliEmail.toLowerCase().trim(),
      senhaAcesso: cliPassword,
      createdAt: new Date().toISOString(),
    };

    onAddClient(newClient);
    setCliSuccess(`Cliente ${cliNome} cadastrado com sucesso!`);
    
    // reset form
    setCliNome('');
    setCliEmpresa('');
    setCliEmail('');
    setCliPassword('');
  };

  const handleConfirmEditClient = (e: React.FormEvent) => {
    e.preventDefault();
    setEditClientError('');
    setEditClientSuccess('');

    if (!editClientNome || !editClientEmpresa || !editClientEmail || !editClientSenha) {
      setEditClientError('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    if (!editClientEmail.includes('@')) {
      setEditClientError('Endereço de e-mail inválido.');
      return;
    }

    if (clientToEdit) {
      if (clients.some((c) => c.id !== clientToEdit.id && c.email.toLowerCase().trim() === editClientEmail.toLowerCase().trim())) {
        setEditClientError('Este e-mail de cliente já está cadastrado.');
        return;
      }

      const updated: ClientUser = {
        ...clientToEdit,
        nome: editClientNome,
        empresa: editClientEmpresa,
        email: editClientEmail.toLowerCase().trim(),
        senhaAcesso: editClientSenha,
      };

      if (onUpdateClient) {
        onUpdateClient(updated);
        setEditClientSuccess('Cadastro de cliente atualizado com sucesso!');
        setTimeout(() => {
          setClientToEdit(null);
        }, 1200);
      }
    }
  };

  // Checkpoint Deletion Handlers
  const handleConfirmSingleDelete = () => {
    if (!checkpointToDelete) return;
    if (onDeleteCheckpoint) {
      onDeleteCheckpoint(checkpointToDelete.id);
    }
    if (focusedCheckpoint?.id === checkpointToDelete.id) {
      setFocusedCheckpoint(null);
    }
    setSelectedCheckpointIds((prev) => prev.filter((id) => id !== checkpointToDelete.id));
    setCheckpointToDelete(null);
  };

  const handleConfirmBulkDelete = () => {
    if (selectedCheckpointIds.length === 0) return;
    if (onDeleteCheckpoints) {
      onDeleteCheckpoints(selectedCheckpointIds);
    }
    if (focusedCheckpoint && selectedCheckpointIds.includes(focusedCheckpoint.id)) {
      setFocusedCheckpoint(null);
    }
    setSelectedCheckpointIds([]);
    setIsBulkDeleteConfirmOpen(false);
  };

  const downloadModelCSV = () => {
    const headers = "Nome Completo;CPF;Placa do Veiculo;Telefone;Base de Operacao;Senha do App\n";
    const row1 = "Carlos Alberto da Silva;12345678901;ABC-1234;(11) 99999-1111;CGH;123456\n";
    const row2 = "Joao de Souza Pereira;98765432102;XYZ-5678;(21) 98888-2222;GIG;654321\n";
    
    // Add UTF-8 BOM to keep Excel happy
    const csvContent = "\uFEFF" + headers + row1 + row2;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "modelo_cadastro_motoristas.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Filtered monitoring checkpoints list
  const filteredCheckpoints = checkpoints.filter((cp) => {
    // Search filter
    const matchSearch =
      cp.driverNome.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cp.driverPlaca.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cp.driverCpf.replace(/\D/g, '').includes(searchQuery.replace(/\D/g, '')) ||
      cp.base.toLowerCase().includes(searchQuery.toLowerCase());

    // Base filter
    const matchBase = selectedBase === 'TODAS' || cp.base === selectedBase;

    // Driver name filter
    const matchDriverName =
      !filterDriverName || cp.driverNome.toLowerCase().includes(filterDriverName.toLowerCase());

    // Type filter
    const matchType =
      selectedType === 'TODOS' ||
      (selectedType === 'SEGUNDA_SAIDA' ? (!!cp.secondDeparture || getDepartureNumber(cp, checkpoints) > 1) : cp.type === selectedType);

    return matchSearch && matchBase && matchDriverName && matchType;
  });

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
      
      const driver = drivers.find((d) => d.cpf === firstCp.driverCpf);
      const driverTelefone = driver ? driver.telefone : '';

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

      // Calculate totals
      const checkIns = cps.filter(cp => cp.type === 'CHECK_IN');
      const checkOuts = cps.filter(cp => cp.type === 'CHECK_OUT');

      // KM Total Diário
      let totalKmValue = 0;
      let hasValidKmSegment = false;

      // Trip 1
      const ci1 = checkIns.find(cp => getDepartureNumber(cp, allCps) === 1) || checkIns[0];
      const co1 = checkOuts.find(cp => getDepartureNumber(cp, allCps) === 1) || checkOuts[0];
      if (ci1 && co1 && co1.km >= ci1.km && ci1.km > 0) {
        totalKmValue += (co1.km - ci1.km);
        hasValidKmSegment = true;
      }

      // Trip 2
      const ci2 = checkIns.find(cp => getDepartureNumber(cp, allCps) === 2);
      const co2 = checkOuts.find(cp => getDepartureNumber(cp, allCps) === 2);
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
        driverTelefone,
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
      if (sheetBase !== 'TODAS' && row.base !== sheetBase) return false;

      // Global Search filter
      if (sheetSearch) {
        const s = sheetSearch.toLowerCase();
        const match =
          row.driverNome.toLowerCase().includes(s) ||
          row.driverPlaca.toLowerCase().includes(s) ||
          row.driverCpf.includes(s) ||
          row.base.toLowerCase().includes(s);
        if (!match) return false;
      }

      // Global Date Range filters
      if (sheetStart && row.date < sheetStart) return false;
      if (sheetEnd && row.date > sheetEnd) return false;

      // Global Type Filter
      if (sheetType !== 'TODOS') {
        if (sheetType === 'CHECK_IN' && row.ci1Date === '-') return false;
        if (sheetType === 'AGUARDANDO_DEMANDA' && row.waitDate === '-') return false;
        if (sheetType === 'CHECK_OUT' && row.co1Date === '-') return false;
        if (sheetType === 'SEGUNDA_SAIDA' && row.ci2Date === '-') return false;
      }

      // Column-specific spreadsheet filters
      if (sheetFilters.base && !row.base.toLowerCase().includes(sheetFilters.base.toLowerCase())) return false;
      if (sheetFilters.motorista && !row.driverNome.toLowerCase().includes(sheetFilters.motorista.toLowerCase())) return false;
      if (sheetFilters.cpf && !row.driverCpf.includes(sheetFilters.cpf)) return false;
      if (sheetFilters.placa && !row.driverPlaca.toLowerCase().includes(sheetFilters.placa.toLowerCase())) return false;
      if (sheetFilters.telefone && row.driverTelefone && !row.driverTelefone.includes(sheetFilters.telefone)) return false;
      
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
  }, [checkpoints, sheetSearch, sheetBase, sheetType, sheetStart, sheetEnd, sheetFilters]);

  // Function to export Spreadsheet to Excel (using formatted CSV)
  const exportSheetToExcel = () => {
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
    const today = new Date().toISOString().split('T')[0];
    link.setAttribute("href", url);
    link.setAttribute("download", `fivelog_planilha_controle_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Filtered registered drivers database list
  const filteredDrivers = drivers.filter((drv) => {
    const matchNome = !driverFilterNome || drv.nomeCompleto.toLowerCase().includes(driverFilterNome.toLowerCase());
    const matchPlaca = !driverFilterPlaca || drv.placa.toLowerCase().includes(driverFilterPlaca.toLowerCase());
    const matchCpf = !driverFilterCpf || drv.cpf.replace(/\D/g, '').includes(driverFilterCpf.replace(/\D/g, ''));
    const matchBase = driverFilterBase === 'TODAS' || drv.base === driverFilterBase;
    return matchNome && matchPlaca && matchCpf && matchBase;
  });

  const totalDriverPages = Math.max(1, Math.ceil(filteredDrivers.length / DRIVERS_PER_PAGE));
  const currentDriverPage = Math.min(driverPage, totalDriverPages);
  const paginatedDrivers = filteredDrivers.slice(
    (currentDriverPage - 1) * DRIVERS_PER_PAGE,
    currentDriverPage * DRIVERS_PER_PAGE
  );

  // Selected checks computed properties
  const selectedFilteredCheckpoints = filteredCheckpoints.filter((cp) => selectedCheckpointIds.includes(cp.id));
  const allFilteredSelected = filteredCheckpoints.length > 0 && selectedFilteredCheckpoints.length === filteredCheckpoints.length;
  const someFilteredSelected = filteredCheckpoints.length > 0 && selectedFilteredCheckpoints.length > 0 && selectedFilteredCheckpoints.length < filteredCheckpoints.length;

  // Helper to fetch current state for each driver based on their latest checkpoint
  const getDriverCurrentStatus = (driverCpf: string) => {
    const logs = checkpoints.filter((cp) => cp.driverCpf === driverCpf);
    if (logs.length === 0) return 'INACTIVE';
    const latest = [...logs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
    return latest.type; // 'CHECK_IN' | 'CHECK_OUT' | 'AGUARDANDO_DEMANDA'
  };

  const activeCpfs = Array.from(new Set(checkpoints.map(cp => cp.driverCpf)));
  
  // Calculate active statistics metrics
  const totalChekIn = activeCpfs.filter(cpf => getDriverCurrentStatus(cpf) === 'CHECK_IN').length;
  const totalAguardando = activeCpfs.filter(cpf => getDriverCurrentStatus(cpf) === 'AGUARDANDO_DEMANDA').length;
  const totalCheckOut = activeCpfs.filter(cpf => getDriverCurrentStatus(cpf) === 'CHECK_OUT').length;

  // Helper to fetch details of checkout session
  const getJourneySummary = (checkoutCp: CheckpointLog) => {
    const todayStr = getCpsLocalDate(checkoutCp.timestamp);
    const adminCpsToday = checkpoints
      .filter(
        (cp) =>
          cp.driverCpf === checkoutCp.driverCpf &&
          getCpsLocalDate(cp.timestamp) === todayStr
      )
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    let totalKm = 0;
    let totalMs = 0;
    
    let currentIn: CheckpointLog | null = null;
    adminCpsToday.forEach((cp) => {
      if (cp.type === 'CHECK_IN') {
        currentIn = cp;
      } else if (cp.type === 'CHECK_OUT' && currentIn) {
        totalKm += Math.max(0, cp.km - currentIn.km);
        totalMs += new Date(cp.timestamp).getTime() - new Date(currentIn.timestamp).getTime();
        currentIn = null;
      }
    });

    const hours = Math.floor(totalMs / 3600000);
    const minutes = Math.floor((totalMs % 3600000) / 60000);
    const journeyDuration = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

    const precedingCheckIn = [...checkpoints]
      .filter(
        (cp) =>
          cp.driverCpf === checkoutCp.driverCpf &&
          cp.type === 'CHECK_IN' &&
          new Date(cp.timestamp).getTime() < new Date(checkoutCp.timestamp).getTime()
      )
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];

    const baseWaitingLog = precedingCheckIn
      ? [...checkpoints]
          .filter(
            (cp) =>
              cp.driverCpf === checkoutCp.driverCpf &&
              cp.type === 'AGUARDANDO_DEMANDA' &&
              new Date(cp.timestamp).getTime() > new Date(precedingCheckIn.timestamp).getTime() &&
              new Date(cp.timestamp).getTime() < new Date(checkoutCp.timestamp).getTime()
          )
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0]
      : null;

    return {
      checkIn: precedingCheckIn,
      waiting: baseWaitingLog,
      duration: journeyDuration || '0m',
      totalKm: totalKm || 0,
      releasedBy: checkoutCp.releasedBy,
    };
  };

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-300 ${
      theme === 'dark' ? 'bg-[#0f141f] text-slate-100' : 'bg-[#F1F5F9] text-slate-900'
    }`} id="admin-panel-layout">
      {/* Upper Navigation Bar */}
      <header className="bg-[#0F172A] border-b border-slate-700 sticky top-0 z-40 px-4 py-3 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo size="md" className="!items-start" />
            <span className="hidden sm:inline-block h-6 w-[1px] bg-slate-700" />
            <span className="bg-[#1E293B] text-blue-400 font-mono text-[10px] uppercase px-2.5 py-1 rounded-full border border-slate-800 font-bold tracking-wider">
              Painel de Operações Base
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs text-slate-400">Logado como</p>
              <p className="text-sm font-bold text-white">{currentAdmin.nome}</p>
            </div>

            {onToggleTheme && (
              <button
                onClick={onToggleTheme}
                type="button"
                className="p-1.5 rounded-lg border border-slate-700 bg-slate-800/40 hover:bg-slate-800 text-amber-400 hover:text-amber-300 transition-all cursor-pointer flex items-center justify-center shrink-0"
                title={theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}
              >
                {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
              </button>
            )}

            <button
              onClick={onLogout}
              id="admin-logout-btn"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-750 bg-slate-800/50 hover:bg-red-950/40 text-slate-300 hover:text-red-400 text-xs font-semibold transition"
              title="Sair do painel"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Primary Workspace container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 flex flex-col gap-6" id="admin-portal-dashboard">
        {/* Navigation Tabs buttons */}
        <div className={`flex flex-wrap border-b gap-1 ${borderTheme}`}>
          <button
            onClick={() => setActiveTab('monitoramento')}
            id="tab-monitoramento"
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition cursor-pointer ${tabItemClass('monitoramento')}`}
          >
            <ClipboardList className="h-4 w-4" />
            <span>Monitoramento Ativo</span>
            <span className={`ml-1 text-xs px-2 py-0.5 rounded-full ${
              activeTab === 'monitoramento' ? 'bg-blue-100 text-blue-800' : isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-200 text-slate-700'
            }`}>
              {checkpoints.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('motoristas')}
            id="tab-motoristas"
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition cursor-pointer ${tabItemClass('motoristas')}`}
          >
            <Smartphone className="h-4 w-4" />
            <span>Cadastro do Motorista</span>
            <span className={`ml-1 text-xs px-2 py-0.5 rounded-full ${
              activeTab === 'motoristas' ? 'bg-blue-100 text-blue-800' : isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-200 text-slate-700'
            }`}>
              {drivers.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('administradores')}
            id="tab-admins"
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition cursor-pointer ${tabItemClass('administradores')}`}
          >
            <Users className="h-4 w-4" />
            <span>Administradores</span>
            <span className={`ml-1 text-xs px-2 py-0.5 rounded-full ${
              activeTab === 'administradores' ? 'bg-blue-100 text-blue-800' : isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-200 text-slate-700'
            }`}>
              {admins.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('planilha')}
            id="tab-planilha"
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition cursor-pointer ${tabItemClass('planilha')}`}
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Planilha Integrada</span>
            <span className={`ml-1 text-xs px-2 py-0.5 rounded-full ${
              activeTab === 'planilha' ? 'bg-blue-100 text-blue-800' : isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-200 text-slate-700'
            }`}>
              {checkpoints.length}
            </span>
          </button>
        </div>

        {/* TAB 1: Live Monitoring Feed */}
        {activeTab === 'monitoramento' && (
          <div className="flex flex-col gap-6 anim-fade-in" id="feed-monitoramento">
            {/* Quick Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className="h-12 w-12 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-lg flex items-center justify-center">
                  <CheckCircle className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Check-ins Realizados</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{totalChekIn}</p>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className="h-12 w-12 bg-orange-50 border border-orange-100 text-orange-600 rounded-lg flex items-center justify-center">
                  <Clock className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Aguardando Demanda</p>
                  <p className="text-2xl font-extrabold text-orange-600 mt-0.5">{totalAguardando}</p>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className="h-12 w-12 bg-blue-50 border border-blue-100 text-blue-600 rounded-lg flex items-center justify-center">
                  <LogOut className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Check-outs Efetuados</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{totalCheckOut}</p>
                </div>
              </div>
            </div>

            {/* Main monitoring dashboard (split list + interactive focus map) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Filter Panel + Activity List */}
              <div className="lg:col-span-7 flex flex-col gap-4">
                {/* Search and Filters box */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Pesquisar por motorista, placa, CPF ou base..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-slate-850 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-slate-600 font-semibold flex items-center gap-1">
                        <Filter className="h-3 w-3 text-slate-500" /> Base
                      </label>
                      <select
                        value={selectedBase}
                        onChange={(e) => setSelectedBase(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition"
                      >
                        <option value="TODAS">Todas ({BASE_LIST.length})</option>
                        {BASE_LIST.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-slate-600 font-semibold flex items-center gap-1">
                        <Users className="h-3 w-3 text-slate-500" /> Motorista
                      </label>
                      <input
                        type="text"
                        placeholder="Filtrar por nome..."
                        value={filterDriverName}
                        onChange={(e) => setFilterDriverName(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-slate-600 font-semibold flex items-center gap-1">
                        Tipo de Evento
                      </label>
                      <select
                        value={selectedType}
                        onChange={(e) => setSelectedType(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition"
                      >
                        <option value="TODOS">Todos os Registros</option>
                        <option value="CHECK_IN">CHECK-IN</option>
                        <option value="AGUARDANDO_DEMANDA">AGUARDANDO DEMANDA</option>
                        <option value="CHECK_OUT">CHECK-OUT</option>
                        <option value="SEGUNDA_SAIDA">SEGUNDA SAÍDA</option>
                      </select>
                    </div>
                  </div>
                </div>



                {/* Activity List Panel */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex-1 flex flex-col">
                  <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      {filteredCheckpoints.length > 0 && (
                        <input
                          type="checkbox"
                          checked={allFilteredSelected}
                          ref={(el) => {
                            if (el) {
                              el.indeterminate = someFilteredSelected;
                            }
                          }}
                          onChange={() => {
                            const filteredIds = filteredCheckpoints.map((cp) => cp.id);
                            if (allFilteredSelected) {
                              setSelectedCheckpointIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
                            } else {
                              setSelectedCheckpointIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
                            }
                          }}
                          className="h-4 w-4 bg-white rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          title="Selecionar todos os filtrados"
                        />
                      )}
                      <h3 className="text-sm font-bold text-slate-800">Eventos de Checkpoint</h3>
                    </div>

                    <div className="flex items-center gap-2">
                      {selectedCheckpointIds.length > 0 ? (
                        <div className="flex items-center gap-1.5 animate-fade-in">
                          <button
                            onClick={() => setSelectedCheckpointIds([])}
                            className="text-[11px] text-slate-500 hover:text-slate-800 underline mr-1 cursor-pointer"
                          >
                            Limpar ({selectedCheckpointIds.length})
                          </button>
                          <button
                            onClick={() => setIsBulkDeleteConfirmOpen(true)}
                            className="flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm transition cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                            Excluir em Massa
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] font-mono bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded font-semibold">
                          Exibindo {filteredCheckpoints.length} de {checkpoints.length}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 overflow-y-auto max-h-[460px] flex-1">
                    {filteredCheckpoints.length === 0 ? (
                      <div className="p-8 text-center text-slate-450">
                        <ClipboardList className="h-10 w-10 mx-auto mb-2 text-slate-300" />
                        <p className="text-sm font-semibold">Nenhum evento registrado</p>
                        <p className="text-xs mt-1">Os checkpoints efetuados pelos motoristas aparecerão aqui em tempo real.</p>
                      </div>
                    ) : (
                      filteredCheckpoints.map((cp) => {
                        const isFocused = focusedCheckpoint?.id === cp.id;
                        return (
                          <div
                            key={cp.id}
                            id={`log-${cp.id}`}
                            onClick={() => setFocusedCheckpoint(cp)}
                            className={`p-4 transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left border-l-4 ${
                              isFocused ? 'bg-blue-50/60 border-l-blue-600 pl-3' : 'hover:bg-slate-50 border-l-transparent'
                            }`}
                          >
                            <div className="flex gap-3 items-start">
                              <input
                                type="checkbox"
                                checked={selectedCheckpointIds.includes(cp.id)}
                                onClick={(e) => e.stopPropagation()}
                                onChange={() => {
                                  setSelectedCheckpointIds((prev) =>
                                    prev.includes(cp.id) ? prev.filter((id) => id !== cp.id) : [...prev, cp.id]
                                  );
                                }}
                                className="mt-1 h-3.5 w-3.5 bg-white rounded border-slate-305 text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0"
                              />

                              <span
                                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                  cp.type === 'CHECK_IN'
                                    ? 'bg-green-100 text-green-700 border border-green-200'
                                    : cp.type === 'CHECK_OUT'
                                    ? 'bg-blue-100 text-blue-700 border border-blue-205'
                                    : 'bg-orange-100 text-orange-700 border border-orange-200'
                                }`}
                              >
                                {cp.type === 'CHECK_IN' ? 'CI' : cp.type === 'CHECK_OUT' ? 'CO' : 'AD'}
                              </span>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-bold text-slate-850 truncate">{cp.driverNome}</p>
                                  {(() => {
                                    const depNum = getDepartureNumber(cp, checkpoints);
                                    return (
                                      <span className={`${depNum > 1 ? 'bg-purple-100 text-purple-700 border-purple-200' : 'bg-blue-50 text-blue-700 border-blue-200'} border text-[10px] px-1.5 py-0.2 rounded font-bold uppercase`}>
                                        {depNum}ª Saída
                                      </span>
                                    );
                                  })()}
                                </div>
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 font-mono mt-1">
                                  <span>Placa: <strong className="text-slate-800 font-sans">{cp.driverPlaca}</strong></span>
                                  <span className="text-slate-300">•</span>
                                  <span>Base: <strong className="text-slate-800 font-sans">{cp.base}</strong></span>
                                  <span className="text-slate-300">•</span>
                                  <span>KM: <strong className="text-blue-600">{cp.km > 0 ? `${cp.km} km` : '-'}</strong></span>
                                </div>
                                <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {formatDateTime(cp.timestamp)}
                                </p>
                              </div>
                            </div>

                            {/* Camera thumbnail & individual actions */}
                            <div className="flex items-center gap-2.5 self-end sm:self-center">
                              {cp.photoBase64 ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPreviewPhoto({
                                      url: cp.photoBase64,
                                      title: `Foto ${cp.type === 'AGUARDANDO_DEMANDA' ? 'Demanda' : 'Hodômetro'} - ${cp.driverNome}`
                                    });
                                  }}
                                  className="group relative h-12 w-16 bg-slate-100 border border-slate-200 rounded-lg overflow-hidden shrink-0 flex items-center justify-center hover:border-blue-500 cursor-zoom-in"
                                  title="Expandir foto"
                                >
                                  <img
                                    src={cp.photoBase64}
                                    alt="Thumbnail"
                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-110"
                                  />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                                    <Eye className="h-4 w-4 text-white" />
                                  </div>
                                </button>
                              ) : (
                                <span className="text-xs text-slate-400 italic">Sem foto</span>
                              )}

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCheckpointToDelete(cp);
                                }}
                                className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all cursor-pointer group"
                                title="Excluir Checkpoint"
                              >
                                <Trash2 className="h-4.5 w-4.5 text-slate-400 group-hover:text-red-500" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Detailed Interactive Google Maps Pin View & Diagnostic stats */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                <div className="sticky top-20 flex flex-col gap-4">
                  {/* Map Panel Container */}
                  {focusedCheckpoint ? (
                    <>
                      {/* Diagnostic Log card */}
                      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-4 text-slate-800">
                        <div className="flex justify-between items-start border-b border-slate-100 pb-3">
                          <div>
                            <h4 className="text-sm font-bold text-slate-900">Ficha do Registro</h4>
                            <p className="text-xs text-slate-450 font-mono">ID: {focusedCheckpoint.id}</p>
                            {(() => {
                              const depNum = getDepartureNumber(focusedCheckpoint, checkpoints);
                              const depLabel = getDepartureLabelText(depNum);
                              return (
                                <span className={`mt-1.5 inline-block ${depNum > 1 ? 'bg-purple-100 text-purple-700 border-purple-200' : 'bg-blue-50 text-blue-700 border-blue-200'} border px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono`}>
                                  {depLabel}
                                </span>
                              );
                            })()}
                          </div>
                          <span
                             className={`px-2 py-0.5 rounded text-xs font-bold border ${
                              focusedCheckpoint.type === 'CHECK_IN'
                                ? 'bg-green-100 text-green-700 border-green-200'
                                : focusedCheckpoint.type === 'CHECK_OUT'
                                ? 'bg-blue-100 text-blue-700 border-blue-200'
                                : 'bg-orange-100 text-orange-700 border-orange-200'
                            }`}
                          >
                            {focusedCheckpoint.type === 'CHECK_IN'
                              ? 'CHECK-IN'
                              : focusedCheckpoint.type === 'CHECK_OUT'
                              ? 'CHECK-OUT'
                              : 'AGUARDANDO DEMANDA'}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-xs">
                          <div>
                            <p className="text-slate-500">Nome do Motorista</p>
                            <p className="font-bold text-slate-800 mt-0.5">{focusedCheckpoint.driverNome}</p>
                          </div>
                          <div>
                            <p className="text-slate-500">Placa do Veículo</p>
                            <p className="font-bold text-slate-800 font-mono mt-0.5">{focusedCheckpoint.driverPlaca}</p>
                          </div>
                          <div>
                            <p className="text-slate-500">CPF do Motorista</p>
                            <p className="font-mono text-slate-700 mt-0.5">{focusedCheckpoint.driverCpf}</p>
                          </div>
                          <div>
                            <p className="text-slate-500">Base Atendida</p>
                            <p className="font-bold text-slate-800 mt-0.5">
                              {focusedCheckpoint.base}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-500">Hora do Registro</p>
                            <p className="font-bold text-slate-800 mt-0.5">
                              {formatDateTime(focusedCheckpoint.timestamp)}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-500">Kilometragem</p>
                            <p className="font-bold text-blue-600 text-sm mt-0.5 font-mono">
                              {focusedCheckpoint.km > 0 ? `${focusedCheckpoint.km} km` : 'Não se aplica'}
                            </p>
                          </div>
                        </div>

                        {focusedCheckpoint.photoBase64 && (
                          <div className="mt-2 flex flex-col gap-1.5">
                            <p className="text-xs text-slate-550 flex items-center gap-1 font-semibold">
                              <Camera className="h-3 w-3 text-slate-405" />
                              Foto do Registro (Anexo):
                            </p>
                            <div className="relative aspect-video rounded-lg overflow-hidden bg-slate-50 border border-slate-200">
                              <img
                                src={focusedCheckpoint.photoBase64}
                                alt="Inspection"
                                className="w-full h-full object-cover"
                              />
                              <button
                                onClick={() =>
                                  setPreviewPhoto({
                                    url: focusedCheckpoint.photoBase64,
                                    title: `Foto Detalhada - ${focusedCheckpoint.driverNome}`
                                  })
                                }
                                className="absolute bottom-2 right-2 bg-black/80 hover:bg-black text-white text-[10px] px-2 py-1 rounded flex items-center gap-1 transition"
                              >
                                <Eye className="h-3 w-3" />
                                <span>Ver em tamanho real</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {focusedCheckpoint.type === 'CHECK_OUT' && (
                          <button
                            onClick={() => setSelectedJourneyCheckout(focusedCheckpoint)}
                            className="mt-4 w-full py-2.5 bg-[#0062E6] hover:bg-[#0051cc] active:scale-98 text-white rounded-lg flex items-center justify-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-blue-100 font-bold transition text-xs uppercase tracking-wider shadow-sm border border-blue-600"
                          >
                            <ClipboardList className="h-4 w-4" />
                            <span>Visualizar Resumo de Encerramento</span>
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm text-center text-slate-500">
                      <MapPin className="h-10 w-10 mx-auto mb-2 text-slate-300" />
                      <p className="text-sm font-semibold text-slate-800">Nenhum ponto selecionado</p>
                      <p className="text-xs text-slate-505 mt-1">Selecione algum registro da listagem ao lado para visualizar no piloto.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Register & Manage Drivers */}
        {activeTab === 'motoristas' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 anim-fade-in" id="gestao-motoristas">
            {/* Action Form: Cadastro do Motorista */}
            <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-fit text-slate-800">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="h-9 w-9 bg-blue-50 border border-blue-100 text-blue-600 rounded-lg flex items-center justify-center">
                    <Smartphone className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Cadastrar Motorista</h3>
                    <p className="text-[10px] text-slate-550">Registro de credenciais e placas do motorista</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBulkSuccessMsg('');
                    setBulkErrorMsg('');
                    setBulkInputText('');
                    setParsedRows([]);
                    setIsBulkModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 hover:border-emerald-355 rounded-lg text-emerald-800 text-[10px] font-bold uppercase tracking-wider transition-all shadow-xs cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 animate-pulse" />
                  <span>Cadastrar em Massa</span>
                </button>
              </div>

              <form onSubmit={handleRegisterDriver} className="flex flex-col gap-4">
                {drvError && <p className="bg-red-50 text-red-700 border border-red-200 text-xs px-3 py-2 rounded-lg">{drvError}</p>}
                {drvSuccess && <p className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs px-3 py-2 rounded-lg">{drvSuccess}</p>}

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-600 font-semibold">Nome Completo *</label>
                  <input
                    type="text"
                    required
                    placeholder="EX: JOÃO DA SILVA SANTOS"
                    value={drvNome}
                    onChange={(e) => setDrvNome(e.target.value.toUpperCase())}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition uppercase"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs text-slate-600 font-semibold" title="CPF para Login no APP">CPF (Somente números) *</label>
                    <input
                      type="text"
                      required
                      maxLength={14}
                      placeholder="Ex: 12345678900"
                      value={drvCpf}
                      onChange={(e) => setDrvCpf(formatCPF(e.target.value))}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition font-mono"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs text-slate-600 font-semibold">Placa do Veículo *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: ABC-1234"
                      value={drvPlaca}
                      onChange={(e) => setDrvPlaca(e.target.value.toUpperCase())}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition font-mono uppercase"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs text-slate-600 font-semibold">Telefone *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: (11) 99999-9999"
                      value={drvTelefone}
                      onChange={(e) => setDrvTelefone(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs text-slate-600 font-semibold">Base de Operação *</label>
                    <select
                      value={drvBase}
                      onChange={(e) => setDrvBase(e.target.value as BaseCode)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition"
                    >
                      {BASE_LIST.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-600 font-semibold flex items-center gap-1">
                    <Lock className="h-3.5 w-3.5 text-slate-500" />
                    <span>Senha de Acesso para o Aplicativo *</span>
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Senha para login do motorista no celular"
                    value={drvPassword}
                    onChange={(e) => setDrvPassword(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition font-mono"
                  />
                </div>

                <button
                  type="submit"
                  id="btn-confirm-driver"
                  className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0062E6] hover:bg-[#005bc4] px-4 py-2.5 text-sm font-bold text-white shadow transition"
                >
                  <Plus className="h-4 w-4" />
                  <span>Cadastrar Motorista</span>
                </button>
              </form>
            </div>

            {/* List Table: Motoristas Cadastrados */}
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-fit">
              <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <span>Motoristas Cadastrados</span>
                      <span className="text-[10px] font-mono bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded font-black">
                        Pág. {currentDriverPage}/{totalDriverPages} ({filteredDrivers.length} de {drivers.length})
                      </span>
                    </h3>
                    <p className="text-xs text-slate-550 mt-0.5">Relatório de motoristas ativos. Clique em uma linha para ver detalhes.</p>
                  </div>
                </div>

                {/* Filters Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 mt-4 pt-3 border-t border-slate-100">
                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] text-slate-500 font-extrabold uppercase tracking-wide flex items-center gap-1">
                      <Search className="h-2.5 w-2.5 text-slate-400" /> Nome
                    </label>
                    <input
                      type="text"
                      placeholder="Filtrar por nome..."
                      value={driverFilterNome}
                      onChange={(e) => setDriverFilterNome(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1 text-slate-800 text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] text-slate-500 font-extrabold uppercase tracking-wide flex items-center gap-1">
                      <Search className="h-2.5 w-2.5 text-slate-400" /> Placa
                    </label>
                    <input
                      type="text"
                      placeholder="Filtrar placa..."
                      value={driverFilterPlaca}
                      onChange={(e) => setDriverFilterPlaca(e.target.value.toUpperCase())}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1 text-slate-800 text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition font-mono uppercase"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] text-slate-500 font-extrabold uppercase tracking-wide flex items-center gap-1">
                      <Search className="h-2.5 w-2.5 text-slate-400" /> CPF
                    </label>
                    <input
                      type="text"
                      placeholder="Filtrar CPF..."
                      value={driverFilterCpf}
                      onChange={(e) => setDriverFilterCpf(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1 text-slate-800 text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition font-mono"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] text-slate-500 font-extrabold uppercase tracking-wide flex items-center gap-1">
                      <Filter className="h-2.5 w-2.5 text-slate-400" /> Base
                    </label>
                    <select
                      value={driverFilterBase}
                      onChange={(e) => setDriverFilterBase(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1 text-slate-800 text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition cursor-pointer"
                    >
                      <option value="TODAS">Todas ({BASE_LIST.length})</option>
                      {BASE_LIST.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs text-slate-700">
                  <thead className="bg-slate-50/75 text-slate-500 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-150">
                    <tr>
                      <th className="px-5 py-3">Nome</th>
                      <th className="px-5 py-3">CPF</th>
                      <th className="px-5 py-3">Placa</th>
                      <th className="px-5 py-3">Base</th>
                      <th className="px-5 py-3">Status Atual</th>
                      <th className="px-5 py-3 text-center">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150">
                    {filteredDrivers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-8 text-center text-slate-450 italic">
                          Nenhum motorista corresponde aos filtros aplicados.
                        </td>
                      </tr>
                    ) : (
                      paginatedDrivers.map((drv) => (
                        <tr 
                          key={drv.cpf} 
                          onClick={() => setSelectedDriverInfo(drv)}
                          className="hover:bg-slate-50/80 cursor-pointer transition-colors group"
                        >
                          <td className="px-5 py-3.5">
                            <div className="font-bold text-slate-800 group-hover:text-blue-700 transition-colors uppercase">{drv.nomeCompleto}</div>
                            <div className="text-slate-500 mt-0.5 text-[11px]">{drv.telefone}</div>
                          </td>
                          <td className="px-5 py-3.5 font-mono text-slate-600">{drv.cpf}</td>
                          <td className="px-5 py-3.5 font-mono font-bold text-blue-600 uppercase">{drv.placa}</td>
                          <td className="px-5 py-3.5">
                            <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded font-bold font-mono text-[10px]">
                              {drv.base}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            {(() => {
                              const status = getDriverCurrentStatus(drv.cpf);
                              return status === 'CHECK_IN' ? (
                                <span className="bg-emerald-100 text-emerald-800 border border-emerald-250 px-2.5 py-1 rounded-full font-bold text-[9px] uppercase tracking-wider font-sans">
                                  Check-In Ativo
                                </span>
                              ) : status === 'AGUARDANDO_DEMANDA' ? (
                                <span className="bg-orange-100 text-orange-950 border border-orange-255 px-2.5 py-1 rounded-full font-bold text-[9px] uppercase tracking-wider font-sans">
                                  Aguardando Demanda
                                </span>
                              ) : (
                                <span className="bg-slate-105 text-slate-600 border border-slate-200 px-2.5 py-1 rounded-full font-bold text-[9px] uppercase tracking-wider font-sans">
                                  Livre / Concluído
                                </span>
                              );
                            })()}
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDriverToRecoverPassword(drv);
                                }}
                                className="p-1.5 rounded hover:bg-emerald-50 hover:text-emerald-700 text-slate-400 transition cursor-pointer"
                                title="Visualizar / Recuperar Senha do Motorista"
                              >
                                <Eye className="h-4 w-4" />
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDriverToChangePassword(drv);
                                  setNewPasswordValue('');
                                  setPasswordChangeSuccess('');
                                  setNewPasswordChangeError('');
                                }}
                                className="p-1.5 rounded hover:bg-blue-50 hover:text-blue-600 text-slate-400 transition cursor-pointer"
                                title="Trocar Senha do Motorista"
                              >
                                <Key className="h-4 w-4" />
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDriverToDelete(drv);
                                }}
                                className="p-1.5 rounded hover:bg-red-50 hover:text-red-650 text-slate-400 transition cursor-pointer"
                                title="Excluir Motorista"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              {totalDriverPages > 1 && (
                <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 select-none">
                  <div className="text-xs text-slate-500 font-medium">
                    Mostrando <span className="font-bold text-slate-700">{((currentDriverPage - 1) * DRIVERS_PER_PAGE) + 1}</span> a <span className="font-bold text-slate-700">{Math.min(currentDriverPage * DRIVERS_PER_PAGE, filteredDrivers.length)}</span> de <span className="font-bold text-slate-700">{filteredDrivers.length}</span> motoristas
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={currentDriverPage === 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        setDriverPage(prev => Math.max(1, prev - 1));
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-bold transition disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Anterior</span>
                    </button>

                    <div className="flex items-center gap-1 px-1">
                      {Array.from({ length: totalDriverPages }, (_, i) => i + 1).map((p) => {
                        // Show all pages if <= 5, otherwise show first, last, and current neighbors
                        if (totalDriverPages > 5) {
                          const isNearCurrent = Math.abs(p - currentDriverPage) <= 1;
                          const isEdge = p === 1 || p === totalDriverPages;
                          if (!isNearCurrent && !isEdge) {
                            if (p === 2 || p === totalDriverPages - 1) {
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
                              setDriverPage(p);
                            }}
                            className={`h-7 w-7 rounded-md text-xs font-bold flex items-center justify-center transition cursor-pointer ${
                              p === currentDriverPage
                                ? 'bg-blue-600 text-white'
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
                      disabled={currentDriverPage === totalDriverPages}
                      onClick={(e) => {
                        e.stopPropagation();
                        setDriverPage(prev => Math.min(totalDriverPages, prev + 1));
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-bold transition disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                    >
                      <span>Próximo</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Register & Manage Admins */}
        {activeTab === 'administradores' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 anim-fade-in" id="gestao-admins">
            {/* Form: Cadastro de Admin */}
            <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-fit text-slate-800">
              <div className="flex items-center gap-2 mb-4">
                <div className="h-9 w-9 bg-blue-50 border border-blue-100 text-blue-600 rounded-lg flex items-center justify-center">
                  <ShieldAlert className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Cadastrar Administrador</h3>
                  <p className="text-xs text-slate-500">Criação de novos usuários com acesso ao painel de controle</p>
                </div>
              </div>

              <form onSubmit={handleRegisterAdmin} className="flex flex-col gap-4">
                {admError && <p className="bg-red-50 text-red-700 border border-red-200 text-xs px-3 py-2 rounded-lg">{admError}</p>}
                {admSuccess && <p className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs px-3 py-2 rounded-lg">{admSuccess}</p>}

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-600 font-semibold">Nome Completo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Carlos Alberto"
                    value={admNome}
                    onChange={(e) => setAdmNome(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-600 font-semibold" title="CPF para Login de Administradores">CPF (Somente números) *</label>
                  <input
                    type="text"
                    required
                    maxLength={14}
                    placeholder="Ex: 000.000.000-00"
                    value={admCpf}
                    onChange={(e) => setAdmCpf(formatCPF(e.target.value))}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition font-mono"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-600 font-semibold">E-mail Administrativo *</label>
                  <input
                    type="email"
                    required
                    placeholder="Ex: carlos@fivelogistica.com.br"
                    value={admEmail}
                    onChange={(e) => setAdmEmail(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition font-mono"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-600 font-semibold flex items-center gap-1">
                    <Lock className="h-3.5 w-3.5 text-slate-500" />
                    <span>Senha de Acesso ao Sistema *</span>
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Mínimo 3 caracteres"
                    value={admPassword}
                    onChange={(e) => setAdmPassword(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition font-mono"
                  />
                </div>

                <button
                  type="submit"
                  id="btn-confirm-admin"
                  className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0062E6] hover:bg-[#005bc4] px-4 py-2.5 text-sm font-bold text-white shadow transition"
                >
                  <Plus className="h-4 w-4" />
                  <span>Cadastrar Administrador</span>
                </button>
              </form>
            </div>

            {/* List Table: Administradores */}
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-fit">
              <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50">
                <h3 className="text-sm font-bold text-slate-900">Administradores Sistema ({admins.length})</h3>
                <p className="text-xs text-slate-550 mt-0.5">Usuários registrados com permissão de monitoramento estratégico</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs text-slate-700">
                  <thead className="bg-slate-50/75 text-slate-500 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-150">
                    <tr>
                      <th className="px-5 py-3 col-span-2">Nome</th>
                      <th className="px-5 py-3">CPF</th>
                      <th className="px-5 py-3 text-center">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150">
                    {admins.map((adm) => (
                      <tr key={adm.cpf} className="hover:bg-slate-50/50">
                        <td className="px-5 py-3.5">
                          <div className="font-bold text-slate-800 flex items-center gap-1.5">
                            <span>{adm.nome}</span>
                            {adm.cpf === currentAdmin.cpf && (
                              <span className="bg-blue-100 text-blue-700 border border-blue-200 text-[9px] px-1.5 py-0.2 rounded font-bold uppercase">Você</span>
                            )}
                          </div>
                          <div className="text-slate-500 mt-0.5 text-[11px] font-mono">{adm.email}</div>
                        </td>
                        <td className="px-5 py-3.5 font-mono">{adm.cpf}</td>
                        <td className="px-5 py-3.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setAdminToEdit(adm);
                                setEditAdminNome(adm.nome);
                                setEditAdminEmail(adm.email);
                                setEditAdminCpf(adm.cpf);
                                setEditAdminSenha(adm.senhaAcesso);
                                setEditAdminError('');
                                setEditAdminSuccess('');
                              }}
                              className="p-1.5 rounded hover:bg-blue-50 hover:text-blue-600 text-slate-400 transition cursor-pointer"
                              title="Editar Administrador"
                            >
                              <Edit className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setAdminToRecoverPassword(adm);
                              }}
                              className="p-1.5 rounded hover:bg-emerald-50 hover:text-emerald-600 text-slate-400 transition cursor-pointer"
                              title="Recuperar Senha"
                            >
                              <Eye className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (adm.cpf === currentAdmin.cpf) {
                                  setShowAdminSelfDeleteAlert(true);
                                  return;
                                }
                                setAdminToDelete(adm);
                              }}
                              disabled={adm.cpf === currentAdmin.cpf}
                              className={`p-1.5 rounded transition ${
                                adm.cpf === currentAdmin.cpf
                                  ? 'text-slate-200 cursor-not-allowed opacity-50'
                                  : 'hover:bg-red-50 hover:text-red-650 text-slate-400 cursor-pointer'
                              }`}
                              title="Excluir Administrador"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Divider */}
            <div className="lg:col-span-12 border-t border-slate-200 my-4" />

            {/* Form: Cadastro de Cliente */}
            <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-fit text-slate-800">
              <div className="flex items-center gap-2 mb-4">
                <div className="h-9 w-9 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-lg flex items-center justify-center animate-pulse">
                  <Users className="h-4 w-4 animate-bounce" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Cadastrar Cliente (Acesso Painel)</h3>
                  <p className="text-xs text-slate-550">Criação de novos clientes com acesso exclusivo ao painel do cliente</p>
                </div>
              </div>

              <form onSubmit={handleRegisterClient} className="flex flex-col gap-4">
                {cliError && <p className="bg-red-50 text-red-700 border border-red-200 text-xs px-3 py-2 rounded-lg font-medium">{cliError}</p>}
                {cliSuccess && <p className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs px-3 py-2 rounded-lg font-semibold">{cliSuccess}</p>}

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-600 font-semibold">Nome do Cliente *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: João Silva"
                    value={cliNome}
                    onChange={(e) => setCliNome(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-500 transition"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-600 font-semibold">Empresa *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Transportes S.A."
                    value={cliEmpresa}
                    onChange={(e) => setCliEmpresa(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-500 transition"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-600 font-semibold">E-mail de Login *</label>
                  <input
                    type="email"
                    required
                    placeholder="Ex: cliente@empresa.com.br"
                    value={cliEmail}
                    onChange={(e) => setCliEmail(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-500 transition font-mono"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-600 font-semibold flex items-center gap-1">
                    <Lock className="h-3.5 w-3.5 text-slate-500" />
                    <span>Senha de Acesso *</span>
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Mínimo 3 caracteres"
                    value={cliPassword}
                    onChange={(e) => setCliPassword(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-500 transition font-mono"
                  />
                </div>

                <button
                  type="submit"
                  id="btn-confirm-client"
                  className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-605 hover:bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow transition cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Cadastrar Cliente</span>
                </button>
              </form>
            </div>

            {/* List Table: Clientes */}
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-fit">
              <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50">
                <h3 className="text-sm font-bold text-slate-900">Clientes Cadastrados ({clients.length})</h3>
                <p className="text-xs text-slate-550 mt-0.5">Usuários com permissão de visualização do painel em tempo real</p>
              </div>

              <div className="overflow-x-auto border-t border-slate-150">
                <table className="w-full border-collapse text-left text-xs text-slate-700">
                      <thead className="bg-slate-50/75 text-slate-500 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-150">
                    <tr>
                      <th className="px-5 py-3">Nome</th>
                      <th className="px-5 py-3">Empresa</th>
                      <th className="px-5 py-3">E-mail</th>
                      <th className="px-5 py-3 text-center">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150 animate-fade-in">
                    {clients.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-5 py-6 text-center text-slate-400 italic font-medium">
                          Nenhum cliente com acesso cadastrado.
                        </td>
                      </tr>
                    ) : (
                      clients.map((cli) => (
                        <tr key={cli.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-5 py-3.5 font-bold text-slate-800">
                            {cli.nome}
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">{cli.empresa}</td>
                          <td className="px-5 py-3.5 font-mono text-slate-600">{cli.email}</td>
                          <td className="px-5 py-3.5 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setClientToEdit(cli);
                                  setEditClientNome(cli.nome);
                                  setEditClientEmpresa(cli.empresa || '');
                                  setEditClientEmail(cli.email);
                                  setEditClientSenha(cli.senhaAcesso);
                                  setEditClientError('');
                                  setEditClientSuccess('');
                                }}
                                className="p-1.5 rounded hover:bg-blue-50 hover:text-blue-600 text-slate-400 transition cursor-pointer"
                                title="Editar Cliente"
                              >
                                <Edit className="h-4 w-4" />
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setClientToDelete(cli);
                                }}
                                className="p-1.5 rounded hover:bg-red-50 hover:text-red-650 text-slate-400 transition cursor-pointer"
                                title="Excluir Cliente"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Spreadsheet Viewer */}
        {activeTab === 'planilha' && (
          <div className="flex flex-col gap-6 anim-fade-in text-slate-800 dark:text-slate-200" id="gestao-planilha">
            {/* Header Banner */}
            <div className={`p-6 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${bgCard}`}>
              <div>
                <h3 className="text-lg font-black tracking-tight">Planilha de Controle Unificada</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Exibindo todos os registros de Check-in, Aguardando na Base e Check-out com suporte a filtros e exportação.
                </p>
              </div>
              <button
                onClick={exportSheetToExcel}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-3 text-sm font-extrabold text-white shadow-md transition-all cursor-pointer self-start md:self-auto"
              >
                <FileSpreadsheet className="h-4.5 w-4.5" />
                <span>Exportar Planilha Excel</span>
              </button>
            </div>

            {/* Filters bar */}
            <div className={`p-5 rounded-2xl border flex flex-col gap-4 ${bgCard}`}>
              <div className="flex items-center gap-2 border-b pb-3 border-slate-100 dark:border-slate-800">
                <Filter className="h-4 w-4 text-blue-500" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Filtros de Relatório</h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                {/* Search query */}
                <div className="flex flex-col gap-1.5 col-span-1 sm:col-span-2 md:col-span-1">
                  <label className="text-[10px] uppercase font-bold text-slate-450 dark:text-slate-400">Buscar</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Motorista, placa, CPF..."
                      value={sheetSearch}
                      onChange={(e) => setSheetSearch(e.target.value)}
                      className={`w-full rounded-xl pl-9 pr-3.5 py-2 text-xs focus:outline-none transition border ${bgInputClass}`}
                    />
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  </div>
                </div>

                {/* Base Select */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-bold text-slate-450 dark:text-slate-400">Base de Operação</label>
                  <select
                    value={sheetBase}
                    onChange={(e) => setSheetBase(e.target.value)}
                    className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none transition border ${bgInputClass}`}
                  >
                    <option value="TODAS">Todas as Bases</option>
                    {BASE_LIST.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Type select */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-bold text-slate-450 dark:text-slate-400">Tipo de Registro</label>
                  <select
                    value={sheetType}
                    onChange={(e) => setSheetType(e.target.value)}
                    className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none transition border ${bgInputClass}`}
                  >
                    <option value="TODOS">Todos os Tipos</option>
                    <option value="CHECK_IN">Check-In</option>
                    <option value="SEGUNDA_SAIDA">Segunda Saída</option>
                    <option value="AGUARDANDO_DEMANDA">Aguardando na Base</option>
                    <option value="CHECK_OUT">Check-Out</option>
                  </select>
                </div>

                {/* Start Date */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-bold text-slate-450 dark:text-slate-400">Data Inicial</label>
                  <input
                    type="date"
                    value={sheetStart}
                    onChange={(e) => setSheetStart(e.target.value)}
                    className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none transition border ${bgInputClass}`}
                  />
                </div>

                {/* End Date */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-bold text-slate-450 dark:text-slate-400">Data Final</label>
                  <input
                    type="date"
                    value={sheetEnd}
                    onChange={(e) => setSheetEnd(e.target.value)}
                    className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none transition border ${bgInputClass}`}
                  />
                </div>
              </div>

              {/* Reset filter button */}
              {(sheetSearch || sheetBase !== 'TODAS' || sheetType !== 'TODOS' || sheetStart || sheetEnd) && (
                <button
                  onClick={() => {
                    setSheetSearch('');
                    setSheetBase('TODAS');
                    setSheetType('TODOS');
                    setSheetStart('');
                    setSheetEnd('');
                  }}
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline text-left self-start mt-1 cursor-pointer"
                >
                  Limpar todos os filtros aplicados
                </button>
              )}
            </div>

            {/* Results Table */}
            <div className={`border rounded-2xl overflow-hidden ${borderTheme} ${theme === 'dark' ? 'bg-slate-900' : 'bg-white'}`}>
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                  Jornadas Consolidadas: {filteredSpreadsheetRows.length} linhas
                </span>

                {/* Column width controls */}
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
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse table-auto text-xs" style={{ minWidth: `${colWidth * 14}px` }}>
                  <thead>
                    {/* Grid Letter Indicators Header Row */}
                    <tr className={`border-b text-[10px] uppercase font-bold tracking-wider text-slate-400 divide-x divide-slate-200 dark:divide-slate-800 ${theme === 'dark' ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-150'}`}>
                      <th className="w-10 px-2 py-1 text-center font-mono font-medium text-[10px] text-slate-400" style={{ minWidth: '40px' }}>#</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500" style={{ minWidth: `${colWidth * 0.7}px` }}>A</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500" style={{ minWidth: `${colWidth * 1.5}px` }}>B</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500" style={{ minWidth: `${colWidth * 0.8}px` }}>C</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500 bg-blue-500/10 text-blue-600 dark:text-blue-300" colSpan={3}>1ª SAÍDA (CHECK-IN)</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" colSpan={3}>1ª SAÍDA (CHECK-OUT)</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500 bg-amber-500/10 text-amber-600 dark:text-amber-300" colSpan={2}>FILA (AGUARDANDO)</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500 bg-purple-500/10 text-purple-600 dark:text-purple-300" colSpan={3}>2ª SAÍDA (CHECK-IN)</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500 bg-pink-500/10 text-pink-600 dark:text-pink-300" colSpan={3}>2ª SAÍDA (CHECK-OUT)</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300" colSpan={2}>TOTAIS</th>
                      <th className="px-3 py-1 font-mono font-bold text-center text-[10px] text-slate-500" style={{ minWidth: `${colWidth * 1.3}px` }}>Fotos</th>
                    </tr>
                    {/* Human readable descriptions Row */}
                    <tr className={`divide-x divide-slate-200 dark:divide-slate-800 ${
                      theme === 'dark' ? 'bg-slate-900/40 text-slate-300' : 'bg-slate-50 text-slate-600 font-bold'
                    } border-b text-[10px] text-center`}>
                      <th className="w-10 px-2 py-2 text-center text-[9px] font-mono text-slate-400" style={{ minWidth: '40px' }}>#</th>
                      <th className="px-2 py-2 text-left" style={{ minWidth: `${colWidth * 0.7}px` }}>Base</th>
                      <th className="px-2 py-2 text-left" style={{ minWidth: `${colWidth * 1.5}px` }}>Motorista</th>
                      <th className="px-2 py-2 text-left" style={{ minWidth: `${colWidth * 0.8}px` }}>Placa</th>
                      
                      {/* Check-In 1 */}
                      <th className="px-2 py-2 bg-blue-500/5" style={{ minWidth: `${colWidth}px` }}>Data</th>
                      <th className="px-2 py-2 bg-blue-500/5" style={{ minWidth: `${colWidth}px` }}>Hora</th>
                      <th className="px-2 py-2 bg-blue-500/5" style={{ minWidth: `${colWidth}px` }}>KM</th>
                      
                      {/* Check-Out 1 */}
                      <th className="px-2 py-2 bg-emerald-500/5" style={{ minWidth: `${colWidth}px` }}>Data</th>
                      <th className="px-2 py-2 bg-emerald-500/5" style={{ minWidth: `${colWidth}px` }}>Hora</th>
                      <th className="px-2 py-2 bg-emerald-500/5" style={{ minWidth: `${colWidth}px` }}>KM</th>

                      {/* Aguardando Demanda */}
                      <th className="px-2 py-2 bg-amber-500/5" style={{ minWidth: `${colWidth}px` }}>Data</th>
                      <th className="px-2 py-2 bg-amber-500/5" style={{ minWidth: `${colWidth}px` }}>Hora</th>
                      
                      {/* Check-In 2 */}
                      <th className="px-2 py-2 bg-purple-500/5" style={{ minWidth: `${colWidth}px` }}>Data</th>
                      <th className="px-2 py-2 bg-purple-500/5" style={{ minWidth: `${colWidth}px` }}>Hora</th>
                      <th className="px-2 py-2 bg-purple-500/5" style={{ minWidth: `${colWidth}px` }}>KM</th>
                      
                      {/* Check-Out 2 */}
                      <th className="px-2 py-2 bg-pink-500/5" style={{ minWidth: `${colWidth}px` }}>Data</th>
                      <th className="px-2 py-2 bg-pink-500/5" style={{ minWidth: `${colWidth}px` }}>Hora</th>
                      <th className="px-2 py-2 bg-pink-500/5" style={{ minWidth: `${colWidth}px` }}>KM</th>

                      {/* Totais */}
                      <th className="px-2 py-2 bg-indigo-500/5" style={{ minWidth: `${colWidth * 1.1}px` }}>KM Total Diário</th>
                      <th className="px-2 py-2 bg-indigo-500/5" style={{ minWidth: `${colWidth * 1.1}px` }}>Tempo Jornada</th>
                      
                      <th className="px-2 py-2 text-center" style={{ minWidth: `${colWidth * 1.3}px` }}>Fotos</th>
                    </tr>

                    {/* Column Search Filter Inputs Row */}
                    <tr className={`divide-x divide-slate-200 dark:divide-slate-800 ${
                      theme === 'dark' ? 'bg-slate-900/50' : 'bg-slate-100/50'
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
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-850 text-xs text-slate-800 dark:text-slate-200">
                    {filteredSpreadsheetRows.length === 0 ? (
                      <tr>
                        <td colSpan={21} className="px-6 py-12 text-center text-slate-400 font-medium">
                          Nenhum registro encontrado com os filtros selecionados.
                        </td>
                      </tr>
                    ) : (
                      filteredSpreadsheetRows.map((row, index) => {
                        return (
                          <tr 
                            key={`${row.driverCpf}-${row.date}`}
                            className={`divide-x divide-slate-100 dark:divide-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850/40 transition-colors ${
                              theme === 'dark' ? 'text-slate-300' : 'text-slate-700'
                            }`}
                          >
                            <td className="px-2 py-2 text-center font-mono text-[10px] text-slate-400 bg-slate-100/30 dark:bg-slate-900/20" style={{ minWidth: '40px' }}>
                              {index + 1}
                            </td>
                            <td className="px-2 py-2 font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap" style={{ minWidth: `${colWidth * 0.7}px` }}>
                              {row.base}
                            </td>
                            <td className="px-2 py-2 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap" style={{ minWidth: `${colWidth * 1.5}px` }}>
                              {row.driverNome}
                            </td>
                            <td className="px-2 py-2 font-mono font-bold text-slate-900 dark:text-slate-200" style={{ minWidth: `${colWidth * 0.8}px` }}>
                              {row.driverPlaca}
                            </td>

                            {/* Check-In 1 */}
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-350 bg-blue-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.ci1Date}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-350 bg-blue-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.ci1Time}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-450 bg-blue-500/5 whitespace-nowrap font-bold" style={{ minWidth: `${colWidth}px` }}>{row.ci1Km}</td>

                            {/* Check-Out 1 */}
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-350 bg-emerald-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.co1Date}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-350 bg-emerald-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.co1Time}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-450 bg-emerald-500/5 whitespace-nowrap font-bold" style={{ minWidth: `${colWidth}px` }}>{row.co1Km}</td>

                            {/* Aguardando Demanda */}
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-350 bg-amber-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.waitDate}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-350 bg-amber-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.waitTime}</td>

                            {/* Check-In 2 */}
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-350 bg-purple-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.ci2Date}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-350 bg-purple-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.ci2Time}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-450 bg-purple-500/5 whitespace-nowrap font-bold" style={{ minWidth: `${colWidth}px` }}>{row.ci2Km}</td>

                            {/* Check-Out 2 */}
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-350 bg-pink-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.co2Date}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-350 bg-pink-500/5 whitespace-nowrap" style={{ minWidth: `${colWidth}px` }}>{row.co2Time}</td>
                            <td className="px-2 py-2 font-mono text-center text-slate-600 dark:text-slate-450 bg-pink-500/5 whitespace-nowrap font-bold" style={{ minWidth: `${colWidth}px` }}>{row.co2Km}</td>

                            {/* Totais */}
                            <td className="px-2 py-2 font-mono text-center text-indigo-600 dark:text-indigo-400 bg-indigo-500/5 whitespace-nowrap font-bold" style={{ minWidth: `${colWidth * 1.1}px` }}>{row.kmTotalDiario}</td>
                            <td className="px-2 py-2 font-mono text-center text-indigo-600 dark:text-indigo-400 bg-indigo-500/5 whitespace-nowrap font-semibold" style={{ minWidth: `${colWidth * 1.1}px` }}>{row.tempoJornada}</td>

                            {/* Actions / Photos */}
                            <td className="px-2 py-2 text-center whitespace-nowrap" style={{ minWidth: `${colWidth * 1.3}px` }}>
                              <div className="flex items-center justify-center gap-1">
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
                                      onClick={() => setPreviewPhoto({
                                        url: cp.photoBase64,
                                        title: `Evidência ${label} - ${row.driverNome}`
                                      })}
                                      className="px-1.5 py-0.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 rounded border border-blue-200/40 text-[9px] font-bold cursor-pointer"
                                      title={`Visualizar foto de ${label}`}
                                    >
                                      {label}
                                    </button>
                                  );
                                })}
                                {row.originalCps.every(cp => !cp.photoBase64) && (
                                  <span className="text-[10px] text-slate-400 italic">Sem mídias</span>
                                )}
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

      {/* Picture Zoom Modal */}
      {previewPhoto && (
        <div
          id="photo-zoom-overlay"
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm cursor-zoom-out animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-250 max-w-2xl w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col cursor-default"
          >
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-850">{previewPhoto.title}</h4>
              <button
                onClick={() => setPreviewPhoto(null)}
                className="text-slate-600 hover:text-slate-900 font-bold text-xs bg-slate-100 hover:bg-slate-200 px-3 py-1 rounded-lg"
              >
                Fechar
              </button>
            </div>
            <div className="p-1 aspect-video w-full bg-slate-100 flex items-center justify-center">
              <img
                src={previewPhoto.url}
                alt="Enlarged visual"
                className="max-h-[70vh] w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Checkout Journey Summary Modal */}
      {selectedJourneyCheckout && (() => {
        const summary = getJourneySummary(selectedJourneyCheckout);
        return (
          <div
            id="checkout-summary-overlay"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto animate-fade-in text-slate-800"
          >
            <div className="bg-white border border-slate-200 max-w-4xl w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col my-8 max-h-[90vh]">
              {/* Header */}
              <div className="px-6 py-4 bg-slate-900 border-b border-slate-850 flex items-center justify-between text-white shrink-0">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 bg-emerald-950/80 border border-emerald-500 rounded-lg flex items-center justify-center text-emerald-400 shrink-0">
                    <CheckCircle className="h-5 w-5" />
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block leading-none">Resumo Integrado</span>
                    <h3 className="text-base font-bold text-slate-100 mt-1">Conclusão de Turno - {selectedJourneyCheckout.driverNome}</h3>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedJourneyCheckout(null)}
                  className="text-slate-400 hover:text-white font-semibold text-xs bg-slate-800 hover:bg-slate-750 px-4 py-2 rounded-lg transition"
                >
                  Fechar Resumo
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 text-left bg-slate-50">
                
                {/* Meta and Key stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-white border border-slate-150 rounded-xl p-4 shadow-sm">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Motorista</span>
                    <p className="text-sm font-extrabold text-slate-800 mt-1">{selectedJourneyCheckout.driverNome}</p>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">Placa: {selectedJourneyCheckout.driverPlaca}</p>
                    {summary.checkIn?.secondDeparture && (
                      <span className="mt-1.5 inline-block bg-purple-100 text-purple-700 border border-purple-200 text-[10px] px-2 py-0.5 rounded font-bold uppercase font-mono">
                        Segunda Saída
                      </span>
                    )}
                  </div>
                  <div className="bg-white border border-slate-150 rounded-xl p-4 shadow-sm">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Base Atendimento</span>
                    <p className="text-sm font-extrabold text-slate-800 mt-1">{selectedJourneyCheckout.base}</p>
                  </div>
                  <div className="bg-white border border-slate-150 rounded-xl p-4 shadow-sm border-l-4 border-l-blue-500">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-500 flex items-center gap-1 flex-row">
                      <Clock className="h-3 w-3" /> Tempo de Jornada Total
                    </span>
                    <p className="text-xl font-black text-blue-600 mt-1">{summary.duration}</p>
                    <p className="text-xs text-slate-400 mt-0.5">Todas saídas acumuladas hoje</p>
                  </div>
                  <div className="bg-white border border-slate-150 rounded-xl p-4 shadow-sm border-l-4 border-l-emerald-500">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 flex items-center gap-1">
                      <Compass className="h-3 w-3" /> Total Percorrido
                    </span>
                    <p className="text-xl font-black text-emerald-600 mt-1">{summary.totalKm} km</p>
                    <p className="text-xs text-slate-404 mt-0.5">Estágios acumulados hoje</p>
                  </div>
                </div>

                {summary.releasedBy && (
                  <div className="bg-emerald-50 p-4 rounded-xl border-2 border-emerald-500/20 text-left flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-black uppercase text-emerald-800 tracking-wider">Liberação Sem Carga (Liberado Vazio)</p>
                      <p className="text-xs font-bold text-emerald-700 mt-1">
                        Este motorista foi liberado sem necessidade de carga por: <span className="underline font-black text-emerald-950">{summary.releasedBy}</span>
                      </p>
                      <p className="text-[10px] text-emerald-600 font-semibold mt-1">
                        Confirmado pelo motorista em: {new Date(selectedJourneyCheckout.timestamp).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                )}

                {/* Main Dynamic Stages Flow (Mapping all check-ins, check-outs, and waitings logged today) */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {(() => {
                    const todayStr = getCpsLocalDate(selectedJourneyCheckout.timestamp);
                    const adminCpsToday = checkpoints
                      .filter(
                        (cp) =>
                          cp.driverCpf === selectedJourneyCheckout.driverCpf &&
                          getCpsLocalDate(cp.timestamp) === todayStr
                      )
                      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

                    return adminCpsToday.map((cp, idx) => {
                      const depNum = getDepartureNumber(cp, checkpoints);
                      const depLabel = getDepartureLabelText(depNum);

                      if (cp.type === 'CHECK_IN') {
                        return (
                          <div key={cp.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col gap-3">
                            <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
                              <span className="text-xs font-extrabold text-blue-600 uppercase tracking-widest flex items-center gap-1.5 font-sans">
                                <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                                Check-In Inicial ({depLabel})
                              </span>
                              <span className="text-[10px] bg-blue-50 border border-blue-100 text-blue-700 px-2 py-0.5 rounded font-mono font-bold">
                                Etapa {idx + 1}
                              </span>
                            </div>

                            <div className="flex-1 flex flex-col gap-3">
                              <div className="grid grid-cols-2 gap-2 text-xs font-sans">
                                <div>
                                  <span className="text-slate-400">Horário:</span>
                                  <p className="font-bold text-slate-800 mt-0.5">
                                    {new Date(cp.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                                  </p>
                                </div>
                                <div>
                                  <span className="text-slate-400">KM Inicial:</span>
                                  <p className="font-mono font-bold text-slate-800 mt-0.5">{cp.km} km</p>
                                </div>
                                <div className="col-span-2">
                                  <span className="text-slate-400 font-sans">Classificação:</span>
                                  <p className={`font-bold mt-0.5 ${depNum > 1 ? 'text-purple-700' : 'text-blue-600'}`}>
                                    {depLabel}
                                  </p>
                                </div>
                              </div>

                              {cp.photoBase64 && (
                                <div className="flex flex-col gap-1.5">
                                  <span className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
                                    <Camera className="h-3.5 w-3.5 text-blue-500" />
                                    Foto do Hodômetro Inicial:
                                  </span>
                                  <div className="relative aspect-video rounded-lg overflow-hidden bg-slate-50 border border-slate-200 group">
                                    <img
                                      src={cp.photoBase64}
                                      alt="Hodômetro Inicial"
                                      className="w-full h-full object-cover"
                                    />
                                    <button
                                      onClick={() =>
                                        setPreviewPhoto({
                                          url: cp.photoBase64,
                                          title: `Hodômetro Inicial - ${cp.driverNome} (KM: ${cp.km})`
                                        })
                                      }
                                      className="absolute bottom-2 right-2 bg-black/80 hover:bg-black text-white text-[10px] px-2 py-1 rounded flex items-center gap-1 transition-all"
                                    >
                                      <Eye className="h-3 w-3" />
                                      <span>Ver foto</span>
                                    </button>
                                  </div>
                                </div>
                              )}

                              {cp.location && (
                                <div className="flex-1 flex flex-col gap-1.5 min-h-[140px]">
                                  <span className="text-[10px] text-slate-500 font-semibold">Localização inicial no mapa:</span>
                                  <div className="w-full h-full min-h-[120px] rounded-lg overflow-hidden border border-slate-200 relative bg-slate-100">
                                    <iframe
                                      title="Admin Check-In Map"
                                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${cp.location.longitude - 0.005}%2C${cp.location.latitude - 0.004}%2C${cp.location.longitude + 0.005}%2C${cp.location.latitude + 0.004}&layer=mapnik&marker=${cp.location.latitude}%2C${cp.location.longitude}`}
                                      className="absolute -top-[45px] left-0 w-full h-[calc(100%+115px)] border-none"
                                      loading="lazy"
                                    />
                                  </div>
                                  <span className="text-[9px] font-mono text-slate-450 block mt-1">
                                    Lat: {cp.location.latitude.toFixed(5)}, Lon: {cp.location.longitude.toFixed(5)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const lat = cp.location!.latitude;
                                      const lng = cp.location!.longitude;
                                      window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`, '_blank');
                                    }}
                                    className="mt-1 w-full py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg text-[10px] flex items-center justify-center gap-1 transition-all border border-blue-100 cursor-pointer"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                    <span>Abrir Mapa Ampliado</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      } else if (cp.type === 'AGUARDANDO_DEMANDA') {
                        return (
                          <div key={cp.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col gap-3">
                            <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
                              <span className="text-xs font-extrabold text-amber-605 uppercase tracking-widest flex items-center gap-1.5 font-sans">
                                <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                                Presença na Base (Aguardando)
                              </span>
                              <span className="text-[10px] bg-amber-50 border border-amber-200 text-amber-700 px-2 py-0.5 rounded font-mono font-bold">
                                Etapa {idx + 1}
                              </span>
                            </div>

                            <div className="flex-1 flex flex-col gap-3">
                              <div className="grid grid-cols-2 gap-2 text-xs font-sans">
                                <div>
                                  <span className="text-slate-400">Horário Registro:</span>
                                  <p className="font-bold text-slate-800 mt-0.5">
                                    {new Date(cp.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                                  </p>
                                </div>
                                <div>
                                  <span className="text-slate-400">Base Atendimento:</span>
                                  <p className="font-bold text-slate-800 mt-0.5">Base {cp.base}</p>
                                </div>
                                <div className="col-span-2">
                                  <span className="text-slate-400">Status na fila:</span>
                                  <p className="font-bold text-amber-600 mt-0.5">
                                    Aguardando Demanda
                                  </p>
                                </div>
                              </div>

                              {cp.photoBase64 && (
                                <div className="flex flex-col gap-1.5">
                                  <span className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
                                    <Camera className="h-3.5 w-3.5 text-amber-500" />
                                    Foto Comprovante Base:
                                  </span>
                                  <div className="relative aspect-[3/2] max-h-[140px] rounded-lg overflow-hidden border border-slate-200 shadow-sm bg-slate-50">
                                    <img 
                                      src={cp.photoBase64} 
                                      alt="Foto Comprovante Base" 
                                      className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform duration-300"
                                      onClick={() =>
                                        setPreviewPhoto({
                                          url: cp.photoBase64,
                                          title: `Comprovante Base - ${cp.driverNome}`,
                                        })
                                      }
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewPhoto({
                                          url: cp.photoBase64,
                                          title: `Comprovante Base - ${cp.driverNome}`,
                                        })
                                      }
                                      className="absolute bottom-2 right-2 bg-black/80 hover:bg-black text-white text-[10px] px-2 py-1 rounded flex items-center gap-1 transition-all cursor-pointer"
                                    >
                                      <Eye className="h-3 w-3" />
                                      <span>Ver foto</span>
                                    </button>
                                  </div>
                                </div>
                              )}

                              {cp.location && (
                                <div className="flex-1 flex flex-col gap-1.5 min-h-[140px]">
                                  <span className="text-[10px] text-slate-500 font-semibold font-sans">Localização pto. base informado:</span>
                                  <div className="w-full h-full min-h-[120px] rounded-lg overflow-hidden border border-slate-200 relative bg-slate-100">
                                    <iframe
                                      title="Admin Waiting Map"
                                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${cp.location.longitude - 0.005}%2C${cp.location.latitude - 0.004}%2C${cp.location.longitude + 0.005}%2C${cp.location.latitude + 0.004}&layer=mapnik&marker=${cp.location.latitude}%2C${cp.location.longitude}`}
                                      className="absolute -top-[45px] left-0 w-full h-[calc(100%+115px)] border-none"
                                      loading="lazy"
                                    />
                                  </div>
                                  <span className="text-[9px] font-mono text-slate-450 block mt-1">
                                    Lat: {cp.location.latitude.toFixed(5)}, Lon: {cp.location.longitude.toFixed(5)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const lat = cp.location!.latitude;
                                      const lng = cp.location!.longitude;
                                      window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`, '_blank');
                                    }}
                                    className="mt-1 w-full py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold rounded-lg text-[10px] flex items-center justify-center gap-1 transition-all border border-amber-100 cursor-pointer"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                    <span>Abrir Mapa Ampliado</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      } else {
                        // CHECK_OUT
                        return (
                          <div key={cp.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col gap-3">
                            <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
                              <span className="text-xs font-extrabold text-red-655 uppercase tracking-widest flex items-center gap-1.5 font-sans">
                                <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                                Check-Out Final ({depLabel})
                              </span>
                              <span className="text-[10px] bg-red-50 border border-red-100 text-red-700 px-2 py-0.5 rounded font-mono font-bold">
                                Etapa {idx + 1}
                              </span>
                            </div>

                            <div className="flex-1 flex flex-col gap-3">
                              <div className="grid grid-cols-2 gap-2 text-xs font-sans">
                                <div>
                                  <span className="text-slate-400">Horário:</span>
                                  <p className="font-bold text-slate-800 mt-0.5">
                                    {new Date(cp.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                                  </p>
                                </div>
                                <div>
                                  <span className="text-slate-404 font-medium">KM Final:</span>
                                  <p className="font-mono font-bold text-slate-800 mt-0.5">{cp.km} km</p>
                                </div>
                                <div className="col-span-2">
                                  <span className="text-slate-400">Classificação:</span>
                                  <p className={`font-bold mt-0.5 ${depNum > 1 ? 'text-purple-705' : 'text-blue-605'}`}>
                                    {depLabel}
                                  </p>
                                </div>
                                {cp.releasedBy && (
                                  <div className="col-span-2 bg-emerald-50 p-2.5 rounded-lg border border-emerald-100 mt-1">
                                    <span className="text-[8px] text-emerald-600 font-extrabold block uppercase tracking-wider">LIBERAÇÃO SEM CARGA:</span>
                                    <p className="font-extrabold text-emerald-800 text-[10px]">Liberado Vazio por: {cp.releasedBy}</p>
                                  </div>
                                )}
                              </div>

                              {cp.photoBase64 && (
                                <div className="flex flex-col gap-1.5">
                                  <span className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
                                    <Camera className="h-3.5 w-3.5 text-red-500" />
                                    Foto do Hodômetro Final:
                                  </span>
                                  <div className="relative aspect-video rounded-lg overflow-hidden bg-slate-50 border border-slate-200 group">
                                    <img
                                      src={cp.photoBase64}
                                      alt="Hodômetro Final"
                                      className="w-full h-full object-cover"
                                    />
                                    <button
                                      onClick={() =>
                                        setPreviewPhoto({
                                          url: cp.photoBase64,
                                          title: `Hodômetro Final - ${cp.driverNome} (KM: ${cp.km})`
                                        })
                                      }
                                      className="absolute bottom-2 right-2 bg-black/80 hover:bg-black text-white text-[10px] px-2 py-1 rounded flex items-center gap-1 transition-all"
                                    >
                                      <Eye className="h-3 w-3" />
                                      <span>Ver foto</span>
                                    </button>
                                  </div>
                                </div>
                              )}

                              {cp.location && (
                                <div className="flex-1 flex flex-col gap-1.5 min-h-[140px]">
                                  <span className="text-[10px] text-slate-500 font-semibold font-sans">Localização de encerramento:</span>
                                  <div className="w-full h-full min-h-[120px] rounded-lg overflow-hidden border border-slate-200 relative bg-slate-100">
                                    <iframe
                                      title="Admin Check-Out Map"
                                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${cp.location.longitude - 0.005}%2C${cp.location.latitude - 0.004}%2C${cp.location.longitude + 0.005}%2C${cp.location.latitude + 0.004}&layer=mapnik&marker=${cp.location.latitude}%2C${cp.location.longitude}`}
                                      className="absolute -top-[45px] left-0 w-full h-[calc(100%+115px)] border-none"
                                      loading="lazy"
                                    />
                                  </div>
                                  <span className="text-[9px] font-mono text-slate-450 block mt-1">
                                    Lat: {cp.location.latitude.toFixed(5)}, Lon: {cp.location.longitude.toFixed(5)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const lat = cp.location!.latitude;
                                      const lng = cp.location!.longitude;
                                      window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`, '_blank');
                                    }}
                                    className="mt-1 w-full py-1 bg-red-50 hover:bg-red-100 text-red-750 font-bold rounded-lg text-[10px] flex items-center justify-center gap-1 transition-all border border-red-100 cursor-pointer"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                    <span>Abrir Mapa Ampliado</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      }
                    });
                  })()}
                </div>

                <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Registro auditado por Georreferenciamento de Alta Precisão (GPS) ativo.</span>
                  </div>
                  <span className="font-semibold text-slate-700">FiveLogística Auditoria</span>
                </div>

              </div>

              {/* Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-150 flex justify-end gap-2 shrink-0">
                <button
                  onClick={() => setSelectedJourneyCheckout(null)}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 hover:shadow text-white rounded-lg text-xs font-bold uppercase tracking-wider transition"
                >
                  Confirmar Auditoria (OK)
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Cadastro em Massa via Planilha Modal */}
      {isBulkModalOpen && (
        <div
          id="bulk-import-modal-overlay"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm overflow-y-auto animate-fade-in text-slate-800 font-sans"
        >
          <div className="bg-white border border-slate-200 max-w-4xl w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col my-8 max-h-[92vh]">
            
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 bg-emerald-950/80 border border-emerald-500 rounded-lg flex items-center justify-center text-emerald-400 shrink-0">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <div className="text-left">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block leading-none">Ferramentas de Importação</span>
                  <h3 className="text-base font-bold text-slate-100 mt-1">Cadastro de Motoristas em Massa</h3>
                </div>
              </div>
              <button
                onClick={() => setIsBulkModalOpen(false)}
                className="text-slate-400 hover:text-white font-semibold text-xs bg-slate-800 hover:bg-slate-755 px-4 py-2 rounded-lg transition"
              >
                Voltar ao Painel
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 text-left bg-slate-50">
              
              {/* Dynamic Notification Alerts */}
              {bulkSuccessMsg && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <CheckCircle className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                  <span>{bulkSuccessMsg}</span>
                </div>
              )}
              {bulkErrorMsg && (
                <div className="p-4 bg-red-50 border border-red-200 text-red-808 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="h-4.5 w-4.5 text-red-600 shrink-0" />
                  <span>{bulkErrorMsg}</span>
                </div>
              )}

              {/* Instructions Panel */}
              <div className="bg-white border border-slate-150 rounded-xl p-4 shadow-sm flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-2">
                  <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Como preparar sua planilha
                  </h4>
                  <button
                    type="button"
                    onClick={downloadModelCSV}
                    className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 hover:text-emerald-900 border border-emerald-200 rounded-lg text-xs font-bold transition cursor-pointer shadow-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Baixar Planilha Modelo (CSV)
                  </button>
                </div>
                <p className="text-xs text-slate-650 leading-relaxed">
                  Você pode importar dados facilmente de duas formas: salvando sua tabela do <strong>Excel ou Google Sheets como arquivo de planilha CSV / TSV</strong> e enviando aqui, ou simplesmente selecionando e copiando as linhas da planilha e <strong>colando diretamente no campo de texto</strong>.
                </p>
                <div className="mt-2 bg-slate-50 border border-slate-150 rounded-lg p-3">
                  <p className="text-[10px] font-bold text-slate-550 uppercase tracking-wider mb-2">Ordem padrão das colunas (Ou use cabeçalho no topo):</p>
                  <div className="grid grid-cols-6 gap-2 text-center text-[10px] font-mono">
                    <div className="bg-white border rounded p-1.5 font-bold shadow-xs text-slate-700">1. Nome Completo</div>
                    <div className="bg-white border rounded p-1.5 font-bold shadow-xs text-slate-700">2. CPF (11 dígitos)</div>
                    <div className="bg-white border rounded p-1.5 font-bold shadow-xs text-slate-700">3. Placa Veículo</div>
                    <div className="bg-white border rounded p-1.5 shadow-xs text-slate-500">4. Telefone</div>
                    <div className="bg-white border rounded p-1.5 shadow-xs text-slate-500">5. Base (Ex: CGH)</div>
                    <div className="bg-white border rounded p-1.5 shadow-xs text-slate-500">6. Senha do APP</div>
                  </div>
                </div>
              </div>

              {/* Dual Import Box */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                
                {/* File Uploader Container */}
                <div className="lg:col-span-5 flex flex-col gap-3">
                  <span className="text-xs font-bold text-slate-600">Opção A: Upload de Arquivo (CSV / TSV / TXT)</span>
                  <div className="flex-1 border-2 border-dashed border-slate-200 hover:border-blue-400 bg-white rounded-xl p-5 transition-all flex flex-col items-center justify-center text-center cursor-pointer relative group min-h-[160px]">
                    <input
                      type="file"
                      accept=".csv,.tsv,.txt"
                      onChange={handleBulkFileChange}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    <div className="h-10 w-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-500 transition-all mb-3">
                      <Upload className="h-5 w-5" />
                    </div>
                    <p className="text-xs font-bold text-slate-850">Selecione ou arraste arquivo</p>
                    <p className="text-[10px] text-slate-500 mt-1">Formatos suportados: .csv, .tsv, .txt</p>
                  </div>
                </div>

                {/* Direct text/paste area */}
                <div className="lg:col-span-7 flex flex-col gap-3">
                  <span className="text-xs font-bold text-slate-600">Opção B: Copiar e Colar Linhas da Planilha Diretamente</span>
                  <textarea
                    rows={6}
                    value={bulkInputText}
                    onChange={(e) => setBulkInputText(e.target.value)}
                    placeholder="Cole aqui as linhas copiadas. Exemplo:&#10;João da Silva;12345678900;ABC-1234;(11) 98765-4321;CGH;123456&#10;Maria Conceição;98765432100;XYZ-9876;;GRU;654321"
                    className="w-full bg-white border border-slate-200 rounded-xl p-3.5 text-xs text-slate-800 font-mono focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition shadow-xs leading-normal resize-none"
                  />
                </div>

              </div>

              {/* Parsed Preview Section */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    Visualização em Tempo Real ({parsedRows.length} linhas processadas)
                  </h4>
                  
                  {parsedRows.length > 0 && (
                    <div className="flex gap-2 text-[10px]">
                      <span className="bg-emerald-50 border border-emerald-250 text-emerald-800 px-2 py-0.5 rounded font-semibold font-mono">
                        {parsedRows.filter(r => r.status === 'valido').length} Válidos
                      </span>
                      <span className="bg-red-50 border border-red-200 text-red-800 px-2 py-0.5 rounded font-semibold font-mono">
                        {parsedRows.filter(r => r.status === 'erro').length} Com Erro
                      </span>
                    </div>
                  )}
                </div>

                {parsedRows.length === 0 ? (
                  <div className="py-12 flex flex-col items-center justify-center text-slate-400 text-center">
                    <FileSpreadsheet className="h-10 w-10 text-slate-300 mb-2 stroke-1 animate-bounce" />
                    <p className="text-xs font-semibold text-slate-500">Nenhum dado importado para visualização</p>
                    <p className="text-[10px] text-slate-450 mt-0.5">Utilize uma das opções acima (A ou B) para carregar os registros.</p>
                  </div>
                ) : (
                  <div className="overflow-y-auto max-h-[220px] rounded-lg border border-slate-150">
                    <table className="w-full border-collapse text-left text-[11px]">
                      <thead className="bg-slate-50 border-b border-slate-150 text-slate-500 font-bold uppercase text-[9px] tracking-wider sticky top-0">
                        <tr>
                          <th className="px-4 py-2">Status</th>
                          <th className="px-4 py-2">Nome Completo</th>
                          <th className="px-4 py-2">CPF</th>
                          <th className="px-4 py-2">Placa</th>
                          <th className="px-4 py-2">Telefone</th>
                          <th className="px-4 py-2">Base</th>
                          <th className="px-4 py-2">Senha de Acesso</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-150 text-slate-700 font-medium whitespace-nowrap">
                        {parsedRows.map((row, idx) => (
                          <tr key={`bulk-row-${idx}`} className={`hover:bg-slate-50/50 ${row.status === 'erro' ? 'bg-red-50/40' : ''}`}>
                            <td className="px-4 py-2.5">
                              {row.status === 'valido' ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-250 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase font-sans">
                                  <CheckCircle className="h-2.5 w-2.5 text-emerald-600" />
                                  <span>Pronto</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-red-700 bg-red-50 border border-red-250 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase font-sans" title={row.errorMsg}>
                                  <AlertTriangle className="h-2.5 w-2.5 text-red-650" />
                                  <span>Erro</span>
                                </span>
                              )}
                            </td>
                            {row.status === 'valido' && row.driver ? (
                              <>
                                <td className="px-4 py-2.5 font-bold text-slate-900">{row.driver.nomeCompleto}</td>
                                <td className="px-4 py-2.5 font-mono text-slate-600">{row.driver.cpf}</td>
                                <td className="px-4 py-2.5 font-mono text-slate-700 uppercase">{row.driver.placa}</td>
                                <td className="px-4 py-2.5 text-slate-550">{row.driver.telefone}</td>
                                <td className="px-4 py-2.5"><span className="bg-slate-100 px-1.5 py-0.5 border border-slate-200 text-slate-700 rounded font-bold text-[9px]">{row.driver.base}</span></td>
                                <td className="px-4 py-2.5 font-mono text-slate-500">{row.driver.senhaAcesso}</td>
                              </>
                            ) : (
                              <td colSpan={6} className="px-4 py-2.5 text-red-600 italic font-semibold font-sans">{row.errorMsg}</td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-150 flex items-center justify-between shrink-0">
              <span className="text-[10px] text-slate-500 font-semibold italic">Apenas os registros estruturados "Pronto" serão cadastrados no motor de frotas.</span>
              <div className="flex gap-2">
                <button
                  onClick={() => setIsBulkModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 rounded-lg text-xs font-bold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleImportBulkDrivers}
                  disabled={parsedRows.filter(r => r.status === 'valido').length === 0}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-750 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed hover:shadow-sm text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Cadastrar Válidos ({parsedRows.filter(r => r.status === 'valido').length})</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Individual Checkpoint Delete Confirmation Modal */}
      {checkpointToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in text-slate-800 font-sans">
          <div className="bg-white border border-slate-200 max-w-md w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            <div className="px-6 py-4 bg-red-900 border-b border-red-800 flex items-center gap-3 text-white text-left">
              <div className="h-8 w-8 bg-red-950/80 border border-red-500 rounded-lg flex items-center justify-center text-red-400 shrink-0">
                <Trash2 className="h-4 w-4 text-red-500" />
              </div>
              <h3 className="font-bold text-sm uppercase tracking-wide font-sans">Confirmar Exclusão</h3>
            </div>
            
            <div className="p-6 text-slate-700 bg-white text-left">
              <p className="text-sm">
                Tem certeza que deseja excluir permanentemente o checkpoint do motorista <strong className="text-slate-900">{checkpointToDelete.driverNome}</strong>?
              </p>
              <div className="mt-4 bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs font-mono text-slate-500 flex flex-col gap-1.5">
                <div><span className="font-bold font-sans text-slate-500 uppercase text-[9px] mr-1">Tipo:</span> {checkpointToDelete.type}</div>
                <div><span className="font-bold font-sans text-slate-500 uppercase text-[9px] mr-1">Placa:</span> {checkpointToDelete.driverPlaca}</div>
                <div><span className="font-bold font-sans text-slate-500 uppercase text-[9px] mr-1">Base:</span> {checkpointToDelete.base}</div>
                <div><span className="font-bold font-sans text-slate-500 uppercase text-[9px] mr-1">Data/Hora:</span> {formatDateTime(checkpointToDelete.timestamp)}</div>
              </div>
              <p className="text-[11px] text-red-500 italic font-semibold mt-3 text-left">
                * Esta ação é irreversível e atualizará todos os painéis e cálculos operacionais.
              </p>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-150 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCheckpointToDelete(null)}
                className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 rounded-lg text-xs font-bold transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmSingleDelete}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 hover:shadow-sm text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Checkpoint Delete Confirmation Modal */}
      {isBulkDeleteConfirmOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in text-slate-800 font-sans">
          <div className="bg-white border border-slate-200 max-w-md w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            <div className="px-6 py-4 bg-red-900 border-b border-red-800 flex items-center gap-3 text-white text-left">
              <div className="h-8 w-8 bg-red-950/80 border border-red-500 rounded-lg flex items-center justify-center text-red-400 shrink-0">
                <Trash2 className="h-4 w-4 text-red-500" />
              </div>
              <h3 className="font-bold text-sm uppercase tracking-wide font-sans">Exclusão em Massa</h3>
            </div>
            
            <div className="p-6 text-slate-700 bg-white text-left">
              <p className="text-sm">
                Você selecionou <strong className="text-red-600 font-bold">{selectedCheckpointIds.length}</strong> checkpoints de auditoria para exclusão.
              </p>
              <p className="text-sm mt-2">
                Tem certeza que deseja excluir permanentemente todos os registros selecionados?
              </p>
              <p className="text-[11px] text-red-500 italic font-semibold mt-4 text-left">
                * Esta ação é irreversível e atualizará todos os painéis de acompanhamento operacional em tempo real.
              </p>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-150 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsBulkDeleteConfirmOpen(false)}
                className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 rounded-lg text-xs font-bold transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkDelete}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 hover:shadow-sm text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
              >
                Excluir {selectedCheckpointIds.length} Registros
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Driver Details Modal */}
      {selectedDriverInfo && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in text-slate-800 font-sans">
          <div className="bg-white border border-slate-200 max-w-lg w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            
            {/* Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-blue-700 to-indigo-850 border-b border-blue-900 flex items-center justify-between text-white">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 bg-white/10 border border-white/20 rounded-xl flex items-center justify-center text-white shrink-0">
                  <Users className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-xs uppercase tracking-wider font-sans">Detalhes do Motorista</h3>
                  <p className="text-[10px] text-blue-100 opacity-90 mt-0.5">Ficha cadastral completa e status operacional</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDriverInfo(null)}
                className="text-white/70 hover:text-white hover:bg-white/15 p-1.5 rounded-lg transition-all text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="p-6 bg-white space-y-4">
              
              {/* Profile header within modal */}
              <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                <div className="h-12 w-12 bg-blue-50 text-blue-700 rounded-full font-black flex items-center justify-center text-lg shadow-inner">
                  {selectedDriverInfo.nomeCompleto.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <h4 className="text-base font-bold text-slate-900 font-sans">{selectedDriverInfo.nomeCompleto}</h4>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="bg-slate-100 text-slate-705 border border-slate-200 px-2.5 py-0.5 rounded font-black font-mono text-[9px] uppercase">
                      Base: {selectedDriverInfo.base}
                    </span>
                    <span className="bg-blue-50 text-blue-705 border border-blue-100 px-2.5 py-0.5 rounded font-black font-mono text-[9px] uppercase">
                      Placa: {selectedDriverInfo.placa}
                    </span>
                  </div>
                </div>
              </div>

              {/* Grid content */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-3 flex flex-col gap-0.5">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">CPF (Acesso)</span>
                  <span className="text-xs font-mono font-bold text-slate-700">{selectedDriverInfo.cpf}</span>
                </div>

                <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-3 flex flex-col gap-0.5">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Telefone de Contato</span>
                  <span className="text-xs font-mono font-bold text-slate-700">{selectedDriverInfo.telefone}</span>
                </div>

                <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-3 flex flex-col gap-0.5">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Status na Operação</span>
                  <div>
                    {(() => {
                      const status = getDriverCurrentStatus(selectedDriverInfo.cpf);
                      return status === 'CHECK_IN' ? (
                        <span className="inline-block bg-emerald-100 text-emerald-800 border border-emerald-250 px-2.5 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider font-sans">
                          Check-In Ativo
                        </span>
                      ) : status === 'AGUARDANDO_DEMANDA' ? (
                        <span className="inline-block bg-orange-100 text-orange-900 border border-orange-255 px-2.5 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider font-sans">
                          Aguardando Demanda
                        </span>
                      ) : (
                        <span className="inline-block bg-slate-105 text-slate-600 border border-slate-200 px-2.5 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider font-sans">
                          Livre / Concluído
                        </span>
                      );
                    })()}
                  </div>
                </div>

              </div>

              {selectedDriverInfo.createdAt && (
                <div className="bg-slate-50 border border-slate-150 rounded-xl p-3 text-[10px] text-slate-500 font-medium flex items-center justify-between">
                  <span>Data de Registro:</span>
                  <span className="font-bold font-mono">{new Date(selectedDriverInfo.createdAt).toLocaleString('pt-BR')}</span>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-150 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setSelectedDriverInfo(null)}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-xs"
              >
                Fechar
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Driver Delete Confirmation Modal */}
      {driverToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in text-slate-800 font-sans">
          <div className="bg-white border border-slate-200 max-w-md w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            <div className="px-6 py-4 bg-red-900 border-b border-red-800 flex items-center gap-3 text-white">
              <div className="h-8 w-8 bg-red-950/80 border border-red-500 rounded-lg flex items-center justify-center text-red-500 shrink-0">
                <Trash2 className="h-4 w-4 text-red-500" />
              </div>
              <h3 className="font-bold text-sm uppercase tracking-wide font-sans">Confirmar Exclusão de Motorista</h3>
            </div>
            
            <div className="p-6 text-slate-700 bg-white">
              <p className="text-sm">
                Tem certeza que deseja excluir permanentemente o cadastro do motorista <strong className="text-slate-900 uppercase">{driverToDelete.nomeCompleto}</strong>?
              </p>
              <div className="mt-4 bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs font-mono text-slate-500 flex flex-col gap-1.5">
                <div><span className="font-bold font-sans text-slate-500 uppercase text-[9px] mr-1">Nome:</span> <span className="uppercase">{driverToDelete.nomeCompleto}</span></div>
                <div><span className="font-bold font-sans text-slate-500 uppercase text-[9px] mr-1">CPF:</span> {driverToDelete.cpf}</div>
                <div><span className="font-bold font-sans text-slate-500 uppercase text-[9px] mr-1">Placa:</span> <span className="uppercase">{driverToDelete.placa}</span></div>
                <div><span className="font-bold font-sans text-slate-500 uppercase text-[9px] mr-1">Base:</span> {driverToDelete.base}</div>
              </div>
              <p className="text-[11px] text-red-500 italic font-semibold mt-3">
                * Esta ação é irreversível e o motorista perderá o acesso ao aplicativo.
              </p>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-150 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDriverToDelete(null)}
                className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 rounded-lg text-xs font-bold transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteDriver(driverToDelete.cpf);
                  setDriverToDelete(null);
                }}
                className="px-5 py-2 bg-red-600 hover:bg-red-750 hover:shadow-sm text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Delete Confirmation Modal */}
      {adminToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in text-slate-800 font-sans">
          <div className="bg-white border border-slate-200 max-w-md w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            <div className="px-6 py-4 bg-red-900 border-b border-red-800 flex items-center gap-3 text-white">
              <div className="h-8 w-8 bg-red-950/80 border border-red-500 rounded-lg flex items-center justify-center text-red-500 shrink-0">
                <Trash2 className="h-4 w-4 text-red-500" />
              </div>
              <h3 className="font-bold text-sm uppercase tracking-wide font-sans">Confirmar Exclusão de Administrador</h3>
            </div>
            
            <div className="p-6 text-slate-700 bg-white">
              <p className="text-sm">
                Tem certeza que deseja excluir permanentemente o acesso do administrador <strong className="text-slate-900">{adminToDelete.nome}</strong>?
              </p>
              <div className="mt-4 bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs font-mono text-slate-500 flex flex-col gap-1.5">
                <div><span className="font-bold font-sans text-slate-500 uppercase text-[9px] mr-1">Nome:</span> {adminToDelete.nome}</div>
                <div><span className="font-bold font-sans text-slate-500 uppercase text-[9px] mr-1">CPF (Acesso):</span> {adminToDelete.cpf}</div>
                <div><span className="font-bold font-sans text-slate-500 uppercase text-[9px] mr-1">E-mail:</span> {adminToDelete.email}</div>
              </div>
              <p className="text-[11px] text-red-500 italic font-semibold mt-3">
                * Esta ação é irreversível e este usuário perderá todo o acesso ao painel administrativo.
              </p>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-150 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAdminToDelete(null)}
                className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-605 rounded-lg text-xs font-bold transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteAdmin(adminToDelete.cpf);
                  setAdminToDelete(null);
                }}
                className="px-5 py-2 bg-red-600 hover:bg-red-750 hover:shadow-sm text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Self Delete Alert Modal */}
      {showAdminSelfDeleteAlert && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in text-slate-800 font-sans">
          <div className="bg-white border border-slate-200 max-w-sm w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            <div className="px-6 py-4 bg-amber-600 border-b border-amber-700 flex items-center gap-3 text-white">
              <div className="h-8 w-8 bg-amber-950/20 border border-amber-300 rounded-lg flex items-center justify-center text-white shrink-0">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <h3 className="font-bold text-sm uppercase tracking-wide font-sans">Ação Não Permitida</h3>
            </div>
            
            <div className="p-6 text-slate-700 bg-white text-center">
              <p className="text-sm font-medium leading-relaxed">
                Você não pode excluir a sua própria conta ativa enquanto estiver conectado ao sistema.
              </p>
              <p className="text-xs text-slate-500 mt-2">
                Para excluir esta conta, solicite a outro administrador do sistema.
              </p>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-150 flex justify-center shrink-0">
              <button
                type="button"
                onClick={() => setShowAdminSelfDeleteAlert(false)}
                className="px-6 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-xs"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Driver Change Password Modal */}
      {driverToChangePassword && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in text-slate-800 font-sans">
          <div className="bg-white border border-slate-200 max-w-md w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            
            <div className="px-6 py-4 bg-blue-700 border-b border-blue-800 flex items-center gap-3 text-white">
              <div className="h-8 w-8 bg-blue-900 border border-blue-500 rounded-lg flex items-center justify-center shrink-0">
                <Key className="h-4 w-4 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-sm uppercase tracking-wide">Trocar Senha do Motorista</h3>
                <p className="text-[10px] text-blue-100 opacity-90">Defina uma nova senha de acesso</p>
              </div>
            </div>

            <div className="p-6 bg-white space-y-4">
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs flex flex-col gap-1 text-slate-650">
                <div>
                  <span className="font-bold uppercase text-[9px] mr-1 text-slate-400">Motorista:</span>
                  <span className="font-bold text-slate-800 uppercase">{driverToChangePassword.nomeCompleto}</span>
                </div>
                <div>
                  <span className="font-bold uppercase text-[9px] mr-1 text-slate-400">CPF:</span>
                  <span className="font-mono text-slate-700">{driverToChangePassword.cpf}</span>
                </div>
              </div>

              {passwordChangeError && (
                <div className="bg-red-50 text-red-700 border border-red-200 text-xs px-3 py-2 rounded-lg font-medium">
                  {passwordChangeError}
                </div>
              )}

              {passwordChangeSuccess && (
                <div className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs px-3 py-2 rounded-lg font-semibold">
                  {passwordChangeSuccess}
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-slate-600 font-extrabold uppercase tracking-wider">Nova Senha do Aplicativo *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Lock className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="Digite a nova senha (ex: 123456)"
                    value={newPasswordValue}
                    onChange={(e) => {
                      setNewPasswordValue(e.target.value);
                      setPasswordChangeSuccess('');
                      setNewPasswordChangeError('');
                    }}
                    className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition font-mono"
                  />
                </div>
                <p className="text-[10px] text-slate-400 italic font-medium">Preencha uma senha forte para garantir a segurança no terminal móvel.</p>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-150 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDriverToChangePassword(null)}
                className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 rounded-lg text-xs font-bold transition cursor-pointer"
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!newPasswordValue.trim()) {
                    setNewPasswordChangeError('Por favor, informe a nova senha de acesso.');
                    return;
                  }
                  if (onUpdateDriver) {
                    onUpdateDriver({
                      ...driverToChangePassword,
                      senhaAcesso: newPasswordValue.trim()
                    });
                    setPasswordChangeSuccess('Senha atualizada no sistema com sucesso!');
                    setTimeout(() => {
                      setDriverToChangePassword(null);
                    }, 1200);
                  } else {
                    setNewPasswordChangeError('Ocorreu um erro ao persistir as alterações.');
                  }
                }}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-750 hover:shadow-sm text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
              >
                Salvar Nova Senha
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Driver Password Recovery Modal */}
      {driverToRecoverPassword && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in text-slate-800 font-sans">
          <div className="bg-white border border-slate-200 max-w-md w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            
            <div className="px-6 py-4 bg-emerald-700 border-b border-emerald-800 flex items-center gap-3 text-white">
              <div className="h-8 w-8 bg-emerald-900 border border-emerald-550 rounded-lg flex items-center justify-center shrink-0">
                <Eye className="h-4 w-4 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-sm uppercase tracking-wide">Recuperar Senha do Motorista</h3>
                <p className="text-[10px] text-emerald-100 opacity-90">Consulta de credencial e compartilhamento</p>
              </div>
            </div>

            <div className="p-6 bg-white space-y-4">
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs flex flex-col gap-1 text-slate-650">
                <div>
                  <span className="font-bold uppercase text-[9px] mr-1 text-slate-400">Motorista:</span>
                  <span className="font-bold text-slate-800 uppercase">{driverToRecoverPassword.nomeCompleto}</span>
                </div>
                <div>
                  <span className="font-bold uppercase text-[9px] mr-1 text-slate-400">CPF:</span>
                  <span className="font-mono text-slate-700">{driverToRecoverPassword.cpf}</span>
                </div>
              </div>

              {/* Password visual highlight box */}
              <div className="bg-emerald-50/50 border border-dashed border-emerald-200 rounded-xl p-5 text-center flex flex-col items-center gap-1">
                <span className="text-[10px] text-emerald-700 font-extrabold uppercase tracking-wider">Senha Atual</span>
                <span className="text-3xl font-black font-mono tracking-widest text-emerald-800 select-all">
                  {driverToRecoverPassword.senhaAcesso}
                </span>
                <span className="text-[9px] text-slate-400">Clique duplo para copiar a senha</span>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const message = `Olá, ${driverToRecoverPassword.nomeCompleto}! Suas credenciales de acesso para o app FiveLog foram recuperadas:\n\nCPF: ${driverToRecoverPassword.cpf}\nSenha: ${driverToRecoverPassword.senhaAcesso}`;
                    navigator.clipboard.writeText(message);
                    alert('Mensagem formatada copiada para a área de transferência!');
                  }}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-205 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <FileSpreadsheet className="h-4.5 w-4.5 text-slate-500" />
                  <span>Copiar Mensagem p/ WhatsApp</span>
                </button>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-150 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setDriverToRecoverPassword(null)}
                className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-xs"
              >
                Voltar / Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Client Edit Modal */}
      {clientToEdit && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in text-slate-800 font-sans">
          <div className="bg-white border border-slate-200 max-w-md w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            
            <div className="px-6 py-4 bg-emerald-600 border-b border-emerald-700 flex items-center gap-3 text-white">
              <div className="h-8 w-8 bg-emerald-800 border border-emerald-500 rounded-lg flex items-center justify-center shrink-0">
                <Edit className="h-4 w-4 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-sm uppercase tracking-wide">Editar Cadastro do Cliente</h3>
                <p className="text-[10px] text-emerald-100 opacity-90">Modificar e-mail ou senha do painel do cliente</p>
              </div>
            </div>

            <form onSubmit={handleConfirmEditClient} className="flex flex-col">
              <div className="p-6 bg-white space-y-4 max-h-[70vh] overflow-y-auto">
                {editClientError && (
                  <div className="bg-red-50 text-red-700 border border-red-200 text-xs px-3 py-2 rounded-lg font-medium">
                    {editClientError}
                  </div>
                )}

                {editClientSuccess && (
                  <div className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs px-3 py-2 rounded-lg font-semibold">
                    {editClientSuccess}
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-600 font-extrabold uppercase tracking-wider">Nome Completo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Nome do Cliente"
                    value={editClientNome}
                    onChange={(e) => setEditClientNome(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-500 transition"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-600 font-extrabold uppercase tracking-wider">Empresa *</label>
                  <input
                    type="text"
                    required
                    placeholder="Nome da Empresa"
                    value={editClientEmpresa}
                    onChange={(e) => setEditClientEmpresa(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-500 transition"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-600 font-extrabold uppercase tracking-wider">E-mail de Login *</label>
                  <input
                    type="email"
                    required
                    placeholder="exemplo@cliente.com.br"
                    value={editClientEmail}
                    onChange={(e) => setEditClientEmail(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-500 transition font-mono"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-600 font-extrabold uppercase tracking-wider">Senha do Cliente *</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <Lock className="h-4 w-4" />
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="Senha do cliente"
                      value={editClientSenha}
                      onChange={(e) => setEditClientSenha(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-500 transition font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-150 flex justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setClientToEdit(null)}
                  className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 rounded-lg text-xs font-bold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Client Delete Modal */}
      {clientToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in text-slate-800 font-sans">
          <div className="bg-white border border-slate-200 max-w-md w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            
            <div className="px-6 py-4 bg-red-700 border-b border-red-800 flex items-center gap-3 text-white">
              <div className="h-8 w-8 bg-red-900 border border-red-600 rounded-lg flex items-center justify-center shrink-0">
                <Trash2 className="h-4 w-4 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-sm uppercase tracking-wide">Excluir Acesso do Cliente</h3>
                <p className="text-[10px] text-red-100 opacity-95">Remoção irrevogável do perfil de login do cliente</p>
              </div>
            </div>

            <div className="p-6 bg-white text-slate-700 text-xs leading-relaxed space-y-4">
              <p>
                Tem certeza que deseja excluir permanentemente o acesso do cliente <strong className="text-slate-900">{clientToDelete.nome}</strong>?
              </p>
              
              <div className="bg-slate-50 border border-slate-150 rounded-xl p-3.5 space-y-1">
                <div><span className="font-bold font-sans text-slate-500 uppercase text-[9px] mr-1">Nome:</span> {clientToDelete.nome}</div>
                <div><span className="font-bold font-sans text-slate-500 uppercase text-[9px] mr-1">Empresa:</span> {clientToDelete.empresa}</div>
                <div><span className="font-bold font-sans text-slate-500 uppercase text-[9px] mr-1">E-mail (Login):</span> {clientToDelete.email}</div>
                <div><span className="font-bold font-sans text-slate-500 uppercase text-[9px] mr-1">Registrado em:</span> {formatDateTime(clientToDelete.createdAt)}</div>
              </div>

              <p className="text-[11px] text-amber-600 font-medium flex items-center gap-1.5 bg-amber-50 rounded-lg p-2.5 border border-amber-150">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Esta operação bloqueará o acesso deste cliente ao Painel imediatamente.</span>
              </p>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-150 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setClientToDelete(null)}
                className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-650 rounded-lg text-xs font-bold transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteClient) {
                    onDeleteClient(clientToDelete.id);
                  }
                  setClientToDelete(null);
                }}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Edit Modal */}
      {adminToEdit && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in text-slate-800 font-sans">
          <div className="bg-white border border-slate-200 max-w-md w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            
            <div className="px-6 py-4 bg-blue-700 border-b border-blue-800 flex items-center gap-3 text-white">
              <div className="h-8 w-8 bg-blue-900 border border-blue-500 rounded-lg flex items-center justify-center shrink-0">
                <Edit className="h-4 w-4 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-sm uppercase tracking-wide">Editar Cadastro do Administrador</h3>
                <p className="text-[10px] text-blue-100 opacity-90">Modificar informações de acesso e privilégios</p>
              </div>
            </div>

            <div className="p-6 bg-white space-y-4 max-h-[70vh] overflow-y-auto">
              {editAdminError && (
                <div className="bg-red-50 text-red-700 border border-red-200 text-xs px-3 py-2 rounded-lg font-medium">
                  {editAdminError}
                </div>
              )}

              {editAdminSuccess && (
                <div className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs px-3 py-2 rounded-lg font-semibold">
                  {editAdminSuccess}
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-slate-600 font-extrabold uppercase tracking-wider">Nome Completo *</label>
                <input
                  type="text"
                  required
                  placeholder="Nome do Administrador"
                  value={editAdminNome}
                  onChange={(e) => setEditAdminNome(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-slate-600 font-extrabold uppercase tracking-wider">E-mail Corporativo *</label>
                <input
                  type="email"
                  required
                  placeholder="exemplo@fivelogistica.com.br"
                  value={editAdminEmail}
                  onChange={(e) => setEditAdminEmail(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition font-mono"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-slate-600 font-extrabold uppercase tracking-wider">CPF de Acesso *</label>
                <input
                  type="text"
                  required
                  placeholder="000.000.000-00"
                  value={editAdminCpf}
                  onChange={(e) => setEditAdminCpf(formatCPF(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition font-mono"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-slate-600 font-extrabold uppercase tracking-wider">Senha do Painel *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Lock className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="Sua senha de segurança"
                    value={editAdminSenha}
                    onChange={(e) => setEditAdminSenha(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-150 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAdminToEdit(null)}
                className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 rounded-lg text-xs font-bold transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!editAdminNome.trim() || !editAdminEmail.trim() || !editAdminCpf.trim() || !editAdminSenha.trim()) {
                    setEditAdminError('Por favor, preencha todos os campos obrigatórios.');
                    return;
                  }
                  
                  // Check CPF conflicts with other admins
                  const cpfConflict = admins.some(
                    (a) => a.cpf === editAdminCpf.trim() && a.cpf !== adminToEdit.cpf
                  );
                  if (cpfConflict) {
                    setEditAdminError('Já existe outro administrador cadastrado com este CPF.');
                    return;
                  }

                  if (onUpdateAdmin) {
                    onUpdateAdmin({
                      ...adminToEdit,
                      nome: editAdminNome.trim(),
                      email: editAdminEmail.trim(),
                      cpf: editAdminCpf.trim(),
                      senhaAcesso: editAdminSenha.trim()
                    }, adminToEdit.cpf);
                    setEditAdminSuccess('Cadastro de administrador atualizado com sucesso!');
                    setTimeout(() => {
                      setAdminToEdit(null);
                    }, 1200);
                  } else {
                    setEditAdminError('Erro ao atualizar. Função de persistência não disponível.');
                  }
                }}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-750 hover:shadow-sm text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
              >
                Salvar Alterações
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Password Recovery Modal */}
      {adminToRecoverPassword && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in text-slate-800 font-sans">
          <div className="bg-white border border-slate-200 max-w-md w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            
            <div className="px-6 py-4 bg-emerald-700 border-b border-emerald-800 flex items-center gap-3 text-white">
              <div className="h-8 w-8 bg-emerald-900 border border-emerald-550 rounded-lg flex items-center justify-center shrink-0">
                <Eye className="h-4 w-4 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-sm uppercase tracking-wide">Recuperar Senha do Administrador</h3>
                <p className="text-[10px] text-emerald-100 opacity-90">Consulta de credencial e compartilhamento</p>
              </div>
            </div>

            <div className="p-6 bg-white space-y-4">
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs flex flex-col gap-1 text-slate-650">
                <div>
                  <span className="font-bold uppercase text-[9px] mr-1 text-slate-400">Administrador:</span>
                  <span className="font-bold text-slate-800 uppercase">{adminToRecoverPassword.nome}</span>
                </div>
                <div>
                  <span className="font-bold uppercase text-[9px] mr-1 text-slate-400">E-mail:</span>
                  <span className="font-mono text-slate-700">{adminToRecoverPassword.email}</span>
                </div>
                <div>
                  <span className="font-bold uppercase text-[9px] mr-1 text-slate-400">CPF:</span>
                  <span className="font-mono text-slate-700">{adminToRecoverPassword.cpf}</span>
                </div>
              </div>

              {/* Password visual highlight box */}
              <div className="bg-emerald-50/50 border border-dashed border-emerald-200 rounded-xl p-5 text-center flex flex-col items-center gap-1">
                <span className="text-[10px] text-emerald-700 font-extrabold uppercase tracking-wider">Senha Atual</span>
                <span className="text-3xl font-black font-mono tracking-widest text-emerald-800 select-all">
                  {adminToRecoverPassword.senhaAcesso}
                </span>
                <span className="text-[9px] text-slate-400">Clique duplo para copiar a senha</span>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const message = `Olá, ${adminToRecoverPassword.nome}! Suas credenciais de acesso corporativo FiveLog para o Painel Administrativo foram recuperadas:\n\nE-mail: ${adminToRecoverPassword.email}\nSenha: ${adminToRecoverPassword.senhaAcesso}`;
                    navigator.clipboard.writeText(message);
                    alert('Credenciais corporativas de administrador copiadas!');
                  }}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-205 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <FileSpreadsheet className="h-4.5 w-4.5 text-slate-500" />
                  <span>Copiar Credenciais p/ Área de Transferência</span>
                </button>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-150 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setAdminToRecoverPassword(null)}
                className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-xs"
              >
                Voltar / Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
