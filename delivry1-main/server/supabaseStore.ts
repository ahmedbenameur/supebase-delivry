/**
 * Koulni — persistance Supabase.
 *
 * Le serveur garde la base entière en mémoire (cache) et la synchronise avec Supabase :
 *  - au démarrage : toutes les tables sont lues dans le cache ;
 *  - à chaque saveDB() : seules les lignes modifiées/supprimées sont envoyées (diff par id).
 * Ainsi la logique métier de server.ts ne change pas, mais les données survivent
 * aux redémarrages (Cloud Run, etc.) et sont accessibles depuis une app mobile via l'API.
 *
 * Variables d'environnement (serveur uniquement) :
 *   SUPABASE_URL                 (ou VITE_SUPABASE_URL)
 *   SUPABASE_SERVICE_ROLE_KEY    clé SECRÈTE (sb_secret_... ou service_role). Jamais dans le front.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

type Data = Record<string, any>;

// clé dans l'objet DBData -> table Supabase
const ARRAY_COLLECTIONS: Record<string, string> = {
  users: 'users',
  categories: 'categories',
  restaurants: 'restaurants',
  menuItems: 'menu_items',
  orders: 'orders',
  payouts: 'payouts',
  supportTickets: 'support_tickets',
  notifications: 'notifications',
};
const TOKENS_TABLE = 'sessions';
const SETTINGS_TABLE = 'settings';
const SETTINGS_ID = 'main';
const CHUNK = 500;
const PAGE = 1000;

let client: SupabaseClient | null = null;
let cache: Data | null = null;
// table -> (id -> json string) tel que connu côté Supabase
const persisted = new Map<string, Map<string, string>>();
let chain: Promise<void> = Promise.resolve();
let flushQueued = false;
let lastError: unknown = null;

export function isSupabaseEnabled(): boolean {
  return client !== null;
}

function readConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';
  if (!url || !key) return null;
  return { url, key };
}

/** Rows <-> collections */
function toRows(data: Data): Map<string, Map<string, string>> {
  const out = new Map<string, Map<string, string>>();
  for (const [prop, table] of Object.entries(ARRAY_COLLECTIONS)) {
    const m = new Map<string, string>();
    for (const doc of (data[prop] as Data[]) || []) {
      if (doc && typeof doc.id === 'string') m.set(doc.id, JSON.stringify(doc));
    }
    out.set(table, m);
  }
  const tokens = new Map<string, string>();
  for (const [token, userId] of Object.entries((data.tokens as Record<string, string>) || {})) {
    tokens.set(token, JSON.stringify({ userId }));
  }
  out.set(TOKENS_TABLE, tokens);
  out.set(SETTINGS_TABLE, new Map([[SETTINGS_ID, JSON.stringify(data.settings ?? {})]]));
  return out;
}

async function fetchAll(table: string): Promise<{ id: string; data: any }[]> {
  const rows: { id: string; data: any }[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await client!
      .from(table)
      .select('id,data')
      .order('id')
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`Supabase: lecture de "${table}" impossible — ${error.message}`);
    rows.push(...(data || []));
    if (!data || data.length < PAGE) break;
  }
  return rows;
}

/**
 * Connecte Supabase et charge les données dans le cache.
 * Retourne true si Supabase est actif. Lance une erreur si configuré mais injoignable
 * (on préfère ne pas démarrer plutôt que d'écrire silencieusement dans un fichier local).
 */
export async function initSupabaseStore(seedFromFile?: () => Data | null): Promise<boolean> {
  const cfg = readConfig();
  if (!cfg) return false;

  client = createClient(cfg.url, cfg.key, { auth: { persistSession: false, autoRefreshToken: false } });

  const loaded: Data = {};
  let totalRows = 0;
  for (const [prop, table] of Object.entries(ARRAY_COLLECTIONS)) {
    const rows = await fetchAll(table);
    loaded[prop] = rows.map((r) => r.data);
    totalRows += rows.length;
  }
  const tokenRows = await fetchAll(TOKENS_TABLE);
  loaded.tokens = Object.fromEntries(tokenRows.map((r) => [r.id, r.data?.userId]));
  const settingsRows = await fetchAll(SETTINGS_TABLE);
  loaded.settings = settingsRows[0]?.data ?? undefined;
  totalRows += settingsRows.length;

  if (totalRows > 0) {
    cache = loaded;
    persisted.clear();
    for (const [t, m] of toRows(loaded)) persisted.set(t, m);
    console.log(`[Koulni] Supabase connecté — ${loaded.users.length} utilisateurs, ${loaded.orders.length} commandes.`);
    return true;
  }

  // Base Supabase vide : on importe data/koulni_db.json s'il existe, sinon server.ts créera les données de démo.
  const seed = seedFromFile?.() ?? null;
  if (seed) {
    console.log('[Koulni] Supabase vide — import de data/koulni_db.json...');
    setCache(seed);
    await flushStore();
  } else {
    console.log('[Koulni] Supabase vide — les données de démonstration seront créées.');
  }
  return true;
}

/** Copie profonde du cache (même contrat qu'une relecture du fichier JSON). */
export function readCache(): Data | null {
  return cache ? structuredClone(cache) : null;
}

export function setCache(data: Data): void {
  cache = structuredClone(data);
  scheduleFlush();
}

function scheduleFlush(): void {
  if (!client || flushQueued) return;
  flushQueued = true;
  chain = chain
    .then(async () => {
      flushQueued = false;
      await flushNow();
      lastError = null;
    })
    .catch((err) => {
      flushQueued = false;
      lastError = err;
      console.error('[Koulni] Échec de synchronisation Supabase (nouvelle tentative à la prochaine écriture):', err);
    });
}

/** Attend que toutes les écritures en attente soient parties vers Supabase. */
export async function flushStore(): Promise<void> {
  if (!client) return;
  if (cache) scheduleFlush();
  await chain;
  if (lastError) throw lastError;
}

async function flushNow(): Promise<void> {
  if (!client || !cache) return;
  const current = toRows(cache); // instantané : le cache peut changer pendant l'envoi

  for (const [table, rows] of current) {
    const known = persisted.get(table) ?? new Map<string, string>();
    const upserts: { id: string; data: any; updated_at: string }[] = [];
    const now = new Date().toISOString();
    for (const [id, json] of rows) {
      if (known.get(id) !== json) upserts.push({ id, data: JSON.parse(json), updated_at: now });
    }
    const deletes = [...known.keys()].filter((id) => !rows.has(id));
    if (!upserts.length && !deletes.length) continue;

    const next = new Map(known);
    for (let i = 0; i < upserts.length; i += CHUNK) {
      const part = upserts.slice(i, i + CHUNK);
      const { error } = await client.from(table).upsert(part, { onConflict: 'id' });
      if (error) {
        persisted.set(table, next);
        throw new Error(`Supabase: écriture dans "${table}" — ${error.message}`);
      }
      for (const row of part) next.set(row.id, rows.get(row.id)!);
    }
    for (let i = 0; i < deletes.length; i += CHUNK) {
      const part = deletes.slice(i, i + CHUNK);
      const { error } = await client.from(table).delete().in('id', part);
      if (error) {
        persisted.set(table, next);
        throw new Error(`Supabase: suppression dans "${table}" — ${error.message}`);
      }
      for (const id of part) next.delete(id);
    }
    persisted.set(table, next);
  }
}
