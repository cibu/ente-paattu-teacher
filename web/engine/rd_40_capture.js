      const RD_FILE_MAX_SEC = 300;         // An audio file is analysed for at most its first five minutes

      // Raw-PCM tap. The detector needs the unprocessed sample stream (an AnalyserNode only offers
      // smoothed spectra), so a tiny AudioWorklet forwards the audio in 2048-sample blocks and tracks
      // exact input samples delivered for real-time health verification.
      const RD_PCM_WORKLET_SRC = `
        class RdPcmTap extends AudioWorkletProcessor {
          constructor() {
            super();
            this.cap = 2048;
            this.n = 0;
            this.totalSamples = 0;
            this.left = new Float32Array(this.cap);
            this.right = new Float32Array(this.cap);
          }
          process(inputs) {
            const input = inputs[0];
            if (!input || input.length === 0 || !input[0]) return true;
            const a = input[0];
            const b = input.length > 1 ? input[1] : null;
            this.totalSamples += a.length;
            for (let i = 0; i < a.length; i++) {
              this.left[this.n] = a[i];
              this.right[this.n] = b ? b[i] : a[i];
              this.n++;
              if (this.n === this.cap) {
                const left = this.left;
                const right = this.right;
                this.port.postMessage(
                  { left, right: b ? right : null, totalSamples: this.totalSamples },
                  [left.buffer, right.buffer]
                );
                this.left = new Float32Array(this.cap);
                this.right = new Float32Array(this.cap);
                this.n = 0;
              }
            }
            return true;
          }
        }
        registerProcessor('rd-pcm-tap', RdPcmTap);
      `;
      const rdWorkletReady = new WeakSet();

      /**
       * Connects `sourceNode` to a raw-PCM tap and calls onPcm(left, right, meta) for every block
       * (`right` is null for mono). Loads the AudioWorklet via a `data:` URI first (works cleanly
       * from both `file://` opened off disk and `http(s)://`, avoiding Chrome's `file://` Blob
       * worklet restriction), falling back to a Blob URL and finally ScriptProcessor only if needed.
       * The tap ends in a muted gain node so every browser keeps it running silently.
       * Returns { kind, disconnect() }.
       */
      async function rdAttachPcmTap(ctx, sourceNode, stereo, onPcm) {
        const channels = stereo ? 2 : 1;
        const mute = ctx.createGain();
        mute.gain.value = 0;
        mute.connect(ctx.destination);
        let node = null;
        let kind = '';
        try {
          if (ctx.audioWorklet && typeof AudioWorkletNode !== 'undefined') {
            if (!rdWorkletReady.has(ctx)) {
              const dataUrl = 'data:application/javascript;charset=utf-8,' + encodeURIComponent(RD_PCM_WORKLET_SRC);
              try {
                await ctx.audioWorklet.addModule(dataUrl);
              } catch (_dataErr) {
                const blobUrl = URL.createObjectURL(new Blob([RD_PCM_WORKLET_SRC], { type: 'application/javascript' }));
                try {
                  await ctx.audioWorklet.addModule(blobUrl);
                } finally {
                  URL.revokeObjectURL(blobUrl);
                }
              }
              rdWorkletReady.add(ctx);
            }
            node = new AudioWorkletNode(ctx, 'rd-pcm-tap', {
              numberOfInputs: 1,
              numberOfOutputs: 1,
              channelCount: channels,
              channelCountMode: 'explicit',
              channelInterpretation: 'speakers'
            });
            node.port.onmessage = (e) => onPcm(e.data.left, e.data.right, e.data);
            kind = 'worklet';
          }
        } catch (err) {
          console.warn('AudioWorklet PCM tap unavailable; using ScriptProcessor instead:', err);
          node = null;
        }
        if (!node) {
          node = ctx.createScriptProcessor(4096, channels, 1);
          node.onaudioprocess = (e) => {
            const input = e.inputBuffer;
            const left = new Float32Array(input.getChannelData(0));
            const right = (stereo && input.numberOfChannels > 1) ? new Float32Array(input.getChannelData(1)) : null;
            onPcm(left, right, null);
          };
          kind = 'script';
        }
        sourceNode.connect(node);
        node.connect(mute);
        return {
          kind,
          disconnect() {
            try { sourceNode.disconnect(node); } catch (_) {}
            try { node.disconnect(); } catch (_) {}
            try { mute.disconnect(); } catch (_) {}
            if (node.port) node.port.onmessage = null;
            if ('onaudioprocess' in node) node.onaudioprocess = null;
          }
        };
      }

      /**
       * Ends the live feed into the detector (Mic or Tab Audio). What was heard so far is kept,
       * so the detected sruthi, raga and thala stay on screen.
       */
      function rdStopLiveFeed() {
        const rd = state.ragaDetect;
        const wasRunning = rd.isRunning;
        rd.isRunning = false;
        if (rd.pcmTap) {
          rd.pcmTap.disconnect();
          rd.pcmTap = null;
        }
        rd.sourceNode = null;
        rd.liveLead = null;
        if (wasRunning && rd.frontEnd) {
          rd.frontEnd.flush();
          computeRagaDetectorResults();
        }
      }

      /** Receives live PCM blocks (Mic or Tab Audio) and feeds the detector's front end. */
      function rdOnLivePcm(left, right, meta) {
        const rd = state.ragaDetect;
        if (!rd.isRunning || rd.isPaused || !rd.frontEnd) return;
        // The app's own Tambura or brief reference Sa preview must not be analysed as a song
        if (rd.sourceMode === 'mic' && state.isDroneOn) return;
        if (rd.sourceMode === 'mic' && rd.selfToneMuteUntilMs && performance.now() < rd.selfToneMuteUntilMs) return;
        if (meta && typeof meta.totalSamples === 'number') {
          if (rd._tapBaseSamples === undefined || rd._tapBaseSamples === null) {
            rd._tapBaseSamples = Math.max(0, meta.totalSamples - left.length);
          }
          rd.samplesReceived = Math.max(rd.samplesReceived || 0, meta.totalSamples - rd._tapBaseSamples);
        } else {
          rd.samplesReceived = (rd.samplesReceived || 0) + left.length;
        }
        let sumSq = 0;
        const step = left.length > 512 ? 4 : 1;
        let rmsCnt = 0;
        for (let i = 0; i < left.length; i += step) {
          const s = right ? 0.5 * (left[i] + right[i]) : left[i];
          sumSq += s * s;
          rmsCnt++;
        }
        rd._lastBlockLoud = rmsCnt > 0 && Math.sqrt(sumSq / rmsCnt) >= RD_LIVE_RMS_FLOOR;
        rd.frontEnd.push(left, right);
        rd.samplesProcessed = (rd.samplesProcessed || 0) + left.length;
      }
