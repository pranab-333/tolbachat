import { createClient } from '@supabase/supabase-js';
export const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
export const run = async (query) => {
  const { data, error } = await query;
  if (error) throw error;
  return data;
};
