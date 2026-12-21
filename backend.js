import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { projectUrl, publishableKey } from './config.js';

export const configured = Boolean(projectUrl && publishableKey);
export const client = configured ? createClient(projectUrl, publishableKey) : null;

export async function fetchState() {
  const { data, error } = await client.from('carnival_state').select('data').eq('id', 1).single();
  if (error) throw error;
  return data.data;
}
export async function applyAction(action, payload) {
  const { data, error } = await client.rpc('carnival_apply', { p_action: action, p_payload: payload });
  if (error) throw error;
  return data;
}
export function subscribe(onChange, onStatus) {
  return client.channel('carnival-v3-state')
    .on('postgres_changes', { event:'UPDATE', schema:'public', table:'carnival_state', filter:'id=eq.1' }, onChange)
    .subscribe(onStatus);
}
