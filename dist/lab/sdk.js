// Deliberately small capability client. No persistent storage or cross-origin redirects.
export function client(token){
  if(!/^[0-9a-f]{64}$/.test(token))throw Error('Enter a valid local token.');
  return async(op,payload={})=>{
    if(!/^[a-z]+$/.test(op))throw Error('Unknown operation.');
    const res=await fetch('/api/v1/'+op,{method:'POST',redirect:'error',mode:'same-origin',credentials:'omit',
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(payload)});
    if(!res.ok)throw Error(({409:'Revision changed or judgment locked. Refresh before retrying.',
      403:'Check your capability and local address.',405:'Start npm run platform and use port 3217.',
      413:'Local storage or input limit reached.',429:'Busy. Wait a minute before retrying.'})[res.status]||
      'Request refused. Check your role, evidence and input format.');
    return res.json();
  };
}
