import { createClient } from '@supabase/supabase-js';

/**
 * Client Supabase côté navigateur (clé PUBLIQUE uniquement).
 *
 * Les tables de Koulni ont la RLS activée sans policy : cette clé ne peut donc rien lire
 * des tables métier. Toutes les données passent par l'API Express (/api/*), qui utilise
 * la clé secrète côté serveur. Ce client sert pour de futures fonctions publiques
 * (Realtime, Storage pour les photos de menu...) avec des policies explicites.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase = url && anonKey ? createClient(url, anonKey) : null;
