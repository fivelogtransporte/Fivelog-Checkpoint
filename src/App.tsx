/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect } from 'react';
import { Driver, Admin, CheckpointLog, ClientUser } from './types';
import { cleanCPF, formatCPF, generateMockOdometerPhoto, generateMockDemandPhoto } from './utils';
import Logo from './components/Logo';
import AdminPortal from './components/AdminPortal';
import DriverPortal from './components/DriverPortal';
import CustomerPanel from './components/CustomerPanel';
import { Shield, Smartphone, Key, UserCheck, AlertCircle, Sparkles, Navigation2, Sun, Moon, ArrowLeft, Eye, EyeOff, Users } from 'lucide-react';
export default function App() {
  // Load collections or seed initial data
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [clients, setClients] = useState<ClientUser[]>([]);
  const [checkpoints, setCheckpoints] = useState<CheckpointLog[]>([]);
  // Theme control state
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const stored = localStorage.getItem('fivelog_theme');
    return (stored as 'light' | 'dark') || 'light';
  });
  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('fivelog_theme', nextTheme);
  };
  // Session State
  const [userPortal, setUserPortal] = useState<'ADMIN' | 'DRIVER' | 'CLIENT'>('DRIVER'); // Default to mobile app view for drivers
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentAdmin, setCurrentAdmin] = useState<Admin | null>(null);
  const [currentDriver, setCurrentDriver] = useState<Driver | null>(null);
  const [currentClient, setCurrentClient] = useState<ClientUser | null>(null);
  // Routing View State
  const [currentView, setCurrentView] = useState<'LANDING' | 'LOGIN_DRIVER' | 'LOGIN_ADMIN' | 'LOGIN_CLIENT' | 'CLIENT_PANEL'>('LANDING');
  // Routing state from URL
  const [activePortal, setActivePortal] = useState<'ADMIN' | 'DRIVER' | 'CLIENT' | null>(null);
  const lastMutationRef = React.useRef<number>(0);
  useEffect(() => {
    document.title = 'FiveLog - Logistica Inteligente';
  }, []);
  const getPortalFromUrl = React.useCallback((): 'ADMIN' | 'DRIVER' | 'CLIENT' | null => {
    const path = window.location.pathname.toLowerCase();
    const hash = window.location.hash.toLowerCase();
    const searchParams = new URLSearchParams(window.location.search);
    const queryPortal = searchParams.get('portal')?.toUpperCase() || searchParams.get('p')?.toUpperCase();
    // 1. Check pathnames
    if (path.includes('/motorista')) return 'DRIVER';
    if (path.includes('/admin')) return 'ADMIN';
    if (path.includes('/cliente') || path.includes('/client') || path.includes('/customer')) return 'CLIENT';
    // 2. Check hash
    if (hash.includes('motorista')) return 'DRIVER';
    if (hash.includes('admin')) return 'ADMIN';
    if (hash.includes('cliente') || hash.includes('client') || hash.includes('customer')) return 'CLIENT';
    // 3. Check query param
    if (queryPortal === 'DRIVER' || queryPortal === 'MOTORISTA') return 'DRIVER';
    if (queryPortal === 'ADMIN') return 'ADMIN';
    if (queryPortal === 'CLIENT' || queryPortal === 'CLIENTE') return 'CLIENT';
    return null;
  }, []);
  useEffect(() => {
    const handleUrlRouting = () => {
      const portal = getPortalFromUrl();
      setActivePortal(portal);
      if (portal) {
        setUserPortal(portal);
        if (portal === 'DRIVER') {
          setCurrentView('LOGIN_DRIVER');
        } else if (portal === 'ADMIN') {
          setCurrentView('LOGIN_ADMIN');
        } else if (portal === 'CLIENT') {
          setCurrentView('LOGIN_CLIENT');
        }
      } else {
        setCurrentView('LANDING');
      }
    };
    // Run on initial mount
    handleUrlRouting();
    // Listen to hash and route popstate changes
    window.addEventListener('popstate', handleUrlRouting);
    window.addEventListener('hashchange', handleUrlRouting);
    return () => {
      window.removeEventListener('popstate', handleUrlRouting);
      window.removeEventListener('hashchange', handleUrlRouting);
    };
  }, [getPortalFromUrl]);
  // Synchronize state across multiple browser tabs/windows in real time
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (!e.newValue) return;
      try {
        if (e.key === 'fivelog_checkpoints') {
          setCheckpoints(JSON.parse(e.newValue));
        } else if (e.key === 'fivelog_drivers') {
          setDrivers(JSON.parse(e.newValue));
        } else if (e.key === 'fivelog_admins') {
          setAdmins(JSON.parse(e.newValue));
        } else if (e.key === 'fivelog_clients') {
          setClients(JSON.parse(e.newValue));
        } else if (e.key === 'fivelog_theme') {
          setTheme(e.newValue as 'light' | 'dark');
        }
      } catch (err) {
        console.error("Erro ao sincronizar dados entre abas:", err);
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);
  // Login inputs properties
  const [loginIdentifier, setLoginIdentifier] = useState(''); // Email for admin or CPF for driver
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Safe async dispatch outside state setter
  const dispatchSync = (payload: {
    drivers?: Driver[];
    checkpoints?: CheckpointLog[];
    admins?: Admin[];
    clients?: ClientUser[];
  }) => {
    fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch((err) => console.warn('Sync failed:', err));
  };
  useEffect(() => {
    let active = true;
    const performSync = async () => {
      if (Date.now() - lastMutationRef.current < 5000) {
        return;
      }
      try {
        const response = await fetch(`/api/sync?t=${Date.now()}`);
        if (response.ok) {
          const data = await response.json();
          if (data.status === 'ok') {
            if (!active) return;
            setDrivers(data.drivers || []);
            setAdmins(data.admins || []);
            setClients(data.clients || []);
            setCheckpoints(data.checkpoints || []);
            // Mirror database cache locally
            localStorage.setItem('fivelog_drivers', JSON.stringify(data.drivers || []));
            localStorage.setItem('fivelog_admins', JSON.stringify(data.admins || []));
            localStorage.setItem('fivelog_clients', JSON.stringify(data.clients || []));
            localStorage.setItem('fivelog_checkpoints', JSON.stringify(data.checkpoints || []));
          }
        }
      } catch (err) {
        console.warn('Server sync fetch failed:', err);
      }
    };

    // Initial fetch on mount
    performSync();

    // Set up polling interval to fetch latest database status every 3 seconds automatically
    const interval = setInterval(performSync, 3000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  // Keep active session user objects in sync with latest polled lists
  useEffect(() => {
    if (currentDriver) {
      const updated = drivers.find((d) => d.cpf === currentDriver.cpf);
      if (updated && JSON.stringify(updated) !== JSON.stringify(currentDriver)) {
        setCurrentDriver(updated);
      }
    }
  }, [drivers, currentDriver]);

  useEffect(() => {
    if (currentAdmin) {
      const updated = admins.find((a) => a.cpf === currentAdmin.cpf);
      if (updated && JSON.stringify(updated) !== JSON.stringify(currentAdmin)) {
        setCurrentAdmin(updated);
      }
    }
  }, [admins, currentAdmin]);

  useEffect(() => {
    if (currentClient) {
      const updated = clients.find((c) => c.id === currentClient.id);
      if (updated && JSON.stringify(updated) !== JSON.stringify(currentClient)) {
        setCurrentClient(updated);
      }
    }
  }, [clients, currentClient]);
  // Sync utilities for individual changes
  const handleAddNewDriver = (drv: Driver) => {
    lastMutationRef.current = Date.now();
    setDrivers((prev) => {
      const updated = [drv, ...prev];
      localStorage.setItem('fivelog_drivers', JSON.stringify(updated));
      return updated;
    });
    dispatchSync({ drivers: [drv] });
  };
  const handleDeleteDriverByCpf = async (cpf: string) => {
    lastMutationRef.current = Date.now();
    setDrivers((prev) => {
      const updated = prev.filter((d) => d.cpf !== cpf);
      localStorage.setItem('fivelog_drivers', JSON.stringify(updated));
      return updated;
    });
    try {
      const response = await fetch(`/api/drivers/${cpf}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Servidor respondeu com erro ${response.status}: ${errorText}`);
      }
      const data = await response.json();
      if (data.status === 'ok') {
        setDrivers(data.drivers);
        localStorage.setItem('fivelog_drivers', JSON.stringify(data.drivers));
      } else {
        throw new Error(data.error || 'A deleção de motorista falhou no servidor');
      }
    } catch (e: any) {
      console.error('Erro ao excluir motorista:', e);
      alert(`Erro ao excluir motorista: ${e.message || e}`);
      try {
        const syncRes = await fetch(`/api/sync?t=${Date.now()}`);
        if (syncRes.ok) {
          const syncData = await syncRes.json();
          if (syncData.status === 'ok') {
            setDrivers(syncData.drivers || []);
            localStorage.setItem('fivelog_drivers', JSON.stringify(syncData.drivers || []));
          }
        }
      } catch (syncErr) {
        console.error('Falha ao restaurar lista de motoristas:', syncErr);
      }
    }
  };
  const handleUpdateDriver = (updatedDrv: Driver) => {
    lastMutationRef.current = Date.now();
    let newDrivers: Driver[] = [];
    setDrivers((prev) => {
      newDrivers = prev.map((d) => d.cpf === updatedDrv.cpf ? updatedDrv : d);
      localStorage.setItem('fivelog_drivers', JSON.stringify(newDrivers));
      return newDrivers;
    });
    dispatchSync({ drivers: [updatedDrv] });
  };
  const handleUpdateAdmin = (updatedAdm: Admin, oldCpf?: string) => {
    lastMutationRef.current = Date.now();
    const targetCpf = oldCpf || updatedAdm.cpf;

    if (oldCpf && oldCpf !== updatedAdm.cpf) {
      // If CPF actually changed, delete the old admin entry from server
      fetch(`/api/admins/${oldCpf}`, {
        method: 'DELETE'
      }).catch((err) => console.warn('Old admin deletion failed:', err));
    }

    setAdmins((prev) => {
      const updated = prev.map((a) => a.cpf === targetCpf ? updatedAdm : a);
      localStorage.setItem('fivelog_admins', JSON.stringify(updated));
      return updated;
    });
    if (currentAdmin && currentAdmin.cpf === targetCpf) {
      setCurrentAdmin(updatedAdm);
    }
    dispatchSync({ admins: [updatedAdm] });
  };
  const handleAddNewAdmin = (adm: Admin) => {
    lastMutationRef.current = Date.now();
    setAdmins((prev) => {
      const updated = [adm, ...prev];
      localStorage.setItem('fivelog_admins', JSON.stringify(updated));
      return updated;
    });
    dispatchSync({ admins: [adm] });
  };
  const handleAddNewClient = (cli: ClientUser) => {
    lastMutationRef.current = Date.now();
    setClients((prev) => {
      const updated = [cli, ...prev];
      localStorage.setItem('fivelog_clients', JSON.stringify(updated));
      return updated;
    });
    dispatchSync({ clients: [cli] });
  };
  const handleDeleteClientById = async (id: string) => {
    lastMutationRef.current = Date.now();
    setClients((prev) => {
      const updated = prev.filter((c) => c.id !== id);
      localStorage.setItem('fivelog_clients', JSON.stringify(updated));
      return updated;
    });
    try {
      const response = await fetch(`/api/clients/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Servidor respondeu com erro ${response.status}: ${errorText}`);
      }
      const data = await response.json();
      if (data.status === 'ok') {
        setClients(data.clients);
        localStorage.setItem('fivelog_clients', JSON.stringify(data.clients));
      } else {
        throw new Error(data.error || 'A deleção de cliente falhou no servidor');
      }
    } catch (e: any) {
      console.error('Erro ao excluir cliente:', e);
      alert(`Erro ao excluir cliente: ${e.message || e}`);
      try {
        const syncRes = await fetch(`/api/sync?t=${Date.now()}`);
        if (syncRes.ok) {
          const syncData = await syncRes.json();
          if (syncData.status === 'ok') {
            setClients(syncData.clients || []);
            localStorage.setItem('fivelog_clients', JSON.stringify(syncData.clients || []));
          }
        }
      } catch (syncErr) {
        console.error('Falha ao restaurar lista de clientes:', syncErr);
      }
    }
  };
  const handleUpdateClient = (updatedCli: ClientUser) => {
    lastMutationRef.current = Date.now();
    setClients((prev) => {
      const updated = prev.map((c) => c.id === updatedCli.id ? updatedCli : c);
      localStorage.setItem('fivelog_clients', JSON.stringify(updated));
      return updated;
    });
    if (currentClient && currentClient.id === updatedCli.id) {
      setCurrentClient(updatedCli);
    }
    dispatchSync({ clients: [updatedCli] });
  };
  const handleDeleteAdminByCpf = async (cpf: string) => {
    lastMutationRef.current = Date.now();
    setAdmins((prev) => {
      const updated = prev.filter((a) => a.cpf !== cpf);
      localStorage.setItem('fivelog_admins', JSON.stringify(updated));
      return updated;
    });
    try {
      const response = await fetch(`/api/admins/${cpf}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Servidor respondeu com erro ${response.status}: ${errorText}`);
      }
      const data = await response.json();
      if (data.status === 'ok') {
        setAdmins(data.admins);
        localStorage.setItem('fivelog_admins', JSON.stringify(data.admins));
      } else {
        throw new Error(data.error || 'A deleção de administrador falhou no servidor');
      }
    } catch (e: any) {
      console.error('Erro ao excluir administrador:', e);
      alert(`Erro ao excluir administrador: ${e.message || e}`);
      try {
        const syncRes = await fetch(`/api/sync?t=${Date.now()}`);
        if (syncRes.ok) {
          const syncData = await syncRes.json();
          if (syncData.status === 'ok') {
            setAdmins(syncData.admins || []);
            localStorage.setItem('fivelog_admins', JSON.stringify(syncData.admins || []));
          }
        }
      } catch (syncErr) {
        console.error('Falha ao restaurar lista de administradores:', syncErr);
      }
    }
  };
  const handleAddCheckpoint = (log: CheckpointLog) => {
    lastMutationRef.current = Date.now();
    setCheckpoints((prev) => {
      const updated = [log, ...prev];
      localStorage.setItem('fivelog_checkpoints', JSON.stringify(updated));
      return updated;
    });
    dispatchSync({ checkpoints: [log] });
  };
  const handleDeleteCheckpoint = async (id: string) => {
    lastMutationRef.current = Date.now();
    setCheckpoints((prev) => {
      const updated = prev.filter((cp) => cp.id !== id);
      localStorage.setItem('fivelog_checkpoints', JSON.stringify(updated));
      return updated;
    });
    try {
      const response = await fetch(`/api/checkpoints/${id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        const data = await response.json();
        if (data.status === 'ok') {
          setCheckpoints(data.checkpoints);
          localStorage.setItem('fivelog_checkpoints', JSON.stringify(data.checkpoints));
        }
      }
    } catch (e) {
      console.warn('Sync delete failed:', e);
    }
  };
  const handleDeleteCheckpoints = async (ids: string[]) => {
    lastMutationRef.current = Date.now();
    setCheckpoints((prev) => {
      const updated = prev.filter((cp) => !ids.includes(cp.id));
      localStorage.setItem('fivelog_checkpoints', JSON.stringify(updated));
      return updated;
    });
    try {
      const response = await fetch('/api/checkpoints/delete-bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ids })
      });
      if (response.ok) {
        const data = await response.json();
        if (data.status === 'ok') {
          setCheckpoints(data.checkpoints);
          localStorage.setItem('fivelog_checkpoints', JSON.stringify(data.checkpoints));
        }
      }
    } catch (e) {
      console.warn('Sync bulk delete failed:', e);
    }
  };
  // Login Engine
  const executeLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginIdentifier || !loginPassword) {
      setLoginError('Por favor, preencha todos os campos.');
      return;
    }
    if (userPortal === 'ADMIN') {
      // Admin Authentication
      const foundAdmin = admins.find(
        (a) => a.email.toLowerCase().trim() === loginIdentifier.toLowerCase().trim() && a.senhaAcesso === loginPassword
      );
      if (foundAdmin) {
        setCurrentAdmin(foundAdmin);
        setCurrentDriver(null);
        setCurrentClient(null);
        setIsLoggedIn(true);
        setLoginIdentifier('');
        setLoginPassword('');
      } else {
        setLoginError('Usuário administrador inválido. Verifique o e-mail cadastrado e a senha.');
      }
    } else if (userPortal === 'CLIENT') {
      // Client User Authentication
      const foundClient = clients.find(
        (c) => c.email.toLowerCase().trim() === loginIdentifier.toLowerCase().trim() && c.senhaAcesso === loginPassword
      );
      if (foundClient) {
        setCurrentClient(foundClient);
        setCurrentAdmin(null);
        setCurrentDriver(null);
        setIsLoggedIn(true);
        setLoginIdentifier('');
        setLoginPassword('');
      } else {
        setLoginError('Não foi possível realizar o acesso. E-mail de cliente ou senha incorreta.');
      }
    } else {
      // Driver Authentication
      const cleanInputCpf = cleanCPF(loginIdentifier).trim();
      const cleanInputPassword = loginPassword.trim();
      const foundDriver = drivers.find(
        (d) => cleanCPF(d.cpf).trim() === cleanInputCpf && (d.senhaAcesso || '').trim() === cleanInputPassword
      );
      if (foundDriver) {
        setCurrentDriver(foundDriver);
        setCurrentAdmin(null);
        setCurrentClient(null);
        setIsLoggedIn(true);
        setLoginIdentifier('');
        setLoginPassword('');
      } else {
        setLoginError('Acesso recusado. CPF ou senha incorretos para o aplicativo móvel.');
      }
    }
  };
  const handleLogout = () => {
    setIsLoggedIn(false);
    const wasDriver = !!currentDriver;
    const wasAdmin = !!currentAdmin;
    const wasClient = !!currentClient;
    setCurrentAdmin(null);
    setCurrentDriver(null);
    setCurrentClient(null);
    setLoginIdentifier('');
    setLoginPassword('');
    setLoginError('');
    if (activePortal) {
      setUserPortal(activePortal);
      if (activePortal === 'DRIVER') {
        setCurrentView('LOGIN_DRIVER');
      } else if (activePortal === 'ADMIN') {
        setCurrentView('LOGIN_ADMIN');
      } else if (activePortal === 'CLIENT') {
        setCurrentView('LOGIN_CLIENT');
      }
    } else {
      if (wasDriver) {
        setUserPortal('DRIVER');
        setCurrentView('LOGIN_DRIVER');
      } else {
        setCurrentView('LANDING');
      }
    }
  };
  // Main UI Router
  if (isLoggedIn) {
    if (currentAdmin) {
      return (
        <AdminPortal
          currentAdmin={currentAdmin}
          onLogout={handleLogout}
          checkpoints={checkpoints}
          drivers={drivers}
          admins={admins}
          clients={clients}
          onAddDriver={handleAddNewDriver}
          onDeleteDriver={handleDeleteDriverByCpf}
          onAddAdmin={handleAddNewAdmin}
          onDeleteAdmin={handleDeleteAdminByCpf}
          onAddClient={handleAddNewClient}
          onDeleteClient={handleDeleteClientById}
          onDeleteCheckpoint={handleDeleteCheckpoint}
          onDeleteCheckpoints={handleDeleteCheckpoints}
          theme={theme}
          onToggleTheme={toggleTheme}
          onUpdateDriver={handleUpdateDriver}
          onUpdateAdmin={handleUpdateAdmin}
          onUpdateClient={handleUpdateClient}
        />
      );
    }
    if (currentDriver) {
      return (
        <DriverPortal
          currentDriver={currentDriver}
          onLogout={handleLogout}
          onAddCheckpoint={handleAddCheckpoint}
          onUpdateDriver={handleUpdateDriver}
          checkpoints={checkpoints}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    }
    if (currentClient) {
      return (
        <CustomerPanel
          drivers={drivers}
          checkpoints={checkpoints}
          onBackToLanding={handleLogout}
          onUpdateDriver={handleUpdateDriver}
          theme={theme}
          onAddCheckpoint={handleAddCheckpoint}
          currentClient={currentClient}
        />
      );
    }
  }
  // Landing / Gate Selector
  if (currentView === 'LANDING') {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center p-4 selection:bg-blue-600 selection:text-white relative font-sans transition-colors duration-300 ${
        theme === 'dark' ? 'bg-[#0f141f] text-slate-200' : 'bg-[#F1F5F9] text-slate-900'
      }`} id="global-base-shell">
        
        {/* Background accent details */}
        <div className={`absolute top-0 right-0 w-[500px] h-[500px] rounded-full pointer-events-none blur-[120px] transition-opacity duration-300 ${
          theme === 'dark' ? 'bg-blue-500/5' : 'bg-blue-500/5'
        }`} />
        <div className={`absolute bottom-0 left-0 w-[500px] h-[500px] rounded-full pointer-events-none blur-[120px] transition-opacity duration-300 ${
          theme === 'dark' ? 'bg-slate-800/10' : 'bg-slate-300/20'
        }`} />
        {/* Floating Theme Switcher */}
        <div className="absolute top-4 right-4 z-50">
          <button
            onClick={toggleTheme}
            type="button"
            className={`p-2.5 rounded-full border transition-all active:scale-95 flex items-center justify-center cursor-pointer ${
              theme === 'dark'
                ? 'bg-slate-900 border-slate-800 text-amber-400 hover:bg-slate-800'
                : 'bg-white border-slate-200 text-slate-755 hover:bg-slate-100 shadow-sm'
            }`}
            title={theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>
        <div className={`w-full max-w-lg rounded-3xl p-6 sm:p-8 relative z-10 flex flex-col gap-6 border transition-all duration-300 ${
          theme === 'dark'
            ? 'bg-slate-900 border-slate-800 shadow-2xl shadow-black/60'
            : 'bg-white border-slate-200 shadow-xl'
        }`}>
          
          {/* Brand Header */}
          <div className="flex flex-col items-center text-center">
            <Logo size="lg" className="mb-1" />
            <span className={`text-[11px] font-extrabold tracking-widest uppercase border px-2 py-0.5 rounded-lg mt-3 ${
              theme === 'dark' ? 'bg-blue-950/40 border-blue-900/60 text-blue-400' : 'bg-blue-50 border-blue-200 text-blue-600'
            }`}>
              Controle de Checkpoint
            </span>
            <p className={`text-xs mt-2 max-w-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-550'}`}>
              Selecione o canal de acesso para monitorar ou registrar operações logísticas
            </p>
          </div>
          {/* Three Channel Buttons */}
          <div className="flex flex-col gap-3.5 mt-2">
            {/* 1. App Motorista */}
            <button
              onClick={() => {
                window.location.hash = '#/motorista';
                setLoginIdentifier('');
                setLoginPassword('');
                setLoginError('');
              }}
              className={`p-4 rounded-2xl border text-left flex items-center gap-4 transition-all duration-200 hover:scale-[1.015] cursor-pointer group ${
                theme === 'dark'
                  ? 'bg-slate-950/40 border-slate-800 hover:border-blue-500 hover:bg-slate-950'
                  : 'bg-white border-slate-200 hover:border-blue-500 hover:bg-blue-50/10 shadow-xs'
              }`}
            >
              <div className="h-10 w-10 rounded-xl bg-blue-100 dark:bg-blue-950/80 flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:scale-105 transition-all shrink-0">
                <Smartphone className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200">App Motorista</h3>
                <p className="text-[10px] text-slate-400 mt-0.5 leading-normal">
                  Área para registro de check-in, check-out e status de viagem do motorista.
                </p>
                <div className="mt-1.5 flex items-center gap-1">
                  <span className={`text-[9px] font-bold font-mono px-1.5 py-0.5 rounded border ${
                    theme === 'dark' ? 'bg-blue-950/40 border-blue-900/40 text-blue-400' : 'bg-blue-50 border-blue-200 text-blue-600'
                  }`}>
                    Endereço: #/motorista
                  </span>
                </div>
              </div>
            </button>
            {/* 2. Painel Administrativo */}
            <button
              onClick={() => {
                window.location.hash = '#/admin';
                setLoginIdentifier('');
                setLoginPassword('');
                setLoginError('');
              }}
              className={`p-4 rounded-2xl border text-left flex items-center gap-4 transition-all duration-200 hover:scale-[1.015] cursor-pointer group ${
                theme === 'dark'
                  ? 'bg-slate-950/40 border-slate-800 hover:border-indigo-500 hover:bg-slate-950'
                  : 'bg-white border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/10 shadow-xs'
              }`}
            >
              <div className="h-10 w-10 rounded-xl bg-indigo-100 dark:bg-indigo-950/80 flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:scale-105 transition-all shrink-0">
                <Shield className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200">Painel Administrativo</h3>
                <p className="text-[10px] text-slate-400 mt-0.5 leading-normal">
                  Controle administrativo das bases, auditorias físicas, cadastro e rotas.
                </p>
                <div className="mt-1.5 flex items-center gap-1">
                  <span className={`text-[9px] font-bold font-mono px-1.5 py-0.5 rounded border ${
                    theme === 'dark' ? 'bg-indigo-950/40 border-indigo-900/40 text-indigo-400' : 'bg-indigo-50 border-indigo-200 text-indigo-600'
                  }`}>
                    Endereço: #/admin
                  </span>
                </div>
              </div>
            </button>
            {/* 3. Painel do Cliente */}
            <button
              onClick={() => {
                window.location.hash = '#/cliente';
                setLoginIdentifier('');
                setLoginPassword('');
                setLoginError('');
              }}
              className={`p-4 rounded-2xl border text-left flex items-center gap-4 transition-all duration-200 hover:scale-[1.015] cursor-pointer group ${
                theme === 'dark'
                  ? 'bg-slate-950/40 border-slate-800 hover:border-emerald-500 hover:bg-slate-950'
                  : 'bg-white border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/10 shadow-xs'
              }`}
            >
              <div className="h-10 w-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-105 transition-all shrink-0">
                <Eye className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200">Painel do Cliente</h3>
                <p className="text-[10px] text-slate-400 mt-0.5 leading-normal">
                  Acompanhamento público em tempo real de frotas, motoristas cadastrados e rotas de entrega.
                </p>
                <div className="mt-1.5 flex items-center gap-1">
                  <span className={`text-[9px] font-bold font-mono px-1.5 py-0.5 rounded border ${
                    theme === 'dark' ? 'bg-emerald-950/40 border-emerald-900/40 text-emerald-400' : 'bg-emerald-50 border-emerald-250 text-emerald-600'
                  }`}>
                    Endereço: #/cliente
                  </span>
                </div>
              </div>
            </button>
          </div>
          <p className="text-[10px] text-center text-slate-400 leading-normal italic font-medium">
            FiveLog Co. — Rastreabilidade corporativa inteligente e auditorias validadas via GPS.
          </p>
        </div>
      </div>
    );
  }
  // Render Login Card
  return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-4 selection:bg-blue-600 selection:text-white relative font-sans transition-colors duration-300 ${
      theme === 'dark' ? 'bg-[#0f141f] text-slate-200' : 'bg-[#F1F5F9] text-slate-900'
    }`} id="global-base-shell">
      
      {/* Background accent details */}
      <div className={`absolute top-0 right-0 w-[500px] h-[500px] rounded-full pointer-events-none blur-[120px] transition-opacity duration-300 ${
        theme === 'dark' ? 'bg-blue-500/5' : 'bg-blue-500/5'
      }`} />
      <div className={`absolute bottom-0 left-0 w-[500px] h-[500px] rounded-full pointer-events-none blur-[120px] transition-opacity duration-300 ${
        theme === 'dark' ? 'bg-slate-800/10' : 'bg-slate-300/20'
      }`} />
      {/* Floating Theme Switcher */}
      <div className="absolute top-4 right-4 z-50">
        <button
          onClick={toggleTheme}
          type="button"
          className={`p-2.5 rounded-full border transition-all active:scale-95 flex items-center justify-center cursor-pointer ${
            theme === 'dark'
              ? 'bg-slate-900 border-slate-800 text-amber-400 hover:bg-slate-800'
              : 'bg-white border-slate-200 text-slate-755 hover:bg-slate-100 shadow-sm'
          }`}
          title={theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}
        >
          {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
      </div>
      <div className={`w-full max-w-md rounded-3xl p-6 sm:p-8 relative z-10 flex flex-col gap-6 border transition-all duration-300 ${
        theme === 'dark'
          ? 'bg-slate-900 border-slate-800 shadow-2xl shadow-black/60'
          : 'bg-white border-slate-200 shadow-xl'
      }`}>
        
        {/* Brand Header */}
        <Logo size="lg" className="mb-1" />
          {/* Portal Title Card Indicator (Replacing switcher to keep each entry point isolated as specifically requested) */}
        <div className={`p-4 rounded-2xl border text-left flex items-center gap-3 ${
          theme === 'dark' ? 'bg-slate-950/60 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'
        }`}>
          {userPortal === 'DRIVER' && (
            <>
              <div className="h-9 w-9 rounded-xl bg-blue-100 dark:bg-blue-950/60 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                <Smartphone className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-bold leading-normal text-slate-800 dark:text-slate-200">Fazer Login</h2>
              </div>
            </>
          )}
          {userPortal === 'ADMIN' && (
            <>
              <div className="h-9 w-9 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                <Shield className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-bold leading-normal text-slate-800 dark:text-slate-200">Fazer Login</h2>
              </div>
            </>
          )}
          {userPortal === 'CLIENT' && (
            <>
              <div className="h-9 w-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                <Users className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-bold leading-normal text-slate-800 dark:text-slate-200">Fazer Login</h2>
              </div>
            </>
          )}
        </div>
        {/* Alert Error info */}
        {loginError && (
          <div className={`border text-xs p-3 rounded-xl flex items-start gap-2.5 animate-fade-in ${
            theme === 'dark'
              ? 'bg-red-950/20 border-red-900/40 text-red-400'
              : 'bg-red-50 border-red-200 text-red-700'
          }`} id="login-error-alert">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-500" />
            <p className="leading-relaxed">{loginError}</p>
          </div>
        )}
        {/* Interactive Login Form */}
        <form onSubmit={executeLoginSubmit} className="flex flex-col gap-4 text-left" id="login-form-submit">
          
          {userPortal === 'DRIVER' && (
            <div className="flex flex-col gap-1.5">
              <label className={`text-xs font-semibold ${
                theme === 'dark' ? 'text-slate-400' : 'text-slate-600'
              }`} htmlFor="login-cpf-input">CPF do Motorista</label>
              <input
                type="text"
                id="login-cpf-input"
                maxLength={14}
                required
                inputMode="numeric"
                placeholder="Ex: 123.456.789-10"
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(formatCPF(e.target.value))}
                className={`w-full rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:border-blue-500 transition font-mono border ${
                  theme === 'dark'
                    ? 'bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-650 focus:ring-2 focus:ring-blue-950/40'
                    : 'bg-white border-slate-200 text-slate-900 focus:ring-2 focus:ring-blue-100'
                }`}
              />
            </div>
          )}
          {userPortal === 'ADMIN' && (
            <div className="flex flex-col gap-1.5">
              <label className={`text-xs font-semibold ${
                theme === 'dark' ? 'text-slate-400' : 'text-slate-600'
              }`} htmlFor="login-email-input">E-mail Administrativo</label>
              <input
                type="email"
                id="login-email-input"
                required
                placeholder="seu-email@dominio.com"
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                className={`w-full rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:border-blue-500 transition font-mono border ${
                  theme === 'dark'
                    ? 'bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-655 focus:ring-2 focus:ring-blue-950/40'
                    : 'bg-white border-slate-200 text-slate-900 focus:ring-2 focus:ring-blue-100'
                }`}
              />
            </div>
          )}
          {userPortal === 'CLIENT' && (
            <div className="flex flex-col gap-1.5">
              <label className={`text-xs font-semibold ${
                theme === 'dark' ? 'text-slate-400' : 'text-slate-600'
              }`} htmlFor="login-client-email-input">E-mail do Cliente</label>
              <input
                type="email"
                id="login-client-email-input"
                required
                placeholder="seu-email@dominio.com"
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                className={`w-full rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:border-blue-500 transition font-mono border ${
                  theme === 'dark'
                    ? 'bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-655 focus:ring-2 focus:ring-blue-950/40'
                    : 'bg-white border-slate-200 text-slate-900 focus:ring-2 focus:ring-blue-100'
                }`}
              />
            </div>
          )}
          <div className="flex flex-col gap-1.5 relative">
            <label className={`text-xs font-semibold flex items-center justify-between ${
              theme === 'dark' ? 'text-slate-400' : 'text-slate-600'
            }`} htmlFor="login-pass-input">
              <span>Senha de Acesso</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                id="login-pass-input"
                required
                placeholder="Digite a senha cadastrada"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className={`w-full rounded-xl pl-3.5 pr-10 py-3 text-sm focus:outline-none focus:border-blue-500 transition font-mono border ${
                  theme === 'dark'
                    ? 'bg-slate-950 border-slate-800 text-slate-100 focus:ring-2 focus:ring-blue-950/40'
                    : 'bg-white border-slate-200 text-slate-900 focus:ring-2 focus:ring-blue-100'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-205 transition p-1 cursor-pointer flex items-center justify-center"
                title={showPassword ? 'Ocultar Senha' : 'Mostrar Senha'}
              >
                {showPassword ? <EyeOff className="h-4.5 w-4.5 text-slate-400" /> : <Eye className="h-4.5 w-4.5 text-slate-400" />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            id="login-btn-master"
            className="w-full py-3.5 bg-[#0062E6] hover:bg-[#005bc4] active:scale-95 transition-all text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            <Key className="h-4 w-4" />
            <span>Fazer Login</span>
          </button>
        </form>
      </div>
    </div>
  );
}