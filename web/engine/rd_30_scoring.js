      const RD_LIVE_WINDOW_SEC = 150;      // Live listening scores up to the last 2.5 minutes of the active song
      const RD_EVIDENCE_CAP = 150;         // Swara events beyond this add no further weight
      const RD_MAX_NOTES = 6000;
      const RD_MAX_BASS_EVENTS = 4000;     // Windowed bass / drone events (prevents old songs leaking tonic)
      const RD_MAX_CONTOUR_FRAMES = 30000; // Up to 5 min of 10 ms pitch contour for windowed mel120 + export
      const RD_SPEECH_WIN_SEC = 8;         // Talk-versus-song decision is made per 8-second stretch
      const RD_MON_SLOT_SEC = 0.5;         // Bucket size for the rolling live non-music auto-pause monitor
      const RD_MON_SLOTS = 16;             // 8.0 s rolling window before auto-pausing on speech, ad/noise, or silence
      const RD_MON_CONFIRM_SLOTS = 4;      // 2.0 s consecutive confirmation (avoids tripping on fast melodic passages)
      const RD_MON_RESUME_SLOTS = 3;       // 1.5 s of steady musical pitch resumes live detection automatically
      const RD_LIVE_RMS_FLOOR = 0.008;     // Minimum mono RMS considered active audio rather than silence
      const RD_GLIDE_MAX_BINS = 4.5;       // A "note" drifting more than 45 cents from start to end is a glide
      const RD_MIN_NOTE_SEC = 0.07;        // Shortest stretch of steady pitch that counts as a swara
      const RD_TUNING_NOTE_SEC = 0.20;     // Notes held at least this long define the tuning of the song
      const RD_DUR_WEIGHT = 0.35;          // Weight of "time spent on each swara" relative to the phrase evidence
      const RD_MEL_BLEND = 0.15;           // Share of windowed 10-cent voiced frames blended into swara durations
      const RD_PASS_GLIDE_LOGP = -3.5;     // Log-prob of an accidental out-of-scale monotone glide bridge (~3%)
      const RD_BASS_WEIGHT = 14;           // Weight of the bass / drone clue for the tonic (Tab Audio, files)
      const RD_BASS_WEIGHT_MIC = 2;        // ... and for the microphone, where there is usually no accompaniment
      const RD_END_WEIGHT = 8;             // Weight of phrase-final rests (nyasa) on സ and പ
      const RD_SILENCE_RESET_SEC = 9.0;    // Long silence (>= 9 s) in live mode starts a fresh song window
      const RD_CHECKPOINT_SECS = [30, 60, 90];
      const RD_MAX_SHOWN_AUTO = 12;        // Scrollable probable-ragas shortlist size in Auto mode
      const RD_MAX_SHOWN_ROT = 20;         // Scrollable probable-ragas shortlist size in Swara-Clock rotation mode
      // Balanced {സ, പ, മ1} bass / drone prior: avoids flipping സ by a 4th or 5th when പ or മ1 is strong
      const RD_LOG_BASS = [0.36, 0.012, 0.05, 0.028, 0.04, 0.12, 0.012, 0.20, 0.02, 0.06, 0.038, 0.02].map(Math.log);

      function rdNewMonitorSlot() {
        return { frames: 0, loud: 0, voiced: 0, qSum: 0, held: 0, notes: 0, noteDur: 0, maxNote: 0, jumps: 0, jumpSum: 0 };
      }

      function rdResetMusicMonitor(rd) {
        if (!rd) return;
        rd.autoPauseReason = null;
        rd.captureError = null;
        rd._resumeBreakNext = false;
        rd.musicMon = {
          slots: Array.from({ length: RD_MON_SLOTS }, rdNewMonitorSlot),
          idx: 0,
          filled: 0,
          badStreak: 0,
          lastBin: null
        };
      }

      /**
       * Classifies the trailing 8 s rolling monitor window during live listening and pauses
       * accumulation after 2 s of consecutive agreement (`'silence'`, `'speech'`, or `'non_music'`)
       * so expressive singing and brief instrumental interludes stay uninterrupted. Resumes
       * automatically once 1.5 s of steady melody returns.
       *
       * The neural engine reports only the singing voice, so an instrumental interlude reaches
       * this monitor as loud and unvoiced. That is music, not an advert: with that engine such a
       * stretch neither pauses the listening nor keeps a pause going.
       *
       * `rd.autoPauseOff` (the "Keep listening" button) switches the pausing off altogether.
       */
      function rdEvaluateMusicMonitor(rd, slotFrames, hopSec) {
        const mon = rd.musicMon;
        if (!mon || rd.sourceMode === 'file') return false;
        if (rd.autoPauseOff) {
          rd.autoPauseReason = null;
          mon.badStreak = 0;
          return false;
        }
        const vocalOnly = rd.activeFrontEnd === 'neural';
        const slots = mon.slots;
        let totF = 0, loudF = 0, voicedF = 0, qSum = 0, heldF = 0;
        let noteCnt = 0, noteDur = 0, maxNote = 0, jumpCnt = 0, jumpSum = 0;
        for (let i = 0; i < RD_MON_SLOTS; i++) {
          const s = slots[i];
          totF += s.frames;
          loudF += s.loud;
          voicedF += s.voiced;
          qSum += s.qSum;
          heldF += s.held;
          noteCnt += s.notes;
          noteDur += s.noteDur;
          if (s.maxNote > maxNote) maxNote = s.maxNote;
          jumpCnt += s.jumps;
          jumpSum += s.jumpSum;
        }
        const shortNote = 0.14 / hopSec;
        const longNote = 0.24 / hopSec;
        const loudRatio = totF > 0 ? loudF / totF : 0;
        const voicedRatio = totF > 0 ? voicedF / totF : 0;
        const heldRatio = totF > 0 ? heldF / totF : 0;
        const avgQ = voicedF > 0 ? qSum / voicedF : 0;
        const isSpeechNotes = noteCnt >= 10 && heldRatio < 0.34 && maxNote < longNote && (noteDur / noteCnt) < shortNote
          && jumpCnt >= 8 && (jumpSum / jumpCnt) > 70;
        const isSpeechChoppy = loudRatio >= 0.25 && voicedRatio >= 0.20 && heldRatio < 0.06 && maxNote < longNote && avgQ >= 0.42;

        let nextReason = null;
        if (loudRatio < 0.10 && voicedRatio < 0.06 && heldRatio < 0.04) {
          nextReason = 'silence';
        } else if (isSpeechNotes || isSpeechChoppy) {
          nextReason = 'speech';
        } else if (
          loudRatio >= 0.25 &&
          ((!vocalOnly && voicedRatio < 0.05 && heldRatio < 0.04) || (voicedF >= 80 && avgQ < 0.30 && heldRatio < 0.08))
        ) {
          nextReason = 'non_music';
        }

        if (!rd.autoPauseReason) {
          if (mon.filled >= RD_MON_SLOTS && nextReason) {
            mon.badStreak = (mon.badStreak || 0) + 1;
            if (mon.badStreak < RD_MON_CONFIRM_SLOTS) return false;
            rd.autoPauseReason = nextReason;
            mon.badStreak = 0;
            rd._resumeBreakNext = true;
            rd.liveLead = null;
            return true;
          }
          mon.badStreak = 0;
          return false;
        }

        let rF = 0, rLoud = 0, rVoiced = 0, rQ = 0, rHeld = 0, rNotes = 0, rNoteDur = 0, rJumps = 0, rJumpSum = 0;
        for (let k = 0; k < RD_MON_RESUME_SLOTS; k++) {
          const s = slots[(mon.idx - k + RD_MON_SLOTS) % RD_MON_SLOTS];
          rF += s.frames;
          rLoud += s.loud;
          rVoiced += s.voiced;
          rQ += s.qSum;
          rHeld += s.held;
          rNotes += s.notes;
          rNoteDur += s.noteDur;
          rJumps += s.jumps;
          rJumpSum += s.jumpSum;
        }
        const rHeldRatio = rF > 0 ? rHeld / rF : 0;
        const rAvgQ = rVoiced > 0 ? rQ / rVoiced : 0;
        const rIsSpeech = rNotes >= 3 && (rNoteDur / rNotes) < shortNote
          && rJumps >= 2 && (rJumpSum / rJumps) > 55;
        const rEnough = rF >= slotFrames * (RD_MON_RESUME_SLOTS - 1);
        // Vocal-only engine: 1.5 s of sound with (almost) no voice in it is instrumental music
        const rInstrumental = vocalOnly && rEnough && rLoud >= 0.6 * rF && rVoiced < 0.10 * rF;
        if (
          rInstrumental ||
          (rEnough &&
          rHeldRatio >= 0.34 &&
          rAvgQ >= 0.48 &&
          (rNotes >= 1 || rHeldRatio >= 0.60) &&
          !rIsSpeech)
        ) {
          rd.autoPauseReason = null;
        } else if (nextReason) {
          rd.autoPauseReason = nextReason;
        }
        return false;
      }

      function rdEmptyVerdict(reason = 'listening') {
        return {
          state: 'cannot_tell',
          reason,
          tonicPc: null,
          familyMask: 0,
          familySwaras: '',
          famMass: 0,
          famMargin: 0,
          inScaleShare: 0,
          distinctPcs: 0,
          vocalQuality: 1,
          rotationPeers: [],
          candidates: []
        };
      }

      /**
       * Appends one 10 ms melody frame (10-cent bin, or < 0 if unvoiced) to a 1-cent contour array
       * anchored at `startFrame`, padding skipped gaps (for example after an auto-pause) with -1
       * and bounding the array to RD_MAX_CONTOUR_FRAMES. Returns the updated `startFrame`.
       */
      function rdAppendContourFrame(contour, startFrame, f, bin) {
        let start = contour.length === 0 ? f : startFrame;
        let idx = f - start;
        if (idx < 0) return start;
        const overflow = idx + 1 - RD_MAX_CONTOUR_FRAMES;
        if (overflow > 0 && overflow >= contour.length) {
          contour.length = 0;
          start = f;
          idx = 0;
        } else if (overflow > 0) {
          contour.splice(0, overflow);
          start += overflow;
          idx -= overflow;
        }
        while (contour.length < idx) contour.push(-1);
        const val = bin >= 0 ? Math.round(bin * 10) : -1;
        if (idx === contour.length) contour.push(val);
        else contour[idx] = val;
        return start;
      }

      function resetRagaDetectorAccumulators() {
        const rd = state.ragaDetect;
        rd.totalFrames = 0;
        rd.voicedFrames = 0;
        rd.elapsedSec = 0;
        rd.mel120.fill(0);
        rd.bass120.fill(0);
        rd.notes = [];
        rd.bassEvents = [];
        rd.pitchContour = [];
        rd.contourStartFrame = 0;
        rd.liveTailContour = [];
        rd.liveTailStartFrame = 0;
        rd.liveTailSeq = 0;
        rd.frontEnd = null;
        rd.liveLead = null;
        rd.thalaWindow = null;
        rd.talkSec = 0;
        rd.autoPausedTalkSec = 0;
        rd.autoPauseOff = false;
        rd.startedOnSelection = false;
        rd._lastBlockLoud = null;
        rdResetMusicMonitor(rd);
        rd.glideFrames = 0;
        rd.unstableFrames = 0;
        rd.vocalQualitySum = 0;
        rd.vocalQualityCount = 0;
        rd.flatVoicedFrames = 0;
        rd.samplesReceived = 0;
        rd.samplesProcessed = 0;
        rd._tapBaseSamples = null;
        rd.sessionStartedAtMs = performance.now();
        rd.songStartFrame = 0;
        rd.songResetCount = 0;
        rd.liveSmooth = null;
        rd.liveLastFrame = 0;
        rd.liveTuningBins = null;
        rd.liveWinnerKey = null;
        rd.liveSwitchKey = null;
        rd.liveSwitchSec = 0;
        rd.checkpoints = {};
        rd.prevLogLow = null;
        rd.prevLogHigh = null;
        rd.thalaLowFlux = [];
        rd.thalaHighFlux = [];
        rd.thalaVotes = null;
        rd.thalaBpmHistory = [];
        rd.lockedThalaId = null;
        rd.thalaSwitchCandidate = null;
        rd.thalaSwitchStreak = 0;
        rd.thalaResult = null;
        rd.tuningOffsetCents = 0;
        rd.detectedTonicPc = null;
        rd.chroma12Absolute = null;
        rd.chroma12Relative = null;
        rd.viewSyncedToSelection = false;
        rd.rotationFilterActive = false;
        rd.rotationTopNotes = [];
        rd.rotationTopMask = 0;
        rd.rotationMatchCount = 0;
        rd.candidates = [];
        rd.allCandidates = [];
        rd.lastPrep = null;
        rd.sigPrep = null;
        rd.sancharaLedger = null;
        rd.selfToneMuteUntilMs = 0;
        rd.isPaused = false;
        rd.chosenRagaLocked = false;
        rd.followRagaId = null;
        rd.followPendingId = null;
        rd.streamEnded = false;
        rd.signatureSubsequences = [];
        rd.verdict = rdEmptyVerdict('listening');
      }

      /**
       * Extracts the top frequent notes (at most 7) from a 12-semitone absolute pitch-class
       * distribution rotated so `tonicPc` sits at 0 (Sa). Keeps pitch classes that carry a
       * meaningful share (>= max(4%, 10% of the peak note)), padding up to 3 when fewer clear
       * the threshold, and caps strictly at 7 notes.
       */
      function rdExtractTopFrequentNotes(absPc12, tonicPc) {
        if (!absPc12 || absPc12.length !== 12) return { notes: [], mask: 0 };
        const t = ((Number(tonicPc) || 0) % 12 + 12) % 12;
        const pairs = [];
        let maxShare = 0;
        for (let sw = 0; sw < 12; sw++) {
          const share = absPc12[(t + sw) % 12] || 0;
          if (share > maxShare) maxShare = share;
          if (share > 0) pairs.push({ sw, share });
        }
        if (maxShare <= 0) return { notes: [], mask: 0 };
        pairs.sort((a, b) => b.share - a.share);
        const thr = Math.max(0.04, maxShare * 0.10);
        const picked = [];
        for (let i = 0; i < pairs.length && picked.length < 7; i++) {
          if (pairs[i].share >= thr) picked.push(pairs[i].sw);
        }
        if (picked.length < 3) {
          for (let i = 0; i < pairs.length && picked.length < 3; i++) {
            if (pairs[i].share >= 0.015 && !picked.includes(pairs[i].sw)) {
              picked.push(pairs[i].sw);
            }
          }
        }
        picked.sort((a, b) => a - b);
        let mask = 0;
        for (let i = 0; i < picked.length; i++) mask |= (1 << picked[i]);
        return { notes: picked, mask };
      }

      /**
       * Checks whether `model` matches the top frequent notes (`<= 7`) relative to `tonicPc`:
       *   1. Every top frequent note belongs to the raga's scale (`topMask ⊆ familyMask`), OR
       *   2. Every swara of the raga is among the top frequent notes (`familyMask ⊆ topMask`)
       *      with at most one minor stray note (< 10% share) and >= 85% of top-note energy inside
       *      the raga (rescues 5- or 6-note ragas when a brief gamaka bleed appears in real singing).
       */
      function rdModelMatchesTopNotes(model, topMask, durPc, tonicPc) {
        if (!topMask) return true;
        const rMask = model.familyMask;
        if ((topMask & ~rMask) === 0) return true;
        if ((rMask & ~topMask) === 0) {
          let strayCount = 0;
          let strayShare = 0;
          let topEnergy = 0;
          let coveredEnergy = 0;
          for (let sw = 0; sw < 12; sw++) {
            if (topMask & (1 << sw)) {
              const sh = durPc[(tonicPc + sw) % 12] || 0;
              topEnergy += sh;
              if (rMask & (1 << sw)) coveredEnergy += sh;
              else { strayCount++; strayShare += sh; }
            }
          }
          if (strayCount === 1 && strayShare < 0.10 && topEnergy > 0 && (coveredEnergy / topEnergy) >= 0.85) {
            return true;
          }
        }
        return false;
      }

      /**
       * Starts a fresh analysis session: clears the accumulators and creates the track-separation
       * front end whose melody decisions are cut into held notes (swaras) here.
       *
       * Note segmentation is tuning-free: a note is a stretch where the pitch stays within 65 cents
       * of its own running mean (vibrato and small oscillations stay inside one note), lasting at
       * least 70 ms. Octave jumps of the tracker do not split a note. A stretch whose pitch keeps
       * moving in one direction is a glide between two swaras, not a swara, and is left out
       * (otherwise a slide from നി2 up to സ would be heard as a short നി3). A silence of 250 ms or
       * more marks the end of a phrase; a sustained silence of 3.2 s or more in live mode marks a
       * new song boundary.
       *
       * Low steady notes (bass line, drone, tuned drums) are collected as timestamped events so
       * live mode only uses the active song's bass/drone cues.
       *
       * `frontEndFactory` is for offline tools that replay recorded front-end output.
       */
      function rdStartSession(inputRate, stereo, frontEndFactory = createRdFrontEnd) {
        if (state.ragaDetect && state.ragaDetect.frontEnd && typeof state.ragaDetect.frontEnd.dispose === 'function') {
          state.ragaDetect.frontEnd.dispose();
        }
        resetRagaDetectorAccumulators();
        const rd = state.ragaDetect;
        const seg = { cur: null, pend: [], dev: 0, gap: 0, silentGap: 0, pendingSongCut: false };
        const melRing = new Float32Array(128).fill(-1);   // lead-melody bin of the last 128 frames
        const bassPending = [];                           // bass events awaiting the melody decision
        let bassBefore = 40;
        let bassAfter = 10;
        let hopSec = 0.01;
        let minNote = 7;
        let maxGap = 4;
        let breakGap = 25;
        let silenceResetGap = 320;
        let devMax = 5;
        let monSlotFrames = 50;

        const monSlot = () => rd.musicMon.slots[rd.musicMon.idx];
        const monRecordNote = (centerBin, durFrames) => {
          if (rd.sourceMode === 'file' || !rd.musicMon) return;
          const s = monSlot();
          s.notes++;
          s.noteDur += durFrames;
          if (durFrames > s.maxNote) s.maxNote = durFrames;
          if (rd.musicMon.lastBin !== null) {
            s.jumps++;
            s.jumpSum += Math.abs(centerBin - rd.musicMon.lastBin);
          }
          rd.musicMon.lastBin = centerBin;
        };
        const monStepFrame = (isLoud, isVoiced, quality, heldDelta) => {
          if (rd.sourceMode === 'file' || !rd.musicMon) return;
          const mon = rd.musicMon;
          const s = mon.slots[mon.idx];
          s.frames++;
          if (isLoud) s.loud++;
          if (isVoiced) { s.voiced++; s.qSum += quality; }
          if (heldDelta > 0) s.held += heldDelta;
          if (s.frames >= monSlotFrames) {
            if (rd.autoPauseReason === 'speech') {
              rd.autoPausedTalkSec = (rd.autoPausedTalkSec || 0) + s.frames * hopSec;
            }
            mon.filled = Math.min(RD_MON_SLOTS, mon.filled + 1);
            const justPaused = rdEvaluateMusicMonitor(rd, monSlotFrames, hopSec);
            if (justPaused) bassPending.length = 0;
            if (!rd.autoPauseReason) seg.pendingSongCut = seg.pendingSongCut && !justPaused;
            mon.idx = (mon.idx + 1) % RD_MON_SLOTS;
            mon.slots[mon.idx] = rdNewMonitorSlot();
          }
        };

        const resetLiveDisplayState = () => {
          rd.liveSmooth = null;
          rd.liveLastFrame = rd.totalFrames;
          rd.liveTuningBins = null;
          rd.liveWinnerKey = null;
          rd.liveSwitchKey = null;
          rd.liveSwitchSec = 0;
          rd.sigPrep = null;
          rd.sancharaLedger = null;
          rd.checkpoints = {};
        };

        const closeNote = () => {
          const cur = seg.cur;
          if (cur && cur.n >= minNote) {
            // Glide test: compare the first and the last third of the stretch
            const third = Math.max(2, Math.floor(cur.n / 3));
            let head = 0;
            let tail = 0;
            for (let i = 0; i < third; i++) {
              head += cur.bins[i];
              tail += cur.bins[cur.n - 1 - i];
            }
            if (Math.abs(tail - head) / third <= RD_GLIDE_MAX_BINS) {
              monRecordNote(cur.center, cur.n);
              if (rd.sourceMode === 'file' || !rd.autoPauseReason) {
                if (seg.pendingSongCut && rd.sourceMode !== 'file') {
                  rd.songStartFrame = cur.start;
                  rd.songResetCount++;
                  resetLiveDisplayState();
                  seg.pendingSongCut = false;
                }
                if (rd._resumeBreakNext && rd.notes.length > 0) {
                  rd.notes[rd.notes.length - 1].brk = 1;
                }
                rd._resumeBreakNext = false;
                const qMean = cur.qN > 0 ? cur.qSum / cur.qN : 1;
                rd.notes.push({ b: cur.center, d: cur.n, f: cur.start, brk: 0, q: qMean });
                if (rd.notes.length > RD_MAX_NOTES) rd.notes.splice(0, rd.notes.length - RD_MAX_NOTES);
              }
            } else if (rd.sourceMode === 'file' || !rd.autoPauseReason) {
              rd.glideFrames += cur.n;
            }
          } else if (cur && (rd.sourceMode === 'file' || !rd.autoPauseReason)) {
            rd.unstableFrames += cur.n;
          }
          seg.cur = null;
          seg.dev = 0;
        };
        const pendStable = () => {
          const p = seg.pend;
          if (p.length < 3) return false;
          const a = p[p.length - 1], b = p[p.length - 2], c = p[p.length - 3];
          return Math.max(a, b, c) - Math.min(a, b, c) <= 5;
        };
        const startFromPend = (f, quality) => {
          const p = seg.pend;
          const center = (p[p.length - 1] + p[p.length - 2] + p[p.length - 3]) / 3;
          seg.cur = {
            center,
            sum: center * 3,
            n: 3,
            start: f - 2,
            bins: [p[p.length - 3], p[p.length - 2], p[p.length - 1]],
            qSum: quality * 3,
            qN: 3
          };
          seg.pend.length = 0;
          seg.dev = 0;
        };

        const sink = {
          onMelodyFrame(f, bin, sal, quality, frameLoud) {
            const q = (typeof quality === 'number' && isFinite(quality)) ? quality : 1;
            const isLive = rd.sourceMode !== 'file';
            const autoPaused = isLive && !!rd.autoPauseReason;
            const isLoud = (typeof frameLoud === 'boolean')
              ? frameLoud
              : ((rd._lastBlockLoud === null || rd._lastBlockLoud === undefined) ? (bin >= 0) : !!rd._lastBlockLoud);
            melRing[f & 127] = bin;

            if (!autoPaused) {
              rd.totalFrames++;
              rd.elapsedSec = rd.totalFrames * hopSec;

              // Record compact 10 ms pitch contour (1-cent resolution, -1 when unvoiced)
              rd.contourStartFrame = rdAppendContourFrame(rd.pitchContour, rd.contourStartFrame, f, bin);

              while (bassPending.length > 0 && bassPending[0].f + bassAfter <= f) {
                const ev = bassPending.shift();
                let isMelody = false;
                for (let g = Math.max(0, ev.f - bassBefore, f - 127); g <= ev.f + bassAfter && !isMelody; g++) {
                  const m = melRing[g & 127];
                  if (m < 0) continue;
                  let d = m - ev.pc;
                  d -= 120 * Math.round(d / 120);
                  isMelody = Math.abs(d) <= 7;
                }
                if (!isMelody) {
                  rd.bass120[ev.pc] += ev.sec;
                  rd.bassEvents.push({ f: ev.f, pc: ev.pc, sec: ev.sec });
                  if (rd.bassEvents.length > RD_MAX_BASS_EVENTS) {
                    rd.bassEvents.splice(0, rd.bassEvents.length - RD_MAX_BASS_EVENTS);
                  }
                }
              }
            }

            if (bin < 0) {
              seg.gap++;
              seg.silentGap = isLoud ? 0 : (seg.silentGap + 1);
              if (seg.cur && seg.gap > maxGap) closeNote();
              if (seg.gap === breakGap) {
                seg.pend.length = 0;
                if (!autoPaused && rd.notes.length > 0) rd.notes[rd.notes.length - 1].brk = 1;
              }
              // In neural vocal mode, loud instrumental interludes emit bin < 0; only reset on real silence.
              const cutGap = rd.activeFrontEnd === 'neural' ? seg.silentGap : seg.gap;
              if (
                !autoPaused &&
                cutGap === silenceResetGap &&
                isLive &&
                rd.notes.length >= 12 &&
                (f - rd.songStartFrame) * hopSec >= 12
              ) {
                seg.pendingSongCut = true;
              }
              monStepFrame(isLoud, false, 0, 0);
              return;
            }
            seg.silentGap = 0;

            if (!autoPaused) {
              rd.voicedFrames++;
              rd.vocalQualitySum += q;
              rd.vocalQualityCount++;
              if (q < 0.45) rd.flatVoicedFrames++;
              rd.mel120[((Math.round(bin) % 120) + 120) % 120] += 1;
            }
            seg.gap = 0;
            const cur = seg.cur;
            let heldDelta = 0;
            if (cur) {
              let d = bin - cur.center;
              d -= 120 * Math.round(d / 120);
              if (Math.abs(d) <= 6.5) {
                cur.bins.push(cur.center + d);
                cur.sum += cur.center + d;
                cur.n++;
                cur.center = cur.sum / cur.n;
                cur.qSum += q;
                cur.qN++;
                seg.pend.length = 0;
                seg.dev = 0;
                if (cur.n === minNote) heldDelta = minNote;
                else if (cur.n > minNote) heldDelta = 1;
                monStepFrame(isLoud, true, q, heldDelta);
                return;
              }
              seg.dev++;
              seg.pend.push(bin);
              if (seg.pend.length > 4) seg.pend.shift();
              if (pendStable()) {
                closeNote();
                startFromPend(f, q);
              } else if (seg.dev > devMax) {
                closeNote();
              }
              monStepFrame(isLoud, true, q, 0);
              return;
            }
            seg.pend.push(bin);
            if (seg.pend.length > 4) seg.pend.shift();
            if (pendStable()) startFromPend(f, q);
            monStepFrame(isLoud, true, q, 0);
          },
          onBass(pc120, sec, f) {
            if (rd.sourceMode !== 'file' && rd.autoPauseReason) return;
            bassPending.push({ f, pc: pc120, sec });
          },
          onSpectrum(mag, rate, fftSize, dtSec, timeSec) {
            if (rd.sourceMode !== 'file' && rd.autoPauseReason) return;
            const w = rd.thalaWindow;
            if (!w || (timeSec >= w[0] && timeSec <= w[1])) ingestThalaFluxFrame(mag, rate, fftSize, dtSec);
          },
          onLiveLead(hz, clarity) {
            if (rd.sourceMode !== 'file' && rd.autoPauseReason) return;
            rd.liveLead = { hz, clarity, atMs: performance.now() };
          }
        };

        const fe = frontEndFactory(inputRate, stereo, sink);
        hopSec = fe.hopSec;
        bassBefore = Math.round(0.40 / hopSec);
        bassAfter = Math.round(0.10 / hopSec);
        minNote = Math.max(3, Math.round(RD_MIN_NOTE_SEC / hopSec));
        maxGap = Math.max(2, Math.round(0.04 / hopSec));
        breakGap = Math.max(8, Math.round(0.25 / hopSec));
        silenceResetGap = Math.max(80, Math.round(RD_SILENCE_RESET_SEC / hopSec));
        devMax = Math.max(3, Math.round(0.05 / hopSec));
        monSlotFrames = Math.max(10, Math.round(RD_MON_SLOT_SEC / hopSec));
        rd.winFrames = Math.max(100, Math.round(RD_SPEECH_WIN_SEC / hopSec));
        rd.frontEnd = fe;
        rd.frameSec = hopSec;
        rd.inputRate = inputRate;
        rd.inputStereo = stereo;
        return fe;
      }

      /**
       * Leaves out stretches of talking (an announcer, film dialogue, an advert). Speech has pitch
       * but no held swaras: within an 8-second stretch less than half the time is spent on steady
       * notes, those "notes" are short (under 180 ms on average), and successive ones leap about
       * by more than half an octave on average. A sung or played melody fails at least one of the
       * three tests. The first note after a dropped stretch is marked (`lead`) so that it starts
       * a new phrase.
       */
      function rdSongNotes(rd, notes) {
        const wf = rd.winFrames || 800;
        const held = new Map();
        const jump = new Map();
        const count = new Map();
        const last = new Map();
        for (let i = 0; i < notes.length; i++) {
          const n = notes[i];
          const w = Math.floor(n.f / wf);
          held.set(w, (held.get(w) || 0) + n.d);
          if (last.has(w)) jump.set(w, (jump.get(w) || 0) + Math.abs(n.b - last.get(w)));
          last.set(w, n.b);
          count.set(w, (count.get(w) || 0) + 1);
        }
        const talk = new Set();
        const shortNote = 0.18 / (rd.frameSec || 0.01);
        held.forEach((h, w) => {
          const c = count.get(w);
          if ((w + 1) * wf > rd.totalFrames || c < 6) return;   // stretch still being heard, or too few notes
          if (h < 0.5 * wf && h / c < shortNote && (jump.get(w) || 0) / (c - 1) > 60) talk.add(w);
        });
        rd.talkSec = Math.round((talk.size * RD_SPEECH_WIN_SEC + (rd.autoPausedTalkSec || 0)) * 10) / 10;
        if (talk.size === 0) return notes;
        const out = [];
        let dropped = false;
        for (let i = 0; i < notes.length; i++) {
          const n = notes[i];
          if (talk.has(Math.floor(n.f / wf))) {
            dropped = true;
            continue;
          }
          out.push(dropped ? { b: n.b, d: n.d, f: n.f, brk: n.brk, q: n.q, lead: 1 } : n);
          dropped = false;
        }
        return out;
      }

      /**
       * Detects a sustained key or raga change in live listening (e.g. next song in a compilation
       * video without silence) and advances `rd.songStartFrame` to the transition point.
       *
       * Uses a two-scale check on the active notes (last 22 s AND last 10 s must both diverge from
       * the earlier part of the window), so brief melodic excursions never trigger a reset while
       * genuine song changes take over within ~25 to 30 seconds.
       */
      function rdDetectLiveSongChange(rd, notes, frameSec) {
        if (rd.sourceMode === 'file' || notes.length < 48) return notes;
        const lastF = notes[notes.length - 1].f;
        const firstF = notes[0].f;
        if ((lastF - firstF) * frameSec < 40) return notes;

        const win22 = Math.round(22 / frameSec);
        const win10 = Math.round(10 / frameSec);
        const cut22 = lastF - win22;
        const cut10 = lastF - win10;
        const oldEnd = cut22 - Math.round(2 / frameSec);

        let oldCnt = 0, rec22Cnt = 0, rec10Cnt = 0;
        for (let i = 0; i < notes.length; i++) {
          const f = notes[i].f;
          if (f <= oldEnd) oldCnt++;
          if (f >= cut22) rec22Cnt++;
          if (f >= cut10) rec10Cnt++;
        }
        if (oldCnt < 30 || rec22Cnt < 18 || rec10Cnt < 9) return notes;

        const fine = new Float64Array(40);
        for (let i = 0; i < notes.length; i++) {
          if (notes[i].f > oldEnd) break;
          fine[Math.min(39, Math.floor((((notes[i].b % 10) + 10) % 10) * 4))] += notes[i].d;
        }
        let bestStep = 0, bestMass = -1;
        for (let k = 0; k < 40; k++) {
          let m = 0;
          for (let d = -5; d <= 5; d++) m += fine[(k + d + 40) % 40] * (6 - Math.abs(d));
          if (m > bestMass) { bestMass = m; bestStep = k; }
        }
        let tb = (bestStep + 0.5) / 4;
        if (tb >= 5) tb -= 10;

        const oldH = new Float64Array(12);
        const rec22H = new Float64Array(12);
        const rec10H = new Float64Array(12);
        let oldT = 0, rec22T = 0, rec10T = 0;
        for (let i = 0; i < notes.length; i++) {
          const n = notes[i];
          const pc = ((Math.round((n.b - tb) / 10) % 12) + 12) % 12;
          if (n.f <= oldEnd) { oldH[pc] += n.d; oldT += n.d; }
          if (n.f >= cut22) { rec22H[pc] += n.d; rec22T += n.d; }
          if (n.f >= cut10) { rec10H[pc] += n.d; rec10T += n.d; }
        }
        if (oldT <= 0 || rec22T <= 0 || rec10T <= 0) return notes;
        for (let p = 0; p < 12; p++) { oldH[p] /= oldT; rec22H[p] /= rec22T; rec10H[p] /= rec10T; }

        // Symmetric pitch-class divergence: a genuine key/song change BOTH introduces pitch classes
        // absent from the old song (out22/out10) AND drops anchor pitch classes of the old song
        // (drop22/drop10), while the recent stretch itself forms a coherent scale (top 7 pcs >= 88%).
        let dot = 0, nOld = 0, nRec = 0, l1 = 0;
        let out22 = 0, out10 = 0, drop22 = 0, drop10 = 0, newPcCnt = 0;
        const recSorted = Array.from(rec22H).sort((a, b) => b - a);
        let top7Rec = 0;
        for (let i = 0; i < 7; i++) top7Rec += recSorted[i];
        for (let p = 0; p < 12; p++) {
          dot += oldH[p] * rec22H[p];
          nOld += oldH[p] * oldH[p];
          nRec += rec22H[p] * rec22H[p];
          l1 += Math.abs(oldH[p] - rec22H[p]);
          if (oldH[p] < 0.025) {
            out22 += rec22H[p];
            out10 += rec10H[p];
            if (rec22H[p] >= 0.06) newPcCnt++;
          }
          if (rec22H[p] < 0.025) drop22 += oldH[p];
          if (rec10H[p] < 0.025) drop10 += oldH[p];
        }
        const cosSim = dot / Math.sqrt(Math.max(1e-12, nOld * nRec));
        // Require at least two newly active pitch classes so a section shift introducing one
        // previously quiet scale swara (e.g. R2 in anupallavi) does not flush the opening song.
        const shifted = top7Rec >= 0.88 && newPcCnt >= 2 && (
          (out22 >= 0.16 && out10 >= 0.16 && drop22 >= 0.16 && drop10 >= 0.16 && l1 >= 0.80)
          || (cosSim < 0.35 && out22 >= 0.32 && out10 >= 0.28)
        );
        if (!shifted) return notes;

        // Locate the transition point inside the last 36 s where the new pitch-class set began
        const searchFrom = lastF - Math.round(36 / frameSec);
        let splitIdx = notes.findIndex(n => n.f >= cut22);
        let bestGain = -1;
        for (let i = 0; i < notes.length; i++) {
          if (notes[i].f < searchFrom) continue;
          if (notes.length - i < 12) break;
          let inNew = 0, totNew = 0;
          for (let j = i; j < notes.length; j++) {
            const pc = ((Math.round((notes[j].b - tb) / 10) % 12) + 12) % 12;
            if (oldH[pc] < 0.025) inNew += notes[j].d;
            totNew += notes[j].d;
          }
          const frac = totNew > 0 ? inNew / totNew : 0;
          const score = frac * Math.sqrt(Math.min(notes.length - i, 40));
          if (score > bestGain) { bestGain = score; splitIdx = i; }
        }
        if (splitIdx > 0 && splitIdx < notes.length) {
          rd.songStartFrame = notes[splitIdx].f;
          rd.songResetCount++;
          rd.liveSmooth = null;
          rd.liveLastFrame = rd.totalFrames;
          rd.liveTuningBins = null;
          rd.liveWinnerKey = null;
          rd.liveSwitchKey = null;
          rd.liveSwitchSec = 0;
          rd.sigPrep = null;
          rd.sancharaLedger = null;
          rd.checkpoints = {};
          return notes.slice(splitIdx);
        }
        return notes;
      }

      /**
       * Reclassifies continuous, tightly tuned drone-string intrusions (e.g. a bright tambura or
       * shruti-box Sa string at `sd <= 8c` peeking through between sung notes in nearly every 10 s
       * window, plus its lower octave/fourth/fifth companion strings) out of the melody note stream
       * and into the bass/drone tonic evidence array. Stepwise vocal notes are left untouched.
       */
      function rdSeparateDroneBleed(notes, tuningBins, frameSec) {
        const empty = { notes, droneBass: [], droneSemis: null };
        if (notes.length < 40) return empty;
        const winStep = Math.round(10 / frameSec);
        const spanFrames = notes[notes.length - 1].f - notes[0].f;
        const totalWins = winStep > 0 ? Math.max(1, Math.ceil((spanFrames + 1) / winStep)) : 1;
        if (totalWins < 4) return empty;

        const baseF = notes[0].f;
        const sArr = new Int16Array(notes.length);
        const stats = new Map();
        for (let i = 0; i < notes.length; i++) {
          const s = Math.round((notes[i].b - tuningBins) / 10);
          sArr[i] = s;
          let st = stats.get(s);
          if (!st) {
            st = { n: 0, sum: 0, sum2: 0, bothWide: 0, eitherWide: 0, wins: new Set() };
            stats.set(s, st);
          }
          st.n++;
          const c = (notes[i].b - tuningBins - s * 10) * 10;
          st.sum += c;
          st.sum2 += c * c;
          st.wins.add(Math.floor((notes[i].f - baseF) / winStep));
        }
        const dPrev = new Int16Array(notes.length);
        const dNext = new Int16Array(notes.length);
        for (let i = 0; i < notes.length; i++) {
          const s = sArr[i];
          let p = i - 1;
          while (p >= 0 && sArr[p] === s) p--;
          let q = i + 1;
          while (q < notes.length && sArr[q] === s) q++;
          dPrev[i] = p >= 0 ? Math.abs(s - sArr[p]) : 99;
          dNext[i] = q < notes.length ? Math.abs(s - sArr[q]) : 99;
          const st = stats.get(s);
          if (dPrev[i] >= 5 && dNext[i] >= 5) st.bothWide++;
          if (dPrev[i] >= 5 || dNext[i] >= 5) st.eitherWide++;
        }

        let anchorS = null;
        let anchorN = 0;
        const minAnchorWins = Math.ceil(totalWins * 0.75);
        stats.forEach((st, s) => {
          if (st.n < notes.length * 0.18 || st.wins.size < minAnchorWins) return;
          const mean = st.sum / st.n;
          const sd = Math.sqrt(Math.max(0, st.sum2 / st.n - mean * mean));
          if (sd <= 8.0 && st.bothWide / st.n >= 0.55 && st.n > anchorN) {
            anchorN = st.n;
            anchorS = s;
          }
        });
        if (anchorS === null) return empty;

        const droneSemis = new Set([anchorS]);
        const minCompWins = Math.ceil(totalWins * 0.50);
        stats.forEach((st, s) => {
          if (s >= anchorS || st.n < 6 || st.wins.size < minCompWins) return;
          const rel = (((s - anchorS) % 12) + 12) % 12;
          if (rel !== 0 && rel !== 5 && rel !== 7) return;
          const mean = st.sum / st.n;
          const sd = Math.sqrt(Math.max(0, st.sum2 / st.n - mean * mean));
          if (sd <= 10.0 && st.eitherWide / st.n >= 0.85) droneSemis.add(s);
        });

        const kept = [];
        const droneBass = [];
        for (let i = 0; i < notes.length; i++) {
          if (droneSemis.has(sArr[i]) && (dPrev[i] >= 5 || dNext[i] >= 5)) {
            droneBass.push({ pc: ((notes[i].b % 120) + 120) % 120, sec: notes[i].d * frameSec });
            if (notes[i].brk === 1 && kept.length > 0 && kept[kept.length - 1].brk !== 1) {
              kept[kept.length - 1] = { ...kept[kept.length - 1], brk: 1 };
            }
          } else {
            kept.push(notes[i]);
          }
        }
        return kept.length >= 16 ? { notes: kept, droneBass, droneSemis } : empty;
      }

      /**
       * Scores every raga in the active pool at every candidate tonic against the transcribed
       * swara sequence:
       *
       *   score = log P(swara sequence | raga grammar, tonic)      phrases / രാഗഭാവം
       *         + log P(time spent on each swara | raga, tonic)    which swaras, how much
       *         + log P(bass / drone notes | tonic)                where സ is (balanced സ/പ/മ1)
       *         + phrase-final rest (nyasa) clue on സ and പ        where phrases come to rest
       *         + log P(raga)                                      film-song popularity prior
       *
       * Brief monotone passing notes are evaluated per raga: ragas whose scale includes the note
       * (such as descending ഗ3 / നി3 in ആരഭി or നി3 in വസന്ത) score it natively via their phrase
       * grammar, while ragas that omit it (such as മോഹനം encountering a quick passing മ1 between
       * ഗ3 and പ) bridge across it with a modest glide probability (`RD_PASS_GLIDE_LOGP`). Weak,
       * noisy, or non-vocal inputs abstain into `cannot_tell` with zero raga rows instead of guessing.
       */
      function computeRagaDetectorResults() {
        const rd = state.ragaDetect;
        computeThalaResult();

        const frameSec = rd.frameSec || 0.01;
        let notes = rd.notes;
        let windowStartFrame = 0;
        if (rd.sourceMode !== 'file' && notes.length > 0) {
          const liveMin = notes[notes.length - 1].f - Math.round(RD_LIVE_WINDOW_SEC / frameSec);
          windowStartFrame = Math.max(rd.songStartFrame || 0, liveMin);
          let first = notes.length - 1;
          while (first > 0 && notes[first - 1].f >= windowStartFrame) first--;
          if (first > 0) notes = notes.slice(first);
        }
        notes = rdSongNotes(rd, notes);
        if (rd.sourceMode !== 'file') {
          notes = rdDetectLiveSongChange(rd, notes, frameSec);
          if (notes.length > 0) windowStartFrame = Math.max(windowStartFrame, rd.songStartFrame || 0);
        }

        if (notes.length < 6) {
          rd.candidates = [];
          rd.allCandidates = [];
          rd.lastPrep = null;
          rd.signatureSubsequences = [];
          rd.detectedTonicPc = null;
          rd.chroma12Absolute = null;
          rd.chroma12Relative = null;
          rd.rotationTopNotes = [];
          rd.rotationTopMask = 0;
          rd.rotationMatchCount = 0;
          rd.verdict = rdEmptyVerdict('listening');
          return [];
        }

        // 1. Tuning offset of the melody against the 12-tone grid, in 10-cent bins [-5, +5).
        const longMin = RD_TUNING_NOTE_SEC / frameSec;
        let longFrames = 0;
        for (let i = 0; i < notes.length; i++) if (notes[i].d >= longMin) longFrames += notes[i].d;
        const onlyLong = longFrames * frameSec >= 2.0;
        const fine = new Float64Array(40);            // 2.5-cent steps across one semitone
        for (let i = 0; i < notes.length; i++) {
          if (onlyLong && notes[i].d < longMin) continue;
          const frac = ((notes[i].b % 10) + 10) % 10;
          fine[Math.min(39, Math.floor(frac * 4))] += notes[i].d;
        }
        let bestStep = 0;
        let bestMass = -1;
        for (let k = 0; k < 40; k++) {
          let mass = 0;
          for (let d = -5; d <= 5; d++) mass += fine[(k + d + 40) % 40] * (6 - Math.abs(d));
          if (mass > bestMass) {
            bestMass = mass;
            bestStep = k;
          }
        }
        let centroid = 0;
        let weight = 0;
        for (let d = -5; d <= 5; d++) {
          const v = fine[(bestStep + d + 40) % 40];
          centroid += v * d;
          weight += v;
        }
        let tuningBins = (bestStep + 0.5 + (weight > 0 ? centroid / weight : 0)) / 4;
        if (tuningBins >= 5) tuningBins -= 10;
        if (tuningBins < -5) tuningBins += 10;
        rd.tuningOffsetCents = Math.round(tuningBins * 10);

        // 2. Separate ubiquitous wide-leap drone-string bleed into bass evidence, then map each
        //    remaining melody note to its nearest semitone (0 = C .. 11 = B) and vocal quality.
        const activeStartFrame = notes[0].f;
        const droneSplit = rdSeparateDroneBleed(notes, tuningBins, frameSec);
        notes = droneSplit.notes;
        const nNotes = notes.length;
        const prep = {
          n: nNotes,
          near: new Int8Array(nNotes),
          semi: new Int16Array(nNotes),
          frames: new Float32Array(nNotes),
          noteSec: new Float32Array(nNotes),
          newPhrase: new Uint8Array(nNotes),
          skipNote: new Uint8Array(nNotes)
        };
        const fullPc = new Float64Array(12);
        const endPc = new Float64Array(12);
        const maxSecPc = new Float64Array(12);
        let fullTot = 0;
        let endTot = 0;
        let prevBrk = false;
        let noteQSum = 0;
        let noteQDur = 0;
        for (let i = 0; i < nNotes; i++) {
          const sAbs = Math.round((notes[i].b - tuningBins) / 10);
          const pc = ((sAbs % 12) + 12) % 12;
          const sec = notes[i].d * frameSec;
          prep.semi[i] = sAbs;
          prep.near[i] = pc;
          prep.frames[i] = notes[i].d;
          prep.noteSec[i] = sec;
          prep.newPhrase[i] = (prevBrk || (notes[i].lead === 1 && i > 0)) ? 1 : 0;
          if (sec > maxSecPc[pc]) maxSecPc[pc] = sec;
          fullPc[pc] += sec;
          fullTot += sec;
          if (notes[i].brk === 1 || i === nNotes - 1) {
            endPc[pc] += sec;
            endTot += sec;
          }
          const q = (typeof notes[i].q === 'number') ? notes[i].q : 1;
          noteQSum += q * sec;
          noteQDur += sec;
          prevBrk = notes[i].brk === 1;
        }
        rd.lastPrep = prep;
        for (let p = 0; p < 12; p++) {
          if (fullTot > 0) fullPc[p] /= fullTot;
          if (endTot > 0) endPc[p] /= endTot;
        }
        const vocalQuality = noteQDur > 0 ? noteQSum / noteQDur : 1;

        // Distinct pitch classes with >= 2% share (rejects 1-tone beeps and 2-tone drones cleanly)
        let distinctPcs = 0;
        for (let p = 0; p < 12; p++) if (fullPc[p] >= 0.02) distinctPcs++;

        // Candidate passing-note detector: flag brief (<= 165 ms) strictly monotone bridges between
        // two non-adjacent notes when that pitch class is never held long (< 170 ms) and rare (< 5.5%).
        // Rather than erasing these notes globally (which would wipe out brief alpatva swaras like
        // descending G3/N3 in Arabhi), each candidate raga keeps in-scale passing notes and only
        // bridges out-of-scale passing notes with an accidental-glide cost (`RD_PASS_GLIDE_LOGP`).
        let passNoteCount = 0;
        let passAbsMask = 0;
        for (let i = 0; i < nNotes; i++) {
          let isPass = false;
          if (
            i > 0 &&
            i + 1 < nNotes &&
            !prep.newPhrase[i] &&
            !prep.newPhrase[i + 1] &&
            notes[i].brk !== 1 &&
            prep.noteSec[i] <= 0.165
          ) {
            const d1 = prep.semi[i] - prep.semi[i - 1];
            const d2 = prep.semi[i + 1] - prep.semi[i];
            const span = Math.abs(prep.semi[i + 1] - prep.semi[i - 1]);
            if (d1 * d2 > 0 && span >= 2 && span <= 4) {
              const pc = prep.near[i];
              if (maxSecPc[pc] < 0.17 && fullPc[pc] < 0.055) isPass = true;
            }
          }
          if (isPass) {
            prep.skipNote[i] = 1;
            passNoteCount++;
            passAbsMask |= (1 << prep.near[i]);
          }
        }

        // Windowed mel120 (recovers oscillated gamakas; windowed to active song in live mode)
        const toPc = (bin) => ((Math.round((bin - tuningBins) / 10) % 12) + 12) % 12;
        const melPc = new Float64Array(12);
        let melTot = 0;
        const droneSemis = droneSplit.droneSemis;
        if (rd.pitchContour && rd.pitchContour.length > 0) {
          const i0 = Math.max(0, activeStartFrame - rd.contourStartFrame);
          for (let i = i0; i < rd.pitchContour.length; i++) {
            const v = rd.pitchContour[i];
            if (v >= 0 && (!droneSemis || !droneSemis.has(Math.round((v / 10 - tuningBins) / 10)))) {
              const b120 = (((Math.round(v / 10) % 120) + 120) % 120);
              melPc[toPc(b120)] += 1;
              melTot += 1;
            }
          }
        } else {
          for (let b = 0; b < 120; b++) {
            if (rd.mel120[b] > 0) {
              melPc[toPc(b)] += rd.mel120[b];
              melTot += rd.mel120[b];
            }
          }
        }
        if (melTot > 0) for (let p = 0; p < 12; p++) melPc[p] /= melTot;

        // Keep fullPc in durPc so every candidate raga is compared on the same duration histogram
        // without hiding brief alpatva scale notes (such as G3/N3 in Arabhi or N3 in Vasantha).
        const durPc = new Float64Array(12);
        for (let p = 0; p < 12; p++) {
          durPc[p] = melTot > 0 ? (1 - RD_MEL_BLEND) * fullPc[p] + RD_MEL_BLEND * melPc[p] : fullPc[p];
        }

        // 3. Windowed bass / drone histogram on the same 12-tone grid
        const bass12 = new Float64Array(12);
        let bassTotal = 0;
        if (rd.bassEvents && rd.bassEvents.length > 0) {
          for (let i = 0; i < rd.bassEvents.length; i++) {
            const ev = rd.bassEvents[i];
            if (ev.f < activeStartFrame) continue;
            bass12[toPc(ev.pc)] += ev.sec;
            bassTotal += ev.sec;
          }
        } else {
          for (let b = 0; b < 120; b++) {
            if (rd.bass120[b] > 0) {
              bass12[toPc(b)] += rd.bass120[b];
              bassTotal += rd.bass120[b];
            }
          }
        }
        for (let i = 0; i < droneSplit.droneBass.length; i++) {
          bass12[toPc(droneSplit.droneBass[i].pc)] += droneSplit.droneBass[i].sec;
          bassTotal += droneSplit.droneBass[i].sec;
        }
        const hasBass = bassTotal >= 1.0;
        if (hasBass) for (let pc = 0; pc < 12; pc++) bass12[pc] /= bassTotal;
        const wBass = hasBass ? (rd.sourceMode === 'mic' ? RD_BASS_WEIGHT_MIC : RD_BASS_WEIGHT) : 0;
        const hasEnd = endTot >= 0.8;

        // 4. Score every raga in the selected pool ('film50' or 'all') at every candidate tonic.
        //    When the user rotates the Swara Clock distribution manually (`rotationFilterActive`),
        //    restrict candidates to ragas containing all top frequent notes (<= 7) relative to the selected Sa.
        const allModels = rdGetRagaModels();
        const pool = rd.ragaPool === 'film50' ? 'film50' : 'all';
        const poolModels = pool === 'film50' ? allModels.filter(m => m.inFilm50) : allModels;
        const isLocked = rd.srutiLock !== 'auto' && Number.isInteger(Number(rd.srutiLock));
        const rotationRestricted = !!(rd.rotationFilterActive && isLocked);
        const lockedTonic = isLocked ? (((Number(rd.srutiLock) % 12) + 12) % 12) : 0;
        let models = poolModels;
        let topNotesInfo = { notes: [], mask: 0 };
        if (rotationRestricted) {
          topNotesInfo = rdExtractTopFrequentNotes(durPc, lockedTonic);
          rd.rotationTopNotes = topNotesInfo.notes;
          rd.rotationTopMask = topNotesInfo.mask;
          if (topNotesInfo.mask) {
            models = poolModels.filter(m => rdModelMatchesTopNotes(m, topNotesInfo.mask, durPc, lockedTonic));
          }
          rd.rotationMatchCount = models.length;
          if (models.length === 0) {
            const anyInAll = topNotesInfo.mask
              ? allModels.some(m => rdModelMatchesTopNotes(m, topNotesInfo.mask, durPc, lockedTonic))
              : false;
            const noMatchReason = (pool === 'film50' && anyInAll) ? 'out_of_pool' : 'rotation_no_match';
            const rel12 = new Array(12);
            for (let sw = 0; sw < 12; sw++) rel12[sw] = fullPc[(lockedTonic + sw) % 12];
            rd.allCandidates = [];
            rd.candidates = [];
            rd.detectedTonicPc = lockedTonic;
            rd.chroma12Absolute = Array.from(fullPc);
            rd.chroma12Relative = rel12;
            rd.verdict = {
              state: 'cannot_tell',
              reason: noMatchReason,
              tonicPc: lockedTonic,
              familyMask: topNotesInfo.mask,
              familySwaras: rdFormatSwaraMask(topNotesInfo.mask),
              famMass: 0,
              famMargin: 0,
              inScaleShare: 0,
              distinctPcs,
              vocalQuality: Math.round(vocalQuality * 1000) / 1000,
              rotationPeers: [],
              candidates: [],
              rotationRestricted: true,
              topNotes: topNotesInfo.notes,
              topMask: topNotesInfo.mask,
              rotationMatchCount: 0
            };
            return [];
          }
        } else {
          rd.rotationTopNotes = [];
          rd.rotationTopMask = 0;
          rd.rotationMatchCount = 0;
        }
        const tonics = isLocked ? [lockedTonic] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
        const bestScore = new Float64Array(models.length).fill(-Infinity);
        const bestTonic = new Int8Array(models.length);
        const rawScoreMat = new Float64Array(models.length * 12).fill(-Infinity);
        const reading = rdNewReading(nNotes);
        const readingCore = passNoteCount > 0 ? rdNewReading(nNotes) : null;
        const cnt = new Float64Array(2197);
        const idx = new Int32Array(2197);
        const val = new Float32Array(2197);
        const idxCore = passNoteCount > 0 ? new Int32Array(2197) : null;
        const valCore = passNoteCount > 0 ? new Float32Array(2197) : null;

        for (let ti = 0; ti < tonics.length; ti++) {
          const t = tonics[ti];
          let bassLL = 0;
          if (hasBass) for (let pc = 0; pc < 12; pc++) bassLL += bass12[pc] * RD_LOG_BASS[(pc - t + 12) % 12];
          rdReadNotes(prep, t, reading, false);
          const nIdx = rdCountTrigrams(reading, cnt, idx, val);
          let nIdxCore = 0;
          let passRelMask = 0;
          let coreSkippedCount = 0;
          if (passNoteCount > 0) {
            rdReadNotes(prep, t, readingCore, true);
            nIdxCore = rdCountTrigrams(readingCore, cnt, idxCore, valCore);
            coreSkippedCount = Math.max(0, reading.len - readingCore.len);
            for (let pc = 0; pc < 12; pc++) {
              if (passAbsMask & (1 << pc)) passRelMask |= (1 << ((pc - t + 12) % 12));
            }
          }
          // Normalize every model to the same total observation count (`reading.len`) so bridging
          // an out-of-scale passing note never grants a free token-count reduction.
          const eff = Math.min(reading.len, RD_EVIDENCE_CAP);
          const wSeq = eff / Math.max(1, reading.len);
          const wDur = RD_DUR_WEIGHT * eff;
          for (let m = 0; m < models.length; m++) {
            const model = models[m];
            const logTri = model.logTri;
            const outPassMask = passRelMask & ~model.familyMask;
            let ll = 0;
            if (outPassMask === 0) {
              for (let j = 0; j < nIdx; j++) ll += val[j] * logTri[idx[j]];
            } else if (outPassMask === passRelMask) {
              for (let j = 0; j < nIdxCore; j++) ll += valCore[j] * logTri[idxCore[j]];
              ll += coreSkippedCount * RD_PASS_GLIDE_LOGP;
            } else {
              ll = rdScoreMaskedPassingSequence(prep, t, outPassMask, logTri, RD_PASS_GLIDE_LOGP);
            }
            let ld = 0;
            for (let sw = 0; sw < 12; sw++) ld += durPc[(t + sw) % 12] * model.logDur[sw];
            let endCue = 0;
            if (hasEnd) {
              endCue = endPc[t] + (model.semitoneMask[7] && !model.isWeak[7] ? 0.45 * endPc[(t + 7) % 12] : 0);
            }
            const total = wSeq * ll + wDur * ld + wBass * bassLL + (hasEnd ? RD_END_WEIGHT * endCue : 0) + model.logPrior;
            rawScoreMat[m * 12 + t] = total;
            if (total > bestScore[m]) {
              bestScore[m] = total;
              bestTonic[m] = t;
            }
          }
        }

        // 5. Time-based live per-(raga, tonic) smoothing + hysteresis (rate-independent!)
        const rankScore = new Float64Array(models.length).fill(-Infinity);
        const rankTonic = new Int8Array(models.length);
        const dtLiveSec = Math.max(0.05, (rd.totalFrames - (rd.liveLastFrame || 0)) * frameSec);
        if (rd.sourceMode !== 'file' && !rotationRestricted) {
          if (!rd.liveSmooth || rd.liveSmooth.length !== rawScoreMat.length || dtLiveSec >= 12) {
            rd.liveSmooth = Float64Array.from(rawScoreMat);
          } else {
            // Circularly re-index smoothed scores and hysteresis keys whenever tuningBins wraps
            // across the +-50c seam (e.g. -48c to +49c shifts every quantized pitch class by -1).
            const tonicShift = Number.isFinite(rd.liveTuningBins) ? Math.round((rd.liveTuningBins - tuningBins) / 10) : 0;
            if (tonicShift !== 0) {
              const rotated = new Float64Array(rd.liveSmooth.length);
              for (let m = 0; m < models.length; m++) {
                const rowBase = m * 12;
                for (let t = 0; t < 12; t++) {
                  rotated[rowBase + (((t + tonicShift) % 12) + 12) % 12] = rd.liveSmooth[rowBase + t];
                }
              }
              rd.liveSmooth = rotated;
              const shiftKey = (k) => {
                if (!k) return k;
                const at = k.lastIndexOf('@');
                if (at < 0) return k;
                return k.slice(0, at + 1) + ((((Number(k.slice(at + 1)) + tonicShift) % 12) + 12) % 12);
              };
              rd.liveWinnerKey = shiftKey(rd.liveWinnerKey);
              rd.liveSwitchKey = shiftKey(rd.liveSwitchKey);
            }
            const alpha = 1 - Math.exp(-dtLiveSec / 4.0);
            for (let i = 0; i < rawScoreMat.length; i++) {
              const cur = rawScoreMat[i];
              const prev = rd.liveSmooth[i];
              rd.liveSmooth[i] = isFinite(cur) ? (isFinite(prev) ? (1 - alpha) * prev + alpha * cur : cur) : -Infinity;
            }
          }
          rd.liveLastFrame = rd.totalFrames;
          rd.liveTuningBins = tuningBins;
          for (let m = 0; m < models.length; m++) {
            let bs = -Infinity, bt = 0;
            const base = m * 12;
            for (let ti = 0; ti < tonics.length; ti++) {
              const t = tonics[ti];
              const v = rd.liveSmooth[base + t];
              if (v > bs) { bs = v; bt = t; }
            }
            rankScore[m] = bs;
            rankTonic[m] = bt;
          }
        } else {
          for (let m = 0; m < models.length; m++) {
            rankScore[m] = bestScore[m];
            rankTonic[m] = bestTonic[m];
          }
        }

        const order = [];
        for (let m = 0; m < models.length; m++) order.push(m);
        order.sort((x, y) => rankScore[y] - rankScore[x]);

        // Live #1 hysteresis: require a clear lead (>= 6.0) or 5.0 s sustained lead before flipping #1
        if (rd.sourceMode !== 'file' && !rotationRestricted && order.length >= 2) {
          const candKey = `${models[order[0]].raga.name}@${rankTonic[order[0]]}`;
          if (!rd.liveWinnerKey || dtLiveSec >= 12) {
            rd.liveWinnerKey = candKey;
            rd.liveSwitchKey = null;
            rd.liveSwitchSec = 0;
          } else if (candKey !== rd.liveWinnerKey) {
            const parts = rd.liveWinnerKey.split('@');
            const prevName = parts[0];
            const prevTonic = Number(parts[1]);
            const prevIdx = order.findIndex(m => models[m].raga.name === prevName);
            const prevScore = (prevIdx >= 0 && isFinite(rd.liveSmooth[order[prevIdx] * 12 + prevTonic]))
              ? rd.liveSmooth[order[prevIdx] * 12 + prevTonic]
              : -Infinity;
            const gap = rankScore[order[0]] - prevScore;
            if (gap >= 6.0) {
              rd.liveWinnerKey = candKey;
              rd.liveSwitchKey = null;
              rd.liveSwitchSec = 0;
            } else {
              if (rd.liveSwitchKey === candKey) rd.liveSwitchSec = (rd.liveSwitchSec || 0) + dtLiveSec;
              else { rd.liveSwitchKey = candKey; rd.liveSwitchSec = dtLiveSec; }
              if (rd.liveSwitchSec >= 5.0) {
                rd.liveWinnerKey = candKey;
                rd.liveSwitchKey = null;
                rd.liveSwitchSec = 0;
              } else if (prevIdx >= 0) {
                const kept = order.splice(prevIdx, 1)[0];
                rankTonic[kept] = prevTonic;
                order.unshift(kept);
              }
            }
          } else {
            rd.liveSwitchKey = null;
            rd.liveSwitchSec = 0;
          }
        }

        // 6. Family posterior mass & margin (over absolute 12-pitch-class set, including rotation peers)
        const absMaskOf = (model, t) => {
          let mask = 0;
          for (let s = 0; s < 12; s++) if (model.semitoneMask[s]) mask |= (1 << ((s + t) % 12));
          return mask;
        };
        const temp = 1 + Math.min(nNotes, RD_EVIDENCE_CAP) / 40;
        const m0 = order[0];
        const topScore = bestScore[m0];
        const topTonic = rankTonic[m0];
        const topAbsMask = absMaskOf(models[m0], topTonic);
        let z = 0;
        let famZ = 0;
        let rivalScore = -Infinity;
        for (let m = 0; m < models.length; m++) {
          const w = Math.exp((bestScore[m] - topScore) / temp);
          z += w;
          if (absMaskOf(models[m], bestTonic[m]) === topAbsMask) famZ += w;
          else if (bestScore[m] > rivalScore) rivalScore = bestScore[m];
        }
        const famMass = z > 0 ? famZ / z : 0;
        const famMargin = rivalScore > -Infinity ? (topScore - rivalScore) / temp : 10;

        // Build candidate objects: up to 12 in Auto mode (up to 20 when rotation-filtered) for the
        // scrollable UI list; rd.allCandidates keeps top 5 for diagnostics & benchmark parity.
        const maxCand = Math.min(order.length, rotationRestricted ? RD_MAX_SHOWN_ROT : RD_MAX_SHOWN_AUTO);
        const topCands = order.slice(0, maxCand).map((m, rankIdx) => {
          const model = models[m];
          const t = rankTonic[m];
          rdReadNotes(prep, t, reading, false);
          let matchedCount = 0;
          let inScale = 0;
          const extraSwaras = [];
          for (let sw = 0; sw < 12; sw++) {
            const share = durPc[(t + sw) % 12];
            const rawShare = reading.dur12[sw];
            if (model.semitoneMask[sw]) {
              inScale += share;
              if (Math.max(share, rawShare) >= 0.015) matchedCount++;
            } else if (share >= 0.04) {
              extraSwaras.push(RD_DEFAULT_SWARA_LABELS[sw]);
            }
          }
          const isRotationPeer = (absMaskOf(model, t) === topAbsMask && t !== topTonic);
          const rawPct = Math.floor((100 * Math.exp((bestScore[m] - topScore) / temp)) / z);
          return {
            entry: model,
            raga: model.raga,
            aliases: model.aliases,
            aliasNames: model.aliasNames,
            allNames: model.allNames,
            tonicPc: t,
            scaleObj: SCALES[t],
            score: bestScore[m],
            confidencePct: rankIdx === 0 ? Math.max(1, rawPct) : rawPct,
            matchedCount,
            scaleSize: model.scaleSize,
            inScaleShare: inScale,
            isRotationPeer,
            extraSwaras,
            matchedSigText: rdMatchedSancharas(model, reading),
            swaraShares: Array.from(reading.dur12)
          };
        });

        const top0 = topCands[0];
        const inScaleShare = top0 ? top0.inScaleShare : 0;
        const rotationPeers = topCands.filter(c => c.isRotationPeer);

        // 7. Honest 3-state abstention gate ("cannot_tell" vs "possibilities"; "sure" stays OFF)
        const voicedRatio = rd.totalFrames > 0 ? rd.voicedFrames / rd.totalFrames : 1;
        const vocalDensity = vocalQuality * voicedRatio;
        let stateStr = 'possibilities';
        let reason = 'ok';
        if (distinctPcs < 3) {
          stateStr = 'cannot_tell';
          reason = 'too_few_swaras';
        } else if (
          !rotationRestricted &&
          ((rd.vocalQualityCount >= 40 && vocalQuality < 0.34)
          || (rd.inputStereo && rd.totalFrames >= 1000 && vocalQuality < 0.72 && vocalDensity < 0.30))
        ) {
          stateStr = 'cannot_tell';
          reason = 'non_vocal';
        } else if (inScaleShare < (rotationRestricted ? 0.55 : (pool === 'film50' && nNotes >= 25 ? 0.74 : 0.68))) {
          stateStr = 'cannot_tell';
          reason = rotationRestricted ? 'rotation_no_match' : (pool === 'film50' ? 'out_of_pool' : 'poor_fit');
        } else if (!rotationRestricted && nNotes >= 25 && famMargin < 0.25 && inScaleShare < 0.82) {
          stateStr = 'cannot_tell';
          reason = 'uncertain';
        }
        // Guardrail: RD_ALLOW_SURE_STATE remains false until film dev-set calibration passes gate (b)
        if (RD_ALLOW_SURE_STATE && stateStr === 'possibilities' && famMass >= 0.95 && nNotes >= 45) {
          stateStr = 'sure';
        }

        const shown = stateStr === 'cannot_tell' ? [] : topCands;
        rd.allCandidates = topCands.slice(0, 5);
        rd.candidates = shown;
        rd.detectedTonicPc = top0 ? top0.tonicPc : null;
        rd.chroma12Absolute = Array.from(fullPc);
        rd.chroma12Relative = top0 ? top0.swaraShares : null;
        rd.verdict = {
          state: stateStr,
          reason,
          tonicPc: top0 ? top0.tonicPc : null,
          familyMask: rotationRestricted ? topNotesInfo.mask : (top0 ? top0.entry.familyMask : 0),
          familySwaras: rotationRestricted ? rdFormatSwaraMask(topNotesInfo.mask, top0 && top0.entry && top0.entry.swaraBySemitone) : (top0 ? top0.entry.familySwarasText : ''),
          famMass: Math.round(famMass * 1000) / 1000,
          famMargin: Math.round(famMargin * 100) / 100,
          inScaleShare: Math.round(inScaleShare * 1000) / 1000,
          distinctPcs,
          vocalQuality: Math.round(vocalQuality * 1000) / 1000,
          rotationPeers: rotationPeers.map(c => ({ raga: c.raga.name, tonic: c.scaleObj.id, tonicPc: c.tonicPc })),
          candidates: shown,
          rotationRestricted,
          topNotes: topNotesInfo.notes,
          topMask: topNotesInfo.mask,
          rotationMatchCount: rotationRestricted ? models.length : 0
        };

        // 8. Capture 30 s / 60 s / 90 s pilot checkpoints automatically
        const activeSec = Math.max(0, (rd.totalFrames - (rd.songStartFrame || 0)) * frameSec);
        for (let ci = 0; ci < RD_CHECKPOINT_SECS.length; ci++) {
          const secMark = RD_CHECKPOINT_SECS[ci];
          if (activeSec >= secMark && !rd.checkpoints[secMark]) {
            rd.checkpoints[secMark] = {
              atSec: Math.round(activeSec * 10) / 10,
              notes: nNotes,
              state: stateStr,
              reason,
              tonic: top0 ? top0.scaleObj.id : null,
              top3: shown.slice(0, 3).map(c => `${c.raga.name}(${c.scaleObj.id})`)
            };
          }
        }

        return shown;
      }

      function rdNewReading(nNotes) {
        return {
          syms: new Int8Array(2 * nNotes + 2),   // swaras relative to the tonic, RD_BOUNDARY between phrases
          len: 0,
          dur12: new Float64Array(12)            // share of time on each swara
        };
      }

      /**
       * Reads the transcribed notes as swaras relative to `tonic`: a sequence of swara symbols
       * with phrase boundaries (repeats of a swara merged), and the share of time on each swara.
       */
      function rdReadNotes(prep, tonic, out, skipPassing = false) {
        const dur12 = out.dur12;
        dur12.fill(0);
        let len = 0;
        let durTotal = 0;
        let prev = -1;
        for (let i = 0; i < prep.n; i++) {
          if (skipPassing && prep.skipNote && prep.skipNote[i]) continue;
          const sw = (prep.near[i] - tonic + 12) % 12;
          dur12[sw] += prep.frames[i];
          durTotal += prep.frames[i];
          if (prep.newPhrase[i] && len > 0) {
            out.syms[len++] = RD_BOUNDARY;
            prev = -1;
          }
          if (sw !== prev) {
            out.syms[len++] = sw;
            prev = sw;
          }
        }
        if (durTotal > 0) for (let sw = 0; sw < 12; sw++) dur12[sw] /= durTotal;
        out.len = len;
        return out;
      }

      /** Counts distinct trigrams in `reading` into sparse `(outIdx, outVal)` arrays and clears `cnt`. */
      function rdCountTrigrams(reading, cnt, outIdx, outVal) {
        let nIdx = 0;
        let p2 = RD_BOUNDARY;
        let p1 = RD_BOUNDARY;
        for (let i = 0; i < reading.len; i++) {
          const sym = reading.syms[i];
          const at = (p2 * 13 + p1) * 13 + sym;
          if (cnt[at] === 0) outIdx[nIdx++] = at;
          cnt[at] += 1;
          if (sym === RD_BOUNDARY) {
            p2 = RD_BOUNDARY;
            p1 = RD_BOUNDARY;
          } else {
            p2 = p1;
            p1 = sym;
          }
        }
        for (let j = 0; j < nIdx; j++) {
          outVal[j] = cnt[outIdx[j]];
          cnt[outIdx[j]] = 0;
        }
        return nIdx;
      }

      /**
       * Scores a swara sequence when only a subset of candidate passing notes are out of scale for a
       * raga (e.g. ശാമ includes ആരഭി's brief descending ഗ3 but omits നി3). Keeps in-scale passing notes
       * in the trigram chain and bridges each out-of-scale passing note with `passLogP`.
       */
      function rdScoreMaskedPassingSequence(prep, tonic, outPassMask, logTri, passLogP) {
        let ll = 0;
        let skipped = 0;
        let prev = -1;
        let p2 = RD_BOUNDARY;
        let p1 = RD_BOUNDARY;
        let len = 0;
        for (let i = 0; i < prep.n; i++) {
          const sw = (prep.near[i] - tonic + 12) % 12;
          if (prep.skipNote[i] && (outPassMask & (1 << sw))) {
            skipped++;
            continue;
          }
          if (prep.newPhrase[i] && len > 0) {
            ll += logTri[(p2 * 13 + p1) * 13 + RD_BOUNDARY];
            p2 = RD_BOUNDARY;
            p1 = RD_BOUNDARY;
            prev = -1;
            len++;
          }
          if (sw !== prev) {
            ll += logTri[(p2 * 13 + p1) * 13 + sw];
            p2 = p1;
            p1 = sw;
            prev = sw;
            len++;
          }
        }
        return ll + skipped * passLogP;
      }

      /** Lists the curated sancharas of a raga that were actually heard, most frequent first. */
      function rdMatchedSancharas(model, reading) {
        if (!model.phrases || model.phrases.length === 0) return '';
        let text = '';
        for (let i = 0; i < reading.len; i++) {
          text += reading.syms[i] === RD_BOUNDARY ? '|' : String.fromCharCode(65 + reading.syms[i]);
        }
        const hits = [];
        const seen = new Set();
        model.phrases.forEach(p => {
          if (p.length < 3) return;
          const needle = p.map(sw => String.fromCharCode(65 + sw)).join('');
          if (seen.has(needle)) return;
          seen.add(needle);
          let count = 0;
          let from = text.indexOf(needle);
          while (from >= 0) {
            count++;
            from = text.indexOf(needle, from + 1);
          }
          if (count > 0) hits.push({ p, count, weight: count * (p.length - 1) });
        });
        hits.sort((x, y) => y.weight - x.weight);
        return hits.slice(0, 2).map(h => {
          const label = h.p.map(sw => model.swaraBySemitone[sw] || RD_DEFAULT_SWARA_LABELS[sw]).join(' ');
          return h.count > 1 ? `${label} ×${h.count}` : label;
        }).join(' · ');
      }

      /** Builds and caches deduplicated characteristic motifs (curated sancharas + scale fallback) for a raga model. */
      function rdGetModelMotifs(model) {
        if (!model) return [];
        if (model._sigMotifs) return model._sigMotifs;
        const motifMap = new Map();
        const register = (pcs, tier) => {
          if (!pcs || pcs.length < 3 || pcs.length > 7) return;
          // Require at least 3 distinct pitch classes (or 2 with a genuine turn like R G R S)
          const uniq = new Set(pcs);
          if (uniq.size < 3 && pcs.length < 4) return;
          const key = pcs.map(sw => String.fromCharCode(65 + sw)).join('');
          const prev = motifMap.get(key);
          if (!prev || tier > prev.tier) {
            motifMap.set(key, { key, pcs: pcs.slice(), tier });
          }
        };

        // 1. Curated sancharas (full phrases + 3..5-note contiguous sub-phrases)
        if (model.phrases && model.phrases.length > 0) {
          model.phrases.forEach(p => {
            if (p.length >= 3 && p.length <= 7) register(p, 2);
            if (p.length >= 4) {
              const maxL = Math.min(5, p.length - 1);
              for (let len = 3; len <= maxL; len++) {
                for (let i = 0; i + len <= p.length; i++) {
                  register(p.slice(i, i + len), 1);
                }
              }
            }
          });
        }

        // 2. Fallback contiguous 3..5-note motifs from Arohanam and Avarohanam
        const extractTrack = (keys) => {
          const out = [];
          (keys || []).forEach(k => {
            const sw = SWARAS[k];
            if (!sw) return;
            const pc = ((sw.semitones % 12) + 12) % 12;
            if (out.length === 0 || out[out.length - 1] !== pc) out.push(pc);
          });
          return out;
        };
        const tracks = [extractTrack(model.raga && model.raga.arohanam), extractTrack(model.raga && model.raga.avarohanam)];
        tracks.forEach(tr => {
          if (tr.length < 3) return;
          const maxL = Math.min(5, tr.length);
          for (let len = 3; len <= maxL; len++) {
            for (let i = 0; i + len <= tr.length; i++) {
              register(tr.slice(i, i + len), 0);
            }
          }
        });

        model._sigMotifs = Array.from(motifMap.values());
        return model._sigMotifs;
      }

      /** Prepares the cached full-song relative swara string and monotonic per-tonic motif counter. */
      function rdPrepareSignatureStream(rd, tonicPc) {
        const t = ((Number(tonicPc) || 0) % 12 + 12) % 12;
        const allNotes = (rd && rd.notes) || [];
        const songStart = (rd && rd.songStartFrame) || 0;
        if (!rd.sancharaLedger || rd.sancharaLedger.songStartFrame !== songStart || allNotes.length < rd.sancharaLedger.lastNotesLen) {
          rd.sancharaLedger = {
            songStartFrame: songStart,
            lastNotesLen: allNotes.length,
            countsByTonic: new Map(),
            shownByScope: new Map()
          };
          rd.sigPrep = null;
        } else {
          rd.sancharaLedger.lastNotesLen = allNotes.length;
        }
        const ledger = rd.sancharaLedger;
        let tonicCounts = ledger.countsByTonic.get(t);
        if (!tonicCounts) {
          tonicCounts = new Map();
          ledger.countsByTonic.set(t, tonicCounts);
        }

        // Cache prepared full-song notes (not truncated by RD_LIVE_WINDOW_SEC) keyed by song slice & rounded tuning.
        const tuningCentsRounded = Math.round(rd.tuningOffsetCents || 0);
        let prep = rd.sigPrep;
        if (!prep || prep.songStart !== songStart || prep.rawLen !== allNotes.length || prep.tuningCents !== tuningCentsRounded) {
          let first = 0;
          while (first < allNotes.length && allNotes[first].f < songStart) first++;
          const songNotes = rdSongNotes(rd, first > 0 ? allNotes.slice(first) : allNotes);
          const nLen = songNotes ? songNotes.length : 0;
          const tuningBins = (rd.tuningOffsetCents || 0) / 10;
          prep = {
            songStart,
            rawLen: allNotes.length,
            tuningCents: tuningCentsRounded,
            n: nLen,
            near: new Int8Array(nLen),
            frames: new Float32Array(nLen),
            newPhrase: new Uint8Array(nLen)
          };
          let prevBrk = false;
          for (let i = 0; i < nLen; i++) {
            const sAbs = Math.round((songNotes[i].b - tuningBins) / 10);
            prep.near[i] = ((sAbs % 12) + 12) % 12;
            prep.frames[i] = songNotes[i].d;
            prep.newPhrase[i] = (prevBrk || (songNotes[i].lead === 1 && i > 0)) ? 1 : 0;
            prevBrk = songNotes[i].brk === 1;
          }
          rd.sigPrep = prep;
        }

        let text = '';
        if (prep.n >= 3) {
          const reading = rdNewReading(prep.n);
          rdReadNotes(prep, t, reading, false);
          if (reading.len >= 3) {
            for (let i = 0; i < reading.len; i++) {
              text += reading.syms[i] === RD_BOUNDARY ? '|' : String.fromCharCode(65 + reading.syms[i]);
            }
          }
        }

        const countCache = new Map();
        const getMonotonicCount = (needle) => {
          let rawCount = 0;
          if (text) {
            if (countCache.has(needle)) {
              rawCount = countCache.get(needle);
            } else {
              let from = text.indexOf(needle);
              while (from >= 0) {
                rawCount++;
                from = text.indexOf(needle, from + 1);
              }
              countCache.set(needle, rawCount);
            }
          }
          const prevCount = tonicCounts.get(needle) || 0;
          const count = rawCount > prevCount ? rawCount : prevCount;
          if (count > prevCount) tonicCounts.set(needle, count);
          return count;
        };

        return { t, text, tonicCounts, ledger, getMonotonicCount };
      }

      /** Returns a raga's curated signature phrases in order, annotated with monotonic detected counts for `tonicPc`. */
      function rdGetRagaKnownSignaturePhrases(rd, tonicPc, model) {
        if (!model || !model.phrases || model.phrases.length === 0) return [];
        const stream = rd ? rdPrepareSignatureStream(rd, tonicPc) : null;
        const out = [];
        const seen = new Set();
        for (let i = 0; i < model.phrases.length; i++) {
          const pcs = model.phrases[i];
          if (!pcs || pcs.length < 2) continue;
          const key = pcs.map(sw => String.fromCharCode(65 + sw)).join('');
          if (seen.has(key)) continue;
          seen.add(key);
          const count = stream ? stream.getMonotonicCount(key) : 0;
          out.push({
            key,
            pcs: pcs.slice(),
            count,
            isCurated: true,
            primaryRagaName: model.raga.name,
            ownerRagaNames: [model.raga.name],
            swaraBySemitone: model.swaraBySemitone
          });
        }
        return out;
      }

      /**
       * Extracts top characteristic signature subsequences heard across the full current song
       * (since `rd.songStartFrame`) relative to `tonicPc`, restricted to `scopeModels`.
       * Keeps a per-song monotonic count ledger and display hysteresis so counts never drop as
       * the sliding window advances or tuning shifts slightly, and chips do not blink in and out.
       */
      function rdExtractSignatureSubsequences(rd, tonicPc, scopeModels, opts = {}) {
        const maxItems = opts.maxItems || 6;
        if (!rd || !scopeModels || scopeModels.length === 0) return [];
        const { t, text, tonicCounts, ledger, getMonotonicCount } = rdPrepareSignatureStream(rd, tonicPc);
        if (!text && tonicCounts.size === 0) return [];

        const matchedMap = new Map();
        const uniqueModels = [];
        const seenModelIdx = new Set();
        for (let i = 0; i < scopeModels.length; i++) {
          const m = scopeModels[i];
          if (!m || seenModelIdx.has(m.index)) continue;
          seenModelIdx.add(m.index);
          uniqueModels.push(m);
        }
        if (uniqueModels.length === 0) return [];

        for (let rankIdx = 0; rankIdx < uniqueModels.length; rankIdx++) {
          const model = uniqueModels[rankIdx];
          const motifs = rdGetModelMotifs(model);
          for (let mi = 0; mi < motifs.length; mi++) {
            const motif = motifs[mi];
            const count = getMonotonicCount(motif.key);
            if (count <= 0) continue;
            const prev = matchedMap.get(motif.key);
            if (!prev) {
              matchedMap.set(motif.key, {
                key: motif.key,
                pcs: motif.pcs,
                count,
                tier: motif.tier,
                bestRank: rankIdx,
                primaryModel: model,
                owners: [model]
              });
            } else {
              if (motif.tier > prev.tier) prev.tier = motif.tier;
              prev.owners.push(model);
            }
          }
        }

        const hits = Array.from(matchedMap.values());
        if (hits.length === 0) return [];

        const scopeKey = `${t}|${uniqueModels.map(m => m.index).sort((a, b) => a - b).join(',')}`;
        const prevShown = ledger.shownByScope.get(scopeKey) || new Set();

        // Subsumption pruning for newly appearing fragments; already-shown motifs stay eligible so they never blink out.
        const kept = hits.filter(a => {
          if (prevShown.has(a.key)) return true;
          for (let i = 0; i < hits.length; i++) {
            const b = hits[i];
            if (b.key.length <= a.key.length) continue;
            if (b.key.includes(a.key) && a.count <= Math.max(b.count * 1.4, b.count + 1)) {
              return false;
            }
          }
          return true;
        });

        const multiRaga = uniqueModels.length > 1;
        kept.forEach(h => {
          const tierBoost = h.tier >= 2 ? 1.65 : (h.tier === 1 ? 1.35 : 1.0);
          const specificityBoost = multiRaga ? (1 + 0.35 / h.owners.length) : 1.0;
          const rankBoost = 1 + 0.5 / (1 + h.bestRank);
          h.score = h.count * (h.pcs.length - 1.3) * tierBoost * specificityBoost * rankBoost;
        });
        const byRank = (a, b) => (b.score - a.score) || (b.pcs.length - a.pcs.length) || (b.count - a.count) || (a.key < b.key ? -1 : 1);
        kept.sort(byRank);

        let selected;
        if (prevShown.size > 0 && kept.length > maxItems) {
          const retained = kept.filter(h => prevShown.has(h.key)).slice(0, maxItems);
          const challengers = kept.filter(h => !prevShown.has(h.key));
          while (retained.length < maxItems && challengers.length > 0) {
            retained.push(challengers.shift());
          }
          // Replace the weakest visible motif only when a challenger leads by a clear 25% margin.
          for (let ci = 0; ci < challengers.length && retained.length > 0; ci++) {
            const ch = challengers[ci];
            const weakest = retained[retained.length - 1];
            if (ch.score >= weakest.score * 1.25) {
              retained[retained.length - 1] = ch;
              retained.sort(byRank);
            } else {
              break;
            }
          }
          selected = retained;
        } else {
          selected = kept.slice(0, maxItems);
        }
        selected.sort(byRank);
        ledger.shownByScope.set(scopeKey, new Set(selected.map(h => h.key)));

        return selected.map(h => ({
          key: h.key,
          pcs: h.pcs,
          count: h.count,
          isCurated: h.tier > 0,
          primaryRagaName: h.primaryModel.raga.name,
          ownerRagaNames: h.owners.map(m => m.raga.name),
          swaraBySemitone: h.primaryModel.swaraBySemitone
        }));
      }

      /** Builds a single copy-pasteable pilot scorecard row for the current song. */
      function rdBuildScorecardLine(meta = {}) {
        const rd = state.ragaDetect;
        const v = rd.verdict || rdEmptyVerdict();
        const cp = (s) => {
          const c = rd.checkpoints && rd.checkpoints[s];
          if (!c) return '-';
          return c.state === 'cannot_tell' ? `cannot_tell(${c.reason})` : c.top3.join('/');
        };
        const tap = rd.pcmTap ? rd.pcmTap.kind : (rd.sourceMode === 'file' ? 'file' : '-');
        const procPct = rd.samplesReceived > 0 ? Math.round((100 * rd.samplesProcessed) / rd.samplesReceived) + '%' : '-';
        const tonicStr = v.tonicPc !== null && SCALES[v.tonicPc] ? SCALES[v.tonicPc].id : '-';
        return [
          meta.title || '(untitled)',
          meta.expectedRaga || '-',
          meta.earSruthi || '-',
          meta.judgment || '-',
          rd.ragaPool || 'film50',
          v.state,
          v.reason,
          tonicStr,
          (v.candidates || []).slice(0, 3).map(c => `${c.raga.name}(${c.scaleObj.id})`).join(' / ') || '-',
          `30s:${cp(30)}`,
          `60s:${cp(60)}`,
          `90s:${cp(90)}`,
          `tap:${tap}(${procPct})`,
          `notes:${rd.notes.length}`
        ].join('\t');
      }

      /** Rich diagnostic & pilot snapshot (notes + 10 ms pitch contour + bass events; zero raw audio). */
      function rdBuildDiagnostics(meta = null) {
        const rd = state.ragaDetect;
        const fe = rd.frontEnd;
        return {
          version: 5,
          exportedAt: new Date().toISOString(),
          label: meta || null,
          sourceMode: rd.sourceMode,
          vocalEngine: rd.activeFrontEnd || 'dsp',
          neuralModel: rd.activeFrontEnd === 'neural' ? RD_NEURAL_MODEL_ID : null,
          ragaPool: rd.ragaPool || 'film50',
          tap: rd.pcmTap ? rd.pcmTap.kind : (rd.sourceMode === 'file' ? 'file' : null),
          inputRate: rd.inputRate || null,
          inputStereo: !!rd.inputStereo,
          samplesReceived: rd.samplesReceived || 0,
          samplesProcessed: rd.samplesProcessed || 0,
          frameSec: rd.frameSec,
          elapsedSec: Math.round(rd.elapsedSec * 10) / 10,
          totalFrames: rd.totalFrames,
          voicedFrames: rd.voicedFrames,
          glideFrames: rd.glideFrames,
          unstableFrames: rd.unstableFrames || 0,
          flatVoicedFrames: rd.flatVoicedFrames || 0,
          vocalQuality: rd.vocalQualityCount > 0 ? Math.round((rd.vocalQualitySum / rd.vocalQualityCount) * 1000) / 1000 : null,
          percussiveShare: fe && fe.percussiveShare ? Math.round(fe.percussiveShare() * 1000) / 1000 : null,
          stereoWidth: fe && fe.stereoWidth ? Math.round(fe.stereoWidth() * 1000) / 1000 : null,
          talkSec: rd.talkSec,
          songStartFrame: rd.songStartFrame || 0,
          songResetCount: rd.songResetCount || 0,
          srutiLock: rd.srutiLock,
          tuningOffsetCents: rd.tuningOffsetCents,
          verdict: rd.verdict ? {
            state: rd.verdict.state,
            reason: rd.verdict.reason,
            tonic: rd.verdict.tonicPc !== null && SCALES[rd.verdict.tonicPc] ? SCALES[rd.verdict.tonicPc].id : null,
            familySwaras: rd.verdict.familySwaras,
            famMass: rd.verdict.famMass,
            famMargin: rd.verdict.famMargin,
            inScaleShare: rd.verdict.inScaleShare,
            distinctPcs: rd.verdict.distinctPcs,
            rotationPeers: rd.verdict.rotationPeers
          } : null,
          checkpoints: rd.checkpoints || {},
          notes: rd.notes.map(n => [Math.round(n.b * 10) / 10, n.d, n.f, n.brk, Math.round(((n.q !== undefined ? n.q : 1)) * 100) / 100]),
          bassEvents: (rd.bassEvents || []).map(e => [e.f, e.pc, Math.round(e.sec * 100) / 100]),
          contourStartFrame: rd.contourStartFrame || 0,
          pitchContour1c: rd.pitchContour || [],
          mel120: Array.from(rd.mel120),
          bass120: Array.from(rd.bass120, v => Math.round(v * 100) / 100),
          thala: rd.thalaResult ? { id: rd.thalaResult.id, bpm: rd.thalaResult.bpm, confidence: rd.thalaResult.confidence } : null,
          candidates: (rd.allCandidates || rd.candidates || []).map(c => ({
            raga: c.raga.name,
            aliases: c.aliasNames || [],
            tonic: c.scaleObj.id,
            score: Math.round(c.score * 100) / 100,
            inScaleShare: Math.round((c.inScaleShare || 0) * 1000) / 1000,
            isRotationPeer: !!c.isRotationPeer,
            sancharas: c.matchedSigText
          }))
        };
      }
