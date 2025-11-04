import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

// --- PASTE YOUR KEYS HERE ---

// 1. Get your Project URL from the Supabase API settings
const supabaseUrl = "https://ayeykfxegnyvhnkjuhud.supabase.co"; 

// 2. Get your "anon (public)" key from the Supabase API settings
const supabaseAnonKey = "sb_publishable_7f43yqRHXMWnb9eOLox05g_-TdJ2qoO";

// ----------------------------

export const supabase = createClient(supabaseUrl, supabaseAnonKey);