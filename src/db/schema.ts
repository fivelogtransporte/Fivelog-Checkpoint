import { relations } from 'drizzle-orm';
import { boolean, integer, json, pgTable, real, text, timestamp } from 'drizzle-orm/pg-core';

export const admins = pgTable('admins', {
  cpf: text('cpf').primaryKey(),
  nome: text('nome').notNull(),
  email: text('email').notNull(),
  senhaAcesso: text('senha_acesso').notNull(),
  createdAt: text('created_at').notNull(),
});

export const clients = pgTable('clients', {
  id: text('id').primaryKey(),
  email: text('email').notNull(),
  nome: text('nome').notNull(),
  empresa: text('empresa').notNull(),
  senhaAcesso: text('senha_acesso').notNull(),
  createdAt: text('created_at').notNull(),
});

export const drivers = pgTable('drivers', {
  cpf: text('cpf').primaryKey(),
  nomeCompleto: text('nome_completo').notNull(),
  placa: text('placa').notNull(),
  telefone: text('telefone').notNull(),
  base: text('base').notNull(),
  senhaAcesso: text('senha_acesso').notNull(),
  createdAt: text('created_at').notNull(),
  pendingMessage: text('pending_message'),
  releasedBy: text('released_by'),
  releasedAt: text('released_at'),
});

export const checkpoints = pgTable('checkpoints', {
  id: text('id').primaryKey(),
  driverCpf: text('driver_cpf').notNull(),
  driverNome: text('driver_nome').notNull(),
  driverPlaca: text('driver_placa').notNull(),
  base: text('base').notNull(),
  type: text('type').notNull(),
  timestamp: text('timestamp').notNull(),
  km: integer('km').notNull(),
  photoBase64: text('photo_base64').notNull(),
  secondDeparture: boolean('second_departure'),
  location: json('location'), // { latitude: number, longitude: number, accuracy?: number }
  releasedBy: text('released_by'),
});
