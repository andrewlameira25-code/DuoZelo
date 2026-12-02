import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

const READY_STATE_LABELS: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export async function connectDatabase(): Promise<void> {
  mongoose.set('strictQuery', true);

  await mongoose.connect(env.MONGO_URI, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  logger.info('MongoDB Atlas conectado com sucesso', {
    dbName: mongoose.connection.name,
    host: mongoose.connection.host,
  });
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('Conexão MongoDB encerrada com segurança');
  }
}

export function getDatabaseHealth() {
  const state = mongoose.connection.readyState;
  return {
    status: READY_STATE_LABELS[state] ?? 'unknown',
    connected: state === 1,
    dbName: mongoose.connection.name || null,
  };
}
