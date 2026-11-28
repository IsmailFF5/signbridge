import { recognize } from './signs.mjs';
const $ = id => document.getElementById(id);
const video = $('video'), stage = $('step'), capture = $('capture');
const choices = {pain:['Pain','✹'], dizzy:['Dizziness','↻'], nausea:['Feeling like vomiting','🤢']};
const body = [
 ['head','Head','<circle cx="100" cy="29" r="20"/>'],
 ['chest','Chest','<rect x="67" y="52" width="66" height="48" rx="13"/>'],
 ['abdomen','Abdomen','<rect x="69" y="102" width="62" height="39" rx="10"/>'],
 ['right arm','Right arm','<rect x="31" y="57" width="33" height="83" rx="16"/>'],
 ['left arm','Left arm','<rect x="136" y="57" width="33" height="83" rx="16"/>'],
 ['right thigh','Right thigh','<rect x="66" y="144" width="32" height="49" rx="10"/>'],
 ['left thigh','Left thigh','<rect x="102" y="144" width="32" height="49" rx="10"/>'],
 ['right knee','Right knee','<rect x="66" y="196" width="32" height="30" rx="9"/>'],
 ['left knee','Left knee','<rect x="102" y="196" width="32" height="30" rx="9"/>'],
 ['right lower leg','Right lower leg','<rect x="66" y="229" width="32" height="49" rx="11"/>'],
 ['left lower leg','Left lower leg','<rect x="102" y="229" width="32" height="49" rx="11"/>']
];
let symptom, region, stream, mode = 'environment', generation = 0, modelPromise;
function render(title, content, controls = []) {
 stage.replaceChildren();
 const heading = document.createElement('h2');
 heading.textContent = title;
 stage.append(heading);
 stage.insertAdjacentHTML('beforeend', content);
 const actions = document.createElement('div');
 actions.className = 'actions';
 for (const [label, action] of controls) {
   const button = document.createElement('button');
   button.textContent = label;
   button.onclick = action;
   if (actions.children.length) button.className = 'quiet';
   actions.append(button);
 }
 stage.append(actions);
}
function stopCamera() {
 generation++;
 stream?.getTracks().forEach(track => track.stop());
 stream = null;
 video.srcObject = null;
 capture.hidden = true;
 $('scan').disabled = $('flip').disabled = true;
}
function pictures() {
 stopCamera();
 render('How do you feel?', '<p>Choose a picture together.</p><div class="choices"></div>', [['Unclear', () => summary()]]);
 for (const [key,[label,symbol]] of Object.entries(choices)) {
   const button = document.createElement('button');
   button.className = 'choice';
   button.innerHTML = '<span class="symbol" aria-hidden="true">'+symbol+'</span>'+label;
   button.onclick = () => review(key, pictures);
   stage.querySelector('.choices').append(button);
 }
}
function review(key, change) {
 stopCamera();
 render('Is this what you mean?', '<p><span class="symbol" aria-hidden="true">'+choices[key][1]+'</span><strong>'+choices[key][0]+'</strong></p>',
 [['Confirm', () => { symptom = key; region = undefined; if (key === 'pain') map(); else summary(); }], ['Change', change], ['Unclear', () => summary()]]);
}
function figure(selectable) {
 return '<svg class="body" viewBox="0 0 200 285" aria-label="Front view of patient body map">'+body.map(([id,label,shape]) =>
 '<g class="region'+(id===region?' selected':'')+'" data-region="'+id+'" '+(selectable?'role="button" tabindex="0" aria-label="'+label+'"':'')+'>'+shape+'</g>').join('')+'</svg>';
}
function map() {
 render('Where does it hurt?', '<p>Tap the spot that hurts. Left and right refer to the patient.</p>'+figure(true)+'<p><strong>'+(region || 'No area selected')+'</strong></p>',
 [['Confirm location', () => summary()], ['Location unclear', () => { region = undefined; summary(); }], ['Change symptom', pictures]]);
 stage.querySelector('.actions button').disabled = !region;
 for (const target of stage.querySelectorAll('[data-region]')) {
   const pick = () => { region = target.dataset.region; map(); [...stage.querySelectorAll('[data-region]')].find(node => node.dataset.region === region)?.focus(); };
   target.onclick = pick;
   target.onkeydown = event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pick(); } };
 }
}
function summary(answer) {
 const label = symptom ? choices[symptom][0].toLowerCase() : '';
 const message = symptom ? 'Patient indicated '+label+(region?' in the '+region:'')+'.' : 'Symptom unclear.';
 const timing = answer ? '<p><strong>Happening now?</strong> '+answer+'</p>' : '';
 const controls = [['New patient',reset],['Change symptom',pictures]];
 if (symptom && !answer) controls.unshift(['Ask if happening now', followUp]);
 if (region) controls.push(['Change location',map]);
 render('Doctor summary','<p><strong>'+message+'</strong></p>'+(region?figure(false):'')+timing,controls);
}
function followUp() {
 render('Are you feeling this now?', '<p><span class="symbol" aria-hidden="true">'+choices[symptom][1]+'</span>'+choices[symptom][0]+'</p>',
 [['✓ Yes',()=>summary('Yes')],['✕ No',()=>summary('No')],['Unclear',()=>summary('Unclear')],['Back',()=>summary()]]);
}
function reset() {
 stopCamera(); mode = 'environment'; symptom = region = undefined;
 render('Choose how to answer','<p>Show a sign to the camera or choose a picture together.</p>');
}
async function openCamera(nextMode = mode) {
 stopCamera();
 const token = generation;
 capture.hidden = false;
 $('cameraStatus').textContent = 'Opening camera…';
 try {
   const next = await navigator.mediaDevices.getUserMedia({video:{facingMode:{exact:nextMode},width:{ideal:640},height:{ideal:480}},audio:false});
   if (token !== generation) { next.getTracks().forEach(track=>track.stop()); return; }
   stream = next;
   video.srcObject = stream;
   await video.play();
   if (token !== generation) return;
   mode = nextMode;
   $('cameraStatus').textContent = mode === 'environment' ? 'Rear camera ready' : 'Front camera ready';
   $('flip').textContent = mode === 'environment' ? 'Use front camera' : 'Use rear camera';
   $('scan').disabled = $('flip').disabled = false;
 } catch {
   if (token !== generation) return;
   stopCamera();
   capture.hidden = false;
   $('cameraStatus').textContent = 'Camera unavailable. Check Safari camera permission or use pictures.';
   $('flip').textContent = nextMode === 'environment' ? 'Try front camera' : 'Try rear camera';
   $('flip').onclick = () => openCamera(nextMode === 'environment' ? 'user' : 'environment');
   $('flip').disabled = false;
   return;
 }
 $('flip').onclick = () => openCamera(mode === 'environment' ? 'user' : 'environment');
}
async function loadModel() {
 const cdn = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32';
 const {FilesetResolver,HandLandmarker} = await import(cdn + '/vision_bundle.mjs');
 const files = await FilesetResolver.forVisionTasks(cdn + '/wasm');
 return HandLandmarker.createFromOptions(files, {baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},runningMode:'VIDEO',numHands:2});
}
async function scan() {
 const token = generation;
 $('scan').disabled = $('flip').disabled = true;
 $('cameraStatus').textContent = 'Loading hand tracking…';
 try {
   modelPromise ??= loadModel().catch(error => {modelPromise = undefined; throw error;});
   const model = await modelPromise;
   if (token !== generation) return;
   const frames = [];
   const started = performance.now();
   let lastFrame = -1, trackedFrames = 0, result = null;
   while (performance.now() - started < 6500) {
     await new Promise(resolve => setTimeout(resolve, 35));
     if (token !== generation) return;
     if (video.readyState < 2 || video.currentTime === lastFrame) continue;
     lastFrame = video.currentTime;
     const time = performance.now();
     const hands = model.detectForVideo(video, time).landmarks;
     if (hands.length) trackedFrames++;
     frames.push({time, hands});
     while (frames.length && time - frames[0].time > 4200) frames.shift();
     const count = hands.length;
     $('cameraStatus').textContent = count
       ? count + (count === 1 ? ' hand tracked' : ' hands tracked') + ' · Keep repeating the sign'
       : 'No hands in view · Keep your hands in the frame';
     if (frames.length >= 12) {
       result = recognize(frames.map(frame => frame.hands), video.videoHeight / video.videoWidth);
       if (result) break;
     }
   }
   if (result) review(result, openCamera);
   else {
     stopCamera();
     const hint = trackedFrames < 8
       ? 'Too few frames had visible hands. Try better lighting and keep your hands in frame, or use pictures.'
       : 'Hands were tracked, but the motion did not match. Try repeating it or use pictures.';
     render('Sign not recognized','<p>'+hint+'</p>', [['Use pictures',pictures],['Try again',openCamera]]);
   }
 } catch {
   if (token !== generation) return;
   $('cameraStatus').textContent = 'Hand tracking could not load. Try again or use pictures.';
   $('scan').disabled = $('flip').disabled = false;
 }
}
$('camera').onclick = () => openCamera();
$('pictures').onclick = pictures;
$('reset').onclick = reset;
$('scan').onclick = scan;
window.addEventListener('pagehide',stopCamera);
