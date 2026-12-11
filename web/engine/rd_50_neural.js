      // =========================================================================
      // 11E. NEURAL VOCAL-SEPARATION BRIDGE (Spleeter vocals fp16 + SwiftF0)
      //
      // Runs inside `./js/neural_worker.mjs` on modular HTTP(S) builds while keeping
      // `createRdFrontEnd` active for zero-lag live pitch dots, Thala flux frames,
      // and automatic fallback if WebAssembly / Worker loading is unavailable.
      // =========================================================================
      const RD_ENGINE_PREF_KEY = 'paattu_vocal_engine';
      const RD_NEURAL_MODEL_ID = 'spleeter-vocals-fp16+swift-f0';
      const RD_NEURAL_FALLBACK_CAP = 3200;
      let rdNeuralWorker = null;
      let rdNeuralWorkerState = 'idle'; // 'idle' | 'loading' | 'ready' | 'failed'
      let rdNeuralSessionSeq = 0;
      let rdNeuralActiveHandler = null;

      function rdNeuralSupported() {
        return (
          typeof PAATTU_HAS_NEURAL !== 'undefined' &&
          PAATTU_HAS_NEURAL &&
          typeof Worker !== 'undefined' &&
          typeof WebAssembly !== 'undefined' &&
          typeof location !== 'undefined' &&
          (location.protocol === 'https:' || location.protocol === 'http:')
        );
      }

      function rdGetEnginePref() {
        try {
          const saved = localStorage.getItem(RD_ENGINE_PREF_KEY);
          if (saved === 'dsp' || saved === 'neural') return saved;
        } catch (_) {}
        return 'neural';
      }

      function rdSetEnginePref(pref) {
        const val = pref === 'dsp' ? 'dsp' : 'neural';
        try { localStorage.setItem(RD_ENGINE_PREF_KEY, val); } catch (_) {}
        return val;
      }

      function rdEnsureNeuralWorker() {
        if (rdNeuralWorker || rdNeuralWorkerState === 'failed') return rdNeuralWorker;
        try {
          rdNeuralWorkerState = 'loading';
          const w = new Worker('./js/neural_worker.mjs', { type: 'module' });
          w.onmessage = (e) => {
            const msg = e.data;
            if (!msg) return;
            if (msg.type === 'ready') {
              rdNeuralWorkerState = 'ready';
            } else if (msg.type === 'error') {
              console.warn('Neural vocal front end failed; falling back to classic DSP:', msg.message);
              if (rdNeuralWorkerState !== 'ready') {
                rdNeuralWorkerState = 'failed';
                try { w.terminate(); } catch (_) {}
                rdNeuralWorker = null;
              }
            }
            if (rdNeuralActiveHandler) rdNeuralActiveHandler(msg);
          };
          w.onerror = (err) => {
            console.warn('Neural vocal worker error; falling back to classic DSP:', err && err.message || err);
            rdNeuralWorkerState = 'failed';
            try { w.terminate(); } catch (_) {}
            rdNeuralWorker = null;
            if (rdNeuralActiveHandler) rdNeuralActiveHandler({ type: 'error', message: 'worker_error' });
          };
          rdNeuralWorker = w;
          return w;
        } catch (err) {
          console.warn('Could not spawn neural vocal worker:', err);
          rdNeuralWorkerState = 'failed';
          return null;
        }
      }

      function rdCreateDefaultFrontEnd(inputRate, stereo, sink) {
        const rd = state.ragaDetect;
        if (rdGetEnginePref() === 'dsp' || !rdNeuralSupported() || rdNeuralWorkerState === 'failed') {
          rd.activeFrontEnd = 'dsp';
          rd.neuralStatus = rdGetEnginePref() === 'dsp' ? 'off' : (rdNeuralWorkerState === 'failed' ? 'fallback' : 'off');
          return createRdFrontEnd(inputRate, stereo, sink);
        }
        const worker = rdEnsureNeuralWorker();
        if (!worker) {
          rd.activeFrontEnd = 'dsp';
          rd.neuralStatus = 'fallback';
          return createRdFrontEnd(inputRate, stereo, sink);
        }

        const sessionId = ++rdNeuralSessionSeq;
        let mode = rdNeuralWorkerState === 'ready' ? 'neural' : 'pending';
        let disposed = false;
        let pendingDsp = [];
        let dspHopSec = 0.010;
        let neuralCommittedEnd = 0;
        rd.activeFrontEnd = 'neural';
        rd.neuralStatus = mode === 'neural' ? 'ready' : 'loading';

        const switchToFallback = () => {
          if (disposed || mode === 'fallback') return;
          mode = 'fallback';
          rd.activeFrontEnd = 'dsp';
          rd.neuralStatus = 'fallback';
          rd.liveTailContour = [];
          rd.liveTailStartFrame = 0;
          rd.liveTailSeq++;
          for (let i = 0; i < pendingDsp.length; i++) {
            const ev = pendingDsp[i];
            if (ev[0] === 0) sink.onMelodyFrame(ev[1], ev[2], ev[3], ev[4]);
            else sink.onBass(ev[1], ev[2], ev[3]);
          }
          pendingDsp = [];
          computeRagaDetectorResults();
          if (typeof renderRagaDetectorUI === 'function') renderRagaDetectorUI();
        };

        const shadowSink = {
          onLiveLead(hz, clarity) {
            if (!disposed && sink.onLiveLead) sink.onLiveLead(hz, clarity);
          },
          onSpectrum(mag, rate, fftSize, dtSec, timeSec) {
            if (!disposed && sink.onSpectrum) sink.onSpectrum(mag, rate, fftSize, dtSec, timeSec);
          },
          onMelodyFrame(f, bin, sal, q) {
            if (disposed) return;
            if (mode === 'fallback') {
              sink.onMelodyFrame(f, bin, sal, q);
              return;
            }
            if (mode === 'pending' && pendingDsp.length < RD_NEURAL_FALLBACK_CAP) {
              pendingDsp.push([0, f, bin, sal, q]);
            }
            // Stream provisional live DSP frames ahead of the delayed neural chunks so the replay
            // strip fills immediately without waiting for model load or the next 4.5 s stride.
            if (rd.sourceMode === 'file' || !rd.autoPauseReason) {
              const f10 = Math.round(f * dspHopSec * 100);
              if (f10 >= neuralCommittedEnd) {
                rd.liveTailStartFrame = rdAppendContourFrame(rd.liveTailContour, rd.liveTailStartFrame, f10, bin);
                rd.liveTailSeq++;
              }
            }
          },
          onBass(pc, sec, f) {
            if (disposed || mode === 'neural') return;
            if (mode === 'fallback') {
              sink.onBass(pc, sec, f);
            } else if (pendingDsp.length < RD_NEURAL_FALLBACK_CAP) {
              pendingDsp.push([1, pc, sec, f]);
            }
          }
        };

        const dsp = createRdFrontEnd(inputRate, stereo, shadowSink);
        dspHopSec = dsp.hopSec;

        const myHandler = (msg) => {
          if (disposed) return;
          if (msg.type === 'ready') {
            mode = 'neural';
            pendingDsp = [];
            rd.neuralStatus = 'ready';
            if (typeof renderRagaDetectorUI === 'function') renderRagaDetectorUI();
          } else if (msg.type === 'error') {
            if (mode === 'pending') {
              switchToFallback();
            } else if (rdNeuralWorkerState === 'failed') {
              rd.neuralStatus = 'fallback';
              if (typeof renderRagaDetectorUI === 'function') renderRagaDetectorUI();
            }
          } else if (msg.type === 'chunk' && msg.sessionId === sessionId && mode !== 'fallback') {
            mode = 'neural';
            pendingDsp = [];
            const frames = msg.frames;
            const bass = msg.bass;
            let bi = 0;
            let lastChunkFrame = -1;
            for (let fi = 0; fi < frames.length; fi += 4) {
              const f10 = frames[fi];
              if (f10 > lastChunkFrame) lastChunkFrame = f10;
              while (bi < bass.length && bass[bi + 2] <= f10) {
                sink.onBass(bass[bi], bass[bi + 1], bass[bi + 2]);
                bi += 3;
              }
              sink.onMelodyFrame(f10, frames[fi + 1], 0, frames[fi + 2], frames[fi + 3] >= 0.5);
            }
            const contourEnd = rd.pitchContour.length > 0 ? (rd.contourStartFrame + rd.pitchContour.length) : 0;
            const committedEnd = Math.max(contourEnd, lastChunkFrame + 1);
            if (committedEnd > neuralCommittedEnd) neuralCommittedEnd = committedEnd;
            if (rd.liveTailContour.length > 0 && rd.liveTailStartFrame < neuralCommittedEnd) {
              const drop = Math.min(rd.liveTailContour.length, neuralCommittedEnd - rd.liveTailStartFrame);
              rd.liveTailContour.splice(0, drop);
              rd.liveTailStartFrame = rd.liveTailContour.length > 0 ? (rd.liveTailStartFrame + drop) : 0;
              rd.liveTailSeq++;
            }
            while (bi < bass.length) {
              sink.onBass(bass[bi], bass[bi + 1], bass[bi + 2]);
              bi += 3;
            }
            computeRagaDetectorResults();
            if (typeof renderRagaDetectorUI === 'function') renderRagaDetectorUI();
          }
        };
        rdNeuralActiveHandler = myHandler;

        worker.postMessage({ type: 'start', sessionId, sampleRate: inputRate });

        return {
          hopSec: 0.010,
          sampleRate: RD_ANALYSIS_RATE,
          push(left, right) {
            if (disposed) return;
            dsp.push(left, right);
            if (mode !== 'fallback' && rdNeuralWorker) {
              const lCopy = new Float32Array(left);
              if (right) {
                const rCopy = new Float32Array(right);
                rdNeuralWorker.postMessage({ type: 'pcm', sessionId, left: lCopy, right: rCopy }, [lCopy.buffer, rCopy.buffer]);
              } else {
                rdNeuralWorker.postMessage({ type: 'pcm', sessionId, left: lCopy, right: null }, [lCopy.buffer]);
              }
            }
          },
          flush() {
            if (disposed) return;
            if (mode === 'fallback') dsp.flush();
            else if (rdNeuralWorker) rdNeuralWorker.postMessage({ type: 'flush', sessionId });
          },
          dispose() {
            if (disposed) return;
            disposed = true;
            pendingDsp = [];
            if (rdNeuralActiveHandler === myHandler) rdNeuralActiveHandler = null;
            if (rdNeuralWorker) rdNeuralWorker.postMessage({ type: 'stop', sessionId });
          },
          percussiveShare() {
            return dsp.percussiveShare();
          },
          stereoWidth() {
            return dsp.stereoWidth();
          }
        };
      }
