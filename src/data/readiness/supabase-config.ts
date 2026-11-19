export interface SupabasePublicEnvironment { EXPO_PUBLIC_SUPABASE_URL?:string;EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?:string }
export type SupabaseConfiguration = {enabled:false}|{enabled:true;url:string;publishableKey:string};
/** Explicit gate, no SDK import or client instantiation. Missing env never affects offline startup. */
export function supabaseConfiguration(env:SupabasePublicEnvironment,enabled=false):SupabaseConfiguration {
 if(!enabled)return {enabled:false};
 try {
  const url=new URL(env.EXPO_PUBLIC_SUPABASE_URL??'');const key=env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY??'';
  if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/'||!key.startsWith('sb_publishable_')||!/^[A-Za-z0-9_-]+$/.test(key)||key.length<20||key.length>512)throw new Error();
  return {enabled:true,url:url.origin,publishableKey:key};
 }catch{throw new Error('Configuração pública Supabase inválida. Nenhum cliente foi iniciado.');}
}
