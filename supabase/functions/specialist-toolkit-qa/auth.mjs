// Server-side identity gate for the existing founder/QA accounts.
// The allowlist is injected privately at deployment; never commit account IDs or content.
export function founderVerifier(client, allowedIds, checkEnabled){
 const allowed=new Set(allowedIds);
 return async token=>{
  if(typeof token!=='string'||!token||allowed.size===0)return false;
  const {data,error}=await client.auth.getUser(token);
  const u=data?.user;
  if(error||!u?.id||!u.email_confirmed_at||!allowed.has(u.id))return false;
  return (await checkEnabled(u.id))===true;
 };
}
