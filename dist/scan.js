// Estimate small baseline angles by maximizing the concentration of horizontal
// ink projections. Require a measurable improvement over leaving it alone.
export function deskewAngle(points) {
  if(points.length<80) return 0;
  const score=angle=>{
    const bins=new Map(), slope=Math.tan(angle*Math.PI/180);
    for(const [x,y] of points) {
      const row=Math.round(y+x*slope);
      bins.set(row,(bins.get(row)||0)+1);
    }
    return [...bins.values()].reduce((s,n)=>s+n*n,0);
  };
  const flat=score(0);
  let best=flat,degrees=0;
  for(let step=-12;step<=12;step++){
    const s=score(step/2);
    if(s>best){best=s;degrees=step/2;}
  }
  return best>flat*1.08?degrees:0;
}

export function geometry(width,height,degrees) {
  const a=degrees*Math.PI/180, c=Math.cos(a), s=Math.sin(a);
  const w=Math.ceil(Math.abs(c)*width+Math.abs(s)*height-1e-7);
  const h=Math.ceil(Math.abs(s)*width+Math.abs(c)*height-1e-7);
  return {width,height,degrees,w,h};
}

export function originalRegion(bbox,transform) {
  if(!bbox)return null;
  const {width,height,degrees,w,h}=transform;
  const a=degrees*Math.PI/180, c=Math.cos(a),s=Math.sin(a);
  const corners=[];
  for(const x of [bbox.x0,bbox.x1])for(const y of [bbox.y0,bbox.y1]){
    corners.push([(x-w/2)*c+(y-h/2)*s+width/2,(y-h/2)*c-(x-w/2)*s+height/2]);
  }
  const xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1]);
  const region={x0:Math.max(0,Math.floor(Math.min(...xs)+1e-7)),x1:Math.min(width,Math.ceil(Math.max(...xs)-1e-7)),
    y0:Math.max(0,Math.floor(Math.min(...ys)+1e-7)),y1:Math.min(height,Math.ceil(Math.max(...ys)-1e-7))};
  return region.x1>region.x0&&region.y1>region.y0?region:null;
}

export function prepareScan(input,{rotation=0,enhance=false}={}) {
  if(![0,90,180,270].includes(rotation)||input.width*input.height>8000000) throw new Error('Unsupported scan geometry');
  const width=input.width,height=input.height;
  let angle=rotation;
  if(enhance) {
    const small=document.createElement('canvas'), scale=Math.min(1,680/Math.max(width,height));
    const turn=geometry(width,height,rotation);
    small.width=Math.ceil(turn.w*scale); small.height=Math.ceil(turn.h*scale);
    const sample=small.getContext('2d');
    sample.translate(small.width/2,small.height/2);
    sample.rotate(rotation*Math.PI/180);
    sample.scale(scale,scale);
    sample.drawImage(input,-width/2,-height/2);
    const d=sample.getImageData(0,0,small.width,small.height).data;
    const points=[];
    for(let i=0;i<d.length&&points.length<30000;i+=4) {
      if(d[i+3]>200 && d[i]+d[i+1]+d[i+2]<630)points.push([i/4%small.width,Math.floor(i/4/small.width)]);
    }
    angle+=deskewAngle(points);
  }
  const transform={...geometry(width,height,angle),enhance};
  if(!angle&&!enhance)return {canvas:input,transform};
  const canvas=document.createElement('canvas');
  canvas.width=transform.w;canvas.height=transform.h;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.translate(canvas.width/2,canvas.height/2);
  ctx.rotate(angle*Math.PI/180);
  if(enhance)ctx.filter='grayscale(1) contrast(1.6)';
  ctx.drawImage(input,-width/2,-height/2);
  return {canvas,transform};
}

export const ambiguousNumber = text => /\d[OoIl]|[OoIl]\d|\d[.,]\.|\d,\d|\brn(?:g|q|9)\b|\d\s+(?:m|mc)\b/i.test(text);
