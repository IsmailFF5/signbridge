// QR codes: draw one (login card, share code) and scan one with the camera.
const LIBS = {
  qrcode: 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js',
  jsQR: 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'
};
const loaded = {};
function lib(name) {
  return loaded[name] ??= new Promise((resolve, reject) => {
    if (window[name]) return resolve(window[name]);
    const s = document.createElement('script');
    s.src = LIBS[name];
    s.onload = () => (window[name] ? resolve(window[name]) : reject(new Error(name + ' did not load')));
    s.onerror = () => { delete loaded[name]; reject(new Error('Could not load ' + name + ' (internet needed the first time)')); };
    document.head.append(s);
  });
}

// Returns an <svg> string for `text`.
export async function qrSvg(text, cell = 6) {
  const qrcode = await lib('qrcode');
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  return qr.createSvgTag({ cellSize: cell, margin: 2, scalable: true });
}

// Opens the camera inside `box`, resolves with the first QR text found.
// Call the returned stop() to cancel.
export function scanQr(box) {
  let stream, raf, stopped = false;
  const stop = () => { stopped = true; cancelAnimationFrame(raf); stream?.getTracks().forEach(t => t.stop()); };
  const result = (async () => {
    const jsQR = await lib('jsQR');
    box.innerHTML = '<div class="scan"><video playsinline muted></video><i class="scan-frame"></i></div><p class="note scan-status">Point the camera at the card</p>';
    const video = box.querySelector('video');
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    if (stopped) { stop(); throw new Error('cancelled'); }
    video.srcObject = stream;
    await video.play();
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
    return new Promise((resolve, reject) => {
      const tick = () => {
        if (stopped) return reject(new Error('cancelled'));
        if (video.readyState >= 2) {
          canvas.width = video.videoWidth; canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0);
          const code = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
          if (code?.data) { stop(); return resolve(code.data); }
        }
        raf = requestAnimationFrame(tick);
      };
      tick();
    });
  })();
  return { result, stop };
}
