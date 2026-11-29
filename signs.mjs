const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const delta = (a,b) => ({x:a.x-b.x,y:a.y-b.y});
const dot = (a,b) => a.x*b.x+a.y*b.y;
const radial = p => Math.hypot(p.x,p.y);
const median = values => [...values].sort((a,b)=>a-b)[Math.floor(values.length/2)];
const average = values => values.reduce((sum,value)=>sum+value,0)/values.length;
function straight(hand, base) {
 const a=hand[base], b=hand[base+1], c=hand[base+2], d=hand[base+3];
 const path=distance(a,b)+distance(b,c)+distance(c,d);
 return path > 0 ? distance(a,d)/path : 0;
}
function pointing(hand, target) {
 const tip=hand[8], axis=delta(tip,hand[5]), toTarget=delta(target,tip);
 const folded=[9,13,17].filter(base=>straight(hand,base)<0.89).length;
 return straight(hand,5)>0.88 && folded>=2 && dot(axis,toTarget)>0.28*radial(axis)*radial(toTarget);
}
function painSignal(frames) {
 const gaps=[];
 for (const hands of frames) {
   if (hands.length!==2) continue;
   const [a,b]=hands;
   if (!pointing(a,b[8]) || !pointing(b,a[8])) continue;
   const scale=average([distance(a[0],a[9]),distance(b[0],b[9])]);
   if (scale>0.018) gaps.push(distance(a[8],b[8])/scale);
 }
 if (gaps.length<7 || gaps.length<frames.length*0.28) return false;
 const smooth=gaps.map((_,i)=>median(gaps.slice(Math.max(0,i-1),i+2)));
 let high=smooth[0], low=Infinity, dips=0, approaching=false;
 for(const gap of smooth) {
   if (!approaching) {
     high=Math.max(high,gap);
     if(high-gap>0.28 && gap<1.8){approaching=true;low=gap;}
   } else {
     low=Math.min(low,gap);
     if(gap-low>0.24){dips++;approaching=false;high=gap;}
   }
 }
 return dips+(approaching?1:0)>=2 && median(gaps)<2.8;
}
function dizzySignal(frames) {
 const points=[];
 for(const hands of frames){
   if(hands.length!==1) continue;
   const h=hands[0], bent=[5,9,13,17].filter(base=>straight(h,base)<0.94).length;
   const scale=distance(h[0],h[9]);
   if(scale>0.018 && bent>=2) points.push({...h[9],scale});
 }
 if(points.length<12 || points.length<frames.length*0.45) return false;
 const scale=median(points.map(p=>p.scale));
 const xs=points.map(p=>p.x), ys=points.map(p=>p.y);
 const width=Math.max(...xs)-Math.min(...xs), height=Math.max(...ys)-Math.min(...ys);
 if(Math.min(width,height)<0.23*scale || Math.max(width,height)>4*scale || Math.min(width,height)/Math.max(width,height)<0.34) return false;
 if(average(ys)>0.58*frames.aspect) return false;
 const center={x:(Math.max(...xs)+Math.min(...xs))/2,y:(Math.max(...ys)+Math.min(...ys))/2};
 const angles=points.map(p=>Math.atan2(p.y-center.y,p.x-center.x));
 let rotation=0, travel=0;
 for(let i=1;i<angles.length;i++){
   const change=Math.atan2(Math.sin(angles[i]-angles[i-1]),Math.cos(angles[i]-angles[i-1]));
   if(Math.abs(change)>1.25) continue;
   rotation+=change;
   travel+=Math.abs(change);
 }
 return Math.abs(rotation)>4.8 && Math.abs(rotation)/travel>0.68;
}
// Thumb up (YES) / thumb down (NO): one hand, four fingers folded, the thumb
// clearly pointing up or down. Must hold for most of the last ~1 second.
function thumbPose(hand) {
  const scale = distance(hand[0], hand[9]);
  if (scale < 0.02) return null;
  const folded = [5, 9, 13, 17].filter(base => {
    const tip = hand[base + 3], mcp = hand[base];
    return distance(tip, hand[0]) < distance(mcp, hand[0]) * 1.25; // fingertip curled back toward the palm
  }).length;
  if (folded < 4 || straight(hand, 1) < 0.85) return null;      // thumb must be straight
  const dy = (hand[4].y - hand[2].y) / scale;                  // thumb direction (image y grows downward)
  const dx = Math.abs(hand[4].x - hand[2].x) / scale;
  if (dy < -0.55 && dx < 0.6) return 'yes';
  if (dy > 0.55 && dx < 0.6) return 'no';
  return null;
}
function thumbSignal(frames) {
  const recent = frames.slice(-25);                            // about the last second
  if (recent.length < 10) return null;
  const votes = { yes: 0, no: 0 };
  for (const hands of recent) if (hands.length === 1) { const v = thumbPose(hands[0]); if (v) votes[v]++; }
  if (votes.yes >= recent.length * 0.6) return 'yes';
  if (votes.no >= recent.length * 0.6) return 'no';
  return null;
}

// The three built-in "agreed" signs of the prototype: YES, NO, PAIN.
// (dizzySignal is kept for later but is not part of the built-in set.)
export const BUILT_IN = ['yes', 'no', 'pain'];
export function recognize(rawFrames,aspect=1) {
 const frames=rawFrames.map(hands=>hands.map(hand=>hand.map(({x,y})=>({x,y:y*aspect}))));
 frames.aspect=aspect;
 const thumb=thumbSignal(frames);
 if(thumb) return thumb;
 if(painSignal(frames)) return 'pain';
 return null;
}
