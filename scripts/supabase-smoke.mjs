import {readFile} from 'node:fs/promises';
import {createClient} from '@supabase/supabase-js';
const config=JSON.parse(await readFile(new URL('../apps/mobile/supabase.local.json',import.meta.url),'utf8'));
const client=createClient(config.SUPABASE_URL,config.SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const {data,error}=await client.from('application_info').select('name,version').eq('id',1).single();
if(error||data?.name!=='LendFlow')throw new Error('Supabase application metadata check failed.');
console.log(`Supabase connected: ${data.name} ${data.version}`);
