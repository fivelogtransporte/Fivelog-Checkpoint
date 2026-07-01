/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type BaseCode =
  | 'BNU'
  | 'BSB'
  | 'CGH'
  | 'CWB'
  | 'FLN'
  | 'FOR'
  | 'GIG'
  | 'GYN'
  | 'JOI'
  | 'LDB'
  | 'NVT'
  | 'PLU'
  | 'QSB'
  | 'RAO'
  | 'SJK'
  | 'SJP'
  | 'SLZ'
  | 'VCP';

export interface Driver {
  cpf: string;
  nomeCompleto: string;
  placa: string;
  telefone: string;
  base: BaseCode;
  senhaAcesso: string;
  createdAt: string;
  pendingMessage?: string | null;
  releasedBy?: string | null;
  releasedAt?: string | null;
}

export interface Admin {
  cpf: string;
  nome: string;
  email: string;
  senhaAcesso: string;
  createdAt: string;
}

export interface ClientUser {
  id: string;
  email: string;
  nome: string;
  empresa: string;
  senhaAcesso: string;
  createdAt: string;
}


export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  accuracyText?: string;
}

export type CheckpointType = 'CHECK_IN' | 'CHECK_OUT' | 'AGUARDANDO_DEMANDA';

export interface CheckpointLog {
  id: string;
  driverCpf: string;
  driverNome: string;
  driverPlaca: string;
  base: BaseCode;
  type: CheckpointType;
  timestamp: string;
  km: number; // can be initial or final or 0 for aguardando
  photoBase64: string;
  secondDeparture?: boolean; // Segunda saída
  location?: LocationData;
  releasedBy?: string;
}
