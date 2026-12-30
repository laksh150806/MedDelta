// Fictional catalogue for a matching experiment only. These are invented
// associations, never references for interpreting actual medication records.
const catalogue=[
  ['F01','Norevo','Eziron','5 mg','tablet'],
  ['F02','Norevo','Eziron','10 mg','tablet'],
  ['F03','Norevo XR','Eziron','5 mg','extended release'],
  ['F04','Noreva','Falnor','5 mg','tablet'],
  ['F05','Zelve Duo','Minvyl + Lorpen','2 mg','tablet'],
  ['F06','Kelvine','Trinor','1 mg','capsule'],
  ['F07','Calrex','Voslin','1 mg','solution'],
  ['F08','Calreks','Afrix','2 mg','tablet'],
  ['F09','Jirvan','Wexril','5 mg','tablet'],
  ['F10','Jyrvan','Cerux','5 mg','tablet'],
];
const normalize=s=>s.toLowerCase().replace(/\s+/g,' ').trim();
const phonetic=s=>s.replace(/x/g,'ks').replace(/ph/g,'f').replace(/y/g,'i').replace(/[aeiou]/g,'');
function distance(a,b) {
  let previous=Array.from({length:b.length+1},(_,i)=>i);
  for(const [i,char] of [...a].entries()){
    const row=[i+1];
    for(let j=1;j<=b.length;j++)row.push(Math.min(previous[j]+1,row[j-1]+1,previous[j-1]+Number(char!==b[j-1])));
    previous=row;
  }
  return previous.at(-1);
}
export function candidates(original,{strength='',form=''}={}) {
  const name=normalize(original);
  const options=[];
  if(name.length>=4 && name.length<=80)for(const [id,brand,ingredients,dose,formulation] of catalogue) {
    const aliases=[brand,ingredients].map(normalize);
    const exact=aliases.includes(name);
    const near=aliases.some(a=>distance(name,a)<=1);
    const sound=aliases.some(a=>phonetic(name)===phonetic(a));
    if(!exact&&!near&&!sound)continue;
    const conflicts=[];
    if(strength&&normalize(strength)!==normalize(dose)) conflicts.push('strength');
    if(form&&normalize(form)!==formulation) conflicts.push('form');
    options.push({id,brand,ingredients,strength:dose,form:formulation,
      reason:exact?'literal':near?'spelling':'phonetic',conflicts,
      score:(exact?3:near?2:1)-conflicts.length*3});
  }
  options.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
  const top=options.filter(o=>o.score===options[0]?.score&&!o.conflicts.length);
  return {original,options,requiresConfirmation:true,confirmedId:null,
    suggestion:top.length===1&&top[0].reason==='literal'?top[0].id:null};
}
