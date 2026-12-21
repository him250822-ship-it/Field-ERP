import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://pmkimrndcdqedrbsslie.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_26J9e5IxlBEX1mUe2arwCg_n7-KCpow';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
