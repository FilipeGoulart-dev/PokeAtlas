import { getAtlasStorage } from './atlasStorage.js';
import { sanitizePokemonIds } from './pokedex.js';
import { sanitizeTeam } from './teamBuilder.js';

// Backup e transferência do progresso salvo no navegador (localStorage).
export const BACKUP_APP = 'PokeAtlas';
export const BACKUP_FORMAT = 1;
export const STORAGE_PREFIX = 'pokeatlas-';
export const TRANSFER_PREFIX = 'PKA1.';
const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const NUMBER_LIST_KEYS = [
  'pokeatlas-caught',
  'pokeatlas-favorites',
  'pokeatlas-progress',
  'pokeatlas-story-progress',
  'pokeatlas-team',
  'pokeatlas-team-manual',
];

function storageKeys(storage) {
  const keys = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key?.startsWith(STORAGE_PREFIX)) keys.push(key);
  }
  return keys.sort();
}

/** Monta o objeto de backup com todas as chaves `pokeatlas-*`. */
export function createBackup(storage = getAtlasStorage(), now = new Date()) {
  const data = {};
  for (const key of storageKeys(storage)) {
    const raw = storage.getItem(key);
    try {
      data[key] = JSON.parse(raw);
    } catch {
      data[key] = raw;
    }
  }
  return { app: BACKUP_APP, format: BACKUP_FORMAT, exportedAt: now.toISOString(), data };
}

/** Valida e higieniza um backup (objeto ou texto JSON). Lança erros em português. */
export function parseBackup(input) {
  let value = input;
  if (typeof input === 'string') {
    if (input.length > MAX_BACKUP_BYTES) throw new Error('Arquivo de backup grande demais.');
    try {
      value = JSON.parse(input);
    } catch {
      throw new Error('O arquivo não é um JSON válido.');
    }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Formato de backup inválido.');
  if (value.app !== BACKUP_APP) throw new Error('Este arquivo não é um backup do PokéAtlas.');
  if (value.format !== BACKUP_FORMAT)
    throw new Error('Versão de backup não suportada por esta versão do PokéAtlas.');
  if (!value.data || typeof value.data !== 'object' || Array.isArray(value.data))
    throw new Error('O backup não contém dados.');
  const data = {};
  for (const [key, item] of Object.entries(value.data)) {
    if (!key.startsWith(STORAGE_PREFIX) || key.length > 64) continue;
    if (NUMBER_LIST_KEYS.includes(key)) {
      if (!Array.isArray(item)) continue;
      if (key === 'pokeatlas-progress' || key === 'pokeatlas-story-progress') {
        data[key] = [
          ...new Set(item.map(Number).filter((n) => Number.isInteger(n) && n > 0 && n < 10000)),
        ];
      } else {
        data[key] =
          key === 'pokeatlas-team' || key === 'pokeatlas-team-manual'
            ? sanitizeTeam(
                item,
                undefined,
                key === 'pokeatlas-team-manual' ||
                  ['save', 'manual'].includes(value.data['pokeatlas-team-source']),
              )
            : sanitizePokemonIds(item);
      }
      continue;
    }
    if (item === null || ['string', 'number', 'boolean', 'object'].includes(typeof item))
      data[key] = item;
  }
  return {
    app: BACKUP_APP,
    format: BACKUP_FORMAT,
    exportedAt: typeof value.exportedAt === 'string' ? value.exportedAt : null,
    data,
  };
}

export class BackupRestoreError extends Error {
  constructor(cause, recovered) {
    super('Não foi possível restaurar o backup.', { cause });
    this.recovered = recovered;
  }
}

/** Substitui o progresso salvo pelo conteúdo do backup. */
export function applyBackup(backup, storage) {
  const clean = parseBackup(backup);
  const entries = Object.entries(clean.data).map(([key, value]) => {
    const raw = JSON.stringify(value);
    if (raw === undefined) throw new Error('Formato de backup inválido.');
    return [key, raw];
  });

  const original = new Map();
  const removed = new Set();
  const written = new Set();
  try {
    storage ??= getAtlasStorage();
    for (const key of storageKeys(storage)) original.set(key, storage.getItem(key));
    for (const key of original.keys()) {
      storage.removeItem(key);
      removed.add(key);
    }
    for (const [key, raw] of entries) {
      storage.setItem(key, raw);
      written.add(key);
    }
  } catch (cause) {
    let recovered = true;
    // Libera o espaço ocupado pela nova gravação antes de repor os valores brutos.
    for (const key of written) {
      try {
        storage.removeItem(key);
      } catch {
        if (!removed.has(key)) recovered = false;
      }
    }
    for (const key of removed) {
      const raw = original.get(key);
      if (raw === null) continue;
      try {
        storage.setItem(key, raw);
      } catch {
        recovered = false;
      }
    }
    throw new BackupRestoreError(cause, recovered);
  }
  return clean;
}

export function describeBackup(backup) {
  const d = backup.data || {};
  const count = (key) => (Array.isArray(d[key]) ? d[key].length : 0);
  return {
    caught: count('pokeatlas-caught'),
    favorites: count('pokeatlas-favorites'),
    progress: count('pokeatlas-story-progress'),
    team: count('pokeatlas-team'),
    trainer: typeof d['pokeatlas-trainer-name'] === 'string' ? d['pokeatlas-trainer-name'] : null,
  };
}

function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(code) {
  const base64 = code.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}

/** Código de transferência compacto para copiar e colar entre aparelhos. */
export function encodeTransferCode(backup) {
  return TRANSFER_PREFIX + toBase64Url(JSON.stringify(parseBackup(backup)));
}

export function decodeTransferCode(code) {
  const trimmed = String(code || '').replace(/\s+/g, '');
  if (!trimmed.startsWith(TRANSFER_PREFIX))
    throw new Error('Código inválido: ele deve começar com PKA1.');
  let text;
  try {
    text = fromBase64Url(trimmed.slice(TRANSFER_PREFIX.length));
  } catch {
    throw new Error('Código de transferência corrompido ou incompleto.');
  }
  return parseBackup(text);
}

export function backupFileName(now = new Date()) {
  return `pokeatlas-backup-${now.toISOString().slice(0, 10)}.json`;
}
