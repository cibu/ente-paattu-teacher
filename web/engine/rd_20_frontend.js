      const RD_FFT_TABLES = new Map();
      function rdFftTables(n) {
        let t = RD_FFT_TABLES.get(n);
        if (!t) {
          const bits = Math.round(Math.log2(n));
          const rev = new Uint32Array(n);
          for (let i = 0; i < n; i++) {
            let r = 0;
            for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
            rev[i] = r;
          }
          const cos = new Float64Array(n >> 1);
          const sin = new Float64Array(n >> 1);
          for (let k = 0; k < (n >> 1); k++) {
            cos[k] = Math.cos((2 * Math.PI * k) / n);
            sin[k] = -Math.sin((2 * Math.PI * k) / n);
          }
          t = { rev, cos, sin };
          RD_FFT_TABLES.set(n, t);
        }
        return t;
      }

      /**
       * In-place radix-2 FFT (length must be a power of two) with cached twiddle tables.
       */
      function fftRadix2(re, im) {
        const n = re.length;
        const t = rdFftTables(n);
        const rev = t.rev, cos = t.cos, sin = t.sin;
        for (let i = 0; i < n; i++) {
          const j = rev[i];
          if (i < j) {
            let tmp = re[i]; re[i] = re[j]; re[j] = tmp;
            tmp = im[i]; im[i] = im[j]; im[j] = tmp;
          }
        }
        for (let len = 2, step = n >> 1; len <= n; len <<= 1, step >>= 1) {
          const half = len >> 1;
          for (let i = 0; i < n; i += len) {
            for (let j = 0, k = 0; j < half; j++, k += step) {
              const a = i + j;
              const b = a + half;
              const wr = cos[k], wi = sin[k];
              const vr = re[b] * wr - im[b] * wi;
              const vi = re[b] * wi + im[b] * wr;
              re[b] = re[a] - vr;
              im[b] = im[a] - vi;
              re[a] += vr;
              im[a] += vi;
            }
          }
        }
      }

      /** Median of the first `n` values of `buf` (reorders `buf`). */
      function rdMedianInPlace(buf, n) {
        for (let i = 1; i < n; i++) {
          const v = buf[i];
          let j = i - 1;
          while (j >= 0 && buf[j] > v) { buf[j + 1] = buf[j]; j--; }
          buf[j + 1] = v;
        }
        return buf[n >> 1];
      }

      /**
       * Streaming track-separation front end (V5). Feed it raw PCM with push(); it reports through `sink`:
       *   sink.onMelodyFrame(frameIndex, bin, salience, quality)  one decision per 10 ms hop for the vocal /
       *                                                           lead-melody track; bin is on the 10-cent
       *                                                           axis from C2, or -1 when nothing is sung;
       *                                                           quality (0..1) indicates vocal-likeness
       *   sink.onBass(pitchClass120, seconds, frame)              a steady low note (bass line, drone, tuned
       *                                                           drum) at the given frame: a clue for the tonic
       *   sink.onSpectrum(mag, rate, fftSize, dtSec, timeSec)     raw spectra for the thala detector
       *   sink.onLiveLead(freqHz, clarity)                        zero-lag lead pitch for the live plot
       *
       * Pipeline per frame:
       *   1. Time-averaged stereo centre extraction: combines instantaneous and ~320 ms smoothed
       *      mid/side power ratios so wide detuned pads cannot beat the mask during in-phase moments.
       *   2. Vibrato-tolerant harmonic / percussive median masking: 5-row (80 ms) time median with
       *      frequency-scaled local bin dilation (±0..3 bins) preserves moving vocal gamakas and
       *      vibrato under dense steady backing while still suppressing sharp drum transients.
       *   3. Multi-pitch salience with harmonic formant-richness & stereo-centre tracking per candidate.
       *   4. Contours: pitches are linked over time into contours, one per sounding source.
       *   5. Melody selection: suppresses sub-145 Hz low-formant bass lines and dead-flat pads/drones
       *      (audible = 0.15 < 0.25 gate) so vocal pauses and backing-only sections stay quiet.
       */
      function createRdFrontEnd(inputRate, stereo, sink) {
        const decim = Math.max(1, Math.round(inputRate / RD_ANALYSIS_RATE));
        const fs = inputRate / decim;
        const N = RD_WIN;
        const K = N >> 1;
        const hop = Math.max(32, Math.round(fs * 0.010));
        const hopSec = hop / fs;
        const binHz = fs / N;
        const frames = (sec) => Math.max(1, Math.round(sec / hopSec));

        // ---- Decimation low-pass (Hamming-windowed sinc) ----
        const taps = decim > 1 ? 16 * decim + 1 : 1;
        const fir = new Float32Array(taps);
        if (decim > 1) {
          const fc = 0.45 / decim;
          let sum = 0;
          for (let i = 0; i < taps; i++) {
            const m = i - (taps - 1) / 2;
            const sinc = m === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * m) / (Math.PI * m);
            fir[i] = sinc * (0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (taps - 1)));
            sum += fir[i];
          }
          for (let i = 0; i < taps; i++) fir[i] /= sum;
        } else {
          fir[0] = 1;
        }
        let inM = new Float32Array(16384);
        let inS = stereo ? new Float32Array(16384) : null;
        let inLen = 0;

        // ---- Decimated signal buffers ----
        const SIG_CAP = 16384;
        const sigM = new Float32Array(SIG_CAP);
        const sigS = stereo ? new Float32Array(SIG_CAP) : null;
        let sigLen = 0;
        let framePos = 0;
        let frameIdx = 0;

        // ---- Short-window STFT ----
        const hann = new Float32Array(N);
        for (let i = 0; i < N; i++) hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (N - 1)));
        const norm = 1 / (N * 0.25);
        const re = new Float64Array(N);
        const im = new Float64Array(N);
        const magM = new Float32Array(K);

        // ---- Stereo centre EMA (~0.90 s) + vibrato-tolerant HPSS median masking ----
        const kLo = Math.max(2, Math.floor(70 / binHz));
        const kHi = Math.min(K - 2, Math.ceil(5200 / binHz));
        const KH = kHi + 4;
        const emaM2 = stereo ? new Float32Array(KH) : null;
        const emaS2 = stereo ? new Float32Array(KH) : null;
        const stereoAlpha = 1 - Math.exp(-hopSec / 0.90);
        let stereoMidSum = 0;
        let stereoSideSum = 0;

        // 7-row (120 ms) time median sampled every 20 ms: kills drum & tabla strokes while
        // frequency-scaled ±1..3 bin dilation preserves moving vocal vibrato & gamaka ridges
        const DH = 6;                                // look-ahead (60 ms, even -> 7 rows: -6,-4,-2,0,+2,+4,+6)
        const LH = 2 * DH + 1;                       // 13 ring slots
        const LP2 = 2 * Math.max(2, Math.round(140 / binHz / 2)); // half width of frequency median (bins, even)
        const ring0 = [], ring1 = [], ring2 = [], ring3 = [], ringCtr = [];
        for (let i = 0; i < LH; i++) {
          ring0.push(new Float32Array(KH));
          ring1.push(new Float32Array(KH));
          ring2.push(new Float32Array(KH));
          ring3.push(new Float32Array(KH));
          ringCtr.push(stereo ? new Float32Array(KH) : null);
        }
        let ringHead = 0;
        let ringCount = 0;
        const medT = new Float32Array(7);
        const medF = new Float32Array(LP2 + 1);
        const harm = new Float32Array(KH);
        let curCtr = null;
        let energyAll = 0;
        let energyPerc = 0;

        // Precompute per-bin dilation radii for moving vocal partials:
        // 0 bins < 450 Hz, ±1 bin 450..1050 Hz, ±2 bins 1050..2200 Hz, ±3 bins > 2200 Hz
        const kDilFar = new Uint8Array(KH);
        const kDilNear = new Uint8Array(KH);
        for (let k = 0; k < KH; k++) {
          const f = k * binHz;
          const r = f < 450 ? 0 : (f < 1050 ? 1 : (f < 2200 ? 2 : 3));
          kDilFar[k] = r;
          kDilNear[k] = r > 0 ? Math.min(r, 2) : 0;
        }

        // Equal-loudness style weighting: bass is turned down, the 1-4 kHz voice band kept
        const eqw = new Float32Array(KH);
        for (let k = 0; k < KH; k++) {
          const f = k * binHz;
          eqw[k] = f < 1000 ? Math.pow(Math.max(f, 50) / 1000, 0.65) : (f <= 4000 ? 1 : 4000 / f);
        }

        // ---- Spectral peaks and multi-pitch salience ----
        const MAX_PEAKS = 48;
        const NH = 10;
        const HW = new Float32Array(NH + 1);
        const LOGH = new Float32Array(NH + 1);
        for (let h = 1; h <= NH; h++) {
          HW[h] = Math.pow(0.8, h - 1);
          LOGH[h] = 120 * Math.log2(h);
        }
        const TAP = new Float32Array(9);
        for (let d = -4; d <= 4; d++) TAP[d + 4] = Math.pow(Math.cos((d / 5) * Math.PI * 0.5), 2);
        const B_LO = Math.round(120 * Math.log2(82 / RD_C2_HZ));
        const B_HI = Math.min(RD_SAL_BINS - 6, Math.round(120 * Math.log2(1000 / RD_C2_HZ)));
        const MAX_CANDS = 5;
        const pkB = new Float32Array(256);
        const pkA = new Float32Array(256);
        const pkHz = new Float32Array(256);
        const pkC = new Float32Array(256);
        const resid = new Float32Array(256);
        const pkOrder = [];
        const sal = new Float32Array(RD_SAL_BINS + 16);
        const prevNear = new Uint8Array(RD_SAL_BINS);
        const candB = new Float32Array(MAX_CANDS);
        const candS = new Float32Array(MAX_CANDS);
        const candF = new Float32Array(MAX_CANDS);   // upper-harmonic (h>=3, >520 Hz) richness (0..1)
        const candH3 = new Float32Array(MAX_CANDS);  // harmonic h>=3 energy share at any frequency (0..1)
        const candC = new Float32Array(MAX_CANDS);   // smoothed stereo centre-ness (0..1)
        let levelRef = 1e-6;
        const levelDecay = Math.exp(-hopSec / 12);

        // ---- Contours and melody selection ----
        const MAX_GAP = frames(0.05);
        const MIN_LEN = frames(0.05);
        const LAG = frames(0.30);
        const W_SAL = frames(0.08);
        const W_STD = frames(0.30);
        const LONG_FLAT = frames(0.40);
        const MID_FLAT = frames(0.25);
        const W_DRONE_BACK = frames(0.90);
        const DRONE_FLAT = frames(1.10);
        let active = [];
        let recent = [];
        let nextContourId = 1;
        let chosenId = 0;
        let chosenBin = -1;
        let chosenAge = 1e9;
        let refScore = 0;
        let refCount = 0;
        let decided = -1;                            // last frame index reported to the sink

        // ---- Thala and bass taps ----
        const thalaStride = Math.max(1, Math.round(0.030 / hopSec));
        const longStride = Math.max(1, Math.round(0.050 / hopSec));
        const LN = RD_LONG_WIN;
        const hannL = new Float32Array(LN);
        for (let i = 0; i < LN; i++) hannL[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (LN - 1)));
        const reL = new Float64Array(LN);
        const imL = new Float64Array(LN);
        const binHzL = fs / LN;
        const kLoL = Math.max(2, Math.floor(50 / binHzL));
        const kHiL = Math.min((LN >> 1) - 2, Math.ceil(620 / binHzL));
        const magL = new Float32Array(kHiL + 2);
        const bassLagFrames = Math.round((LN - N) / 2 / hop);
        const BASS_OFF = 36;                         // bass salience axis starts 360 cents below C2
        const BASS_BINS = 280;
        const bassSal = new Float32Array(BASS_BINS);
        let bassLast = -100;
        let bassRun = 0;
        let bassLevel = 1e-6;

        function analyzeBass(start, frame) {
          for (let i = 0; i < LN; i++) { reL[i] = sigM[start + i] * hannL[i]; imL[i] = 0; }
          fftRadix2(reL, imL);
          let mx = 0;
          for (let k = kLoL - 1; k <= kHiL + 1; k++) {
            magL[k] = Math.sqrt(reL[k] * reL[k] + imL[k] * imL[k]);
            if (magL[k] > mx) mx = magL[k];
          }
          bassLevel = Math.max(bassLevel * 0.995, mx);
          if (mx < 0.05 * bassLevel) { bassRun = 0; return; }
          bassSal.fill(0);
          for (let k = kLoL; k <= kHiL; k++) {
            const v = magL[k];
            if (v < 0.1 * mx || v <= magL[k - 1] || v < magL[k + 1]) continue;
            const l0 = Math.log(magL[k - 1] + 1e-12), l1 = Math.log(v + 1e-12), l2 = Math.log(magL[k + 1] + 1e-12);
            const den = l0 - 2 * l1 + l2;
            const delta = Math.abs(den) > 1e-9 ? Math.max(-0.5, Math.min(0.5, (0.5 * (l0 - l2)) / den)) : 0;
            const b = 120 * Math.log2(((k + delta) * binHzL) / RD_C2_HZ) + BASS_OFF;
            for (let h = 1; h <= 4; h++) {
              const bi = Math.round(b - LOGH[h]);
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
          if (bassRun >= 3 && sink.onBass) {
            sink.onBass((((top - BASS_OFF) % 120) + 120) % 120, longStride * hopSec, frame);
          }
        }

        /** Adds (amount > 0) or removes (amount < 0) one spectral peak's harmonic-sum contribution. */
        function addPeakSalience(i, amount) {
          const pb = pkB[i];
          for (let h = 1; h <= NH; h++) {
            const b = pb - LOGH[h];
            if (b < B_LO - 4) break;
            if (b > B_HI + 4) continue;
            const bi = Math.round(b) - 4;
            const w = amount * HW[h];
            for (let d = 0; d < 9; d++) sal[bi + d] += w * TAP[d];
          }
        }

        /** Finds up to MAX_CANDS simultaneous pitches in the masked spectrum; returns their count. */
        function findPitches() {
          let vMax = 0;
          for (let k = kLo; k <= kHi; k++) {
            const v = harm[k] * eqw[k];
            if (v > vMax) vMax = v;
          }
          levelRef = Math.max(levelRef * levelDecay, vMax);
          if (vMax < 0.02 * levelRef) return 0;
          const thr = Math.max(0.012 * vMax, 0.003 * levelRef);
          let nPk = 0;
          let vPrev = harm[kLo - 1] * eqw[kLo - 1];
          let vCur = harm[kLo] * eqw[kLo];
          for (let k = kLo; k <= kHi && nPk < 256; k++) {
            const vNext = harm[k + 1] * eqw[k + 1];
            if (vCur > thr && vCur > vPrev && vCur >= vNext) {
              const l0 = Math.log(vPrev + 1e-12), l1 = Math.log(vCur + 1e-12), l2 = Math.log(vNext + 1e-12);
              const den = l0 - 2 * l1 + l2;
              const delta = Math.abs(den) > 1e-9 ? Math.max(-0.5, Math.min(0.5, (0.5 * (l0 - l2)) / den)) : 0;
              const fHz = (k + delta) * binHz;
              pkB[nPk] = 120 * Math.log2(fHz / RD_C2_HZ);
              pkA[nPk] = vCur;
              pkHz[nPk] = fHz;
              pkC[nPk] = curCtr ? curCtr[k] : 1;
              nPk++;
            }
            vPrev = vCur;
            vCur = vNext;
          }
          if (nPk < 2) return 0;
          pkOrder.length = 0;
          for (let i = 0; i < nPk; i++) pkOrder.push(i);
          if (nPk > MAX_PEAKS) {
            pkOrder.sort((x, y) => pkA[y] - pkA[x]);
            pkOrder.length = MAX_PEAKS;
          }
          sal.fill(0);
          for (let n = 0; n < pkOrder.length; n++) {
            const i = pkOrder[n];
            resid[i] = pkA[i];
            addPeakSalience(i, pkA[i]);
          }

          // Strongest pitch, cancel its partials, measure vocal formant & centre support, repeat
          let nCand = 0;
          let first = 0;
          const floor = 0.02 * levelRef;
          for (let it = 0; it < MAX_CANDS; it++) {
            let bBest = -1;
            let vBest = 0;
            for (let b = B_LO; b <= B_HI; b++) {
              const v = sal[b] * (prevNear[b] ? 1.18 : 1);
              if (v > vBest) { vBest = v; bBest = b; }
            }
            if (bBest < 0) break;
            const s = sal[bBest];
            if (it === 0) first = s;
            if (s < floor || s < 0.22 * first) break;
            const y0 = sal[bBest - 1], y2 = sal[bBest + 1];
            const den = y0 - 2 * s + y2;
            const bRef = bBest + (Math.abs(den) > 1e-12 ? Math.max(-0.5, Math.min(0.5, (0.5 * (y0 - y2)) / den)) : 0);
            let eLow = 0, eHi = 0, eH3 = 0, cSum = 0, cW = 0;
            for (let n = 0; n < pkOrder.length; n++) {
              const i = pkOrder[n];
              const off = pkB[i] - bRef;
              for (let h = 1; h <= NH; h++) {
                const e = off - LOGH[h];
                if (e < -3.5) break;
                if (e <= 3.5) {
                  const amp = resid[i];
                  if (h >= 3) eH3 += amp;
                  if (h >= 3 && pkHz[i] >= 520) eHi += amp;
                  else eLow += amp;
                  cSum += amp * pkC[i];
                  cW += amp;
                  addPeakSalience(i, -0.88 * amp);
                  resid[i] *= 0.12;
                  break;
                }
              }
            }
            candB[nCand] = bRef;
            candS[nCand] = s;
            const eTot = eLow + eHi;
            candF[nCand] = eTot > 1e-12 ? eHi / eTot : 0;
            candH3[nCand] = eTot > 1e-12 ? eH3 / eTot : 0;
            candC[nCand] = cW > 1e-12 ? cSum / cW : 1;
            nCand++;
          }
          prevNear.fill(0);
          for (let c = 0; c < nCand; c++) {
            const b0 = Math.round(candB[c]);
            for (let d = -6; d <= 6; d++) {
              const b = b0 + d;
              if (b >= 0 && b < RD_SAL_BINS) prevNear[b] = 1;
            }
          }
          return nCand;
        }

        function trackContours(fi, nCand) {
          for (let i = 0; i < active.length; i++) active[i].matched = false;
          for (let c = 0; c < nCand; c++) {
            const b = candB[c];
            let best = null;
            let bestD = 1e9;
            for (let i = 0; i < active.length; i++) {
              const ct = active[i];
              if (ct.matched) continue;
              const d = Math.abs(ct.lastBin - b);
              if (d <= 8.5 + 2 * ct.gap && d < bestD) { bestD = d; best = ct; }
            }
            if (best) {
              for (let g = best.last + 1; g < fi; g++) {
                best.bins.push(best.lastBin);
                best.sals.push(0);
                best.forms.push(best.forms[best.forms.length - 1]);
                best.h3s.push(best.h3s[best.h3s.length - 1]);
                best.ctrs.push(best.ctrs[best.ctrs.length - 1]);
              }
              best.bins.push(b);
              best.sals.push(candS[c]);
              best.forms.push(candF[c]);
              best.h3s.push(candH3[c]);
              best.ctrs.push(candC[c]);
              best.last = fi;
              best.lastBin = b;
              best.matched = true;
              best.gap = 0;
            } else {
              active.push({
                id: nextContourId++, start: fi, last: fi, lastBin: b,
                bins: [b], sals: [candS[c]], forms: [candF[c]], h3s: [candH3[c]], ctrs: [candC[c]],
                matched: true, gap: 0
              });
            }
          }
          for (let i = active.length - 1; i >= 0; i--) {
            const ct = active[i];
            if (ct.matched) continue;
            ct.gap++;
            if (ct.gap > MAX_GAP) {
              active.splice(i, 1);
              if (ct.last - ct.start + 1 >= MIN_LEN) recent.push(ct);
            }
          }
        }

        /** How strongly contour `ct` looks like the sung melody at frame `f` (0 = not at all). */
        function melodyScore(ct, f, out) {
          const len = ct.last - ct.start + 1;
          if (f < ct.start || f > ct.last || len < MIN_LEN) return 0;
          const i = f - ct.start;
          let i0 = Math.max(0, i - W_SAL);
          let i1 = Math.min(len - 1, i + W_SAL);
          let sSum = 0, fSum = 0, h3Sum = 0, cSum = 0;
          const salN = i1 - i0 + 1;
          for (let j = i0; j <= i1; j++) {
            sSum += ct.sals[j];
            fSum += ct.forms[j];
            h3Sum += ct.h3s[j];
            cSum += ct.ctrs[j];
          }
          const sLoc = sSum / salN;
          const fLoc = fSum / salN;
          const h3Loc = h3Sum / salN;
          const cLoc = cSum / salN;

          i0 = Math.max(0, i - W_STD);
          i1 = Math.min(len - 1, i + W_STD);
          let mean = 0;
          for (let j = i0; j <= i1; j++) mean += ct.bins[j];
          const span = i1 - i0 + 1;
          mean /= span;
          let varSum = 0;
          for (let j = i0; j <= i1; j++) { const d = ct.bins[j] - mean; varSum += d * d; }
          const sd = Math.sqrt(varSum / span);

          // A singing voice is rarely dead flat unless holding a bright centred karvai swara;
          // dead-flat low-brightness or off-centre stereo pads/drones are marked down sharply.
          let voice = 1.0;
          let audible = 1.0;
          if (span >= LONG_FLAT && sd < 0.5) {
            voice = 0.30;
            audible = 0.50;
            const k0 = Math.max(0, i - W_DRONE_BACK);
            const kSpan = i1 - k0 + 1;
            if (kSpan >= DRONE_FLAT) {
              let m2 = 0;
              for (let j = k0; j <= i1; j++) m2 += ct.bins[j];
              m2 /= kSpan;
              let v2 = 0;
              for (let j = k0; j <= i1; j++) { const d = ct.bins[j] - m2; v2 += d * d; }
              if (Math.sqrt(v2 / kSpan) < 0.5) {
                voice = 0.25;
                audible = (stereo && (cLoc < 0.55 || h3Loc < 0.25)) ? 0.15 : 0.30;
              }
            }
          } else if (span >= MID_FLAT && sd < 0.8) {
            voice = 0.55;
            audible = 0.70;
          } else if (sd < 1.2) {
            voice = 0.85;
          }

          const bin = ct.bins[i];
          const hz = RD_C2_HZ * Math.pow(2, bin / 120);
          // Backing-instrument signatures (do not fire on real vocals, violin, veena, or flute melodies):
          //   1. Bass guitar: < 145 Hz with almost no energy above 520 Hz (fLoc < 0.16)
          //   2. Tuned drum / tabla stroke (in stereo mixes): short (<= 200 ms) and <= 2 harmonics (h3Loc < 0.04)
          //   3. Wide stereo chord pad: low time-averaged centre-ness (cLoc < 0.35) AND sparse harmonics (h3Loc < 0.18)
          const isBassInstrument = hz < 145 && fLoc < 0.16;
          const isTunedDrum = stereo && len <= frames(0.22) && h3Loc < 0.04;
          const isWidePad = stereo && cLoc < 0.38 && h3Loc < 0.20;
          let suppress = false;
          if (isBassInstrument) {
            voice *= 0.12;
            audible *= 0.15;
            suppress = stereo;
          }
          if (isTunedDrum) {
            voice *= 0.15;
            audible *= 0.15;
            suppress = true;
          }
          if (isWidePad) {
            voice *= 0.20;
            audible *= 0.15;
            suppress = true;
          } else if (stereo && cLoc < 0.30) {
            const ctrGain = 0.25 + 2.0 * cLoc;
            voice *= ctrGain;
            audible *= ctrGain;
          }

          const range = hz < 110 ? 0.5 : (hz < 140 ? 0.8 : (hz <= 850 ? 1.0 : 0.8));
          let cont = 1.0;
          if (chosenBin >= 0 && chosenAge < 50) {
            const d = Math.abs(bin - chosenBin);
            cont = d <= 20 ? 1.15 : (d <= 70 ? 1.0 : (d <= 125 ? 0.9 : 0.8));
          }
          const stay = ct.id === chosenId ? 1.2 : 1.0;
          // Quality (0..1): high for vocals/melodic instruments, low for pads/drums/bass
          const harmQ = stereo ? Math.min(1.0, 0.20 + 3.2 * h3Loc) : 1.0;
          const ctrQ = stereo ? Math.min(1.0, 0.15 + 1.15 * cLoc) : 1.0;
          const dynQ = Math.min(1.0, audible);
          out.sal = sLoc;
          out.bin = bin;
          out.voice = audible;
          out.suppress = suppress;
          out.quality = Math.max(0.05, Math.min(1.0, dynQ * harmQ * ctrQ * (isBassInstrument ? 0.25 : 1.0)));
          return sLoc * voice * range * cont * stay;
        }

        const scoreOut = { sal: 0, bin: -1, voice: 1, quality: 1, suppress: false };
        function decideFrame(f) {
          let best = null;
          let bestScore = 0;
          let bestSal = 0;
          let bestBin = -1;
          let bestVoice = 1;
          let bestQuality = 1;
          let bestSuppress = false;
          for (let pass = 0; pass < 2; pass++) {
            const list = pass === 0 ? active : recent;
            for (let i = 0; i < list.length; i++) {
              const sc = melodyScore(list[i], f, scoreOut);
              if (sc > bestScore) {
                bestScore = sc;
                best = list[i];
                bestSal = scoreOut.sal;
                bestBin = scoreOut.bin;
                bestVoice = scoreOut.voice;
                bestQuality = scoreOut.quality;
                bestSuppress = scoreOut.suppress;
              }
            }
          }
          // Suppress explicit backing artifacts (wide pads, tuned drums, stereo bass) unconditionally,
          // and gate out quiet dead-flat drones under a louder singing voice.
          let voiced = !!best;
          if (voiced && bestSuppress) voiced = false;
          if (voiced && refCount >= 30 && bestSal * bestVoice < 0.25 * refScore) voiced = false;
          if (voiced) {
            if (bestQuality >= 0.40) {
              if (refCount < 30) refScore = (refScore * refCount + bestSal) / (refCount + 1);
              else refScore += (bestSal > refScore ? 0.02 : 0.002) * (bestSal - refScore);
              refCount++;
            }
            chosenId = best.id;
            chosenBin = bestBin;
            chosenAge = 0;
            sink.onMelodyFrame(f, bestBin, bestSal, bestQuality);
          } else {
            chosenAge++;
            sink.onMelodyFrame(f, -1, 0, 0);
          }
          decided = f;
          if ((f & 31) === 0) {
            const keepFrom = f - 2;
            recent = recent.filter(ct => ct.last >= keepFrom);
          }
        }

        function reportLiveLead() {
          let best = null;
          let bestV = 0;
          for (let i = 0; i < active.length; i++) {
            const ct = active[i];
            if (ct.gap > 0 || ct.last - ct.start + 1 < MIN_LEN) continue;
            const v = ct.sals[ct.sals.length - 1] * (ct.id === chosenId ? 1.3 : 1);
            if (v > bestV) { bestV = v; best = ct; }
          }
          if (best && refScore > 0 && bestV >= 0.3 * refScore) {
            sink.onLiveLead(RD_C2_HZ * Math.pow(2, best.lastBin / 120), Math.min(0.95, 0.5 + (0.3 * bestV) / refScore));
          }
        }

        function processFrame() {
          const timeSec = (frameIdx * hop + N * 0.5) / fs;
          for (let i = 0; i < N; i++) { re[i] = sigM[framePos + i] * hann[i]; im[i] = 0; }
          fftRadix2(re, im);
          for (let k = 0; k < K; k++) magM[k] = Math.sqrt(re[k] * re[k] + im[k] * im[k]) * norm;
          if (sink.onSpectrum && frameIdx % thalaStride === 0) {
            sink.onSpectrum(magM, fs, N, thalaStride * hopSec, timeSec);
          }
          const s0 = ring0[ringHead];
          const s1 = ring1[ringHead];
          const s2 = ring2[ringHead];
          const s3 = ring3[ringHead];
          if (stereo) {
            const sc = ringCtr[ringHead];
            for (let i = 0; i < N; i++) { re[i] = sigS[framePos + i] * hann[i]; im[i] = 0; }
            fftRadix2(re, im);
            for (let k = 0; k < KH; k++) {
              const s2p = (re[k] * re[k] + im[k] * im[k]) * norm * norm;
              const m2p = magM[k] * magM[k];
              emaM2[k] += stereoAlpha * (m2p - emaM2[k]);
              emaS2[k] += stereoAlpha * (s2p - emaS2[k]);
              if (k >= kLo && k <= kHi) { stereoMidSum += m2p; stereoSideSum += s2p; }
              const cInst = Math.max(0, (m2p - s2p) / (m2p + s2p + 1e-20));
              const cAvg = Math.max(0, (emaM2[k] - emaS2[k]) / (emaM2[k] + emaS2[k] + 1e-20));
              const centre = Math.sqrt(cInst * cAvg);
              sc[k] = cAvg;
              s0[k] = magM[k] * (0.1 + 0.9 * centre);
            }
          } else {
            for (let k = 0; k < KH; k++) s0[k] = magM[k];
          }

          // O(KH) 1-bin, 2-bin, 3-bin morphological frequency dilation for vibrato-tolerant HPSS
          s1[0] = s0[0]; s1[KH - 1] = s0[KH - 1];
          for (let k = 1; k < KH - 1; k++) {
            const a = s0[k - 1], b = s0[k], c = s0[k + 1];
            s1[k] = a > b ? (a > c ? a : c) : (b > c ? b : c);
          }
          s2[0] = s1[0]; s2[KH - 1] = s1[KH - 1];
          for (let k = 1; k < KH - 1; k++) {
            const a = s1[k - 1], b = s1[k], c = s1[k + 1];
            s2[k] = a > b ? (a > c ? a : c) : (b > c ? b : c);
          }
          s3[0] = s2[0]; s3[KH - 1] = s2[KH - 1];
          for (let k = 1; k < KH - 1; k++) {
            const a = s2[k - 1], b = s2[k], c = s2[k + 1];
            s3[k] = a > b ? (a > c ? a : c) : (b > c ? b : c);
          }

          ringHead = (ringHead + 1) % LH;
          ringCount++;

          // The long window ends with this frame; its centre lies bassLagFrames earlier
          if (frameIdx % longStride === 0 && framePos + N >= LN) analyzeBass(framePos + N - LN, frameIdx - bassLagFrames);

          if (ringCount >= LH) {
            // Masked spectrum of the frame DH hops ago (centre of the 7-row vibrato-tolerant window)
            const idxM6 = ringHead;
            const idxM4 = (ringHead + 2) % LH;
            const idxM2 = (ringHead + 4) % LH;
            const idx0 = (ringHead + 6) % LH;
            const idxP2 = (ringHead + 8) % LH;
            const idxP4 = (ringHead + 10) % LH;
            const idxP6 = (ringHead + 12) % LH;
            const x = ring0[idx0];
            curCtr = stereo ? ringCtr[idx0] : null;
            const farM6 = [ring0[idxM6], ring1[idxM6], ring2[idxM6], ring3[idxM6]];
            const midM4 = [ring0[idxM4], ring1[idxM4], ring2[idxM4], ring3[idxM4]];
            const nearM2 = [ring0[idxM2], ring1[idxM2], ring2[idxM2]];
            const nearP2 = [ring0[idxP2], ring1[idxP2], ring2[idxP2]];
            const midP4 = [ring0[idxP4], ring1[idxP4], ring2[idxP4], ring3[idxP4]];
            const farP6 = [ring0[idxP6], ring1[idxP6], ring2[idxP6], ring3[idxP6]];

            for (let k = kLo - 1; k <= kHi + 1; k++) {
              const rf = kDilFar[k];
              const rn = kDilNear[k];
              medT[0] = farM6[rf][k];
              medT[1] = midM4[rf][k];
              medT[2] = nearM2[rn][k];
              medT[3] = x[k];
              medT[4] = nearP2[rn][k];
              medT[5] = midP4[rf][k];
              medT[6] = farP6[rf][k];
              const h = rdMedianInPlace(medT, 7);
              let n = 0;
              for (let j = k - LP2; j <= k + LP2; j += 2) {
                if (j >= 1 && j < KH) medF[n++] = x[j];
              }
              const p = rdMedianInPlace(medF, n);
              const mask = (h * h) / (h * h + p * p + 1e-20);
              harm[k] = x[k] * (0.15 + 0.85 * mask);
              const e = x[k] * x[k];
              energyAll += e;
              energyPerc += e * (1 - mask);
            }
            const fi = frameIdx - DH;
            const nCand = findPitches();
            trackContours(fi, nCand);
            if (sink.onLiveLead && (fi & 1) === 0) reportLiveLead();
            const f = fi - LAG;
            if (f >= 0) decideFrame(f);
          }
          frameIdx++;
        }

        return {
          hopSec,
          sampleRate: fs,
          /** Appends PCM (Float32Array per channel; `right` may be null) and processes complete frames. */
          push(left, right) {
            const n = left.length;
            if (inLen + n > inM.length) {
              const grown = new Float32Array(Math.max(inM.length * 2, inLen + n));
              grown.set(inM.subarray(0, inLen));
              inM = grown;
              if (inS) {
                const grownS = new Float32Array(inM.length);
                grownS.set(inS.subarray(0, inLen));
                inS = grownS;
              }
            }
            if (stereo && right) {
              for (let i = 0; i < n; i++) {
                inM[inLen + i] = 0.5 * (left[i] + right[i]);
                inS[inLen + i] = 0.5 * (left[i] - right[i]);
              }
            } else {
              inM.set(left, inLen);
              if (inS) inS.fill(0, inLen, inLen + n);
            }
            inLen += n;
            let p = 0;
            while (p + taps <= inLen) {
              let accM = 0;
              for (let i = 0; i < taps; i++) accM += inM[p + i] * fir[i];
              sigM[sigLen] = accM;
              if (stereo) {
                let accS = 0;
                for (let i = 0; i < taps; i++) accS += inS[p + i] * fir[i];
                sigS[sigLen] = accS;
              }
              sigLen++;
              p += decim;
              if (sigLen - framePos >= N) {
                processFrame();
                framePos += hop;
              }
              if (sigLen === SIG_CAP) {
                const shift = Math.min(framePos, sigLen - LN);
                sigM.copyWithin(0, shift, sigLen);
                if (stereo) sigS.copyWithin(0, shift, sigLen);
                sigLen -= shift;
                framePos -= shift;
              }
            }
            inM.copyWithin(0, p, inLen);
            if (inS) inS.copyWithin(0, p, inLen);
            inLen -= p;
          },
          /** Reports the frames still held back by the decision lag (call at end of a file). */
          flush() {
            const lastFrame = frameIdx - DH - 1;
            for (let i = active.length - 1; i >= 0; i--) {
              if (active[i].last - active[i].start + 1 >= MIN_LEN) recent.push(active[i]);
            }
            active = [];
            for (let f = decided + 1; f <= lastFrame; f++) decideFrame(f);
          },
          /** Fraction (0..1) of spectral energy classified as percussive and masked out. */
          percussiveShare() {
            return energyAll > 0 ? energyPerc / energyAll : 0;
          },
          /** Fraction (0..1) of stereo energy in the side channel (0 = mono/centred, 0.5+ = wide mix). */
          stereoWidth() {
            return (stereoMidSum + stereoSideSum) > 0 ? stereoSideSum / (stereoMidSum + stereoSideSum) : 0;
          }
        };
      }
