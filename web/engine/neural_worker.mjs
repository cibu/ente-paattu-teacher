// Streaming neural vocal separator + pitch tracker running inside a module Web Worker.
// Pipeline: arbitrary input rate -> 44.1 kHz stereo (Lanczos-3) -> Spleeter vocals fp16
// (4096-pt periodic-Hann STFT, hop 1024, center=false, MIT) -> masked mono vocal ->
// 16 kHz windowed-sinc decimation -> SwiftF0 (MIT, hop 256) -> canonical 10 ms frame stream,
// plus steady-drone 4-harmonic bass cues (>= 0.70 s hold) read directly off the residual spectrum.
import * as ort from '../vendor/ort/ort.wasm.min.mjs';

const TARGET_SR = 44100;
const F0_SR = 16000;
const F0_HOP = 256;
const N_FFT = 4096;
const HALF_FFT = N_FFT >> 1;
const HOP = 1024;
const SP_FRAMES = 512;
const SP_BINS = 1024;
const C2_HZ = 65.40639132514966;
const MASK_POWER = 2;
const F0_CONF_THR = 0.55;
const MIX_RMS_FLOOR = 0.008;
const CACHE_NAME = 'paattu-neural-v1';

// Every sliding window stays <= 9.8 s (< 512 STFT frames = 11.96 s), fitting in one Spleeter pass.
const HALO_LEFT = Math.round(4.5 * TARGET_SR);
const HALO_RIGHT = Math.round(0.8 * TARGET_SR);
const FIRST_TRIGGER = Math.round(3.8 * TARGET_SR);
const STRIDE = Math.round(4.5 * TARGET_SR);
const MAX_PENDING_SAMPLES = Math.round(18.0 * TARGET_SR);

const BIN_HZ = TARGET_SR / N_FFT;
const BASS_K_LO = Math.max(2, Math.floor(55 / BIN_HZ));
const BASS_K_HI = Math.min(SP_BINS - 2, Math.ceil(620 / BIN_HZ));
const BASS_SPAN = BASS_K_HI - BASS_K_LO + 3;
const BASS_OFF = 36;
const BASS_BINS = 280;
const BASS_HOLD_FRAMES = Math.round(0.70 / (HOP / TARGET_SR));
const LOGH4 = [0, 0, 120 * Math.log2(2), 120 * Math.log2(3), 120 * Math.log2(4)];

// Periodic Hann window matching TensorFlow tf.signal.hann_window used by Spleeter.
const WIN = new Float32Array(N_FFT);
const WIN2 = new Float32Array(N_FFT);
for (let i = 0; i < N_FFT; i++) {
  const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / N_FFT));
  WIN[i] = w;
  WIN2[i] = w * w;
}

// Precomputed radix-2 twiddle tables for N_FFT = 4096.
const FFT_REV = new Uint16Array(N_FFT);
const FFT_COS = new Float32Array(HALF_FFT);
const FFT_SIN = new Float32Array(HALF_FFT);
for (let i = 0; i < N_FFT; i++) {
  let r = 0;
  for (let b = 0; b < 12; b++) r = (r << 1) | ((i >> b) & 1);
  FFT_REV[i] = r;
}
for (let k = 0; k < HALF_FFT; k++) {
  const a = (2 * Math.PI * k) / N_FFT;
  FFT_COS[k] = Math.cos(a);
  FFT_SIN[k] = -Math.sin(a);
}

function fftInPlace(re, im, inverse) {
  for (let i = 0; i < N_FFT; i++) {
    const j = FFT_REV[i];
    if (i < j) {
      let tmp = re[i]; re[i] = re[j]; re[j] = tmp;
      tmp = im[i]; im[i] = im[j]; im[j] = tmp;
    }
  }
  const sign = inverse ? -1 : 1;
  for (let len = 2, step = HALF_FFT; len <= N_FFT; len <<= 1, step >>= 1) {
    const half = len >> 1;
    for (let i = 0; i < N_FFT; i += len) {
      for (let j = 0, k = 0; j < half; j++, k += step) {
        const a = i + j;
        const b = a + half;
        const wr = FFT_COS[k];
        const wi = sign * FFT_SIN[k];
        const vr = re[b] * wr - im[b] * wi;
        const vi = re[b] * wi + im[b] * wr;
        re[b] = re[a] - vr;
        im[b] = im[a] - vi;
        re[a] += vr;
        im[a] += vi;
      }
    }
  }
  if (inverse) {
    const invN = 1 / N_FFT;
    for (let i = 0; i < N_FFT; i++) re[i] *= invN;
  }
}

const fftRe = new Float32Array(N_FFT);
const fftIm = new Float32Array(N_FFT);
const spInput = new Float32Array(2 * SP_FRAMES * SP_BINS);
const fminData = new Float32Array([75.0]);
const fmaxData = new Float32Array([950.0]);
const bassSal = new Float32Array(BASS_BINS);

function sinc(x) {
  if (Math.abs(x) < 1e-7) return 1;
  const px = Math.PI * x;
  return Math.sin(px) / px;
}

function resampleBlockLanczos(src, inRate, outRate) {
  if (inRate === outRate) return src.slice();
  const ratio = inRate / outRate;
  const outLen = Math.max(1, Math.round(src.length / ratio));
  const out = new Float32Array(outLen);
  const cutoff = ratio > 1 ? 0.45 / ratio * 2 : 1.0;
  const radius = ratio > 1 ? Math.min(8, Math.ceil(3 * ratio)) : 3;
  const n = src.length;
  for (let i = 0; i < outLen; i++) {
    const center = i * ratio;
    const k0 = Math.max(0, Math.floor(center) - radius);
    const k1 = Math.min(n - 1, Math.ceil(center) + radius);
    let acc = 0;
    let wSum = 0;
    for (let k = k0; k <= k1; k++) {
      const d = center - k;
      const u = d / radius;
      if (Math.abs(u) >= 1) continue;
      const w = sinc(d * cutoff) * (0.5 + 0.5 * Math.cos(Math.PI * u));
      acc += src[k] * w;
      wSum += w;
    }
    out[i] = wSum > 1e-8 ? acc / wSum : 0;
  }
  return out;
}

function createStreamResampler(inRate, outRate) {
  if (inRate === outRate) {
    return { push: (src) => src };
  }
  const ratio = inRate / outRate;
  const cutoff = ratio > 1 ? 0.90 / ratio : 1.0;
  const radius = ratio > 1 ? Math.min(8, Math.ceil(3 * ratio)) : 3;
  let tail = new Float32Array(0);
  let nextPos = 0;
  return {
    push(src) {
      const comb = new Float32Array(tail.length + src.length);
      comb.set(tail, 0);
      comb.set(src, tail.length);
      const n = comb.length;
      const limit = n - radius - 1;
      if (limit <= nextPos) {
        tail = comb;
        return new Float32Array(0);
      }
      const count = Math.floor((limit - nextPos) / ratio) + 1;
      const out = new Float32Array(count);
      let pos = nextPos;
      for (let i = 0; i < count; i++, pos += ratio) {
        const k0 = Math.max(0, Math.floor(pos) - radius);
        const k1 = Math.min(n - 1, Math.ceil(pos) + radius);
        let acc = 0;
        let wSum = 0;
        for (let k = k0; k <= k1; k++) {
          const d = pos - k;
          const u = d / radius;
          if (Math.abs(u) >= 1) continue;
          const w = sinc(d * cutoff) * (0.5 + 0.5 * Math.cos(Math.PI * u));
          acc += comb[k] * w;
          wSum += w;
        }
        out[i] = wSum > 1e-8 ? acc / wSum : 0;
      }
      const keepFrom = Math.max(0, Math.floor(pos) - radius - 1);
      tail = comb.slice(keepFrom);
      nextPos = pos - keepFrom;
      return out;
    }
  };
}
function stftLowBand(samples, nf, outRe, outIm, magOut, magOffset) {
  const n = samples.length;
  for (let t = 0; t < nf; t++) {
    const s = t * HOP;
    for (let i = 0; i < N_FFT; i++) {
      fftRe[i] = (s + i < n ? samples[s + i] : 0) * WIN[i];
      fftIm[i] = 0;
    }
    fftInPlace(fftRe, fftIm, false);
    const base = t * SP_BINS;
    const mBase = magOffset + base;
    for (let k = 0; k < SP_BINS; k++) {
      const r = fftRe[k];
      const im = fftIm[k];
      outRe[base + k] = r;
      outIm[base + k] = im;
      magOut[mBase + k] = Math.hypot(r, im);
    }
  }
}

function istftLowBandMono(re, im, nf, outLen) {
  const total = (nf - 1) * HOP + N_FFT;
  const y = new Float32Array(total);
  const wSum = new Float32Array(total);
  for (let t = 0; t < nf; t++) {
    const base = t * SP_BINS;
    fftRe.fill(0);
    fftIm.fill(0);
    fftRe[0] = re[base];
    for (let k = 1; k < SP_BINS; k++) {
      const r = re[base + k];
      const v = im[base + k];
      fftRe[k] = r;
      fftIm[k] = v;
      fftRe[N_FFT - k] = r;
      fftIm[N_FFT - k] = -v;
    }
    fftInPlace(fftRe, fftIm, true);
    const s = t * HOP;
    for (let i = 0; i < N_FFT; i++) {
      y[s + i] += fftRe[i] * WIN[i];
      wSum[s + i] += WIN2[i];
    }
  }
  for (let i = 0; i < outLen; i++) {
    if (wSum[i] > 1e-8) y[i] /= wSum[i];
  }
  return y.subarray(0, outLen);
}

let vocSess = null;
let f0Sess = null;
let initPromise = null;

async function fetchCachedBytes(url) {
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(CACHE_NAME);
      const hit = await cache.match(url);
      if (hit && hit.ok) return new Uint8Array(await hit.arrayBuffer());
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status} fetching ${url}`);
      cache.put(url, resp.clone()).catch(() => {});
      return new Uint8Array(await resp.arrayBuffer());
    } catch (_) {
      // Cache Storage may be unavailable inside restricted WebViews; fetch directly.
    }
  }
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`HTTP ${resp.status} fetching ${url}`);
  return new Uint8Array(await resp.arrayBuffer());
}

async function ensureModelsLoaded() {
  if (vocSess && f0Sess) return;
  if (initPromise) return initPromise;
  initPromise = (async () => {
    ort.env.wasm.wasmPaths = new URL('../vendor/ort/', import.meta.url).href;
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.simd = true;
    ort.env.logLevel = 'error';
    const vocUrl = new URL('../models/spleeter_vocals_fp16.onnx', import.meta.url).href;
    const f0Url = new URL('../models/swift_f0.onnx', import.meta.url).href;
    const [vocBytes, f0Bytes] = await Promise.all([fetchCachedBytes(vocUrl), fetchCachedBytes(f0Url)]);
    const opts = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
    vocSess = await ort.InferenceSession.create(vocBytes, opts);
    f0Sess = await ort.InferenceSession.create(f0Bytes, opts);
    postMessage({ type: 'ready' });
  })().catch((err) => {
    initPromise = null;
    postMessage({ type: 'error', message: String(err && err.message || err) });
    throw err;
  });
  return initPromise;
}

// Per-session rolling 44.1 kHz stereo buffer & steady-drone tracker state.
let curSession = 0;
let resampL = createStreamResampler(TARGET_SR, TARGET_SR);
let resampR = createStreamResampler(TARGET_SR, TARGET_SR);
let bufL = new Float32Array(TARGET_SR * 16);
let bufR = new Float32Array(TARGET_SR * 16);
let bufStart = 0;         // absolute 44.1 kHz sample index of bufL[0]
let bufLen = 0;           // valid sample count currently in bufL/bufR
let commitPos = 0;        // next uncommitted absolute 44.1 kHz sample index
let nextFrame10 = 0;      // next canonical 10 ms frame index to emit
let vocRefRms = 0;        // slow session-level vocal loudness anchor (prevents interlude blow-up)
let bassLast = -999;
let bassRun = 0;
let bassLevel = 1e-6;
let nextBassFrame = 0;
let busy = false;
let flushWanted = false;

function resetSession(sessionId, sampleRate) {
  curSession = sessionId;
  const sr = sampleRate || TARGET_SR;
  resampL = createStreamResampler(sr, TARGET_SR);
  resampR = createStreamResampler(sr, TARGET_SR);
  bufStart = 0;
  bufLen = 0;
  commitPos = 0;
  nextFrame10 = 0;
  vocRefRms = 0;
  bassLast = -999;
  bassRun = 0;
  bassLevel = 1e-6;
  nextBassFrame = 0;
  flushWanted = false;
}

function appendStereo44(l44, r44) {
  const add = l44.length;
  if (bufLen + add > bufL.length) {
    const cap = Math.max(bufL.length * 2, bufLen + add);
    const nl = new Float32Array(cap);
    const nr = new Float32Array(cap);
    nl.set(bufL.subarray(0, bufLen));
    nr.set(bufR.subarray(0, bufLen));
    bufL = nl;
    bufR = nr;
  }
  bufL.set(l44, bufLen);
  bufR.set(r44, bufLen);
  bufLen += add;

  // Bound latency on slow CPUs while keeping HALO_LEFT of context before commitPos.
  const totalAbs = bufStart + bufLen;
  if (totalAbs - commitPos > MAX_PENDING_SAMPLES) {
    commitPos = totalAbs - STRIDE - HALO_RIGHT;
    nextFrame10 = Math.max(nextFrame10, Math.floor((commitPos / TARGET_SR) / 0.010));
    bassRun = 0;
  }
}

function trimBufferBefore(absSample) {
  const drop = Math.max(0, Math.min(bufLen, absSample - bufStart));
  if (drop >= TARGET_SR) {
    bufL.copyWithin(0, drop, bufLen);
    bufR.copyWithin(0, drop, bufLen);
    bufLen -= drop;
    bufStart += drop;
  }
}

function trackSteadyBassFrame(accMagRow, absFrameIdx, bassOut) {
  let mx = 0;
  for (let i = 0; i < BASS_SPAN; i++) {
    if (accMagRow[i] > mx) mx = accMagRow[i];
  }
  bassLevel = Math.max(bassLevel * 0.995, mx);
  if (mx < 0.06 * bassLevel) { bassRun = 0; return; }
  bassSal.fill(0);
  for (let i = 1; i < BASS_SPAN - 1; i++) {
    const v = accMagRow[i];
    if (v < 0.1 * mx || v <= accMagRow[i - 1] || v < accMagRow[i + 1]) continue;
    const l0 = Math.log(accMagRow[i - 1] + 1e-12);
    const l1 = Math.log(v + 1e-12);
    const l2 = Math.log(accMagRow[i + 1] + 1e-12);
    const den = l0 - 2 * l1 + l2;
    const delta = Math.abs(den) > 1e-9 ? Math.max(-0.5, Math.min(0.5, (0.5 * (l0 - l2)) / den)) : 0;
    const k = (BASS_K_LO - 1) + i + delta;
    const b = 120 * Math.log2((k * BIN_HZ) / C2_HZ) + BASS_OFF;
    for (let h = 1; h <= 4; h++) {
      const bi = Math.round(b - LOGH4[h]);
      if (bi < 2 || bi >= BASS_BINS - 2) continue;
      const w = v * Math.pow(0.75, h - 1);
      bassSal[bi] += w;
      bassSal[bi - 1] += w * 0.7;
      bassSal[bi + 1] += w * 0.7;
      bassSal[bi - 2] += w * 0.3;
      bassSal[bi + 2] += w * 0.3;
    }
  }
  let top = -1;
  let topV = 0;
  let total = 0;
  for (let b = 2; b < BASS_BINS - 2; b++) {
    total += bassSal[b];
    if (bassSal[b] > topV) { topV = bassSal[b]; top = b; }
  }
  if (top < 0 || topV < 6 * (total / BASS_BINS)) { bassRun = 0; return; }
  let d = top - bassLast;
  d -= 120 * Math.round(d / 120);
  bassRun = Math.abs(d) <= 3 ? bassRun + 1 : 1;
  bassLast = top;
  if (bassRun >= BASS_HOLD_FRAMES) {
    const pc = ((Math.round(top - BASS_OFF) % 120) + 120) % 120;
    const tSec = (absFrameIdx * HOP + HALF_FFT) / TARGET_SR;
    bassOut.push(pc, HOP / TARGET_SR, Math.round(tSec / 0.010));
  }
}

async function processWindow(sid, commitEndAbs) {
  const winStartAbs = Math.max(bufStart, commitPos - HALO_LEFT);
  const totalAbs = bufStart + bufLen;
  const maxWinEnd = winStartAbs + (SP_FRAMES - 1) * HOP + N_FFT;
  const winEndAbs = Math.min(totalAbs, maxWinEnd, commitEndAbs + HALO_RIGHT);
  const actualCommitEnd = Math.min(commitEndAbs, winEndAbs);
  const winLen = winEndAbs - winStartAbs;
  if (winLen < N_FFT || actualCommitEnd <= commitPos) return;

  const off = winStartAbs - bufStart;
  const winL = bufL.slice(off, off + winLen);
  const winR = bufR.slice(off, off + winLen);
  const rem = (winLen - N_FFT) % HOP;
  const padLen = rem === 0 ? winLen : winLen + (HOP - rem);
  const nf = Math.min(SP_FRAMES, 1 + (padLen - N_FFT) / HOP);

  const reL = new Float32Array(nf * SP_BINS);
  const imL = new Float32Array(nf * SP_BINS);
  const reR = new Float32Array(nf * SP_BINS);
  const imR = new Float32Array(nf * SP_BINS);
  spInput.fill(0);
  stftLowBand(winL, nf, reL, imL, spInput, 0);
  stftLowBand(winR, nf, reR, imR, spInput, SP_FRAMES * SP_BINS);

  const xTensor = new ort.Tensor('float32', spInput, [2, 1, SP_FRAMES, SP_BINS]);
  const res = await vocSess.run({ x: xTensor });
  const vocMag = res.y.data;
  if (sid !== curSession) {
    xTensor.dispose();
    res.y.dispose();
    return;
  }

  const outRe = new Float32Array(nf * SP_BINS);
  const outIm = new Float32Array(nf * SP_BINS);
  const bassOut = [];
  const accRow = new Float32Array(BASS_SPAN);
  const baseStftFrame = winStartAbs / HOP;
  const commitStartRel = commitPos - winStartAbs;
  const commitEndRel = actualCommitEnd - winStartAbs;
  const chStride = SP_FRAMES * SP_BINS;

  for (let t = 0; t < nf; t++) {
    const base = t * SP_BINS;
    const mBaseR = chStride + base;
    const centerSample = t * HOP + HALF_FFT;
    const absBassIdx = Math.round(baseStftFrame + t);
    const wantBass = centerSample >= commitStartRel && centerSample < commitEndRel && absBassIdx >= nextBassFrame;
    for (let k = 0; k < SP_BINS; k++) {
      const m0 = spInput[base + k];
      const m1 = spInput[mBaseR + k];
      const r0 = m0 > 1e-8 ? Math.min(1, Math.max(0, vocMag[base + k] / m0)) : 0;
      const r1 = m1 > 1e-8 ? Math.min(1, Math.max(0, vocMag[mBaseR + k] / m1)) : 0;
      const g0 = MASK_POWER === 2 ? r0 * r0 : r0;
      const g1 = MASK_POWER === 2 ? r1 * r1 : r1;
      outRe[base + k] = 0.5 * (reL[base + k] * g0 + reR[base + k] * g1);
      outIm[base + k] = 0.5 * (imL[base + k] * g0 + imR[base + k] * g1);
      if (wantBass && k >= BASS_K_LO - 1 && k <= BASS_K_HI + 1) {
        accRow[k - (BASS_K_LO - 1)] = 0.5 * (m0 * (1 - g0) + m1 * (1 - g1));
      }
    }
    if (wantBass) {
      nextBassFrame = absBassIdx + 1;
      trackSteadyBassFrame(accRow, absBassIdx, bassOut);
    }
  }
  xTensor.dispose();
  res.y.dispose();

  const voc44 = istftLowBandMono(outRe, outIm, nf, winLen);
  const voc16 = resampleBlockLanczos(voc44, TARGET_SR, F0_SR);
  const f0NfEst = Math.floor(voc16.length / F0_HOP);
  const commitF0Start = Math.max(0, Math.floor((commitStartRel / TARGET_SR) * F0_SR / F0_HOP));
  const commitF0End = Math.min(f0NfEst, Math.ceil((commitEndRel / TARGET_SR) * F0_SR / F0_HOP));

  // Measure unscaled frame RMS so silent/instrumental spans cannot be normalized up into vocal bleed.
  const frms = new Float32Array(Math.max(1, f0NfEst));
  const activeRms = [];
  for (let i = 0; i < f0NfEst; i++) {
    const s = Math.max(0, i * F0_HOP - F0_HOP);
    const e = Math.min(voc16.length, i * F0_HOP + F0_HOP);
    let ss = 0;
    for (let j = s; j < e; j++) ss += voc16[j] * voc16[j];
    const r = Math.sqrt(ss / Math.max(1, e - s));
    frms[i] = r;
    if (i >= commitF0Start && i < commitF0End && r > 0.0015) activeRms.push(r);
  }
  if (activeRms.length >= 8) {
    activeRms.sort((a, b) => a - b);
    const p85 = activeRms[Math.floor(activeRms.length * 0.85)];
    vocRefRms = vocRefRms > 0 ? Math.max(vocRefRms * 0.94, vocRefRms * 0.65 + p85 * 0.35) : p85;
  }
  const scale = 0.20 / Math.max(vocRefRms, 0.01);
  const norm16 = new Float32Array(voc16.length);
  for (let i = 0; i < voc16.length; i++) norm16[i] = voc16[i] * scale;

  const aTensor = new ort.Tensor('float32', norm16, [1, norm16.length]);
  const fminT = new ort.Tensor('float32', fminData, []);
  const fmaxT = new ort.Tensor('float32', fmaxData, []);
  const f0Res = await f0Sess.run({ audio: aTensor, fmin: fminT, fmax: fmaxT });
  if (sid !== curSession) {
    aTensor.dispose(); fminT.dispose(); fmaxT.dispose();
    f0Res.pitch.dispose(); f0Res.confidence.dispose();
    return;
  }
  const pitch = f0Res.pitch.data;
  const conf = f0Res.confidence.data;
  const pLen = pitch.length;
  const rmsThr = Math.max(0.0025, 0.22 * vocRefRms);
  const winStartSec = winStartAbs / TARGET_SR;
  const commitEndSec = actualCommitEnd / TARGET_SR;
  const framesOut = [];
  const mixHalf = Math.round(0.015 * TARGET_SR);

  while (nextFrame10 * 0.010 < commitEndSec) {
    const tSec = nextFrame10 * 0.010;
    const tRel = tSec - winStartSec;
    const fi = Math.max(0, Math.min(pLen - 1, Math.round((tRel * F0_SR) / F0_HOP)));
    const pHz = Number(pitch[fi]);
    const cf = Number(conf[fi]);
    const voiced = cf >= F0_CONF_THR && (fi < frms.length ? frms[fi] >= rmsThr : false) && pHz >= 75 && pHz <= 950;
    const bin10c = voiced ? 120 * Math.log2(pHz / C2_HZ) : -1;

    const cIdx = Math.round(tRel * TARGET_SR);
    const ms = Math.max(0, cIdx - mixHalf);
    const me = Math.min(winLen, cIdx + mixHalf);
    let mss = 0;
    let cnt = 0;
    for (let j = ms; j < me; j += 4) {
      const v = 0.5 * (winL[j] + winR[j]);
      mss += v * v;
      cnt++;
    }
    const isLoud = cnt > 0 && Math.sqrt(mss / cnt) >= MIX_RMS_FLOOR ? 1 : 0;
    framesOut.push(nextFrame10, bin10c, voiced ? cf : 0, isLoud);
    nextFrame10++;
  }

  aTensor.dispose(); fminT.dispose(); fmaxT.dispose();
  f0Res.pitch.dispose(); f0Res.confidence.dispose();

  commitPos = actualCommitEnd;
  trimBufferBefore(commitPos - HALO_LEFT);

  if (framesOut.length > 0 || bassOut.length > 0) {
    const fArr = new Float32Array(framesOut);
    const bArr = new Float32Array(bassOut);
    postMessage({ type: 'chunk', sessionId: sid, frames: fArr, bass: bArr }, [fArr.buffer, bArr.buffer]);
  }
}

async function pump() {
  if (busy || !vocSess || !f0Sess) return;
  busy = true;
  try {
    while (true) {
      const sid = curSession;
      const totalAbs = bufStart + bufLen;
      const readyEnd = flushWanted ? totalAbs : (totalAbs - HALO_RIGHT);
      const needed = commitPos === 0 ? (FIRST_TRIGGER - HALO_RIGHT) : STRIDE;
      if (readyEnd - commitPos < needed && !(flushWanted && totalAbs - commitPos >= HOP * 4)) {
        if (flushWanted) {
          flushWanted = false;
          postMessage({ type: 'flushed', sessionId: sid });
        }
        break;
      }
      const maxStepEnd = commitPos + STRIDE;
      const targetEnd = flushWanted ? Math.min(totalAbs, maxStepEnd) : Math.min(readyEnd, maxStepEnd);
      await processWindow(sid, targetEnd);
      if (sid !== curSession) continue;
    }
  } catch (err) {
    postMessage({ type: 'error', message: String(err && err.message || err) });
  } finally {
    busy = false;
  }
}

self.onmessage = (e) => {
  const msg = e.data;
  if (!msg) return;
  if (msg.type === 'start') {
    resetSession(msg.sessionId, msg.sampleRate);
    ensureModelsLoaded().then(() => pump()).catch(() => {});
  } else if (msg.type === 'pcm') {
    if (msg.sessionId !== curSession) return;
    const l44 = resampL.push(msg.left);
    const r44 = msg.right ? resampR.push(msg.right) : l44;
    if (l44.length > 0) {
      const m = Math.min(l44.length, r44.length);
      appendStereo44(l44.subarray(0, m), r44.subarray(0, m));
      pump();
    }
  } else if (msg.type === 'flush') {
    if (msg.sessionId !== curSession) return;
    flushWanted = true;
    pump();
  } else if (msg.type === 'stop') {
    curSession++;
    bufLen = 0;
    flushWanted = false;
  }
};
