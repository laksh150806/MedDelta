// MDX1 = magic | salt (16 bytes) | nonce (12 bytes) | ciphertext with 128-bit tag.
const encoder=new TextEncoder();
const magic=encoder.encode('MDX1');
const limit=32*1024*1024;
async function keyFor(passphrase,salt) {
  if(typeof passphrase!=='string'||passphrase.trim().length<16||passphrase.length>512)throw Error('Invalid passphrase');
  const source=await crypto.subtle.importKey('raw',encoder.encode(passphrase),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},
    source,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function protect(report,passphrase) {
  const plain=encoder.encode(JSON.stringify(report,null,2));
  if(plain.length+48>limit)throw Error('File too large');
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const result=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:magic},
    await keyFor(passphrase,salt),plain);
  return new Blob([magic,salt,iv,result],{type:'application/octet-stream'});
}
export async function openCopy(file,passphrase) {
  if(file.size>limit||file.size<48)throw Error('Invalid file length');
  const data=new Uint8Array(await file.arrayBuffer());
  if(!magic.every((x,i)=>data[i]===x))throw Error('Invalid version');
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(20,32),additionalData:magic},
    await keyFor(passphrase,data.slice(4,20)),data.slice(32));
  const text=new TextDecoder('utf-8',{fatal:true}).decode(plain);
  if(JSON.parse(text)?.application!=='MedDelta')throw Error('Invalid report');
  return new Blob([plain],{type:'application/json'});
}

export function setupProtection(readReport) {
  const byId=id=>document.getElementById(id);
  const dialog=byId('protected-dialog'), form=byId('protected-form'), pass=byId('protected-password');
  const confirm=byId('protected-repeat'), file=byId('protected-file'), error=byId('protected-error');
  const submit=byId('protected-submit'), launch=byId('protected-launch');
  function update(){
    const decrypt=!!file.files.length;
    confirm.parentElement.hidden=decrypt;
    confirm.required=!decrypt;
    submit.textContent=decrypt?'Save unencrypted JSON copy':'Save encrypted review';
  }
  file.onchange=update;
  launch.onclick=()=>{error.textContent='';update();dialog.showModal();};
  dialog.onclose=()=>form.reset();
  form.onsubmit=async event=>{
    event.preventDefault();
    const input=file.files[0];
    if(!input&&pass.value!==confirm.value){error.textContent='Passphrases differ.';return;}
    submit.disabled=launch.disabled=true;
    try {
      const blob=input?await openCopy(input,pass.value):await protect(readReport(),pass.value);
      if(!dialog.open)return;
      const a=document.createElement('a');
      a.href=URL.createObjectURL(blob);
      a.download=input?'meddelta-review-decrypted.json':'meddelta-review.mdx';
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
      dialog.close();
    } catch {
      error.textContent='No copy saved. Check the passphrase, file format, size and secure browser context.';
    } finally {submit.disabled=launch.disabled=false;pass.value=confirm.value='';}
  };
}
