export function approach(method,foot,first,count){
 if(!["same","all","rhythm"].includes(method)||!["L","R"].includes(foot)||!["L","R"].includes(first)||!Number.isInteger(count)||count<1||count>(method==="same"?15:30)||(method==="rhythm"&&count<7))throw Error("Invalid approach");
 const total=method==="same"?2*count-(first===foot?1:0):count;
 const contacts=Array.from({length:total},(_,i)=>i%2===0?first:first==="L"?"R":"L");return {total,contacts,final:contacts.at(-1),matches:contacts.at(-1)===foot};
}
export function adjustment(error,shoe){if(!Number.isFinite(error)||!Number.isFinite(shoe)||shoe<=0)throw Error("Enter a measured error and positive shoe length");return error/shoe}
