      // =========================================================================
      // 11B. SONG RAGA & SRUTHI DETECTIVE ENGINE (V5)
      //
      //   Stage 1  Track separation      Stereo centre extraction + vibrato-tolerant harmonic/percussive
      //                                  masking + multi-pitch salience & vocal-formant contour tracking
      //                                  pick out the vocal / lead-melody track; drums and dead-flat
      //                                  pads are suppressed and the bass / drone line is analysed
      //                                  separately as a clue for the tonic (സ).
      //   Stage 2  Swara transcription   The melody contour is cut into held notes (tuning-free),
      //                                  glides and talking stretches are left out, and brief monotone
      //                                  passing notes are scored raga-aware (kept for ragas that use
      //                                  them, bridged as glides for ragas that omit them).
      //   Stage 3  Raga grammar models   Every unique scale (merging 9 identical-scale twin groups) gets
      //                                  an exact analytical Markov language model over swara sequences
      //                                  built from its arohanam / avarohanam plus curated sancharas
      //                                  (രാഗഭാവം), with zero random-walk seed variance.
      //   Stage 4  Bayesian scoring &    Each (raga, tonic) pair is scored with balanced {സ, പ, മ1}
      //            honest 3-state panel  bass cues, phrase-final rest (nyasa) cues, and windowed live
      //                                  accumulators with automatic song-change resets. Weak or
      //                                  non-musical inputs abstain ("പറയാനാവില്ല") instead of forcing
      //                                  a guess.
      // =========================================================================

      const RD_C2_HZ = 65.40639132514966;   // Bin 0 of the 10-cent pitch axis (C2); bin % 120 === 0 is pitch class C
      const RD_SAL_BINS = 480;              // C2 .. C6 at 10 cents per bin
      const RD_ANALYSIS_RATE = 16000;       // Target sample rate after decimation
      const RD_WIN = 1024;                  // Short window (64 ms at 16 kHz): follows gamakas and fast notes
      const RD_LONG_WIN = 4096;             // Long window (256 ms): resolves bass notes and steady drones
      const RD_BOUNDARY = 12;               // Phrase-boundary symbol in swara sequences (0..11 are swaras)
      const RD_NOISE = 0.10;                // Share of notes a raga model allows to be noise / anya swaras
      const RD_CURATED_SHARE = 0.40;        // Weight of curated sancharas relative to the generic grammar
      // Default film-song pool: the top 60 ragas in the curated film-popularity ordering.
      // Saved sessions and exports keep the pool identifier 'film50' for compatibility.
      const RD_FILM_POOL_COUNT = 60;
      const RD_ALLOW_SURE_STATE = false;    // Guardrail: "ഉറപ്പ്" stays OFF until calibrated on the film dev set
      const RD_DEFAULT_SWARA_LABELS = ['സ', 'രി1', 'രി2', 'ഗ2', 'ഗ3', 'മ1', 'മ2', 'പ', 'ധ1', 'ധ2', 'നി2', 'നി3'];

      // Curated sancharas (characteristic phrases) for the ragas heard most in film and concert music.
      //
      // Notation: S R G M P D N in the middle octave, lowercase (s r g m p d n) for the lower octave,
      // a trailing ' for the upper octave. A swara without a number takes the variant the raga uses
      // (രി in മോഹനം is രി2); write the number when the raga has two (N2 / N3 in കാപി).
      //   phrases  sancharas separated by |
      //   jiva     swaras the raga dwells on        nyasa  swaras phrases come to rest on
      //   weak     swaras touched only in passing   anya   foreign swaras the raga tolerates
      // Ragas without an entry still get a full model from their arohanam and avarohanam.
      const RAGA_SIGNATURES = {
        'മോഹനം': {
          jiva: 'G D', nyasa: 'R G P D',
          phrases: "G P D S' | S' D P G R S | G R S d s | G P G R S | D P G R | G D P G R | S R G P G R | d s R G | P D S' R' G' R' S' D P | G P D P G R | d p d s R G"
        },
        'മധ്യമാവതി': {
          jiva: 'R M N', nyasa: 'R M P N',
          phrases: "R M P N S' | S' N P M R S | R M R S | n s R M R | M P N P M R | P N S' R' S' N P | R P M R S | N P M R | n s R S"
        },
        'ശ്രീ': {
          nyasa: 'R M P N', weak: 'G D',
          phrases: "S R M P N S' | S' N P M | P D N P M | R G R S | M R G R S | R P M R | P M R G R S | n s R M P | P S' N P M R | N P D N P M R G R S | R M P N P M"
        },
        'കല്യാണി': {
          jiva: 'R G D N',
          phrases: "n R G M | G M D N S' | N D M G R | D N R' S' N D P | P M G R S | G M P D N | N D P M G | n d n R G | G R S n d n S | R G M P D N S'"
        },
        'കാപി': {
          weak: 'D', anya: 'G3',
          phrases: "S R M P N3 S' | R M P N3 S' | S' N2 D N2 P | N2 P M G R S | M G R S n2 s | R G R S | P N2 D N2 P M G R | n2 s R M P | G R S n2 s R"
        },
        'ആഭേരി': {
          jiva: 'G M N', weak: 'R D',
          phrases: "n s G M P | G M P N S' | S' N D P M | P M G R S | M G R S n s | G M P M G R S | P N S' G' R' S' | N D P M G M P | S G M P N D P"
        },
        'ദർബാരികാനഡ': {
          jiva: 'G D', nyasa: 'R P',
          phrases: "n s R G M R S | M P D N P | G M R S | d n R S | S' D N P M P G M R S | M P N P G M R S | R' S' D N P | n s R S | S' N D N P | R G R S n s | M P M G R S | D P M P G M R S"
        },
        'ശുദ്ധധന്യാസി': {
          phrases: "G M P N S' | S' N P M G S | n s G M | P N P M G | M G S n s | G M G S | P M G M P N S' | n s G S"
        },
        'ശിവരഞ്ജിനി': {
          anya: 'G3',
          phrases: "S R G P | G P D S' | S' D P G R S | P D P G R | R G R S d s | D P G R S | G P D P G R | d s R G"
        },
        'ഹിന്ദോളം': {
          phrases: "G M D N S' | S' N D M G S | M D N D M G | n s G M G S | G M D M G S | D N S' G' S' N D | n d n S G | M G S n d"
        },
        'ഖരഹരപ്രിയ': {
          phrases: "R G M P | P D N D P M G R | G M P D N S' | N D P M G R S | R G M G R S | M P D P M G R | n d n S R G"
        },
        'ആനന്ദഭൈരവി': {
          jiva: 'G M P', anya: 'G3 D1 N3',
          phrases: "S G R G M | P D P S' | S' N D P M | G M P M G R S | M G R G M | P M G R S | n s G R G M P | G M P D P M G R"
        },
        'ശങ്കരാഭരണം': {
          phrases: "G M P D N S' | S' N D P M G R S | G M G R S | P D N S' R' | M G R G M P | D P M G R S n s | S n d n S R G"
        },
        'യമുനകല്യാണി': {
          anya: 'N3 M1',
          phrases: "S R G P | G P M P D | D P M P G R S | P M P G R | G R S d s R G | n3 R G P"
        },
        'ഹംസധ്വനി': {
          phrases: "G P N S' | S' N P G R S | n s R G | G P N P G R | R G P N S' | N P G R S | S R G R S n | n s G R G P | P G R S n p"
        },
        'വൃന്ദാവനസാരംഗ': {
          phrases: "R M P N3 S' | S' N2 P M R S | n3 s R M R | M P N2 P M R | R M R S n3 s | P N3 S' R' S' N2 P"
        },
        'ഹരികാംബോജി': {
          phrases: "S R G M P D N S' | S' N D P M G R S | G M P D N D P | M G R G M | D N S' R' S' N D P"
        },
        'ചാരുകേശി': {
          phrases: "P D N D P M G | M G R S n d n s | G M P D P M G R S | D N S' R' S' N D P"
        },
        'ചക്രവാകം': {
          phrases: "D N D P M G R S | G M P D N S' | M G R S n d n s"
        },
        'ജോഗ്': {
          phrases: "S G3 M P | P M G3 M G2 S | G3 M P N2 P | N2 P M G3 M G2 S | n2 s G3 M | G3 M G2 S | P N3 S'"
        },
        'ഷണ്മുഖപ്രിയ': {
          phrases: "P D N D P M G | N D P M G R S | M G R S n d n s | G M P D N S'"
        },
        'ആരഭി': {
          weak: 'G N',
          phrases: "S R M P D S' | P D S' N D P | D S' R' S' N D P | S' N D P M G R S | S' N D P | P M G R S | D P M G R S | R M P D P M G R | M G R S d s | S' D P M G R S | D S' R' S' D P | S R M G R S | R M G R S"
        },
        'കീരവാണി': {
          phrases: "P D N S' | N D P M G R S | G M P D P M G R | n s R G R S | D N S' R' S' N D P"
        },
        'പഹാഡി': {
          weak: 'M N',
          phrases: "S R G P D | P D S' D P | G P D P G R S | d s R G R S d | P G R S d p d s | G R S d s"
        },
        'പന്തുവരാളി': {
          phrases: "G M P D N S' | P D N D P M G R | M G R S n d n s | N D P M G R S"
        },
        'ദേശ്': {
          phrases: "R M P N3 S' | S' N2 D P | P D P M G R | G R G n3 S | R M P N2 D P | M G R G n3 S | N2 D P M G R"
        },
        'കാംബോജി': {
          weak: 'N', anya: 'N3',
          phrases: "S R G M P D S' | M G P D S' | S' N D P | P D S' R' G' R' S' | D P M G R S | G P D S' N D P | S R G M G R S | D S' R' S' N D P | P D M G R S | M G R G S"
        },
        'ശുദ്ധസാവേരി': {
          phrases: "S R M P D S' | S' D P M R S | R M R S d s | M P D P M R | D S' R' S' D P | R M P M R S | d s R M"
        },
        'ശുഭപന്തുവരാളി': {
          phrases: "D N S' R' S' N D P | P M G R S | G M P D P M G | n d n s R G R S"
        },
        'പീലു': {
          anya: 'G3 D1 R1',
          phrases: "n3 s G M P | P N3 S' | S' N2 D P M G | G R S n3 s | M G R S n3 s | G M P N2 D P"
        },
        'മായാമാളവഗൗള': {
          phrases: "S R G M P D N S' | S' N D P M G R S | G M P D P M G R | D N S' R' S' N D P | M G R S n d n s"
        },
        'ബാഗേശ്രി': {
          weak: 'P R',
          phrases: "d n s M G | G M D N S' | S' N D M G | M P D M G R S | n s G M D | D N D M G M | M G R S n d | G M D M G R S"
        },
        'ഗൗരിമനോഹരി': {
          phrases: "P D N S' R' | N D P M G R S | G M P D P M G R | R G M G R S n s"
        },
        'കാനഡ': {
          phrases: "G M R S | N P M G M R S | M D N S' | S R G M D | D N P M | P M G M R S | n s R G M R S | S' N P M G M R S | R G M D N S'"
        },
        'വലചി': {
          phrases: "S G P D N S' | S' N D P G S | G P D P G S | n d n s G | P D N D P G | G P D N S'"
        },
        'ശാമ': {
          weak: 'G',
          phrases: "S R M P D S' | S' D P M G R S | D P M G R | R M P D P M G R | M G R S d s | S R M G R S"
        },
        'ബിലഹരി': {
          weak: 'M N', anya: 'N2',
          phrases: "S R G P D S' | S' N D P | P M G R S | D P M G R S | R G P M G R | G P D S' N D P | R S n d s | S' N D P M G R S | G P D R' S' | R G P D S'"
        },
        'ബിഹാഗ്': {
          weak: 'R D',
          phrases: "n s G M1 P N S' | S' N D P | P M2 P G M1 G | G M1 G R S | P N S' N D P | G M1 P M2 P G M1 G R S | n s G M1 G"
        },
        'നഠഭൈരവി': {
          phrases: "P D N D P M G R | G M P D P | M G R S n d n s | D N S' R' S' N D P"
        },
        'നാട്ടക്കുറിഞ്ഞി': {
          weak: 'P',
          phrases: "M G S | G M N D N S' | S' N D M G S | N D M G M P G R S | n d n S R G M | M N D N P D N S' | G M P M G R S | S R G M N D M"
        },
        'രീതിഗൗള': {
          weak: 'P',
          phrases: "S G R G M | G M N D M | M N N S' | S' N D M | G M P M G R S | N D M G R S | n n s G R G M | M G R S | D M G R S | n s G R S | G M N N S'"
        },
        'ആഭോഗി': {
          phrases: "S R G M D S' | S' D M G R S | G M D M G R | d s R G R S | M D S' D M | R G M G R S | G M D S'"
        },
        'ബേഗഡ': {
          phrases: "S G R G M | M P D N2 D P | D P S' | S' N3 D P M G R S | D P M G R S | G M P D P | R G M G R S | P S' N3 D P"
        },
        'മാണ്ട്': {
          phrases: "S G M D N S' | S' N D P | P M G R S | G M D N D P | D P M G R S | n s G M"
        },
        'മലയമാരുതം': {
          phrases: "S R G P D N S' | S' N D P G R S | G P D N D P | P G R S n d | D N S' R' S' N D P | d n s R G P"
        },
        'നീലാംബരി': {
          phrases: "S R G M P | P D P N S' | S' N P M G | M G R G S | G M P N P M G R G S | P M G R G S"
        },
        'കല്യാണവസന്തം': {
          phrases: "S G M D N S' | S' N D P M G R S | G M D N D P M | M G R S n d n s"
        },
        'ഹംസാനന്ദി': {
          phrases: "n R G M | G M D N S' | S' N D M G R S | D N R' S' N D M | M G R S n d n | R G M D N S'"
        },
        'ഹംസനാദം': {
          phrases: "S R M P N S' | S' N P M R S | P N P M R | n s R M P | R M P N S' R'"
        },
        'അമൃതവർഷിണി': {
          phrases: "S G M P N S' | S' N P M G S | G M P M G S | n s G M | P N S' N P M G | n s G S"
        },
        'രേവതി': {
          phrases: "S R M P N S' | S' N P M R S | R M R S n s | M P N P M R | n s R M"
        },
        'നാട്ട': {
          phrases: "S R G M P N S' | S' N P M R S | G M P M R S | P N P M R | M R S n p"
        },
        'വസന്ത': {
          phrases: "S M G M D N S' | S' N D M G R S | M D N D M G | G M D N S' | G R S n d n s | N D M G M D"
        },
        'ശ്രീരഞ്ജിനി': {
          phrases: "S R G M D N S' | S' N D M G R S | G M D M G R | N D M G R S | R G M G R S | M D N S' R' S' N D"
        },
        'ശഹാന': {
          phrases: "R G M P | P M D N S' | N S' D N D P | P M G M R | G M R G R S | D N D P M G M R | n s R G M P M D | M D N S' R' | P M G M R G R S"
        },
        'തിലംഗ്': {
          phrases: "S G M P N3 S' | S' N2 P M G S | G M P N2 P M G | n3 s G M P | P N3 S' N2 P"
        },
        'ബൗളി': {
          weak: 'N',
          phrases: "S R G P D S' | S' N D P G R S | G P D P G R S | D P G R S"
        },
        'കമാസ്': {
          anya: 'N3',
          phrases: "S M G M P D N S' | S' N D P M G M | G M P D N D P | D N S' N D P M G | M G R S | M G M P D N S' | P D N D P M G M"
        },
        'സാവേരി': {
          weak: 'G N',
          phrases: "S R M P D S' | S' N D P | D P M G R S | P M G R S | R M P D P M G R | S' D P M G R S | d s R M"
        },
        'ഭൈരവി': {
          phrases: "S G R G M | P D2 N S' | S' N D1 P | P M G R S | G R G M P | N D1 P M G R S | M P D2 N S' | n s G R G M P D1 P"
        },
        'തോടി': {
          phrases: "G M P D N S' | N D P M G R S | G R S n d n s | D N S' R' G' R' S' | G M D N S' | d n s R G"
        },
        'ദ്വിജാവന്തി': {
          phrases: "R M G3 M P | P D S' | S' N D P | M G3 M R G2 R S | R G2 R S | n d n S R | D P M G3 M R"
        },
        'സുരുട്ടി': {
          phrases: "S R M P N S' | N D N S' | S' N D P | P M G P M R | M R S | R M P N D N S' | M G P M R S"
        },
        'കേദാരഗൗള': {
          phrases: "S R M P N S' | S' N D P | P M G R S | M G R S | R M P N D P | N D P M G R"
        },
        'കേദാരം': {
          phrases: "S M G M P N S' | S' N P M G R S | M G R S | P N S' N P | G M P N S'"
        },
        'സാരമതി': {
          phrases: "S' N D M G S | M G S | G M P D N S' | N D M G S"
        },
        'സിന്ധുഭൈരവി': {
          anya: 'G3 D2 N3',
          phrases: "S R2 G M P | n s G M P | G M P D N S' | S' N D P M G | S R2 G R2 S | n s R2 G R2 S | M G R2 G R1 S | M G R1 S | G R1 S n d n s | S R2 G M G R1 S | P M P M G R1 S | P D P M G R1 S"
        },
        'ഹമീർകല്യാണി': {
          phrases: "S P M2 P D N S' | S' N D P | P M2 M1 G P | G M1 R S | M1 G P M1 R S"
        },
        'സാരംഗ': {
          phrases: "P M2 R G M1 R S | D P M2 R | S R G M2 P | P D N S' | S' N D P M2 R"
        }
      };

      /**
       * Resolves a swara token such as "R", "n2" or "G3'" to a 0..11 semitone for one raga.
       * `variants` maps each swara letter to the variants (e.g. ['N2', 'N3']) the raga uses.
       * Returns -1 when the token is malformed or ambiguous.
       */
      function rdResolveSwaraToken(token, variants) {
        const m = /^([SRGMPDNsrgmpdn])([123])?'?$/.exec(token);
        if (!m) return -1;
        const letter = m[1].toUpperCase();
        if (letter === 'S') return 0;
        if (letter === 'P') return 7;
        let key = null;
        if (m[2]) {
          key = letter + m[2];
        } else {
          const have = variants[letter] || [];
          if (have.length !== 1) return -1;
          key = have[0];
        }
        return SWARAS[key] ? (SWARAS[key].semitones % 12) : -1;
      }

      /** Formats a 12-bit swara mask into readable Malayalam swara names (e.g. "സ രി2 ഗ3 പ ധ2"). */
      function rdFormatSwaraMask(mask, swaraBySemitone) {
        const parts = [];
        for (let s = 0; s < 12; s++) {
          if (mask & (1 << s)) {
            parts.push((swaraBySemitone && swaraBySemitone[s]) || RD_DEFAULT_SWARA_LABELS[s]);
          }
        }
        return parts.join(' ');
      }

      /**
       * Builds the exact, deterministic swara-sequence language model of one raga (or twin group).
       *
       * Instead of a Monte Carlo random walk (which introduced seed-dependent rank flips), the
       * two cyclic tracks (arohanam and avarohanam) plus a phrase-boundary state form a small
       * finite Markov chain (<= 21 states). Power iteration computes its exact stationary
       * distribution and exact unigram, bigram, and trigram expectations analytically, then
       * mixes in curated sancharas and applies back-off smoothing.
       */
      function rdBuildRagaModel(r, modelIndex, priorTotal, sig, extras = {}) {
        const semitoneMask = new Array(12).fill(false);
        const swaraBySemitone = new Array(12).fill(null);
        const variants = {};
        const toTrack = (keys) => {
          const out = [];
          (keys || []).forEach(k => {
            const sw = SWARAS[k];
            if (!sw) return;
            const pc = sw.semitones % 12;
            semitoneMask[pc] = true;
            if (k !== 'S_TOP') {
              if (!swaraBySemitone[pc]) swaraBySemitone[pc] = sw.variant;
              const letter = k[0];
              if (letter !== 'S' && letter !== 'P') {
                variants[letter] = variants[letter] || [];
                if (!variants[letter].includes(k)) variants[letter].push(k);
              }
            }
            if (out.length === 0 || out[out.length - 1] !== pc) out.push(pc);
          });
          // Tracks are cyclic: the closing സ̇ is the opening സ of the next octave.
          if (out.length > 1 && out[out.length - 1] === out[0]) out.pop();
          return out.length > 0 ? out : [0];
        };
        const aro = toTrack(r.arohanam);
        const ava = toTrack(r.avarohanam);
        semitoneMask[0] = true;
        swaraBySemitone[0] = 'സ';

        // Curated signature
        const problems = [];
        const parseSet = (text) => {
          const set = new Array(12).fill(false);
          (text || '').split(/\s+/).filter(Boolean).forEach(tok => {
            const pc = rdResolveSwaraToken(tok, variants);
            if (pc < 0) problems.push(tok); else set[pc] = true;
          });
          return set;
        };
        const isJiva = parseSet(sig && sig.jiva);
        const isNyasa = parseSet(sig && sig.nyasa);
        const isWeak = parseSet(sig && sig.weak);
        const isAnya = parseSet(sig && sig.anya);
        const phrases = [];
        if (sig && sig.phrases) {
          sig.phrases.split('|').forEach(part => {
            const pcs = [];
            let ok = true;
            part.trim().split(/\s+/).filter(Boolean).forEach(tok => {
              const pc = rdResolveSwaraToken(tok, variants);
              if (pc < 0) { ok = false; problems.push(tok); return; }
              if (pcs.length === 0 || pcs[pcs.length - 1] !== pc) pcs.push(pc);
            });
            if (ok && pcs.length >= 2) phrases.push(pcs);
          });
        }
        for (let s = 0; s < 12; s++) {
          if (isAnya[s] && semitoneMask[s]) isAnya[s] = false;
          if (!semitoneMask[s]) { isJiva[s] = false; isNyasa[s] = false; isWeak[s] = false; }
        }
        isNyasa[0] = true;
        if (semitoneMask[7] && !isWeak[7]) isNyasa[7] = true;

        const posA = Array.from({ length: 12 }, () => []);
        const posD = Array.from({ length: 12 }, () => []);
        aro.forEach((pc, i) => posA[pc].push(i));
        ava.forEach((pc, i) => posD[pc].push(i));

        // How long the melody dwells on each swara (drives the duration histogram model)
        const dwell = new Float64Array(12);
        const startW = new Float64Array(12);
        let startTotal = 0;
        for (let s = 0; s < 12; s++) {
          if (!semitoneMask[s]) continue;
          const oneWay = (posA[s].length === 0) !== (posD[s].length === 0);
          dwell[s] = s === 0 ? 2.2 : (s === 7 ? 1.5 : (isJiva[s] ? 1.25 : 1.0));
          // Avoid double-crushing weak one-way swaras (e.g. descending-only G3/N3 in Arabhi)
          if (isWeak[s]) dwell[s] *= 0.55;
          else if (oneWay) dwell[s] *= 0.8;
          startW[s] = s === 0 ? 3.0 : (s === 7 ? 2.0 : ((isJiva[s] || isNyasa[s]) ? 1.5 : 1.0));
          if (isWeak[s]) startW[s] *= 0.4;
          startTotal += startW[s];
        }

        // Exact transition matrix over states: [0..nA-1] aro, [nA..nA+nD-1] ava, [B] phrase boundary
        const SYM = 13;
        const STEP_W = [0.66, 0.22, 0.08, 0.04];
        const P_TURN = 0.32;
        const nA = aro.length;
        const nD = ava.length;
        const B = nA + nD;
        const nS = B + 1;
        const stateSw = new Int8Array(nS);
        for (let i = 0; i < nA; i++) stateSw[i] = aro[i];
        for (let i = 0; i < nD; i++) stateSw[nA + i] = ava[i];
        stateSw[B] = RD_BOUNDARY;

        const P = new Float64Array(nS * nS);
        for (let pc = 0; pc < 12; pc++) {
          if (startW[pc] <= 0) continue;
          const pPc = startW[pc] / startTotal;
          const pA = posA[pc].length > 0 ? (posD[pc].length > 0 ? 0.6 : 1.0) : 0;
          if (pA > 0) {
            const share = (pPc * pA) / posA[pc].length;
            for (let i = 0; i < posA[pc].length; i++) P[B * nS + posA[pc][i]] += share;
          }
          if (1 - pA > 0) {
            const share = (pPc * (1 - pA)) / posD[pc].length;
            for (let i = 0; i < posD[pc].length; i++) P[B * nS + (nA + posD[pc][i])] += share;
          }
        }
        for (let u = 0; u < B; u++) {
          const tr = u < nA ? 0 : 1;
          const pos = tr === 0 ? u : u - nA;
          const cur = stateSw[u];
          const pEnd = Math.min(0.45, 0.055 * (cur === 0 ? 3.5 : (isNyasa[cur] ? 2.4 : 1)) * (isWeak[cur] ? 0.4 : 1));
          P[u * nS + B] += pEnd;
          const cont = 1 - pEnd;
          const otherList = tr === 0 ? posD[cur] : posA[cur];
          const stayProb = otherList.length > 0 ? cont * (1 - P_TURN) : cont;
          const turnProb = otherList.length > 0 ? (cont * P_TURN) / otherList.length : 0;
          const addSteps = (fromTr, fromPos, weight) => {
            const seq = fromTr === 0 ? aro : ava;
            const off = fromTr === 0 ? 0 : nA;
            let wSum = 0;
            const targets = [];
            for (let ki = 0; ki < STEP_W.length; ki++) {
              const nxtPos = (fromPos + ki + 1) % seq.length;
              if (seq[nxtPos] !== cur) {
                targets.push([off + nxtPos, STEP_W[ki]]);
                wSum += STEP_W[ki];
              }
            }
            if (wSum > 0) {
              for (let i = 0; i < targets.length; i++) P[u * nS + targets[i][0]] += weight * (targets[i][1] / wSum);
            } else {
              P[u * nS + B] += weight;
            }
          };
          // Allow a modest 1-step oscillation back to the preceding swara along the same track
          // (kampita / local turnaround). Without it, one-way and vakra swaras assign zero reverse
          // probability (e.g. G2 -> R2 -> S or S -> R1 -> G2 in bhashanga ragas like Sindhubhairavi),
          // causing ragas that omit the swara entirely to score higher via unigram backoff.
          const P_BACK_STEP = 0.15;
          const seqCur = tr === 0 ? aro : ava;
          const offCur = tr === 0 ? 0 : nA;
          const prevPos = (pos - 1 + seqCur.length) % seqCur.length;
          if (seqCur[prevPos] !== cur) {
            addSteps(tr, pos, stayProb * (1 - P_BACK_STEP));
            P[u * nS + (offCur + prevPos)] += stayProb * P_BACK_STEP;
          } else {
            addSteps(tr, pos, stayProb);
          }
          if (turnProb > 0) {
            for (let i = 0; i < otherList.length; i++) addSteps(1 - tr, otherList[i], turnProb);
          }
        }

        // Exact stationary distribution via power iteration
        let pi = new Float64Array(nS).fill(1 / nS);
        let next = new Float64Array(nS);
        for (let it = 0; it < 40; it++) {
          next.fill(0);
          for (let u = 0; u < nS; u++) {
            const pu = pi[u];
            if (pu === 0) continue;
            const row = u * nS;
            for (let v = 0; v < nS; v++) next[v] += pu * P[row + v];
          }
          const tmp = pi;
          pi = next;
          next = tmp;
        }

        // Exact expected n-gram counts scaled to 6000 tokens
        const SCALE = 6000;
        const c1 = new Float64Array(SYM);
        const c2 = new Float64Array(SYM * SYM);
        const c3 = new Float64Array(SYM * SYM * SYM);
        const durW = new Float64Array(12);
        for (let u = 0; u < nS; u++) {
          const pu = pi[u] * SCALE;
          if (pu <= 1e-12) continue;
          const su = stateSw[u];
          c1[su] += pu;
          if (su < 12) durW[su] += pu * dwell[su];
          const rowU = u * nS;
          for (let v = 0; v < nS; v++) {
            const puv = P[rowU + v];
            if (puv <= 1e-12) continue;
            const sv = stateSw[v];
            const w2 = pu * puv;
            c2[su * SYM + sv] += w2;
            const rowV = v * nS;
            if (su === RD_BOUNDARY) {
              // Phrases contain at least two swaras before ending
              const pCont = 1 - P[rowV + B];
              if (pCont > 1e-9) {
                for (let w = 0; w < B; w++) {
                  const pvw = P[rowV + w];
                  if (pvw <= 1e-12) continue;
                  c3[(RD_BOUNDARY * SYM + sv) * SYM + stateSw[w]] += w2 * (pvw / pCont);
                }
              }
            } else if (sv === RD_BOUNDARY) {
              // After a boundary, context resets to (RD_BOUNDARY, RD_BOUNDARY) for the next phrase start
              for (let w = 0; w < B; w++) {
                const pvw = P[rowV + w];
                if (pvw <= 1e-12) continue;
                c3[(RD_BOUNDARY * SYM + RD_BOUNDARY) * SYM + stateSw[w]] += w2 * pvw;
              }
            } else {
              for (let w = 0; w < nS; w++) {
                const pvw = P[rowV + w];
                if (pvw <= 1e-12) continue;
                c3[(su * SYM + sv) * SYM + stateSw[w]] += w2 * pvw;
              }
            }
          }
        }

        // Mix in curated sancharas
        if (phrases.length > 0) {
          let tokens = 0;
          phrases.forEach(p => { tokens += p.length; });
          const wc = (RD_CURATED_SHARE * SCALE) / Math.max(1, tokens);
          phrases.forEach(p => {
            for (let i = 0; i < p.length; i++) {
              const c = p[i];
              c1[c] += wc;
              durW[c] += wc * (dwell[c] || 1);
              if (i >= 1) c2[p[i - 1] * SYM + c] += wc;
              if (i >= 2) c3[(p[i - 2] * SYM + p[i - 1]) * SYM + c] += wc;
            }
          });
        }

        // Smoothed grammar probabilities with back-off: trigram -> bigram -> unigram
        const g1 = new Float64Array(SYM);
        let g1Total = 0;
        let c1Total = 0;
        for (let c = 0; c < SYM; c++) c1Total += c1[c];
        for (let c = 0; c < SYM; c++) {
          const inGrammar = c === RD_BOUNDARY || semitoneMask[c];
          g1[c] = inGrammar ? (c1[c] + 0.001 * c1Total) : 0;
          g1Total += g1[c];
        }
        for (let c = 0; c < SYM; c++) g1[c] /= g1Total;

        // Noise distribution: any of the 12 swaras, tolerated anya swaras three times as likely
        const noise = new Float64Array(SYM);
        let noiseTotal = 0;
        for (let c = 0; c < 12; c++) { noise[c] = isAnya[c] ? 3 : 1; noiseTotal += noise[c]; }
        for (let c = 0; c < 12; c++) noise[c] /= noiseTotal;

        const g2 = new Float64Array(SYM * SYM);
        for (let b = 0; b < SYM; b++) {
          let n = 0;
          for (let c = 0; c < SYM; c++) n += c2[b * SYM + c];
          const k2 = 0.06 * n + 2;
          for (let c = 0; c < SYM; c++) g2[b * SYM + c] = (c2[b * SYM + c] + k2 * g1[c]) / (n + k2);
        }
        const logTri = new Float32Array(SYM * SYM * SYM);
        for (let a = 0; a < SYM; a++) {
          for (let b = 0; b < SYM; b++) {
            const base = (a * SYM + b) * SYM;
            let n = 0;
            for (let c = 0; c < SYM; c++) n += c3[base + c];
            const k3 = 0.12 * n + 2;
            for (let c = 0; c < SYM; c++) {
              const g3 = (c3[base + c] + k3 * g2[b * SYM + c]) / (n + k3);
              logTri[base + c] = Math.log((1 - RD_NOISE) * g3 + RD_NOISE * noise[c] + 1e-9);
            }
          }
        }

        const logDur = new Float32Array(12);
        let durTotal = 0;
        for (let s = 0; s < 12; s++) durTotal += durW[s];
        for (let s = 0; s < 12; s++) {
          const d = durTotal > 0 ? durW[s] / durTotal : 0;
          logDur[s] = Math.log((1 - RD_NOISE) * d + RD_NOISE * noise[s] + 1e-9);
        }

        let scaleSize = 0;
        let familyMask = 0;
        for (let s = 0; s < 12; s++) {
          if (semitoneMask[s]) {
            scaleSize++;
            familyMask |= (1 << s);
          }
        }

        const mergedSc = extras.mergedSc !== undefined ? extras.mergedSc : (r.sc || 0);
        const aliases = extras.aliases || [];
        const aliasNames = aliases.map(a => a.name);
        const allNames = [r.name].concat(aliasNames);

        return {
          raga: r,
          aliases,
          aliasNames,
          allNames,
          mergedSc,
          inFilm50: !!extras.inFilm50,
          index: modelIndex,
          semitoneMask,
          familyMask,
          familySwarasText: rdFormatSwaraMask(familyMask, swaraBySemitone),
          swaraBySemitone,
          scaleSize,
          isWeak,
          isJiva,
          isNyasa,
          isAnya,
          phrases,
          logTri,
          logDur,
          logPrior: Math.log((mergedSc + 0.7) / priorTotal),
          problems
        };
      }

      let rdRagaModelCache = null;
      /**
       * Lazily builds (once) and returns the deterministic language models of all unique ragas.
       * Identical-scale twin pairs (e.g. ആഭേരി / ഭീംപ്ലാസി / ധനാശ്രീ, മധ്യമാവതി / മേഘമൽഹാർ / മേഘ്)
       * are merged into one entry so they never split votes or occupy multiple shortlist slots.
       */
      function rdGetRagaModels() {
        if (!rdRagaModelCache) {
          const scaleKey = (r) => (r.arohanam || []).join(' ') + '|' + (r.avarohanam || []).join(' ');
          const groups = new Map();
          CARNATIC_RAGAS.forEach((r, idx) => {
            const k = scaleKey(r);
            if (!groups.has(k)) groups.set(k, []);
            groups.get(k).push({ r, idx });
          });

          const mergedList = [];
          groups.forEach((members) => {
            members.sort((a, b) => ((b.r.sc || 0) - (a.r.sc || 0)) || (a.r.rank - b.r.rank));
            const primary = members[0].r;
            const aliases = members.slice(1).map(m => m.r);
            const mergedSc = members.reduce((s, m) => s + (m.r.sc || 0), 0);
            let sig = null;
            for (let i = 0; i < members.length; i++) {
              if (RAGA_SIGNATURES[members[i].r.name]) { sig = RAGA_SIGNATURES[members[i].r.name]; break; }
            }
            mergedList.push({ primary, aliases, mergedSc, sig });
          });

          // Rank by Malayalam film frequency so the first RD_FILM_POOL_COUNT form the default film-song pool
          mergedList.sort((a, b) => (b.mergedSc - a.mergedSc) || (a.primary.rank - b.primary.rank));
          let priorTotal = 0;
          mergedList.forEach((g, i) => {
            g.inFilm50 = i < RD_FILM_POOL_COUNT;
            priorTotal += g.mergedSc + 0.7;
          });

          rdRagaModelCache = mergedList.map((g, i) =>
            rdBuildRagaModel(g.primary, i, priorTotal, g.sig, {
              aliases: g.aliases,
              mergedSc: g.mergedSc,
              inFilm50: g.inFilm50
            })
          );
          rdRagaModelCache.forEach(m => {
            if (m.problems.length > 0) {
              console.warn(`Raga signature of ${m.raga.name} has unresolved swaras:`, m.problems.join(' '));
            }
          });
        }
        return rdRagaModelCache;
      }
