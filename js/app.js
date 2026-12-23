(function () {
      'use strict';

      // =========================================================================
      // 0. BILINGUAL I18N CATALOG & HELPERS (Malayalam default / English)
      // =========================================================================
      const PAATTU_HAS_NEURAL = true;
      const I18N = window.__PAATTU_DATA__.i18n;
      const RD_PILOT_QUEUE_EN = window.__PAATTU_DATA__.pilotQueueEn;
      let currentLang = (document.documentElement.getAttribute('lang') === 'en') ? 'en' : 'ml';

      function t(key, params) {
        const dict = I18N[currentLang] || I18N.ml;
        let str = (dict && dict[key] !== undefined) ? dict[key] : (I18N.ml[key] !== undefined ? I18N.ml[key] : key);
        if (params) {
          Object.keys(params).forEach(k => {
            str = str.replace(new RegExp('\{' + k + '\}', 'g'), String(params[k]));
          });
        }
        return str;
      }

      function tSwaraUnit(n) {
        return n === 1 ? t('swara_unit_one') : t('swara_unit_other');
      }

      const ML_SWARA_TO_EN = {
        'സ': 'S', 'രി1': 'R1', 'രി2': 'R2', 'രി3': 'R3',
        'ഗ1': 'G1', 'ഗ2': 'G2', 'ഗ3': 'G3',
        'മ1': 'M1', 'മ2': 'M2', 'പ': 'P',
        'ധ1': 'D1', 'ധ2': 'D2', 'ധ3': 'D3',
        'നി1': 'N1', 'നി2': 'N2', 'നി3': 'N3',
        'സ̇': 'Ṡ'
      };
      const RD_DEFAULT_SWARA_LABELS_EN = ['S', 'R1', 'R2', 'G2', 'G3', 'M1', 'M2', 'P', 'D1', 'D2', 'N2', 'N3'];

      function localizeSwaraToken(tok) {
        if (currentLang !== 'en') return tok;
        return ML_SWARA_TO_EN[tok] || tok;
      }

      function formatSwaraMaskLocalized(mask, swaraBySemitone) {
        const out = [];
        for (let s = 0; s < 12; s++) {
          if (mask & (1 << s)) {
            const raw = (swaraBySemitone && swaraBySemitone[s]) || (typeof RD_DEFAULT_SWARA_LABELS !== 'undefined' ? RD_DEFAULT_SWARA_LABELS[s] : RD_DEFAULT_SWARA_LABELS_EN[s]);
            out.push(localizeSwaraToken(raw));
          }
        }
        return out.join(' ');
      }

      // =========================================================================
      // 1. SCALES (ശ്രുതി / കട്ട) & ALL 17 CARNATIC SWARASTHANAS
      // =========================================================================

      const SCALES = [
        { id: 'C',  name: 'C',  kattai: '1 കട്ട',   shortKattai: '1',  freq3: 130.8128, desc: 'പുരുഷ ശബ്ദത്തിനും പുല്ലാങ്കുഴലിനും അനുയോജ്യമായ ഒന്നാം കട്ട ശ്രുതി.', descEn: '1 Kattai (C3), suited for male voices and bamboo flute.' },
        { id: 'C#', name: 'C♯', kattai: '1½ കട്ട',  shortKattai: '1½', freq3: 138.5913, desc: 'പുരുഷ ശബ്ദത്തിന് അനുയോജ്യമായ ഒന്നര കട്ട ശ്രുതി.', descEn: '1½ Kattai (C♯3), a common male concert sruthi.' },
        { id: 'D',  name: 'D',  kattai: '2 കട്ട',   shortKattai: '2',  freq3: 146.8324, desc: 'പുരുഷ ശബ്ദത്തിനും വീണയ്ക്കും സാധാരണയായി ഉപയോഗിക്കുന്ന രണ്ടാം കട്ട ശ്രുതി.', descEn: '2 Kattai (D3), widely used for male vocals and veena.' },
        { id: 'D#', name: 'D♯', kattai: '2½ കട്ട',  shortKattai: '2½', freq3: 155.5635, desc: 'രണ്ടര കട്ട ശ്രുതി (D♯ / E♭).', descEn: '2½ Kattai (D♯3 / E♭3), popular for film and concert vocals.' },
        { id: 'E',  name: 'E',  kattai: '3 കട്ട',   shortKattai: '3',  freq3: 164.8138, desc: 'വയലിനും ഉയർന്ന പുരുഷ ശബ്ദത്തിനും ഉപയോഗിക്കുന്ന മൂന്നാം കട്ട ശ്രുതി.', descEn: '3 Kattai (E3), suited for violin and higher male voices.' },
        { id: 'F',  name: 'F',  kattai: '4 കട്ട',   shortKattai: '4',  freq3: 174.6141, desc: 'നാലാം കട്ട ശ്രുതി, ഇടത്തരം ശബ്ദമുള്ളവർക്ക് അനുയോജ്യം.', descEn: '4 Kattai (F3), comfortable for mid-range voices.' },
        { id: 'F#', name: 'F♯', kattai: '4½ കട്ട',  shortKattai: '4½', freq3: 184.9972, desc: 'നാലര കട്ട ശ്രുതി, സ്ത്രീകളുടെയും കുട്ടികളുടെയും സംഗീത പഠനത്തിന് ഏറ്റവും കൂടുതൽ ഉപയോഗിക്കുന്നു.', descEn: '4½ Kattai (F♯3), widely used by female and young learners.' },
        { id: 'G',  name: 'G',  kattai: '5 കട്ട',   shortKattai: '5',  freq3: 195.9977, desc: 'അഞ്ചാം കട്ട ശ്രുതി (G · 196.0 Hz), കർണ്ണാടക സംഗീത പഠനത്തിന് ഏറ്റവും കൂടുതൽ ഉപയോഗിക്കുന്ന ശ്രുതി.', descEn: '5 Kattai (G3 · 196.0 Hz), the most widely taught Carnatic sruthi.' },
        { id: 'G#', name: 'G♯', kattai: '5½ കട്ട',  shortKattai: '5½', freq3: 207.6523, desc: 'അഞ്ചര കട്ട ശ്രുതി, സ്ത്രീ ശബ്ദത്തിന് വളരെ അനുയോജ്യമായ ശ്രുതി.', descEn: '5½ Kattai (G♯3 / A♭3), very comfortable for female voices.' },
        { id: 'A',  name: 'A',  kattai: '6 കട്ട',   shortKattai: '6',  freq3: 220.0000, desc: 'ആറാം കട്ട ശ്രുതി (A3 = 220.0 Hz).', descEn: '6 Kattai (A3 = 220.0 Hz).' },
        { id: 'A#', name: 'A♯', kattai: '6½ കട്ട',  shortKattai: '6½', freq3: 233.0819, desc: 'ആറര കട്ട ശ്രുതി (A♯ / B♭).', descEn: '6½ Kattai (A♯3 / B♭3).' },
        { id: 'B',  name: 'B',  kattai: '7 കട്ട',   shortKattai: '7',  freq3: 246.9417, desc: 'ഏഴാം കട്ട ശ്രുതി (B3 = 246.9 Hz).', descEn: '7 Kattai (B3 = 246.9 Hz).' }
      ];

      // All 16 Carnatic Swarasthanas + Tara Sthayi Shadjam
      const SWARAS = {
        S:     { key: 'S',     short: 'സ',  variant: 'സ',   variantEn: 'S',  baseMl: 'സ',   baseEn: 'S',  mandra: 'സ̣',   tara: 'സ̇',   fullName: 'ഷഡ്ജം',            fullNameEn: 'Shadjam',                semitones: 0,  jiRatio: 1/1,   ratioText: '1 : 1',   jiCents: 0,       etCents: 0,    vowelType: 'a', baseGroup: 'S' },
        R1:    { key: 'R1',    short: 'രി', variant: 'രി1', variantEn: 'R1', baseMl: 'രി1', baseEn: 'R1', mandra: 'രി̣1', tara: 'രി̇1', fullName: 'ശുദ്ധ ഋഷഭം',      fullNameEn: 'Shuddha Rishabham',      semitones: 1,  jiRatio: 16/15, ratioText: '16 : 15', jiCents: 111.73,  etCents: 100,  vowelType: 'i', baseGroup: 'R' },
        R2:    { key: 'R2',    short: 'രി', variant: 'രി2', variantEn: 'R2', baseMl: 'രി2', baseEn: 'R2', mandra: 'രി̣2', tara: 'രി̇2', fullName: 'ചതുശ്രുതി ഋഷഭം',  fullNameEn: 'Chathushruthi Rishabham', semitones: 2, jiRatio: 9/8,   ratioText: '9 : 8',   jiCents: 203.91,  etCents: 200,  vowelType: 'i', baseGroup: 'R' },
        R3:    { key: 'R3',    short: 'രി', variant: 'രി3', variantEn: 'R3', baseMl: 'രി3', baseEn: 'R3', mandra: 'രി̣3', tara: 'രി̇3', fullName: 'ഷഡ്ശ്രുതി ഋഷഭം',  fullNameEn: 'Shatshruthi Rishabham',  semitones: 3,  jiRatio: 6/5,   ratioText: '6 : 5',   jiCents: 315.64,  etCents: 300,  vowelType: 'i', baseGroup: 'R' },
        G1:    { key: 'G1',    short: 'ഗ',  variant: 'ഗ1',  variantEn: 'G1', baseMl: 'ഗ1',  baseEn: 'G1', mandra: 'ഗ̣1',  tara: 'ഗ̇1',  fullName: 'ശുദ്ധ ഗാന്ധാരം',   fullNameEn: 'Shuddha Gandharam',      semitones: 2,  jiRatio: 9/8,   ratioText: '9 : 8',   jiCents: 203.91,  etCents: 200,  vowelType: 'a', baseGroup: 'G' },
        G2:    { key: 'G2',    short: 'ഗ',  variant: 'ഗ2',  variantEn: 'G2', baseMl: 'ഗ2',  baseEn: 'G2', mandra: 'ഗ̣2',  tara: 'ഗ̇2',  fullName: 'സാധാരണ ഗാന്ധാരം',  fullNameEn: 'Sadharana Gandharam',    semitones: 3,  jiRatio: 6/5,   ratioText: '6 : 5',   jiCents: 315.64,  etCents: 300,  vowelType: 'a', baseGroup: 'G' },
        G3:    { key: 'G3',    short: 'ഗ',  variant: 'ഗ3',  variantEn: 'G3', baseMl: 'ഗ3',  baseEn: 'G3', mandra: 'ഗ̣3',  tara: 'ഗ̇3',  fullName: 'അന്തര ഗാന്ധാരം',   fullNameEn: 'Antara Gandharam',       semitones: 4,  jiRatio: 5/4,   ratioText: '5 : 4',   jiCents: 386.31,  etCents: 400,  vowelType: 'a', baseGroup: 'G' },
        M1:    { key: 'M1',    short: 'മ',  variant: 'മ1',  variantEn: 'M1', baseMl: 'മ1',  baseEn: 'M1', mandra: 'മ̣1',  tara: 'മ̇1',  fullName: 'ശുദ്ധ മധ്യമം',    fullNameEn: 'Shuddha Madhyamam',      semitones: 5,  jiRatio: 4/3,   ratioText: '4 : 3',   jiCents: 498.04,  etCents: 500,  vowelType: 'a', baseGroup: 'M' },
        M2:    { key: 'M2',    short: 'മ',  variant: 'മ2',  variantEn: 'M2', baseMl: 'മ2',  baseEn: 'M2', mandra: 'മ̣2',  tara: 'മ̇2',  fullName: 'പ്രതി മധ്യമം',    fullNameEn: 'Prati Madhyamam',        semitones: 6,  jiRatio: 45/32, ratioText: '45 : 32', jiCents: 590.22,  etCents: 600,  vowelType: 'a', baseGroup: 'M' },
        P:     { key: 'P',     short: 'പ',  variant: 'പ',   variantEn: 'P',  baseMl: 'പ',   baseEn: 'P',  mandra: 'പ̣',   tara: 'പ̇',   fullName: 'പഞ്ചമം',          fullNameEn: 'Panchamam',              semitones: 7,  jiRatio: 3/2,   ratioText: '3 : 2',   jiCents: 701.96,  etCents: 700,  vowelType: 'a', baseGroup: 'P' },
        D1:    { key: 'D1',    short: 'ധ',  variant: 'ധ1',  variantEn: 'D1', baseMl: 'ധ1',  baseEn: 'D1', mandra: 'ധ̣1',  tara: 'ധ̇1',  fullName: 'ശുദ്ധ ധൈവതം',     fullNameEn: 'Shuddha Dhaivatham',     semitones: 8,  jiRatio: 8/5,   ratioText: '8 : 5',   jiCents: 813.69,  etCents: 800,  vowelType: 'a', baseGroup: 'D' },
        D2:    { key: 'D2',    short: 'ധ',  variant: 'ധ2',  variantEn: 'D2', baseMl: 'ധ2',  baseEn: 'D2', mandra: 'ധ̣2',  tara: 'ധ̇2',  fullName: 'ചതുശ്രുതി ധൈവതം', fullNameEn: 'Chathushruthi Dhaivatham', semitones: 9, jiRatio: 5/3,   ratioText: '5 : 3',   jiCents: 884.36,  etCents: 900,  vowelType: 'a', baseGroup: 'D' },
        D3:    { key: 'D3',    short: 'ധ',  variant: 'ധ3',  variantEn: 'D3', baseMl: 'ധ3',  baseEn: 'D3', mandra: 'ധ̣3',  tara: 'ധ̇3',  fullName: 'ഷഡ്ശ്രുതി ധൈവതം', fullNameEn: 'Shatshruthi Dhaivatham', semitones: 10, jiRatio: 9/5,   ratioText: '9 : 5',   jiCents: 1017.60, etCents: 1000, vowelType: 'a', baseGroup: 'D' },
        N1:    { key: 'N1',    short: 'നി', variant: 'നി1', variantEn: 'N1', baseMl: 'നി1', baseEn: 'N1', mandra: 'നി̣1', tara: 'നി̇1', fullName: 'ശുദ്ധ നിഷാദം',    fullNameEn: 'Shuddha Nishadam',       semitones: 9,  jiRatio: 5/3,   ratioText: '5 : 3',   jiCents: 884.36,  etCents: 900,  vowelType: 'i', baseGroup: 'N' },
        N2:    { key: 'N2',    short: 'നി', variant: 'നി2', variantEn: 'N2', baseMl: 'നി2', baseEn: 'N2', mandra: 'നി̣2', tara: 'നി̇2', fullName: 'കൈശികി നിഷാദം',   fullNameEn: 'Kaisiki Nishadam',       semitones: 10, jiRatio: 9/5,   ratioText: '9 : 5',   jiCents: 1017.60, etCents: 1000, vowelType: 'i', baseGroup: 'N' },
        N3:    { key: 'N3',    short: 'നി', variant: 'നി3', variantEn: 'N3', baseMl: 'നി3', baseEn: 'N3', mandra: 'നി̣3', tara: 'നി̇3', fullName: 'കാകളി നിഷാദം',    fullNameEn: 'Kakali Nishadam',        semitones: 11, jiRatio: 15/8,  ratioText: '15 : 8',  jiCents: 1088.27, etCents: 1100, vowelType: 'i', baseGroup: 'N' },
        S_TOP: { key: 'S_TOP', short: 'സ̇', variant: 'സ̇',  variantEn: 'Ṡ',  baseMl: 'സ',   baseEn: 'S',  mandra: 'സ',   tara: 'സ̈',   fullName: 'താരസ്ഥായി ഷഡ്ജം', fullNameEn: 'Tara Sthayi Shadjam',    semitones: 12, jiRatio: 2/1,   ratioText: '2 : 1',   jiCents: 1200,    etCents: 1200, vowelType: 'a', baseGroup: 'S_TOP' }
      };

      // All 234 Ragas (197 popular ragas + all 72 Melakartas)
      const CARNATIC_RAGAS = window.__PAATTU_DATA__.ragas;
      const RAGA_BY_ML_NAME = new Map();
      const RAGA_BY_EN_LOWER = new Map();
      CARNATIC_RAGAS.forEach(r => {
        RAGA_BY_ML_NAME.set(r.name, r);
        if (r.nameEn) RAGA_BY_EN_LOWER.set(r.nameEn.toLowerCase(), r);
      });

      function getRagaName(r) {
        if (!r) return '';
        return currentLang === 'en' ? (r.nameEn || r.name) : r.name;
      }

      function getParentMelaName(r) {
        if (!r) return '';
        return currentLang === 'en' ? (r.parentMelaNameEn || r.parentMelaName || '') : (r.parentMelaName || '');
      }

      function getScaleKattai(sc) {
        if (!sc) return '';
        return currentLang === 'en' ? `${sc.shortKattai} Kattai` : sc.kattai;
      }

      function getScaleKattaiShort(sc) {
        if (!sc) return '';
        return currentLang === 'en' ? `${sc.shortKattai} K` : `${sc.shortKattai} കട്ട`;
      }

      function getScaleDesc(sc) {
        if (!sc) return '';
        return currentLang === 'en' ? (sc.descEn || sc.desc) : sc.desc;
      }

      function getSwaraVariant(swKey) {
        const sw = SWARAS[swKey];
        if (!sw) return swKey;
        return currentLang === 'en' ? sw.variantEn : sw.variant;
      }

      function getSwaraBase(swKey) {
        const sw = SWARAS[swKey];
        if (!sw) return swKey;
        return currentLang === 'en' ? sw.baseEn : sw.baseMl;
      }

      function getSwaraFullName(swKey) {
        const sw = SWARAS[swKey];
        if (!sw) return swKey;
        return currentLang === 'en' ? sw.fullNameEn : sw.fullName;
      }

      function getInstrumentLabel(instId) {
        return t('inst_' + (instId || 'harmonium'));
      }

      function getThalaLabel(th) {
        if (!th || !th.id) return t('thala_free');
        return t('thala_' + th.id);
      }

      function setSvgIcon(svgEl, symbolId) {
        if (!svgEl) return;
        svgEl.innerHTML = `<use href="#${symbolId}"/>`;
      }

      function isAndroidApp() {
        return typeof window !== 'undefined' && !!window.AndroidBridge;
      }

      function syncAndroidKeepScreenOn() {
        if (!isAndroidApp() || !window.AndroidBridge.setKeepScreenOn) return;
        const active = !!(state.isListening || state.isDroneOn || state.isPlayingSequence || (state.ragaDetect && state.ragaDetect.isRunning));
        try { window.AndroidBridge.setKeepScreenOn(active); } catch (_) {}
      }

      // Precompute popular Janya ragas grouped by parent Melakarta number (ordered by popularity)
      const JANYAS_BY_MELA_NUM = new Map();
      CARNATIC_RAGAS.forEach(r => {
        if (!r.isMelakarta && r.parentMelaNum != null) {
          if (!JANYAS_BY_MELA_NUM.has(r.parentMelaNum)) {
            JANYAS_BY_MELA_NUM.set(r.parentMelaNum, []);
          }
          JANYAS_BY_MELA_NUM.get(r.parentMelaNum).push(r);
        }
      });
      JANYAS_BY_MELA_NUM.forEach(list => {
        list.sort((a, b) => ((b.sc || 0) - (a.sc || 0)) || (a.rank - b.rank));
      });

      // Structural classification & Swara Clock reflection-symmetry engine across all 234 ragas
      const SWARA_SEMI_MAP = {
        S: 0, S_TOP: 12,
        R1: 1, R2: 2, G1: 2, R3: 3, G2: 3, G3: 4,
        M1: 5, M2: 6, P: 7,
        D1: 8, D2: 9, N1: 9, D3: 10, N2: 10, N3: 11
      };

      function computeRagaMeta(raga) {
        const aro = raga.arohanam || [];
        const ava = raga.avarohanam || [];
        const aroPcs = new Set([0]);
        const avaPcs = new Set([0]);
        const swaraBySlot = new Array(12).fill(null);
        swaraBySlot[0] = 'S';

        const addSeq = (seq, targetSet) => {
          for (let i = 0; i < seq.length; i++) {
            const raw = seq[i];
            const norm = raw === 'S_TOP' ? 'S' : raw;
            const pc = (SWARA_SEMI_MAP[norm] || 0) % 12;
            targetSet.add(pc);
            if (!swaraBySlot[pc]) swaraBySlot[pc] = norm;
          }
        };
        addSeq(aro, aroPcs);
        addSeq(ava, avaPcs);

        const allPcs = new Set([...aroPcs, ...avaPcs]);
        const noteCount = allPcs.size;
        const noteBucket = noteCount <= 4 ? '4' : (noteCount >= 8 ? '8+' : String(noteCount));

        // 2. Do arohanam and avarohanam follow different note sets?
        let diffAroAva = aroPcs.size !== avaPcs.size;
        if (!diffAroAva) {
          for (const pc of aroPcs) {
            if (!avaPcs.has(pc)) { diffAroAva = true; break; }
          }
        }

        // 3. Non-strict monotonic arohanam or avarohanam (Vakra)
        const aroVals = aro.map(k => SWARA_SEMI_MAP[k] !== undefined ? SWARA_SEMI_MAP[k] : 0);
        const avaVals = ava.map((k, idx) => {
          const base = SWARA_SEMI_MAP[k] !== undefined ? SWARA_SEMI_MAP[k] : 0;
          // Nishadantya trailing mandra-sthayi note after S (e.g. Nadanamakriya: ... R1 S N3_lo)
          if (idx === ava.length - 1 && idx > 0 && ava[idx - 1] === 'S' && base >= 9 && base < 12) {
            return base - 12;
          }
          return base;
        });
        let aroVakra = false;
        for (let i = 0; i < aroVals.length - 1; i++) {
          if (aroVals[i] >= aroVals[i + 1]) { aroVakra = true; break; }
        }
        let avaVakra = false;
        for (let i = 0; i < avaVals.length - 1; i++) {
          if (avaVals[i] <= avaVals[i + 1]) { avaVakra = true; break; }
        }
        const isVakra = aroVakra || avaVakra;

        // 4. Mirror axes of symmetry on the 12-semitone Swara Clock:
        //    Axis k (0..11) reflects semitone x -> (k - x) mod 12; passes through k/2 and k/2 + 6.
        //    Requires both arohanam and avarohanam pitch-class sets to reflect onto themselves
        //    so every highlighted note & color role on the dial is truly mirror-symmetric.
        const symmetryAxes = [];
        for (let k = 0; k < 12; k++) {
          let ok = true;
          for (const x of aroPcs) {
            if (!aroPcs.has((k - x + 12) % 12)) { ok = false; break; }
          }
          if (ok) {
            for (const x of avaPcs) {
              if (!avaPcs.has((k - x + 12) % 12)) { ok = false; break; }
            }
          }
          if (ok) symmetryAxes.push(k);
        }

        return {
          noteCount,
          noteBucket,
          diffAroAva,
          aroVakra,
          avaVakra,
          isVakra,
          symmetryAxes,
          hasSymmetry: symmetryAxes.length > 0,
          swaraBySlot
        };
      }

      CARNATIC_RAGAS.forEach(r => { r.meta = computeRagaMeta(r); });

      /**
       * Mini chakram glyph of a raga: its pitch classes as a polygon on the 12-point circle
       * (Sa on top), so every raga has its own recognisable shape in the lists.
       */
      function buildRagaGlyphPoints(raga) {
        const slots = (raga && raga.meta && raga.meta.swaraBySlot) || [];
        const pts = [];
        for (let pc = 0; pc < 12; pc++) {
          if (!slots[pc]) continue;
          const ang = -Math.PI / 2 + (pc / 12) * Math.PI * 2;
          pts.push(`${(19 + Math.cos(ang) * 14).toFixed(1)},${(19 + Math.sin(ang) * 14).toFixed(1)}`);
        }
        return pts.join(' ');
      }

      function getRagaGlyphHtml(raga) {
        if (!raga) return '';
        if (!raga.glyphHtml) {
          raga.glyphHtml = `<svg class="raga-glyph" viewBox="0 0 38 38" aria-hidden="true" data-raga-id="${raga.id}">`
            + '<circle class="rg-ring" cx="19" cy="19" r="14"/>'
            + `<polygon class="rg-shape" points="${buildRagaGlyphPoints(raga)}"/>`
            + '<circle class="rg-sa" cx="19" cy="5" r="2.6"/></svg>';
        }
        return raga.glyphHtml;
      }

      /** Points an existing glyph element (a reused list row) at another raga. */
      function setRagaGlyph(svgEl, raga) {
        if (!svgEl || !raga || svgEl.getAttribute('data-raga-id') === raga.id) return;
        svgEl.setAttribute('data-raga-id', raga.id);
        const poly = svgEl.querySelector('.rg-shape');
        if (poly) poly.setAttribute('points', buildRagaGlyphPoints(raga));
      }

      function getLocalizedSlotLabelForRaga(raga, slot) {
        const s = ((slot % 12) + 12) % 12;
        const key = raga && raga.meta && raga.meta.swaraBySlot && raga.meta.swaraBySlot[s];
        if (key && SWARAS[key]) return getSwaraVariant(key);
        const defArr = currentLang === 'en' ? RD_DEFAULT_SWARA_LABELS_EN : RD_DEFAULT_SWARA_LABELS;
        return defArr[s] || '';
      }

      function formatSymmetryAxisLabel(raga, k) {
        const kk = ((k % 12) + 12) % 12;
        if (kk % 2 === 0) {
          const m = kk / 2;
          return `${getLocalizedSlotLabelForRaga(raga, m)}–${getLocalizedSlotLabelForRaga(raga, (m + 6) % 12)}`;
        }
        const m = (kk - 1) / 2;
        return `${getLocalizedSlotLabelForRaga(raga, m)}/${getLocalizedSlotLabelForRaga(raga, (m + 1) % 12)}–${getLocalizedSlotLabelForRaga(raga, (m + 6) % 12)}/${getLocalizedSlotLabelForRaga(raga, (m + 7) % 12)}`;
      }

      // =========================================================================
      // 2. APPLICATION STATE
      // =========================================================================

      const state = {
        ragaId: 'mayamalavagowla',    // Default Raga: മായാമാളവഗൗള
        scaleId: 'E',                 // Default Scale: E (3 കട്ട)
        activePane: 'ragas',          // Default on Stop: 'ragas' | 'practice' (auto 'detective' on Record)
        transportState: 'stopped',    // 'stopped' | 'recording' | 'record_paused' | 'playing' | 'play_paused'
        recordSource: 'mic',          // 'mic' | 'tab' (armed input source for Record)
        ragaExplorer: {
          query: '',
          scope: 'all',               // 'all' | 'popular' | 'melakarta'
          sort: 'popular',            // 'popular' | 'mela' | 'notes' | 'name'
          facetsOpen: false,
          focusIdx: -1,
          notesInc: [], notesExc: [],
          aroavaInc: [], aroavaExc: [],
          orderInc: [], orderExc: [],
          symInc: [], symExc: []
        },
        droneMenuOpen: false,
        toolsMenuOpen: false,
        tutorialMenuOpen: false,
        calibState: 'idle',           // 'idle' | 'running' | 'done'
        octaveMode: 'auto',           // 'auto', '2', '3', '4'
        temperament: 'ji',            // 'ji' (Just Intonation) or 'et' (12-TET)
        toleranceCents: 28,           // +/- cents considered In Tune
        lessonKey: 'arohanam_avarohanam', // Default Swarakramam: 'ആരോഹണം & അവരോഹണം'
        instrument: 'harmonium',      // 'harmonium', 'piano', 'violin', 'guitar', 'flute', 'veena', 'vocal_male', 'vocal_female'
        sequenceSpeed: 1.0,           // Playback speed multiplier for Varisai (0.1x to 2.5x)
        isPlayingSequence: false,     // Whether Varisai playback is currently active
        sequenceStepIdx: 0,           // Next step index during Varisai playback
        sequenceCurrentIdx: 0,        // Currently sounding step index
        sequencePausedIdx: 0,         // Saved step index when paused
        sequenceTimer: null,          // Active sequence step timeout ID
        lastSequenceStepTime: 0,      // Timestamp of last sequence step (for live speed rescheduling)
        nextSequenceStepFn: null,     // Callback for next sequence step
        sequenceTimers: [],           // Legacy timer list
        phraseAudition: { active: false, timers: [], chipEl: null, phraseKey: null, pcs: null, activeStepIdx: -1 },
        // Heard notes (see buildHeardTape): cursor = index of the selected note, -1 at the live end;
        // held = a pointer is down on the strip (it must not move or be redrawn under the finger)
        tape: {
          key: '', items: [], homeSemi: 12, cursor: -1, cursorFrame: -1, shownCursor: -1, playing: false,
          repeatFrame: -1,   // where the last replay started (Play at the end plays that stretch again)
          speedIdx: 0, timer: null, holdTimer: null, followLive: true, held: false, trackW: -1, renderKey: ''
        },
        hoveredSancharaKey: null,       // Highlighted phrase key on hover/focus in #rdPhrasesRail
        hoverLeaveTimer: null,        // Grace timer to bridge the 8px gap between note cards on mouse hover

        // Audio & Pitch Detection State
        audioCtx: null,
        micStream: null,
        analyser: null,
        timeDomainBuf: null,
        combBufA: null,
        combBufB: null,
        isListening: false,
        isDroneOn: false,
        droneMode: 'sa-only',         // Default: 'sa-only' (മദ്ധ്യസ്ഥായി സ മാത്രം) or 'pa-sa' (പ – സ)
        droneNoteKey: null,           // Non-null when Tambura drones on one Swara Chakram note alone (e.g. 'G3')
        droneTimer: null,
        droneMasterGain: null,
        droneOscs: [],
        droneEngageTimeMs: 0,
        droneBleedRms: 0.005,
        droneRawCentsRing: [],
        droneVoicedCount: 0,
        droneVoiceConfirmed: false,
        droneSingStartMs: null,
        droneLastVoiceMs: 0,

        // Sustained Hover / Press-and-Hold Note State
        sustainedNote: null,          // { swaraKey, freqHz, gainNode, oscs, cardEl }

        // Self-Calibration (സ & പ Loopback) State
        calibrationOffsetCents: 0,
        isCalibrating: false,
        calibStartTime: 0,
        calibAnalyser: null,
        calibBuf: null,
        calibSamplesSa: [],
        calibSamplesPa: [],
        calibSaTonePlayed: false,
        calibPaTonePlayed: false,
        calibUsedMicAcoustic: false,

        // Live Pitch Tracking & Smoothing
        recentPitchesHz: [],
        smoothedFreqHz: null,
        liveCentsFromSa: null,
        liveDeviationCents: 0,
        liveClarity: 0,
        lastFrameTime: performance.now(),

        // Accuracy tracking
        inTuneFramesCount: 0,
        totalVoicedFrames: 0,

        // 60fps Live Pitch Point for Single-Ring Swara Clock (instant jump; the notes it leaves
        // behind fade out over the next few notes, see stepClockTrail)
        pitchHistory: [],
        clockSmoothedAngleRad: null,
        livePitchPoint: null,
        shownPlayedHz: null,          // pitch of the played note that the dial shows (see tickLoop)
        clockTrail: createClockTrail(),
        clockHitNodes: [],
        clockZoom: 1,
        clockPetalSpinRad: 0,
        clockSpinLastMs: 0,

        // Song Raga, Sruthi & Thala Detective State (Unified Mic / Tab Audio / Audio File)
        ragaDetect: {
          isOpen: false,
          isRunning: false,
          isPaused: false,
          autoPauseReason: null,      // 'silence' | 'speech' | 'non_music' while live monitor auto-pauses
          autoPauseOff: false,        // True after "Keep listening": no automatic pauses until Reset or the end of the session
          startedOnSelection: false,  // Mic started with the Tambura on: the session stays on the selected raga and sruthi
          lastRenderedAutoPause: null,
          _lastBlockLoud: null,
          _resumeBreakNext: false,
          musicMon: null,
          chosenRagaLocked: false,
          streamEnded: false,
          lastPrep: null,
          sigPrep: null,
          sancharaLedger: null,
          selfToneMuteUntilMs: 0,
          signatureSubsequences: [],
          knownSignaturePhrases: [],
          sourceMode: null,           // 'mic' | 'tab' | 'file' | null
          stream: null,
          sourceNode: null,
          pcmTap: null,               // Raw-PCM tap feeding the detector: { kind, disconnect() }
          inputRate: 48000,           // Sample rate and channel layout of the current session
          inputStereo: false,
          srutiLock: 'auto',          // 'auto' or integer 0..11
          ragaPool: 'film50',         // 'film50' (default: the RD_FILM_POOL_COUNT most common Malayalam film ragas) | 'all' (all 223 merged)
          totalFrames: 0,             // 10 ms analysis frames heard so far
          voicedFrames: 0,            // ... of which the vocal / lead-melody track was sounding
          elapsedSec: 0,
          frameSec: 0.01,
          winFrames: 800,             // Frames per talk-versus-song decision stretch
          talkSec: 0,                 // Seconds left out because they were speech, not song
          glideFrames: 0,             // Frames left out because the pitch was gliding between swaras
          unstableFrames: 0,          // Short/unstable voiced frames not forming a swara or glide
          vocalQualitySum: 0,
          vocalQualityCount: 0,
          flatVoicedFrames: 0,
          samplesReceived: 0,
          samplesProcessed: 0,
          _tapBaseSamples: null,
          sessionStartedAtMs: 0,
          songStartFrame: 0,
          songResetCount: 0,
          liveSmooth: null,
          liveLastFrame: 0,
          liveWinnerKey: null,
          liveSwitchKey: null,
          liveSwitchSec: 0,
          checkpoints: {},
          lastUiUpdateMs: 0,
          frontEnd: null,             // Track-separation front end of the current session
          liveLead: null,             // Latest lead-melody pitch for the live plot { hz, clarity, atMs }
          thalaWindow: null,          // [startSec, endSec] of an audio file that feeds the thala detector
          mel120: new Float64Array(120),   // Lead-melody frames per 10-cent pitch class (0 = C)
          bass120: new Float64Array(120),  // Bass / drone seconds per 10-cent pitch class (0 = C)
          notes: [],                  // Transcribed melody notes { b: pitch bin, d: frames, f: start frame, brk, q }
          bassEvents: [],             // Windowed bass / drone events { f, pc, sec }
          pitchContour: [],           // Compact 10 ms pitch contour (1-cent resolution, -1 when unvoiced)
          contourStartFrame: 0,
          liveTailContour: [],        // Provisional live DSP contour ahead of committed neural frames
          liveTailStartFrame: 0,
          liveTailSeq: 0,
          // Multi-band onset flux history + temporal hysteresis state for Carnatic Thala & Tempo detection
          prevLogLow: null,
          prevLogHigh: null,
          thalaLowFlux: [],
          thalaHighFlux: [],
          thalaFrameDtSec: 0.033,
          thalaVotes: null,           // Smoothed posterior evidence per Thala class
          thalaBpmHistory: [],        // Rolling BPM estimates for median stability
          lockedThalaId: null,        // Currently locked Thala ID (prevents flickering)
          thalaSwitchCandidate: null, // Candidate waiting to beat hysteresis threshold
          thalaSwitchStreak: 0,       // Consecutive evaluations where challenger beat locked Thala
          thalaResult: null,          // { id, name, shortLabel, dotTypes, bpm, confidence }
          // Latest computed results
          tuningOffsetCents: 0,
          detectedTonicPc: null,
          chroma12Absolute: null,     // 12 absolute pitch-class time shares (0=C..11=B)
          chroma12Relative: null,     // 12 swara time shares relative to the top tonic (0=Sa..11=Ni3)
          viewSyncedToSelection: false, // True once user switches sruthi/raga to inspect grahabhedam
          rotationFilterActive: false,  // True when user rotates Swara Clock note distribution left/right
          rotationTopNotes: [],         // <= 7 top frequent swara offsets (0..11) relative to selected Sa
          rotationTopMask: 0,           // 12-bit mask of rotationTopNotes
          rotationMatchCount: 0,        // Number of ragas in active pool matching rotationTopMask
          candidates: [],             // Scrollable shortlist (up to 12 in Auto, 20 in rotation mode), [] in 'cannot_tell'
          allCandidates: [],          // Top 5 internally for diagnostics & benchmark parity
          verdict: null               // { state: 'cannot_tell'|'possibilities'|'sure', reason, familySwaras, ... }
        }
      };

      // =========================================================================
      // 3. RICH-TEXT SPEECH BUBBLE TOOLTIP ENGINE
      // =========================================================================

      const bubbleEl = document.getElementById('richSpeechBubble');
      const bubbleEyebrowEl = document.getElementById('bubbleEyebrow');
      const bubbleTitleEl = document.getElementById('bubbleTitle');
      const bubbleBodyEl = document.getElementById('bubbleBody');
      const bubbleTailEl = document.getElementById('bubbleTail');
      let activeBubbleTarget = null;

      function showSpeechBubbleFor(targetEl) {
        const bubbleKey = targetEl.getAttribute('data-bubble-key');
        let eyebrow, title, html;
        if (bubbleKey) {
          eyebrow = t(bubbleKey + '_eyebrow');
          title = t(bubbleKey + '_title');
          html = (bubbleKey === 'tip_transport_rec' && isAndroidApp())
            ? t('tip_transport_rec_app_html')
            : t(bubbleKey + '_html');
        } else {
          title = targetEl.getAttribute('data-bubble-title');
          html = targetEl.getAttribute('data-bubble-html');
          if (!title && !html) return;
          eyebrow = targetEl.getAttribute('data-bubble-eyebrow') || t('helper_default');
        }
        if (!title && !html) return;

        bubbleEyebrowEl.textContent = eyebrow;
        bubbleTitleEl.textContent = title || '';
        bubbleBodyEl.innerHTML = html || '';

        bubbleEl.classList.add('visible');
        bubbleEl.setAttribute('aria-hidden', 'false');
        positionSpeechBubble(targetEl);
      }

      function positionSpeechBubble(targetEl) {
        if (!targetEl || !bubbleEl.classList.contains('visible')) return;
        const rect = targetEl.getBoundingClientRect();
        const margin = 10;
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        const clockEl = document.getElementById('swaraClockCanvas') || document.querySelector('.swara-clock-wrap');
        const cRect = clockEl ? clockEl.getBoundingClientRect() : null;
        const hasClock = !!(cRect && cRect.width > 0 && cRect.height > 0);
        const overlapsRect = (l, t, w, h, r, pad = 4) => (
          !(l + w <= r.left - pad || l >= r.right + pad || t + h <= r.top - pad || t >= r.bottom + pad)
        );
        // Tested against the dial as drawn (the disc, the 8 round nodes and the 4 split pills), so a
        // tooltip may use the free corners around the dial but never covers a swara or the ring.
        const overlapsClock = (l, t, w, h) => {
          if (!hasClock) return false;
          const g = state.lastClockCircle;
          if (!(g && g.r > 0)) return overlapsRect(l, t, w, h, cRect, 4);
          const hitsCircle = (x, y, rad) => {
            const dx = Math.max(l, Math.min(x, l + w)) - x;
            const dy = Math.max(t, Math.min(y, t + h)) - y;
            return (dx * dx + dy * dy) < rad * rad;
          };
          const cx = cRect.left + g.cx;
          const cy = cRect.top + g.cy;
          if (hitsCircle(cx, cy, g.r + 4)) return true;
          for (let i = 0; i < 12; i++) {
            const ang = -Math.PI / 2 + (i * Math.PI) / 6;
            const nx = cx + g.ringR * Math.cos(ang);
            const ny = cy + g.ringR * Math.sin(ang);
            if (CLOCK_12_SLOTS[i].keys.length > 1) {
              const hw = g.pillW * 0.5 + 4;
              const hh = g.pillH * 0.5 + 4;
              if (!(l + w <= nx - hw || l >= nx + hw || t + h <= ny - hh || t >= ny + hh)) return true;
            } else if (hitsCircle(nx, ny, (i === 0 ? g.saR : g.nodeR) + 4)) {
              return true;
            }
          }
          return false;
        };

        const targetCenterX = rect.left + rect.width / 2;
        const inTopHeader = !!targetEl.closest('.top-header');
        const TAIL_INSET = 20;
        // Help for the top bar always uses the compact one-paragraph form, which fits the band
        // between the bar and the dial. Elsewhere the compact form is the fallback for tight spots.
        const forms = inTopHeader
          ? [{ compact: true, width: 380 }, { compact: true, width: 470 }, { compact: true, width: 580 }]
          : [{ compact: false, width: 296 }, { compact: false, width: 380 }, { compact: true, width: 420 }, { compact: true, width: 540 }];

        // Tries one form of the bubble: first with its tail on the control (above or below it), then,
        // if allowed, on the same rows but slid sideways until it is clear of the dial.
        const tryPlace = (form, allowDetached) => {
          bubbleEl.classList.toggle('is-compact', form.compact);
          bubbleEl.style.width = `${Math.min(form.width, vw - 24)}px`;
          const bRect = bubbleEl.getBoundingClientRect();
          const bw = bRect.width;
          const bh = bRect.height;
          const isClear = (l, t) => (
            l >= margin && t >= margin && (l + bw) <= (vw - margin) && (t + bh) <= (vh - margin) &&
            !overlapsClock(l, t, bw, bh) && !overlapsRect(l, t, bw, bh, rect, 4)
          );
          const minLeft = Math.max(margin, targetCenterX - bw + TAIL_INSET);
          const maxLeft = Math.min(vw - bw - margin, targetCenterX - TAIL_INSET);
          const centered = Math.max(margin, Math.min(vw - bw - margin, targetCenterX - bw / 2));
          const rows = inTopHeader
            ? [{ placement: 'bottom', top: rect.bottom + 8 }]
            : [{ placement: 'top', top: rect.top - bh - 10 }, { placement: 'bottom', top: rect.bottom + 10 }];
          for (let r = 0; r < rows.length; r++) {
            const top = rows[r].top;
            if (isClear(centered, top)) return { placement: rows[r].placement, left: centered, top, width: bw };
            for (let d = 8; d < vw; d += 8) {
              const right = centered + d;
              const left = centered - d;
              if ((allowDetached || right <= maxLeft) && isClear(right, top)) return { placement: rows[r].placement, left: right, top, width: bw };
              if ((allowDetached || left >= minLeft) && isClear(left, top)) return { placement: rows[r].placement, left, top, width: bw };
            }
          }
          if (hasClock && !inTopHeader) {
            const aboveClock = cRect.top - bh - 10;
            const belowClock = cRect.bottom + 10;
            if (isClear(centered, aboveClock)) return { placement: 'top', left: centered, top: aboveClock, width: bw };
            if (isClear(centered, belowClock)) return { placement: 'bottom', left: centered, top: belowClock, width: bw };
          }
          return null;
        };

        let chosen = null;
        for (let i = 0; i < forms.length && !chosen; i++) chosen = tryPlace(forms[i], false);
        if (!chosen) chosen = tryPlace(forms[forms.length - 1], true);
        if (!chosen && !inTopHeader) chosen = tryPlace(forms[0], true);

        // Strict invariant: never obscure either the hovered control or the Swara Chakram.
        if (!chosen) {
          bubbleEl.classList.remove('visible');
          bubbleEl.setAttribute('aria-hidden', 'true');
          return;
        }

        bubbleEl.setAttribute('data-placement', chosen.placement);
        bubbleEl.style.top = `${Math.round(chosen.top)}px`;
        bubbleEl.style.left = `${Math.round(chosen.left)}px`;

        const tailAligned = targetCenterX >= chosen.left + 8 && targetCenterX <= chosen.left + chosen.width - 8;
        bubbleTailEl.style.display = tailAligned ? '' : 'none';
        if (tailAligned) {
          const tailX = Math.max(16, Math.min(chosen.width - 24, targetCenterX - chosen.left - 6));
          bubbleTailEl.style.left = `${Math.round(tailX)}px`;
        }
      }

      let bubbleHoverTimer = null;
      let pendingBubbleTarget = null;
      function clearBubbleHoverTimer() {
        if (bubbleHoverTimer) {
          clearTimeout(bubbleHoverTimer);
          bubbleHoverTimer = null;
        }
        pendingBubbleTarget = null;
      }

      function hideSpeechBubble() {
        clearBubbleHoverTimer();
        activeBubbleTarget = null;
        bubbleEl.classList.remove('visible');
        bubbleEl.setAttribute('aria-hidden', 'true');
      }

      document.addEventListener('pointerover', (e) => {
        if (e.pointerType === 'touch') return;
        const target = e.target.closest('[data-bubble-key], [data-bubble-title], [data-bubble-html]');
        if (target && target !== activeBubbleTarget && target !== pendingBubbleTarget) {
          clearBubbleHoverTimer();
          pendingBubbleTarget = target;
          const delayMs = activeBubbleTarget ? 80 : 350;
          bubbleHoverTimer = setTimeout(() => {
            bubbleHoverTimer = null;
            if (pendingBubbleTarget !== target || !target.isConnected) return;
            pendingBubbleTarget = null;
            activeBubbleTarget = target;
            showSpeechBubbleFor(target);
          }, delayMs);
        } else if (!target && (activeBubbleTarget || pendingBubbleTarget)) {
          hideSpeechBubble();
        }
      });

      document.addEventListener('pointerdown', hideSpeechBubble, { passive: true });
      document.addEventListener('focusout', hideSpeechBubble, { passive: true });

      window.addEventListener('scroll', () => {
        if (activeBubbleTarget) positionSpeechBubble(activeBubbleTarget);
      }, { passive: true });

      window.addEventListener('resize', () => {
        if (activeBubbleTarget) positionSpeechBubble(activeBubbleTarget);
      }, { passive: true });

      // =========================================================================
      // 4. RAGA, VARISAI & FREQUENCY HELPER FUNCTIONS
      // =========================================================================

      function getActiveRaga() {
        return CARNATIC_RAGAS.find(r => r.id === state.ragaId) || CARNATIC_RAGAS.find(r => r.name === 'മായാമാളവഗൗള') || CARNATIC_RAGAS[0];
      }

      function getSelectedScale() {
        return SCALES.find(s => s.id === state.scaleId) || SCALES[4];
      }

      function getBaseSaHz() {
        const scale = getSelectedScale();
        if (state.octaveMode === '2') return scale.freq3 * 0.5;
        if (state.octaveMode === '4') return scale.freq3 * 2.0;
        return scale.freq3;
      }

      function getSwaraCentsFromSa(swaraKey) {
        const sw = SWARAS[swaraKey] || SWARAS.S;
        return state.temperament === 'ji' ? sw.jiCents : sw.etCents;
      }

      function getSwaraTargetHz(swaraKey, baseSaOverrideHz) {
        const saHz = baseSaOverrideHz || getBaseSaHz();
        const cents = getSwaraCentsFromSa(swaraKey);
        return saHz * Math.pow(2, cents / 1200);
      }

      function getUniqueRagaSwaraKeys() {
        const raga = getActiveRaga();
        const combined = [...raga.arohanam, ...raga.avarohanam];
        const seen = new Set();
        const unique = [];
        combined.forEach(k => {
          if (!seen.has(k) && SWARAS[k]) {
            seen.add(k);
            unique.push(k);
          }
        });
        unique.sort((a, b) => getSwaraCentsFromSa(a) - getSwaraCentsFromSa(b));
        return unique;
      }

      function getOrderedRagaScaleKeys() {
        const unique = getUniqueRagaSwaraKeys();
        if (unique[0] !== 'S') unique.unshift('S');
        if (unique[unique.length - 1] !== 'S_TOP') unique.push('S_TOP');
        return unique;
      }

      /**
       * Builds the complete Varisai exercises catalog for the active Raga:
       * - Default 'ആരോഹണം & അവരോഹണം' (always first for every Raga)
       * - All 14 സരള വരിശ exercises (സരള വരിശ 1 .. 14)
       * - All 6 ജണ്ഡ വരിശ exercises (ജണ്ഡ വരിശ 1 .. 6)
       * - All 6 വക്ര വരിശ exercises (വക്ര വരിശ 1 .. 6)
       * Each exercise defines `lines: [ [...], [...] ]` so that once it has reached
       * from middle സ (S) to upper സ̇ (S_TOP), the notes split onto the next line.
       */
      function getVarisaiCatalogForActiveRaga() {
        const raga = getActiveRaga();
        const A = getOrderedRagaScaleKeys();
        const D = A.slice().reverse();
        const n = A.length;
        const atA = (i) => A[Math.max(0, Math.min(n - 1, i))];
        const atD = (i) => D[Math.max(0, Math.min(n - 1, i))];
        const half = Math.min(4, Math.max(2, Math.floor(n / 2)));
        const p1 = A.slice(0, half);
        const q1 = D.slice(0, half);

        const catalog = [];
        const addExercise = (id, group, name, lines) => {
          const cleanLines = lines.filter(l => l && l.length > 0);
          catalog.push({
            id,
            group,
            name,
            lines: cleanLines,
            steps: cleanLines.reduce((acc, l) => acc.concat(l), [])
          });
        };

        // Always include ആരോഹണം & അവരോഹണം first as the default Swarakramam for every Raga
        addExercise('arohanam_avarohanam', t('varisai_grp_aro_ava'), t('varisai_aro_ava_name'), [
          [...raga.arohanam],
          [...raga.avarohanam]
        ]);

        // 1. All 14 Sarali Varisai (1 to 14)
        const saraliExercises = [
          {
            id: 'sarali_1',
            n: 1,
            lines: [
              [...A],
              [...D]
            ]
          },
          {
            id: 'sarali_2',
            n: 2,
            lines: [
              [atA(0), atA(1), atA(0), atA(1), ...p1, ...A],
              [atD(0), atD(1), atD(0), atD(1), ...q1, ...D]
            ]
          },
          {
            id: 'sarali_3',
            n: 3,
            lines: [
              [atA(0), atA(1), atA(2), atA(0), atA(1), atA(2), atA(0), atA(1), ...A],
              [atD(0), atD(1), atD(2), atD(0), atD(1), atD(2), atD(0), atD(1), ...D]
            ]
          },
          {
            id: 'sarali_4',
            n: 4,
            lines: [
              [...p1, ...p1, ...A],
              [...q1, ...q1, ...D]
            ]
          },
          {
            id: 'sarali_5',
            n: 5,
            lines: [
              [...p1, atA(half), atA(half), atA(0), atA(1), ...A],
              [...q1, atD(half), atD(half), atD(0), atD(1), ...D]
            ]
          },
          {
            id: 'sarali_6',
            n: 6,
            lines: [
              [...A.slice(0, Math.min(n - 1, half + 2)), atA(0), atA(1), ...A],
              [...D.slice(0, Math.min(n - 1, half + 2)), atD(0), atD(1), ...D]
            ]
          },
          {
            id: 'sarali_7',
            n: 7,
            lines: [
              [...A.slice(0, n - 1), atA(n - 2), ...A],
              [...D.slice(0, n - 1), atD(n - 2), ...D]
            ]
          },
          {
            id: 'sarali_8',
            n: 8,
            lines: [
              [...p1, atA(half), ...p1.slice(1).reverse(), ...A],
              [...q1, atD(half), ...q1.slice(1).reverse(), ...D]
            ]
          },
          {
            id: 'sarali_9',
            n: 9,
            lines: [
              [...p1, atA(half), atA(half - 1), atA(half + 1), atA(half), ...A],
              [...q1, atD(half), atD(half - 1), atD(half + 1), atD(half), ...D]
            ]
          },
          {
            id: 'sarali_10',
            n: 10,
            lines: [
              [...p1, atA(half), atA(half), atA(2), atA(3), atA(half), atA(half), ...A.slice(2)],
              [...D.slice(0, half + 1), atA(2), atA(3), atA(half), atA(2), ...p1.slice().reverse()]
            ]
          },
          {
            id: 'sarali_11',
            n: 11,
            lines: [
              [atD(0), atD(1), atD(2), atD(1), atD(2), atD(3), atD(2), atD(3), atD(4), atD(3), ...A.slice(2)],
              [...D]
            ]
          },
          {
            id: 'sarali_12',
            n: 12,
            lines: [
              [atD(0), atD(0), atD(1), atD(2), atD(1), atD(1), atD(2), atD(3), atD(2), atD(2), atD(3), atD(4), atD(3), atD(3), ...A.slice(2)],
              [...D]
            ]
          },
          {
            id: 'sarali_13',
            n: 13,
            lines: [
              [atA(0), atA(1), atA(2), atA(1), atA(2), atA(2), atA(2), atA(3), atA(4), atA(3), atA(4), atA(4), atA(5), atA(4), atA(5), atA(5), ...A.slice(Math.min(n - 1, 6))],
              [...D]
            ]
          },
          {
            id: 'sarali_14',
            n: 14,
            lines: [
              [...p1, atA(half), atA(half), atA(half + 1), atA(half + 1), atA(half), atA(half - 1), atA(half - 1), atA(half), ...A.slice(half + 1)],
              [...D]
            ]
          }
        ];

        saraliExercises.forEach(ex => {
          addExercise(ex.id, t('varisai_grp_sarali'), t('varisai_sarali_n', { n: ex.n }), ex.lines);
        });

        // 2. All 6 Janta Varisai (1 to 6)
        const janta1Asc = [], janta1Desc = [];
        A.forEach(k => janta1Asc.push(k, k));
        D.forEach(k => janta1Desc.push(k, k));

        const janta2Asc = [], janta2Desc = [];
        A.forEach(k => janta2Asc.push(k, k, k));
        D.forEach(k => janta2Desc.push(k, k, k));

        const janta3Asc = [], janta3Desc = [];
        A.forEach(k => janta3Asc.push(k, k, k, k));
        D.forEach(k => janta3Desc.push(k, k, k, k));

        const janta4Asc = [], janta4Desc = [];
        for (let i = 0; i <= n - 4; i++) {
          for (let j = 0; j < 4; j++) janta4Asc.push(atA(i + j), atA(i + j));
        }
        for (let i = 0; i <= n - 4; i++) {
          for (let j = 0; j < 4; j++) janta4Desc.push(atD(i + j), atD(i + j));
        }

        const janta5Asc = [], janta5Desc = [];
        for (let i = 0; i <= n - 4; i++) {
          for (let j = 0; j < 4; j++) janta5Asc.push(atA(i + j), atA(i + j));
          for (let j = 0; j < 4; j++) janta5Asc.push(atA(i + j));
        }
        for (let i = 0; i <= n - 4; i++) {
          for (let j = 0; j < 4; j++) janta5Desc.push(atD(i + j), atD(i + j));
          for (let j = 0; j < 4; j++) janta5Desc.push(atD(i + j));
        }

        const janta6Asc = [], janta6Desc = [];
        for (let i = 0; i <= n - 4; i++) {
          janta6Asc.push(atA(i), atA(i), atA(i + 1), atA(i + 2), atA(i + 2), atA(i + 3));
        }
        for (let i = 0; i <= n - 4; i++) {
          janta6Desc.push(atD(i), atD(i), atD(i + 1), atD(i + 2), atD(i + 2), atD(i + 3));
        }

        [
          { id: 'janta_1', n: 1, lines: [janta1Asc, janta1Desc] },
          { id: 'janta_2', n: 2, lines: [janta2Asc, janta2Desc] },
          { id: 'janta_3', n: 3, lines: [janta3Asc, janta3Desc] },
          { id: 'janta_4', n: 4, lines: [janta4Asc, janta4Desc] },
          { id: 'janta_5', n: 5, lines: [janta5Asc, janta5Desc] },
          { id: 'janta_6', n: 6, lines: [janta6Asc, janta6Desc] }
        ].forEach(ex => {
          addExercise(ex.id, t('varisai_grp_janta'), t('varisai_janta_n', { n: ex.n }), ex.lines);
        });

        // 3. All 6 Vakra Varisai (1 to 6)
        const vakra1Asc = [], vakra1Desc = [];
        for (let i = 0; i < n - 2; i++) vakra1Asc.push(atA(i), atA(i + 2), atA(i + 1));
        vakra1Asc.push(atA(n - 1));
        for (let i = 0; i < n - 2; i++) vakra1Desc.push(atD(i), atD(i + 2), atD(i + 1));
        vakra1Desc.push(atD(n - 1));

        const vakra2Asc = [], vakra2Desc = [];
        for (let i = 0; i < n - 2; i++) vakra2Asc.push(atA(i), atA(i + 1), atA(i + 2), atA(i + 1));
        vakra2Asc.push(atA(n - 1));
        for (let i = 0; i < n - 2; i++) vakra2Desc.push(atD(i), atD(i + 1), atD(i + 2), atD(i + 1));
        vakra2Desc.push(atD(n - 1));

        const vakra3Asc = [], vakra3Desc = [];
        for (let i = 0; i < n - 2; i++) vakra3Asc.push(atA(i), atA(i + 2), atA(i + 1), atA(i));
        vakra3Asc.push(...A);
        for (let i = 0; i < n - 2; i++) vakra3Desc.push(atD(i), atD(i + 2), atD(i + 1), atD(i));
        vakra3Desc.push(...D);

        const vakra4Asc = [], vakra4Desc = [];
        for (let i = 0; i <= n - 4; i++) vakra4Asc.push(atA(i), atA(i + 1), atA(i + 3), atA(i + 2));
        for (let i = 0; i <= n - 4; i++) vakra4Desc.push(atD(i), atD(i + 1), atD(i + 3), atD(i + 2));

        const vakra5Asc = [], vakra5Desc = [];
        for (let i = 0; i <= n - 4; i++) vakra5Asc.push(atA(i), atA(i + 3), atA(i + 1), atA(i + 2));
        for (let i = 0; i <= n - 4; i++) vakra5Desc.push(atD(i), atD(i + 3), atD(i + 1), atD(i + 2));

        const vakra6Asc = [], vakra6Desc = [];
        for (let i = 0; i <= n - 4; i++) vakra6Asc.push(atA(i), atA(i + 2), atA(i + 1), atA(i + 3));
        for (let i = 0; i <= n - 4; i++) vakra6Desc.push(atD(i), atD(i + 2), atD(i + 1), atD(i + 3));

        [
          { id: 'vakra_1', n: 1, lines: [vakra1Asc, vakra1Desc] },
          { id: 'vakra_2', n: 2, lines: [vakra2Asc, vakra2Desc] },
          { id: 'vakra_3', n: 3, lines: [vakra3Asc, vakra3Desc] },
          { id: 'vakra_4', n: 4, lines: [vakra4Asc, vakra4Desc] },
          { id: 'vakra_5', n: 5, lines: [vakra5Asc, vakra5Desc] },
          { id: 'vakra_6', n: 6, lines: [vakra6Asc, vakra6Desc] }
        ].forEach(ex => {
          addExercise(ex.id, t('varisai_grp_vakra'), t('varisai_vakra_n', { n: ex.n }), ex.lines);
        });

        return catalog;
      }

      function getActiveLessonLines() {
        const catalog = getVarisaiCatalogForActiveRaga();
        const found = catalog.find(item => item.id === state.lessonKey);
        if (found) return found.lines;
        state.lessonKey = 'arohanam_avarohanam';
        return (catalog.find(item => item.id === 'arohanam_avarohanam') || catalog[0]).lines;
      }

      function getActiveLessonSteps() {
        const catalog = getVarisaiCatalogForActiveRaga();
        const found = catalog.find(item => item.id === state.lessonKey);
        if (found) return found.steps;
        state.lessonKey = 'arohanam_avarohanam';
        return (catalog.find(item => item.id === 'arohanam_avarohanam') || catalog[0]).steps;
      }

      /**
       * Evaluates sungHz against the nearest swarasthana of the raga on the dial across octaves
       * so any valid swara of that raga sung in tune yields a green trace and ✅ badge.
       */
      function evaluatePitchAgainstRaga(sungHz, baseSaOverrideHz = null) {
        const nominalSaHz = baseSaOverrideHz || getBaseSaHz();
        const rawTrueCentsFromSa = 1200 * Math.log2(sungHz / nominalSaHz);
        const trueCentsFromSa = state.isCalibrating
          ? rawTrueCentsFromSa
          : rawTrueCentsFromSa - (state.calibrationOffsetCents || 0);

        // If user is hovering/pressing a specific note card, evaluate against that exact note
        if (state.sustainedNote && state.sustainedNote.swaraKey) {
          const targetCents = getSwaraCentsFromSa(state.sustainedNote.swaraKey);
          let deviationCents = trueCentsFromSa - targetCents;
          // A tone played on its own Sa may sit an octave above or below the swara's own entry
          if (state.sustainedNote.saHz) deviationCents -= 1200 * Math.round(deviationCents / 1200);
          return {
            deviationCents,
            centsFromSa: trueCentsFromSa,
            nearestSwaraKey: state.sustainedNote.swaraKey
          };
        }

        const uniqueKeys = getClockPitchSwaraKeys();
        const octaveShifts = [-1200, 0, 1200];
        let bestDev = Infinity;
        let bestKey = 'S';

        octaveShifts.forEach(shift => {
          uniqueKeys.forEach(k => {
            const c = getSwaraCentsFromSa(k) + shift;
            const diff = trueCentsFromSa - c;
            if (Math.abs(diff) < Math.abs(bestDev)) {
              bestDev = diff;
              bestKey = (shift === 1200 && k === 'S') ? 'S_TOP' : k;
            }
          });
        });

        return {
          deviationCents: bestDev,
          centsFromSa: trueCentsFromSa,
          nearestSwaraKey: bestKey
        };
      }

      // =========================================================================
      // 6. YIN / NSDF PITCH DETECTION ENGINE + DRONE-COMB REJECTION
      // =========================================================================

      function detectPitchYIN(buffer, sampleRate, minRms = 0.0065, minClarity = 0.65, validLen = 0) {
        const N = validLen > 0 ? Math.min(validLen, buffer.length) : buffer.length;
        if (N < 512) return null;
        let sumSq = 0;
        for (let i = 0; i < N; i++) {
          sumSq += buffer[i] * buffer[i];
        }
        const rms = Math.sqrt(sumSq / N);
        if (rms < minRms) return null;

        const minFreq = 55;
        const maxFreq = 1200;
        const tauMin = Math.max(2, Math.floor(sampleRate / maxFreq));
        const tauMax = Math.min(Math.floor(N / 2), Math.ceil(sampleRate / minFreq));
        const halfN = Math.floor(N / 2);
        if (tauMax <= tauMin + 2) return null;

        const yinBuffer = new Float32Array(tauMax + 1);
        yinBuffer[0] = 1.0;
        let runningSum = 0;

        for (let tau = 1; tau <= tauMax; tau++) {
          let diff = 0;
          for (let i = 0; i < halfN; i++) {
            const delta = buffer[i] - buffer[i + tau];
            diff += delta * delta;
          }
          yinBuffer[tau] = diff;
          runningSum += diff;
          yinBuffer[tau] = runningSum > 0 ? (yinBuffer[tau] * tau) / runningSum : 1.0;
        }

        const threshold = 0.19;
        let tauEstimate = -1;
        for (let tau = tauMin; tau < tauMax; tau++) {
          if (yinBuffer[tau] < threshold) {
            while (tau + 1 < tauMax && yinBuffer[tau + 1] < yinBuffer[tau]) {
              tau++;
            }
            tauEstimate = tau;
            break;
          }
        }

        if (tauEstimate === -1) {
          let minVal = 1.0;
          for (let tau = tauMin; tau < tauMax; tau++) {
            if (yinBuffer[tau] < minVal) {
              minVal = yinBuffer[tau];
              tauEstimate = tau;
            }
          }
          if (minVal > (1 - minClarity + 0.03)) return null;
        }

        let betterTau = tauEstimate;
        if (tauEstimate > 1 && tauEstimate < tauMax - 1) {
          const s0 = yinBuffer[tauEstimate - 1];
          const s1 = yinBuffer[tauEstimate];
          const s2 = yinBuffer[tauEstimate + 1];
          const denom = 2 * (2 * s1 - s2 - s0);
          if (Math.abs(denom) > 1e-9) {
            betterTau = tauEstimate + (s2 - s0) / denom;
          }
        }

        const frequency = sampleRate / betterTau;
        const clarity = Math.max(0, Math.min(1, 1 - yinBuffer[tauEstimate]));
        if (frequency < minFreq || frequency > maxFreq || clarity < minClarity) return null;

        return { frequency, clarity, rms };
      }

      /**
       * Linear time-domain periodic comb notch y[i] = x[i] - decay * x[i + P].
       * Cancels a crystal-locked periodic drone of frequency `droneHz` AND all of its
       * harmonics (k * droneHz) by >30 dB while preserving exact periodicity of any
       * sung note at a different fundamental frequency.
       */
      function applyPeriodicCombNotch(srcBuf, srcLen, dstBuf, sampleRate, droneHz, decayFactor = 0.988) {
        const period = sampleRate / droneHz;
        const pInt = Math.floor(period);
        const pFrac = period - pInt;
        const outLen = srcLen - pInt - 2;
        if (outLen < 512) return 0;
        for (let i = 0; i < outLen; i++) {
          const delayed = srcBuf[i + pInt] * (1 - pFrac) + srcBuf[i + pInt + 1] * pFrac;
          dstBuf[i] = srcBuf[i] - decayFactor * delayed;
        }
        return outLen;
      }

      function resetDroneSingTracker(nowMs = performance.now()) {
        state.droneEngageTimeMs = nowMs;
        state.droneBleedRms = 0.005;
        state.droneRawCentsRing = [];
        state.droneVoicedCount = 0;
        state.droneVoiceConfirmed = false;
        state.droneSingStartMs = null;
        state.droneLastVoiceMs = 0;
      }

      /**
       * Detects live microphone singing pitch whether Tambura is Off or On.
       * When Tambura is On:
       *  1. Uses comb-notch cancellation of the exact Tambura fundamental period so any
       *     non-drone swara (രി, ഗ, മ, ധ, നി, പ) is cleanly detected even over loud speakers.
       *  2. Distinguishes real human singing on സ from quiet crystal-locked speaker bleed
       *     using calibrated speaker bleed floor, vocal formant high-band energy, and
       *     natural human vocal micro-vibrato (>1.8¢ jitter / >3.2¢ offset).
       */
      function detectMicPitch(buffer, sampleRate, nowMs) {
        if (!state.isDroneOn) {
          return detectPitchYIN(buffer, sampleRate, 0.0065, 0.66, buffer.length);
        }

        const N = buffer.length;
        const singleNoteDrone = !!state.droneNoteKey;
        const saHz = getActiveDroneFreqHz();
        let sumSq = 0;
        let diffSq = 0;
        for (let i = 1; i < N; i++) {
          const s = buffer[i];
          sumSq += s * s;
          const d = s - buffer[i - 1];
          diffSq += d * d;
        }
        const rawRms = Math.sqrt(sumSq / N);
        if (rawRms < 0.005) return null;

        const hfRms = Math.sqrt(diffSq / N);
        const hfRatio = hfRms / Math.max(1e-6, rawRms);
        // Pure sine-harmonic Tambura (harmonics 1..4) has hfRatio ~= 2*pi*(saHz/fs)*1.28
        const expectedDroneHfRatio = 2 * Math.PI * (saHz / sampleRate) * 1.32;

        if (!state.combBufA || state.combBufA.length !== N) {
          state.combBufA = new Float32Array(N);
          state.combBufB = new Float32Array(N);
        }

        // 1. Comb-cancel Tambura fundamental(s) to expose any sung note outside exact drone pitch
        let combLen = 0;
        let combBuf = state.combBufA;
        if (singleNoteDrone || state.droneMode === 'sa-only') {
          combLen = applyPeriodicCombNotch(buffer, N, state.combBufA, sampleRate, saHz, 0.99);
        } else {
          // 0.5 * saHz period cancels both mandra Sa (0.5*saHz) and madhya Sa (1.0*saHz)
          const len1 = applyPeriodicCombNotch(buffer, N, state.combBufA, sampleRate, saHz * 0.5, 0.985);
          combLen = applyPeriodicCombNotch(state.combBufA, len1, state.combBufB, sampleRate, saHz * 0.75, 0.985);
          combBuf = state.combBufB;
        }

        const combPitch = combLen >= 512
          ? detectPitchYIN(combBuf, sampleRate, 0.0045, 0.57, combLen)
          : null;
        const rawPitch = detectPitchYIN(buffer, sampleRate, 0.0055, 0.62, N);

        // Helper: check if a detected frequency is right on a Tambura string fundamental/octave
        const isNearDroneFundamental = (freqHz) => {
          const cents = 1200 * Math.log2(freqHz / saHz);
          const modSa = Math.abs((((cents % 1200) + 1800) % 1200) - 600);
          if (modSa < 42) return true;
          if (!singleNoteDrone && state.droneMode === 'pa-sa') {
            const centsPa = 1200 * Math.log2(freqHz / (saHz * 0.75));
            const modPa = Math.abs((((centsPa % 1200) + 1800) % 1200) - 600);
            if (modPa < 42) return true;
          }
          return false;
        };

        // If comb-cancelled signal cleanly finds a non-drone swara (e.g. Ri, Ga, Ma, Dha, Ni, or Pa in sa-only),
        // it cannot be speaker bleed — return combPitch directly (since drone interference is cancelled out!)
        if (combPitch && !isNearDroneFundamental(combPitch.frequency)) {
          return { frequency: combPitch.frequency, clarity: Math.max(0.75, combPitch.clarity), rms: rawRms };
        }

        if (!rawPitch) return null;

        // If rawPitch itself is away from the drone pitch, it is definitely the singer
        if (!isNearDroneFundamental(rawPitch.frequency)) {
          return rawPitch;
        }

        // rawPitch is near Sa (or Pa in pa-sa mode):
        // First check if the singer is actually singing upper-octave സ̇ (2 * saHz), whose subharmonic
        // in rawPitch can be pulled to 1 * saHz by anti-phase middle-Sa speaker bleed!
        // Half-period sum 0.5*(x[i] + x[i + T_sa/2]) cancels odd harmonics (1*saHz, 3*saHz) of the
        // middle-Sa drone while preserving 100% of upper-octave സ̇ (2*saHz, 4*saHz, 6*saHz...).
        let candidatePitch = rawPitch;
        let centsFromSa = 1200 * Math.log2(candidatePitch.frequency / saHz);
        if (Math.abs(centsFromSa) < 45) {
          const halfP = 0.5 * (sampleRate / saHz);
          const hpInt = Math.floor(halfP);
          const hpFrac = halfP - hpInt;
          const hpLen = N - hpInt - 2;
          if (hpLen >= 512) {
            let hpSq = 0;
            for (let i = 0; i < hpLen; i++) {
              const del = buffer[i + hpInt] * (1 - hpFrac) + buffer[i + hpInt + 1] * hpFrac;
              const v = 0.5 * (buffer[i] + del);
              state.combBufB[i] = v;
              hpSq += v * v;
            }
            const hpRms = Math.sqrt(hpSq / hpLen);
            // Middle-Sa voice loses its strong 1*saHz fundamental in halfSum (hpRms/rawRms < 0.72),
            // whereas upper-octave സ̇ (2*saHz) keeps >80% of total RMS and pitches cleanly near +1200¢!
            if (hpRms > 0.78 * rawRms && hpRms > Math.max(0.008, state.droneBleedRms * 0.75)) {
              const upperPitch = detectPitchYIN(state.combBufB, sampleRate, 0.005, 0.65, hpLen);
              if (upperPitch) {
                const upperCents = 1200 * Math.log2(upperPitch.frequency / saHz);
                if (Math.abs(upperCents - 1200) < 55) {
                  candidatePitch = { frequency: upperPitch.frequency, clarity: upperPitch.clarity, rms: rawRms };
                  centsFromSa = upperCents;
                }
              }
            }
          }
        }

        // Distinguish human voice singing Sa / സ̇ vs quiet crystal-locked speaker bleed!
        const nearestDroneCents = (!singleNoteDrone && state.droneMode === 'pa-sa')
          ? [ -1200, -498.045, 0, 701.955, 1200 ].reduce((best, c) => (Math.abs(centsFromSa - c) < Math.abs(centsFromSa - best) ? c : best), 0)
          : Math.round(centsFromSa / 1200) * 1200;
        const centsErrFromCrystalDrone = centsFromSa - nearestDroneCents;

        state.droneRawCentsRing.push(centsErrFromCrystalDrone);
        if (state.droneRawCentsRing.length > 6) state.droneRawCentsRing.shift();

        let minC = Infinity, maxC = -Infinity;
        for (let i = 0; i < state.droneRawCentsRing.length; i++) {
          if (state.droneRawCentsRing[i] < minC) minC = state.droneRawCentsRing[i];
          if (state.droneRawCentsRing[i] > maxC) maxC = state.droneRawCentsRing[i];
        }
        const pitchJitterCents = state.droneRawCentsRing.length >= 3 ? (maxC - minC) : 0;

        // During initial 220ms after engaging drone/mic, calibrate peak speaker bleed if crystal-locked
        const sinceEngageMs = nowMs - (state.droneEngageTimeMs || 0);
        const looksLikeCrystalOscillator =
          Math.abs(centsErrFromCrystalDrone) < 3.2 &&
          pitchJitterCents < 1.9 &&
          hfRatio < expectedDroneHfRatio * 1.95;

        if (sinceEngageMs < 220 && looksLikeCrystalOscillator) {
          state.droneBleedRms = Math.max(state.droneBleedRms, rawRms);
          return null;
        }

        // Once human singing is already confirmed in this phrase, pass Sa straight through smoothly
        if (state.droneVoiceConfirmed) {
          return candidatePitch;
        }

        const hasVoiceEnergyJump = rawRms > Math.max(0.014, state.droneBleedRms * 1.95);
        const hasVocalFormants = hfRatio > Math.max(0.075, expectedDroneHfRatio * 2.05) && rawRms > 0.008;
        const hasHumanPitchMotion =
          (Math.abs(centsErrFromCrystalDrone) >= 3.4 || pitchJitterCents >= 2.0) &&
          rawRms > Math.max(0.008, state.droneBleedRms * 1.28);

        if (hasVoiceEnergyJump || hasVocalFormants || hasHumanPitchMotion) {
          return candidatePitch;
        }

        // Pure steady crystal-locked speaker bleed: gently track peak bleed envelope and ignore
        state.droneBleedRms = Math.max(state.droneBleedRms * 0.9985, rawRms);
        return null;
      }

      // =========================================================================
      // 7. WEB AUDIO SYNTHESIS: TAMBURA DRONE, REFERENCE TONE & SUSTAINED HOVER/PRESS NOTE
      // =========================================================================

      function ensureAudioContext() {
        if (!state.audioCtx) {
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          state.audioCtx = new AudioContextClass();
        }
        if (state.audioCtx.state === 'suspended') {
          state.audioCtx.resume().catch(() => {});
        }
        return state.audioCtx;
      }

      // Unlock AudioContext on first user interaction anywhere on page
      ['pointerdown', 'touchstart', 'keydown'].forEach(evtName => {
        window.addEventListener(evtName, () => {
          if (state.audioCtx && state.audioCtx.state === 'suspended') {
            state.audioCtx.resume().catch(() => {});
          }
        }, { passive: true });
      });

      function ensureDroneMasterGain() {
        const ctx = ensureAudioContext();
        const now = ctx.currentTime;
        if (!state.droneMasterGain) {
          state.droneMasterGain = ctx.createGain();
          state.droneMasterGain.gain.setValueAtTime(1.0, now);
          state.droneMasterGain.connect(ctx.destination);
        } else {
          state.droneMasterGain.gain.cancelScheduledValues(now);
          state.droneMasterGain.gain.setValueAtTime(Math.max(0.0001, state.droneMasterGain.gain.value), now);
          state.droneMasterGain.gain.linearRampToValueAtTime(1.0, now + 0.04);
        }
        return state.droneMasterGain;
      }

      function pluckTamburaString(freqHz, durationSec, gainLevel) {
        const ctx = ensureAudioContext();
        const droneOut = ensureDroneMasterGain();
        const now = ctx.currentTime;

        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(0.0001, now);
        // Smooth exponential-target attack avoids high-frequency click transients in speaker bleed
        masterGain.gain.setTargetAtTime(gainLevel, now, 0.045);
        masterGain.gain.setTargetAtTime(0.0003, now + 0.16, durationSec * 0.34);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(freqHz * 4.5, now);
        filter.frequency.exponentialRampToValueAtTime(freqHz * 2.4, now + durationSec);

        masterGain.connect(filter);
        filter.connect(droneOut);

        const harmonics = [
          { mult: 1, amp: 0.64, type: 'sine' },
          { mult: 2, amp: 0.23, type: 'sine' },
          { mult: 3, amp: 0.09, type: 'sine' },
          { mult: 4, amp: 0.04, type: 'sine' }
        ];

        const stopAt = now + durationSec + 0.08;
        state.droneOscs = (state.droneOscs || []).filter(item => item.stopAt > now);

        harmonics.forEach(h => {
          const osc = ctx.createOscillator();
          const hGain = ctx.createGain();
          osc.type = h.type;
          osc.frequency.setValueAtTime(freqHz * h.mult, now);
          hGain.gain.setValueAtTime(h.amp, now);
          osc.connect(hGain);
          hGain.connect(masterGain);
          osc.start(now);
          osc.stop(stopAt);
          state.droneOscs.push({ osc, stopAt });
        });
      }

      /** Active Tambura reference frequency: the clicked Swara Chakram note when pinned, else base Sa. */
      function getActiveDroneFreqHz() {
        return state.droneNoteKey ? getClockNodeTargetHz(state.droneNoteKey) : getBaseSaHz();
      }

      function startTamburaLoop() {
        if (state.droneTimer) {
          clearTimeout(state.droneTimer);
          state.droneTimer = null;
        }
        let stringIdx = 0;
        const playCycleStep = () => {
          if (!state.isDroneOn) return;
          const singleKey = state.droneNoteKey;
          const saHz = getBaseSaHz();
          const paHz = saHz * 1.5;
          const maHz = saHz * (4 / 3);
          const cycleStrings = singleKey
            ? [
                { freq: getClockNodeTargetHz(singleKey), dur: 2.6, gain: 0.052 }
              ]
            : state.droneMode === 'sa-only'
              ? [
                  { freq: saHz, dur: 2.6, gain: 0.052 }
                ]
              : state.droneMode === 'ma-sa'
                ? [
                    { freq: maHz * 0.5, dur: 3.0, gain: 0.048 },
                    { freq: saHz,       dur: 2.8, gain: 0.052 },
                    { freq: saHz,       dur: 2.8, gain: 0.052 },
                    { freq: saHz * 0.5, dur: 3.2, gain: 0.058 }
                  ]
                : [
                    { freq: paHz * 0.5, dur: 3.0, gain: 0.048 },
                    { freq: saHz,       dur: 2.8, gain: 0.052 },
                    { freq: saHz,       dur: 2.8, gain: 0.052 },
                    { freq: saHz * 0.5, dur: 3.2, gain: 0.058 }
                  ];
          const st = cycleStrings[stringIdx % cycleStrings.length];
          pluckTamburaString(st.freq, st.dur, st.gain);
          stringIdx++;
          const nextDelayMs = (singleKey || state.droneMode === 'sa-only')
            ? 920
            : (stringIdx % 4 === 1 ? 1100 : 820);
          state.droneTimer = setTimeout(playCycleStep, nextDelayMs);
        };
        playCycleStep();
      }

      function updateDroneButtonUI() {
        const wrap = document.getElementById('droneSplitWrap');
        const btn = document.getElementById('btnToggleDrone');
        const label = document.getElementById('droneBtnLabel');
        const mode = document.getElementById('droneBtnMode');
        if (wrap) wrap.classList.toggle('active', !!state.isDroneOn);
        if (btn) {
          btn.classList.toggle('active', !!state.isDroneOn);
          btn.setAttribute('aria-pressed', state.isDroneOn ? 'true' : 'false');
        }
        if (label) label.textContent = t('tambura_off');
        if (mode) {
          // While it plays, wide screens also name the tuning ("തമ്പുരു · പ · സ" or "തമ്പുരു · ഗ3");
          // phones keep the button short and show the tuning in its menu (.label-wide in the stylesheet).
          if (!state.isDroneOn) {
            mode.textContent = '';
          } else if (state.droneNoteKey) {
            mode.textContent = `· ${getSwaraVariant(state.droneNoteKey)}`;
          } else {
            const modeKey = state.droneMode === 'pa-sa'
              ? 'drone_pa_sa'
              : (state.droneMode === 'ma-sa' ? 'drone_ma_sa' : 'drone_sa_only');
            mode.textContent = `· ${t(modeKey)}`;
          }
        }
        syncAndroidKeepScreenOn();
      }

      function startTamburaDrone(noteKey) {
        if (noteKey !== undefined) {
          state.droneNoteKey = noteKey || null;
        }
        ensureAudioContext();
        // Silence any previous ringing strings cleanly before starting fresh cycle
        if (state.droneOscs && state.droneOscs.length > 0 && state.audioCtx) {
          const now = state.audioCtx.currentTime;
          state.droneOscs.forEach(item => {
            try { item.osc.stop(now + 0.02); } catch (_) {}
          });
          state.droneOscs = [];
        }
        state.isDroneOn = true;
        resetDroneSingTracker(performance.now());
        updateDroneModePillsUI();
        startTamburaLoop();
      }

      function stopTamburaDrone() {
        state.isDroneOn = false;
        state.droneNoteKey = null;
        resetDroneSingTracker(performance.now());
        if (state.droneTimer) {
          clearTimeout(state.droneTimer);
          state.droneTimer = null;
        }
        if (state.audioCtx && state.droneMasterGain) {
          const now = state.audioCtx.currentTime;
          try {
            state.droneMasterGain.gain.cancelScheduledValues(now);
            state.droneMasterGain.gain.setValueAtTime(Math.max(0.0001, state.droneMasterGain.gain.value), now);
            state.droneMasterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
          } catch (_) {}
          if (state.droneOscs && state.droneOscs.length > 0) {
            state.droneOscs.forEach(item => {
              try { item.osc.stop(now + 0.14); } catch (_) {}
            });
            state.droneOscs = [];
          }
        }
        updateDroneModePillsUI();
      }

      function toggleTamburaDrone() {
        if (state.isDroneOn) {
          stopTamburaDrone();
        } else {
          startTamburaDrone(null);
        }
      }

      // =========================================================================
      // 7. MULTI-INSTRUMENT & HUMAN VOCAL SYNTHESIZER WITH SMOOTH LEGATO GLIDE
      //    Supports:
      //    - harmonium    : ഹാർമോണിയം (Indian hand-pumped brass free-reed harmonium)
      //    - piano        : പിയാനോ (Felt-hammer grand piano with warm soundboard)
      //    - violin       : വയലിൻ (Carnatic bowed violin with spruce/maple body modes & gamaka vibrato)
      //    - guitar       : ഗിറ്റാർ (Acoustic plucked guitar with spruce soundbox resonance)
      //    - flute        : പുല്ലാങ്കുഴൽ (Carnatic bamboo Venu flute with breathy embouchure & overtones)
      //    - veena        : വീണ (Saraswati Veena with jackwood kudam & jawari bridge shimmer)
      //    - vocal_male   : പുരുഷ ശബ്ദം (Human male vocalist with Rosenberg glottal source & 4-formant vocal tract)
      //    - vocal_female : സ്ത്രീ ശബ്ദം (Human female vocalist in natural soprano/mezzo register & female vocal tract formants)
      // =========================================================================

      const INSTRUMENT_LABELS = {
        harmonium:    'ഹാർമോണിയം',
        piano:        'പിയാനോ',
        violin:       'വയലിൻ',
        guitar:       'ഗിറ്റാർ',
        flute:        'പുല്ലാങ്കുഴൽ',
        veena:        'വീണ',
        vocal_male:   'പുരുഷ ശബ്ദം',
        vocal_female: 'സ്ത്രീ ശബ്ദം'
      };

      const cachedPeriodicWaves = {};
      let cachedAirPuffBuffer = null;

      function getInstrumentPeriodicWave(ctx, type) {
        if (cachedPeriodicWaves[type]) return cachedPeriodicWaves[type];
        let amps;
        let phaseFn = (k) => (k % 2 === 1 ? 0.15 : -0.10);

        if (type === 'harmonium') {
          amps = [0, 1.00, 0.82, 0.64, 0.38, 0.28, 0.18, 0.12, 0.075, 0.048, 0.030, 0.018, 0.011, 0.007, 0.004, 0.002, 0.001];
          phaseFn = (k) => (k % 2 === 1 ? 0.18 : -0.12);
        } else if (type === 'violin') {
          // Helmholtz bowed string: 1/k sawtooth richness with bowed torsional roll-off
          amps = [0];
          for (let k = 1; k <= 20; k++) {
            amps.push((1 / k) * Math.exp(-0.045 * (k - 1)));
          }
          phaseFn = (k) => (k % 2 === 0 ? 0.25 : -0.20);
        } else if (type === 'flute') {
          // Open bamboo cylindrical pipe: pure fundamental + sweet 2nd & 3rd overtones
          amps = [0, 1.00, 0.44, 0.22, 0.07, 0.035, 0.015, 0.006, 0.002];
          phaseFn = () => 0.0;
        } else if (type === 'piano') {
          // Felt hammer struck string: rich fundamental & lower partials with gentle upper roll-off
          amps = [0, 1.00, 0.72, 0.48, 0.32, 0.21, 0.14, 0.09, 0.055, 0.032, 0.018, 0.009, 0.004];
          phaseFn = (k) => 0.08 * k;
        } else if (type === 'guitar') {
          // Plucked acoustic string
          amps = [0, 1.00, 0.84, 0.68, 0.52, 0.38, 0.26, 0.18, 0.12, 0.08, 0.05, 0.03, 0.018, 0.01];
          phaseFn = (k) => (k % 2 === 1 ? 0.12 : -0.18);
        } else if (type === 'veena') {
          // Saraswati Veena: brass string over curved jawari bridge (rich upper-mid harmonics k=3..9)
          amps = [0, 1.00, 0.88, 0.76, 0.62, 0.50, 0.40, 0.30, 0.22, 0.15, 0.10, 0.065, 0.04, 0.025, 0.015, 0.008];
          phaseFn = (k) => 0.14 * Math.sin(k * 0.7);
        } else if (type === 'glottal_male') {
          // Rosenberg glottal pulse for male vocal folds (rich harmonic spectrum k=1..24)
          amps = [0];
          for (let k = 1; k <= 24; k++) {
            amps.push(1 / Math.pow(k, 1.28));
          }
          phaseFn = (k) => -0.22 * k;
        } else if (type === 'glottal_female') {
          // Smoother glottal pulse for female vocal folds with luminous head-voice harmonics
          amps = [0];
          for (let k = 1; k <= 20; k++) {
            amps.push(1 / Math.pow(k, 1.42));
          }
          phaseFn = (k) => -0.18 * k;
        } else {
          amps = [0, 1.0, 0.5, 0.25];
        }

        const real = new Float32Array(amps.length);
        const imag = new Float32Array(amps.length);
        for (let k = 1; k < amps.length; k++) {
          const ph = phaseFn(k);
          real[k] = amps[k] * Math.sin(ph);
          imag[k] = amps[k] * Math.cos(ph);
        }
        cachedPeriodicWaves[type] = ctx.createPeriodicWave(real, imag, { disableNormalization: false });
        return cachedPeriodicWaves[type];
      }

      function getBellowsAirNoiseBuffer(ctx) {
        if (cachedAirPuffBuffer) return cachedAirPuffBuffer;
        const len = ctx.sampleRate * 2;
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let b0 = 0, b1 = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.992 * b0 + white * 0.04;
          b1 = 0.960 * b1 + white * 0.05;
          data[i] = (b0 + b1) * 0.25;
        }
        cachedAirPuffBuffer = buf;
        return cachedAirPuffBuffer;
      }

      function getVocalFormantTable(isFemale, vowelType) {
        // 4-formant vocal tract frequencies (F1, F2, F3, F4), bandwidth Qs, and relative gains
        if (isFemale) {
          if (vowelType === 'i') {
            return [
              { freq: 360,  Q: 5.5, gain: 1.00 },
              { freq: 2540, Q: 7.5, gain: 0.62 },
              { freq: 3220, Q: 8.5, gain: 0.35 },
              { freq: 3880, Q: 9.5, gain: 0.20 }
            ];
          }
          return [
            { freq: 810,  Q: 5.5, gain: 1.00 },
            { freq: 1460, Q: 6.8, gain: 0.78 },
            { freq: 2920, Q: 8.2, gain: 0.42 },
            { freq: 3820, Q: 9.2, gain: 0.25 }
          ];
        } else {
          if (vowelType === 'i') {
            return [
              { freq: 305,  Q: 5.5, gain: 1.00 },
              { freq: 2160, Q: 7.2, gain: 0.58 },
              { freq: 2860, Q: 8.2, gain: 0.36 },
              { freq: 3360, Q: 9.0, gain: 0.24 }
            ];
          }
          return [
            { freq: 650,  Q: 5.5, gain: 1.00 },
            { freq: 1150, Q: 6.5, gain: 0.76 },
            { freq: 2480, Q: 8.0, gain: 0.44 },
            { freq: 3320, Q: 9.0, gain: 0.28 }
          ];
        }
      }

      function isPluckedOrStruckInstrument(instId) {
        return instId === 'piano' || instId === 'guitar' || instId === 'veena';
      }

      /**
       * Creates an acoustic instrument or human vocal voice for the given frequency and swara.
       * Supports continuous legato pitch gliding (`freqTargets`) and vowel morphing (`updateVowel`)
       * so transitions between notes have zero silence gap.
       */
      function createInstrumentVoice(freqHz, swaraKey = 'S', durationSec = null, instrumentOverride = null) {
        const ctx = ensureAudioContext();
        const now = ctx.currentTime;
        const inst = instrumentOverride || state.instrument || 'harmonium';
        const sw = SWARAS[swaraKey] || SWARAS.S;
        const vowelType = sw.vowelType || 'a';

        const masterGain = ctx.createGain();
        const sources = [];
        const freqTargets = [];
        let baseGain = 0.23;
        let trackingLowpass = null;
        let trackingMult = 8.5;
        let trackingMin = 1500;
        let trackingMax = 2600;
        let updateVowelFn = null;
        let rearticulateFn = null;

        // 1. HUMAN MALE OR FEMALE VOCALIST (പുരുഷ ശബ്ദം / സ്ത്രീ ശബ്ദം)
        if (inst === 'vocal_male' || inst === 'vocal_female') {
          const isFemale = inst === 'vocal_female';
          // Natural female singing voice is in the soprano/mezzo register (1 octave above male baritone E3=164.8Hz)
          const pitchMult = (isFemale && getBaseSaHz() < 230) ? 2.0 : 1.0;
          const voiceFreq = freqHz * pitchMult;
          baseGain = isFemale ? 0.28 : 0.30;

          masterGain.gain.setValueAtTime(0.0001, now);
          masterGain.gain.linearRampToValueAtTime(baseGain * 0.82, now + 0.042);
          masterGain.gain.linearRampToValueAtTime(baseGain, now + 0.095);

          const glottalWave = getInstrumentPeriodicWave(ctx, isFemale ? 'glottal_female' : 'glottal_male');
          const detune1 = Math.pow(2, -1.8 / 1200);
          const detune2 = Math.pow(2, +1.8 / 1200);

          const osc1 = ctx.createOscillator();
          osc1.setPeriodicWave(glottalWave);
          osc1.frequency.setValueAtTime(voiceFreq * detune1, now);

          const osc2 = ctx.createOscillator();
          osc2.setPeriodicWave(glottalWave);
          osc2.frequency.setValueAtTime(voiceFreq * detune2, now);

          // Warm chest/fundamental reinforcement sine oscillator
          const chestOsc = ctx.createOscillator();
          chestOsc.type = 'sine';
          chestOsc.frequency.setValueAtTime(voiceFreq, now);

          freqTargets.push(
            { param: osc1.frequency, mult: pitchMult * detune1 },
            { param: osc2.frequency, mult: pitchMult * detune2 },
            { param: chestOsc.frequency, mult: pitchMult }
          );

          // Natural human vocal vibrato (~5.1 Hz)
          const vibLfo = ctx.createOscillator();
          vibLfo.type = 'sine';
          vibLfo.frequency.setValueAtTime(isFemale ? 5.3 : 4.9, now);
          const vibGain = ctx.createGain();
          vibGain.gain.setValueAtTime(voiceFreq * (isFemale ? 0.0042 : 0.0038), now);
          vibLfo.connect(vibGain);
          vibGain.connect(osc1.frequency);
          vibGain.connect(osc2.frequency);
          vibGain.connect(chestOsc.frequency);
          freqTargets.push({ param: vibGain.gain, mult: pitchMult * (isFemale ? 0.0042 : 0.0038) });

          const sourceMix = ctx.createGain();
          sourceMix.gain.setValueAtTime(0.55, now);
          osc1.connect(sourceMix);
          osc2.connect(sourceMix);

          // Aspiration breath warmth
          const breathSrc = ctx.createBufferSource();
          breathSrc.buffer = getBellowsAirNoiseBuffer(ctx);
          breathSrc.loop = true;
          const breathGain = ctx.createGain();
          breathGain.gain.setValueAtTime(isFemale ? 0.022 : 0.016, now);
          breathSrc.connect(breathGain);
          breathGain.connect(sourceMix);

          // Parallel 4-Formant Vocal Tract Filter Bank
          const formantSpecs = getVocalFormantTable(isFemale, vowelType);
          const formantSumming = ctx.createGain();
          formantSumming.gain.setValueAtTime(1.35, now);

          const formantNodes = formantSpecs.map(spec => {
            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(spec.freq, now);
            bp.Q.setValueAtTime(spec.Q, now);
            const fg = ctx.createGain();
            fg.gain.setValueAtTime(spec.gain, now);
            sourceMix.connect(bp);
            bp.connect(fg);
            fg.connect(formantSumming);
            return { bp, fg };
          });

          // Blend warm fundamental chest resonance with formant-shaped vocal tract output
          const chestGain = ctx.createGain();
          chestGain.gain.setValueAtTime(isFemale ? 0.24 : 0.28, now);
          chestOsc.connect(chestGain);
          chestGain.connect(masterGain);

          const smoothLowpass = ctx.createBiquadFilter();
          smoothLowpass.type = 'lowpass';
          smoothLowpass.frequency.setValueAtTime(isFemale ? 4400 : 3800, now);
          formantSumming.connect(smoothLowpass);
          smoothLowpass.connect(masterGain);
          masterGain.connect(ctx.destination);

          updateVowelFn = (newVowelType, tNow) => {
            const nextSpecs = getVocalFormantTable(isFemale, newVowelType || 'a');
            formantNodes.forEach((node, i) => {
              const s = nextSpecs[i];
              if (!s) return;
              node.bp.frequency.cancelScheduledValues(tNow);
              node.bp.frequency.setValueAtTime(Math.max(150, node.bp.frequency.value), tNow);
              node.bp.frequency.exponentialRampToValueAtTime(s.freq, tNow + 0.048);
              node.fg.gain.cancelScheduledValues(tNow);
              node.fg.gain.setValueAtTime(node.fg.gain.value, tNow);
              node.fg.gain.linearRampToValueAtTime(s.gain, tNow + 0.048);
            });
          };

          sources.push(osc1, osc2, chestOsc, vibLfo, breathSrc);
        }
        // 2. CARNATIC VIOLIN (വയലിൻ)
        else if (inst === 'violin') {
          baseGain = 0.24;
          masterGain.gain.setValueAtTime(0.0001, now);
          masterGain.gain.linearRampToValueAtTime(baseGain * 0.78, now + 0.045);
          masterGain.gain.linearRampToValueAtTime(baseGain, now + 0.11);

          const violinWave = getInstrumentPeriodicWave(ctx, 'violin');
          const detune1 = Math.pow(2, -2.0 / 1200);
          const detune2 = Math.pow(2, +2.0 / 1200);

          const osc1 = ctx.createOscillator();
          osc1.setPeriodicWave(violinWave);
          osc1.frequency.setValueAtTime(freqHz * detune1, now);

          const osc2 = ctx.createOscillator();
          osc2.setPeriodicWave(violinWave);
          osc2.frequency.setValueAtTime(freqHz * detune2, now);

          freqTargets.push(
            { param: osc1.frequency, mult: detune1 },
            { param: osc2.frequency, mult: detune2 }
          );

          // Expressive Carnatic violin gamaka vibrato (5.4 Hz)
          const vibLfo = ctx.createOscillator();
          vibLfo.type = 'sine';
          vibLfo.frequency.setValueAtTime(5.4, now);
          const vibGain = ctx.createGain();
          vibGain.gain.setValueAtTime(freqHz * 0.0040, now);
          vibLfo.connect(vibGain);
          vibGain.connect(osc1.frequency);
          vibGain.connect(osc2.frequency);
          freqTargets.push({ param: vibGain.gain, mult: 0.0040 });

          const g1 = ctx.createGain(); g1.gain.setValueAtTime(0.48, now);
          const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.46, now);
          osc1.connect(g1); osc2.connect(g2);

          // Violin body resonances (285 Hz air mode, 540 Hz spruce plate, 2450 Hz bridge hill)
          const airMode = ctx.createBiquadFilter();
          airMode.type = 'peaking'; airMode.frequency.setValueAtTime(285, now); airMode.Q.setValueAtTime(1.8, now); airMode.gain.setValueAtTime(4.5, now);

          const woodMode = ctx.createBiquadFilter();
          woodMode.type = 'peaking'; woodMode.frequency.setValueAtTime(540, now); woodMode.Q.setValueAtTime(1.5, now); woodMode.gain.setValueAtTime(3.8, now);

          const bridgeHill = ctx.createBiquadFilter();
          bridgeHill.type = 'peaking'; bridgeHill.frequency.setValueAtTime(2400, now); bridgeHill.Q.setValueAtTime(2.0, now); bridgeHill.gain.setValueAtTime(2.5, now);

          trackingLowpass = ctx.createBiquadFilter();
          trackingLowpass.type = 'lowpass';
          trackingMult = 10.5; trackingMin = 1900; trackingMax = 3400;
          trackingLowpass.frequency.setValueAtTime(Math.min(trackingMax, Math.max(trackingMin, freqHz * trackingMult)), now);
          trackingLowpass.Q.setValueAtTime(0.7, now);

          g1.connect(masterGain);
          g2.connect(masterGain);
          masterGain.connect(airMode);
          airMode.connect(woodMode);
          woodMode.connect(bridgeHill);
          bridgeHill.connect(trackingLowpass);
          trackingLowpass.connect(ctx.destination);

          sources.push(osc1, osc2, vibLfo);
        }
        // 3. CARNATIC BAMBOO FLUTE / VENU (പുല്ലാങ്കുഴൽ)
        else if (inst === 'flute') {
          baseGain = 0.27;
          masterGain.gain.setValueAtTime(0.0001, now);
          masterGain.gain.linearRampToValueAtTime(baseGain * 0.85, now + 0.040);
          masterGain.gain.linearRampToValueAtTime(baseGain, now + 0.095);

          // Bamboo flute typically sounds in the sweet upper-middle register
          const fluteMult = getBaseSaHz() < 190 ? 2.0 : 1.0;
          const fluteHz = freqHz * fluteMult;
          const fluteWave = getInstrumentPeriodicWave(ctx, 'flute');

          const osc1 = ctx.createOscillator();
          osc1.setPeriodicWave(fluteWave);
          osc1.frequency.setValueAtTime(fluteHz, now);

          const osc2 = ctx.createOscillator();
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(fluteHz * 2.0, now);

          freqTargets.push(
            { param: osc1.frequency, mult: fluteMult },
            { param: osc2.frequency, mult: fluteMult * 2.0 }
          );

          // Breath vibrato (4.8 Hz)
          const vibLfo = ctx.createOscillator();
          vibLfo.type = 'sine';
          vibLfo.frequency.setValueAtTime(4.8, now);
          const vibGain = ctx.createGain();
          vibGain.gain.setValueAtTime(fluteHz * 0.0032, now);
          vibLfo.connect(vibGain);
          vibGain.connect(osc1.frequency);
          vibGain.connect(osc2.frequency);
          freqTargets.push({ param: vibGain.gain, mult: fluteMult * 0.0032 });

          const g1 = ctx.createGain(); g1.gain.setValueAtTime(0.76, now);
          const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.14, now);
          osc1.connect(g1); osc2.connect(g2);
          g1.connect(masterGain); g2.connect(masterGain);

          // Embouchure breath chiff noise
          const airSrc = ctx.createBufferSource();
          airSrc.buffer = getBellowsAirNoiseBuffer(ctx);
          airSrc.loop = true;
          const airBp = ctx.createBiquadFilter();
          airBp.type = 'bandpass';
          airBp.frequency.setValueAtTime(1450, now);
          airBp.Q.setValueAtTime(1.8, now);
          const airGain = ctx.createGain();
          airGain.gain.setValueAtTime(0.036, now);
          airGain.gain.exponentialRampToValueAtTime(0.015, now + 0.06);
          airSrc.connect(airBp); airBp.connect(airGain); airGain.connect(masterGain);

          const bambooBody = ctx.createBiquadFilter();
          bambooBody.type = 'peaking';
          bambooBody.frequency.setValueAtTime(760, now);
          bambooBody.Q.setValueAtTime(1.2, now);
          bambooBody.gain.setValueAtTime(2.6, now);

          trackingLowpass = ctx.createBiquadFilter();
          trackingLowpass.type = 'lowpass';
          trackingMult = 6.0 * fluteMult; trackingMin = 1400; trackingMax = 2800;
          trackingLowpass.frequency.setValueAtTime(Math.min(trackingMax, Math.max(trackingMin, freqHz * trackingMult)), now);

          masterGain.connect(bambooBody);
          bambooBody.connect(trackingLowpass);
          trackingLowpass.connect(ctx.destination);

          sources.push(osc1, osc2, vibLfo, airSrc);
        }
        // 4. PLUCKED / STRUCK INSTRUMENTS: PIANO (പിയാനോ), GUITAR (ഗിറ്റാർ), VEENA (വീണ)
        else if (inst === 'piano' || inst === 'guitar' || inst === 'veena') {
          baseGain = inst === 'piano' ? 0.28 : (inst === 'veena' ? 0.26 : 0.27);
          const wave = getInstrumentPeriodicWave(ctx, inst);
          const detune1 = Math.pow(2, -1.4 / 1200);
          const detune2 = Math.pow(2, +1.4 / 1200);

          const osc1 = ctx.createOscillator();
          osc1.setPeriodicWave(wave);
          osc1.frequency.setValueAtTime(freqHz * detune1, now);

          const osc2 = ctx.createOscillator();
          osc2.setPeriodicWave(wave);
          osc2.frequency.setValueAtTime(freqHz * detune2, now);

          const subOsc = ctx.createOscillator();
          subOsc.type = 'sine';
          subOsc.frequency.setValueAtTime(freqHz, now);

          freqTargets.push(
            { param: osc1.frequency, mult: detune1 },
            { param: osc2.frequency, mult: detune2 },
            { param: subOsc.frequency, mult: 1.0 }
          );

          const g1 = ctx.createGain(); g1.gain.setValueAtTime(0.45, now);
          const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.43, now);
          const gSub = ctx.createGain(); gSub.gain.setValueAtTime(0.20, now);
          osc1.connect(g1); osc2.connect(g2); subOsc.connect(gSub);
          g1.connect(masterGain); g2.connect(masterGain); gSub.connect(masterGain);

          const bodyRes = ctx.createBiquadFilter();
          bodyRes.type = 'peaking';
          bodyRes.frequency.setValueAtTime(inst === 'piano' ? 320 : (inst === 'guitar' ? 240 : 360), now);
          bodyRes.Q.setValueAtTime(1.4, now);
          bodyRes.gain.setValueAtTime(3.6, now);

          const shimmerRes = ctx.createBiquadFilter();
          shimmerRes.type = 'peaking';
          shimmerRes.frequency.setValueAtTime(inst === 'veena' ? 1420 : 1100, now);
          shimmerRes.Q.setValueAtTime(inst === 'veena' ? 2.2 : 1.4, now);
          shimmerRes.gain.setValueAtTime(inst === 'veena' ? 3.8 : 1.8, now);

          trackingLowpass = ctx.createBiquadFilter();
          trackingLowpass.type = 'lowpass';
          trackingMult = 5.5; trackingMin = 1200; trackingMax = 3200;

          const triggerStrikeEnvelope = (tNow, targetHz) => {
            masterGain.gain.cancelScheduledValues(tNow);
            masterGain.gain.setValueAtTime(Math.max(0.001, masterGain.gain.value * 0.35), tNow);
            masterGain.gain.linearRampToValueAtTime(baseGain * 1.15, tNow + 0.012);
            masterGain.gain.exponentialRampToValueAtTime(baseGain * 0.72, tNow + 0.28);
            masterGain.gain.exponentialRampToValueAtTime(baseGain * 0.48, tNow + 1.60);

            const startCutoff = Math.min(4200, Math.max(1800, targetHz * 11));
            const sustainCutoff = Math.min(2600, Math.max(1100, targetHz * 5.2));
            trackingLowpass.frequency.cancelScheduledValues(tNow);
            trackingLowpass.frequency.setValueAtTime(startCutoff, tNow);
            trackingLowpass.frequency.exponentialRampToValueAtTime(sustainCutoff, tNow + 0.32);
          };

          triggerStrikeEnvelope(now, freqHz);
          rearticulateFn = (tNow, _isSameNote, nextHz) => {
            triggerStrikeEnvelope(tNow, nextHz || freqHz);
          };

          masterGain.connect(bodyRes);
          bodyRes.connect(shimmerRes);
          shimmerRes.connect(trackingLowpass);
          trackingLowpass.connect(ctx.destination);

          sources.push(osc1, osc2, subOsc);
        }
        // 5. DEFAULT: INDIAN HARMONIUM (ഹാർമോണിയം)
        else {
          baseGain = 0.23;
          const reedWave = getInstrumentPeriodicWave(ctx, 'harmonium');
          masterGain.gain.setValueAtTime(0.0001, now);
          masterGain.gain.linearRampToValueAtTime(0.18, now + 0.035);
          masterGain.gain.linearRampToValueAtTime(baseGain, now + 0.085);

          const woodBodyFilter = ctx.createBiquadFilter();
          woodBodyFilter.type = 'peaking';
          woodBodyFilter.frequency.setValueAtTime(440, now);
          woodBodyFilter.Q.setValueAtTime(1.3, now);
          woodBodyFilter.gain.setValueAtTime(4.0, now);

          const reedPresenceFilter = ctx.createBiquadFilter();
          reedPresenceFilter.type = 'peaking';
          reedPresenceFilter.frequency.setValueAtTime(1180, now);
          reedPresenceFilter.Q.setValueAtTime(1.65, now);
          reedPresenceFilter.gain.setValueAtTime(2.8, now);

          trackingLowpass = ctx.createBiquadFilter();
          trackingLowpass.type = 'lowpass';
          trackingMult = 8.5; trackingMin = 1500; trackingMax = 2450;
          trackingLowpass.frequency.setValueAtTime(Math.min(trackingMax, Math.max(trackingMin, freqHz * trackingMult)), now);
          trackingLowpass.Q.setValueAtTime(0.8, now);

          masterGain.connect(woodBodyFilter);
          woodBodyFilter.connect(reedPresenceFilter);
          reedPresenceFilter.connect(trackingLowpass);
          trackingLowpass.connect(ctx.destination);

          const bellowsLfo = ctx.createOscillator();
          const bellowsDepth = ctx.createGain();
          bellowsLfo.type = 'sine';
          bellowsLfo.frequency.setValueAtTime(1.25, now);
          bellowsDepth.gain.setValueAtTime(0.006, now);
          bellowsLfo.connect(bellowsDepth);
          bellowsDepth.connect(masterGain.gain);

          const detune1 = Math.pow(2, -1.6 / 1200);
          const detune2 = Math.pow(2, +1.6 / 1200);

          const reedOsc1 = ctx.createOscillator();
          reedOsc1.setPeriodicWave(reedWave);
          reedOsc1.frequency.setValueAtTime(freqHz * detune1, now);

          const reedOsc2 = ctx.createOscillator();
          reedOsc2.setPeriodicWave(reedWave);
          reedOsc2.frequency.setValueAtTime(freqHz * detune2, now);

          const subReedOsc = ctx.createOscillator();
          subReedOsc.setPeriodicWave(reedWave);
          subReedOsc.frequency.setValueAtTime(freqHz * 0.5, now);

          freqTargets.push(
            { param: reedOsc1.frequency, mult: detune1 },
            { param: reedOsc2.frequency, mult: detune2 },
            { param: subReedOsc.frequency, mult: 0.5 }
          );

          const reed1Gain = ctx.createGain(); reed1Gain.gain.setValueAtTime(0.46, now);
          const reed2Gain = ctx.createGain(); reed2Gain.gain.setValueAtTime(0.44, now);
          const subReedGain = ctx.createGain(); subReedGain.gain.setValueAtTime(0.11, now);

          reedOsc1.connect(reed1Gain); reedOsc2.connect(reed2Gain); subReedOsc.connect(subReedGain);
          reed1Gain.connect(masterGain); reed2Gain.connect(masterGain); subReedGain.connect(masterGain);

          const airSource = ctx.createBufferSource();
          airSource.buffer = getBellowsAirNoiseBuffer(ctx);
          airSource.loop = true;
          const airBandpass = ctx.createBiquadFilter();
          airBandpass.type = 'bandpass';
          airBandpass.frequency.setValueAtTime(920, now);
          airBandpass.Q.setValueAtTime(2.2, now);
          const airGain = ctx.createGain();
          airGain.gain.setValueAtTime(0.024, now);
          airGain.gain.exponentialRampToValueAtTime(0.006, now + 0.045);

          airSource.connect(airBandpass);
          airBandpass.connect(airGain);
          airGain.connect(masterGain);

          sources.push(reedOsc1, reedOsc2, subReedOsc, bellowsLfo, airSource);
        }

        if (!rearticulateFn) {
          rearticulateFn = (tNow, isSameNote) => {
            masterGain.gain.cancelScheduledValues(tNow);
            const curVal = Math.max(0.01, masterGain.gain.value);
            masterGain.gain.setValueAtTime(curVal, tNow);
            if (isSameNote) {
              // Gentle legato tongue/bow/bellows re-articulation for repeated notes (e.g. സ സ in Janta Varisai) without going silent
              masterGain.gain.linearRampToValueAtTime(baseGain * 0.45, tNow + 0.022);
              masterGain.gain.linearRampToValueAtTime(baseGain, tNow + 0.062);
            } else {
              // Seamless legato transition with zero silence gap
              masterGain.gain.linearRampToValueAtTime(baseGain * 0.94, tNow + 0.015);
              masterGain.gain.linearRampToValueAtTime(baseGain, tNow + 0.045);
            }
          };
        }

        if (durationSec !== null) {
          const holdUntil = now + Math.max(0.08, durationSec - 0.10);
          masterGain.gain.setValueAtTime(baseGain * 0.92, holdUntil);
          masterGain.gain.exponentialRampToValueAtTime(0.0003, now + durationSec);
        }

        sources.forEach(s => s.start(now));

        if (durationSec !== null) {
          sources.forEach(s => {
            try { s.stop(now + durationSec + 0.05); } catch (_) {}
          });
        }

        return {
          instrumentId: inst,
          gainNode: masterGain,
          baseGain,
          sources,
          freqTargets,
          trackingLowpass,
          trackingMult,
          trackingMin,
          trackingMax,
          updateVowel: updateVowelFn,
          rearticulate: rearticulateFn
        };
      }

      function playReferenceSwaraTone(freqHz, durationSec = 0.85, swaraKey = 'S') {
        createInstrumentVoice(freqHz, swaraKey, durationSec);
      }

      function clearHoverLeaveTimer() {
        if (state.hoverLeaveTimer) {
          clearTimeout(state.hoverLeaveTimer);
          state.hoverLeaveTimer = null;
        }
      }

      /**
       * Smoothly glides an already-active voice to a new swara/frequency with ZERO silence gap,
       * or starts a new voice if none is currently active.
       *
       * `saHz` is the Sa the tone is played on when that is not the selected sruthi as it is: a
       * tone on the dial's Sa while a song is identified, a phrase of that song, a replayed note.
       * The dial then judges the tone against that Sa (in whichever octave it sounds).
       */
      function startSustainedSwaraTone(swaraKey, freqHz, cardEl, forceRearticulate = false, saHz = null) {
        clearHoverLeaveTimer();

        const inst = state.instrument || 'harmonium';
        const sw = SWARAS[swaraKey] || SWARAS.S;

        if (state.sustainedNote && state.sustainedNote.instrumentId === inst && state.audioCtx) {
          const prev = state.sustainedNote;
          const isSameCardAndKey = (prev.cardEl === cardEl && prev.swaraKey === swaraKey);
          if (isSameCardAndKey && !forceRearticulate) {
            return;
          }

          if (prev.cardEl && prev.cardEl !== cardEl) {
            prev.cardEl.classList.remove('playing-tone');
          }
          if (cardEl) {
            cardEl.classList.add('playing-tone');
          }

          const now = state.audioCtx.currentTime;
          const isSamePitch = Math.abs(prev.freqHz - freqHz) < 0.15;
          const glideSec = isSamePitch ? 0.012 : (isPluckedOrStruckInstrument(inst) ? 0.018 : 0.042);

          if (prev.freqTargets && prev.freqTargets.length > 0) {
            prev.freqTargets.forEach(t => {
              const targetVal = Math.max(1e-4, freqHz * t.mult);
              try {
                t.param.cancelScheduledValues(now);
                t.param.setValueAtTime(Math.max(1e-4, t.param.value), now);
                t.param.exponentialRampToValueAtTime(targetVal, now + glideSec);
              } catch (_) {}
            });
          }

          if (prev.trackingLowpass && !isPluckedOrStruckInstrument(inst)) {
            const nextCutoff = Math.min(prev.trackingMax, Math.max(prev.trackingMin, freqHz * prev.trackingMult));
            try {
              prev.trackingLowpass.frequency.cancelScheduledValues(now);
              prev.trackingLowpass.frequency.setValueAtTime(Math.max(200, prev.trackingLowpass.frequency.value), now);
              prev.trackingLowpass.frequency.exponentialRampToValueAtTime(nextCutoff, now + glideSec);
            } catch (_) {}
          }

          if (prev.updateVowel) {
            prev.updateVowel(sw.vowelType || 'a', now);
          }

          if (prev.rearticulate) {
            prev.rearticulate(now, isSamePitch, freqHz);
          }

          prev.swaraKey = swaraKey;
          prev.freqHz = freqHz;
          prev.cardEl = cardEl;
          prev.saHz = saHz;
          return;
        }

        stopSustainedSwaraTone();

        const voice = createInstrumentVoice(freqHz, swaraKey, null, inst);
        if (cardEl) {
          cardEl.classList.add('playing-tone');
        }

        state.sustainedNote = {
          instrumentId: inst,
          swaraKey,
          freqHz,
          gainNode: voice.gainNode,
          baseGain: voice.baseGain,
          oscs: voice.sources,
          freqTargets: voice.freqTargets,
          trackingLowpass: voice.trackingLowpass,
          trackingMult: voice.trackingMult,
          trackingMin: voice.trackingMin,
          trackingMax: voice.trackingMax,
          updateVowel: voice.updateVowel,
          rearticulate: voice.rearticulate,
          cardEl,
          saHz
        };
      }

      function scheduleStopSustainedSwaraToneOnHoverLeave() {
        clearHoverLeaveTimer();
        // 95ms grace window bridges the 8px gap between note cards so sliding the mouse across notes glides smoothly
        state.hoverLeaveTimer = setTimeout(() => {
          state.hoverLeaveTimer = null;
          if (!state.isPlayingSequence && !isTapeSounding()) {
            stopSustainedSwaraTone();
          }
        }, 95);
      }

      function stopSustainedSwaraTone() {
        clearHoverLeaveTimer();
        if (!state.sustainedNote) return;
        const note = state.sustainedNote;
        state.sustainedNote = null;

        if (note.cardEl) {
          note.cardEl.classList.remove('playing-tone');
        }

        if (state.audioCtx) {
          const now = state.audioCtx.currentTime;
          try {
            note.gainNode.gain.cancelScheduledValues(now);
            note.gainNode.gain.setValueAtTime(Math.max(0.0001, note.gainNode.gain.value), now);
            note.gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
            note.oscs.forEach(o => {
              try { o.stop(now + 0.125); } catch (_) {}
            });
          } catch (_) {}
        }
      }

      window.addEventListener('blur', stopSustainedSwaraTone);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopSustainedSwaraTone();
      });

      function getSequenceStepDurationMs() {
        const speed = Math.max(0.1, Math.min(2.5, state.sequenceSpeed || 1.0));
        return Math.round(500 / speed);
      }

      function setSequenceSpeed(newSpeed) {
        const clamped = Math.round(Math.max(0.1, Math.min(2.5, Number(newSpeed) || 1.0)) * 10) / 10;
        state.sequenceSpeed = clamped;
        const valEl = document.getElementById('sequenceSpeedValue');
        if (valEl) valEl.textContent = `${clamped.toFixed(1)}×`;

        // If Varisai playback is active, reschedule the current step timer immediately
        if (state.isPlayingSequence && state.sequenceTimer && state.nextSequenceStepFn) {
          const elapsed = performance.now() - (state.lastSequenceStepTime || 0);
          const remaining = Math.max(15, getSequenceStepDurationMs() - elapsed);
          clearTimeout(state.sequenceTimer);
          state.sequenceTimer = setTimeout(state.nextSequenceStepFn, remaining);
        }
      }

      function stopPhraseAudition() {
        const pa = state.phraseAudition;
        if (!pa) return;
        const wasActive = pa.active;
        pa.active = false;
        pa.phraseKey = null;
        pa.pcs = null;
        pa.activeStepIdx = -1;
        while (pa.timers.length > 0) clearTimeout(pa.timers.pop());
        if (pa.chipEl) {
          pa.chipEl.classList.remove('is-playing');
          pa.chipEl = null;
        }
        if (wasActive && !state.isPlayingSequence) {
          stopSustainedSwaraTone();
        }
      }

      function clearSwaraRibbonTransportStyles() {
        document.querySelectorAll('#swaraRibbon .swara-card.playing-tone, #swaraRibbon .swara-card.paused-tone').forEach(el => {
          el.classList.remove('playing-tone', 'paused-tone');
        });
      }

      function isRecordSessionActive() {
        return state.transportState === 'recording' || state.transportState === 'record_paused';
      }

      function updateTransportUI() {
        const ts = state.transportState;
        const isRec = ts === 'recording';
        const isRecPaused = ts === 'record_paused';
        const isPlaying = ts === 'playing';
        const isPlayPaused = ts === 'play_paused';
        const isRecSession = isRec || isRecPaused;
        const onAndroid = isAndroidApp();

        document.body.setAttribute('data-transport', ts);

        const pauseBtn = document.getElementById('btnTransportPause');
        if (pauseBtn) {
          pauseBtn.disabled = !isRecSession;
          pauseBtn.classList.toggle('is-hidden', !isRecSession);
          pauseBtn.setAttribute('aria-hidden', isRecSession ? 'false' : 'true');
          pauseBtn.tabIndex = isRecSession ? 0 : -1;
          pauseBtn.classList.toggle('is-active', isRecPaused);
          pauseBtn.setAttribute('aria-pressed', isRecPaused ? 'true' : 'false');
          pauseBtn.setAttribute('aria-label', isRecPaused ? t('transport_resume_aria') : t('transport_pause_aria'));
        }

        const playSeqBtn = document.getElementById('btnPlaySequence');
        const playSeqActive = isPlaying || isPlayPaused;
        if (playSeqBtn) {
          playSeqBtn.classList.toggle('playing', playSeqActive);
          playSeqBtn.setAttribute('aria-pressed', playSeqActive ? 'true' : 'false');
          const iconEl = document.getElementById('playSeqIcon');
          const lblEl = document.getElementById('playSeqLabel');
          if (iconEl) setSvgIcon(iconEl, playSeqActive ? 'ic-stop' : 'ic-play');
          if (lblEl) lblEl.textContent = t(playSeqActive ? 'stop_sequence' : 'play_sequence');
        }

        const srcSwitch = document.getElementById('inputSourceSwitch');
        const btnMic = document.getElementById('btnSourceMic');
        const btnTab = document.getElementById('btnSourceTab');
        const tabLbl = document.getElementById('srcTabLabel');
        if (srcSwitch) {
          srcSwitch.setAttribute('aria-label', t(onAndroid ? 'input_source_aria_app' : 'input_source_aria'));
        }
        if (btnMic) {
          const micOn = isRecSession && state.recordSource === 'mic';
          btnMic.classList.toggle('active', micOn);
          btnMic.setAttribute('aria-pressed', micOn ? 'true' : 'false');
        }
        if (btnTab) {
          const tabOn = isRecSession && state.recordSource === 'tab';
          btnTab.classList.toggle('active', tabOn);
          btnTab.setAttribute('aria-pressed', tabOn ? 'true' : 'false');
          btnTab.setAttribute('data-bubble-key', onAndroid ? 'tip_src_app' : 'tip_src_tab');
        }
        if (tabLbl) {
          tabLbl.textContent = t(onAndroid ? 'src_app' : 'src_tab');
        }

        syncSruthiAutoState();
        syncAndroidKeepScreenOn();
      }

      function pauseSequencePreview() {
        if (!state.isPlayingSequence) return;
        state.isPlayingSequence = false;
        state.nextSequenceStepFn = null;
        if (state.sequenceTimer) {
          clearTimeout(state.sequenceTimer);
          state.sequenceTimer = null;
        }
        stopSustainedSwaraTone();
        clearSwaraRibbonTransportStyles();
        const pauseIdx = Math.max(0, state.sequenceCurrentIdx || 0);
        state.sequencePausedIdx = pauseIdx;
        const cardEl = document.getElementById(`swara-step-${pauseIdx}`);
        if (cardEl) cardEl.classList.add('paused-tone');
        state.transportState = 'play_paused';
        updateTransportUI();
      }

      function stopSequencePreview(syncTransport = true) {
        const wasPlaying = state.isPlayingSequence || state.transportState === 'play_paused';
        state.isPlayingSequence = false;
        state.sequenceStepIdx = 0;
        state.sequenceCurrentIdx = 0;
        state.sequencePausedIdx = 0;
        state.nextSequenceStepFn = null;
        if (state.sequenceTimer) {
          clearTimeout(state.sequenceTimer);
          state.sequenceTimer = null;
        }
        if (state.sequenceTimers && state.sequenceTimers.length > 0) {
          state.sequenceTimers.forEach(tm => clearTimeout(tm));
          state.sequenceTimers = [];
        }
        if (wasPlaying) {
          stopSustainedSwaraTone();
        }
        clearSwaraRibbonTransportStyles();
        if (syncTransport && (state.transportState === 'playing' || state.transportState === 'play_paused')) {
          state.transportState = 'stopped';
        }
        updateTransportUI();
      }

      function playFullSequencePreview(startIdx = 0) {
        stopPhraseAudition();
        stopSequencePreview(false);
        stopSustainedSwaraTone();
        if (state.isDroneOn && state.droneNoteKey && state.droneNoteKey !== 'S') {
          stopTamburaDrone();
        }
        const steps = getActiveLessonSteps();
        if (!steps || steps.length === 0) return;

        const beginAt = (startIdx >= 0 && startIdx < steps.length) ? startIdx : 0;
        state.isPlayingSequence = true;
        state.sequenceStepIdx = beginAt;
        state.sequenceCurrentIdx = beginAt;
        state.sequencePausedIdx = beginAt;
        state.transportState = 'playing';
        updateTransportUI();

        const playStep = () => {
          if (!state.isPlayingSequence) return;
          const idx = state.sequenceStepIdx;
          if (idx >= steps.length) {
            stopSequencePreview(true);
            return;
          }
          state.sequenceCurrentIdx = idx;
          const swKey = steps[idx];
          const cardEl = document.getElementById(`swara-step-${idx}`);

          // Smooth continuous legato transition to the next swara in the sequence (zero silence gap!)
          startSustainedSwaraTone(swKey, getSwaraTargetHz(swKey), cardEl, true);

          state.lastSequenceStepTime = performance.now();
          state.sequenceStepIdx = idx + 1;
          const stepMs = getSequenceStepDurationMs();
          state.sequenceTimer = setTimeout(playStep, stepMs);
        };

        state.nextSequenceStepFn = playStep;
        playStep();
      }

      // =========================================================================
      // 8. UNIFIED TRANSPORT CONTROLLER + MICROPHONE CAPTURE
      // =========================================================================

      async function toggleRecordSource(source) {
        const next = source === 'tab' ? 'tab' : 'mic';
        const isRecSession = state.transportState === 'recording' || state.transportState === 'record_paused';
        if (isRecSession && state.recordSource === next) {
          if (state.activePane !== 'detective') {
            setActivePane('detective');
            return;
          }
          transportStop();
          return;
        }
        state.recordSource = next;
        if (isRecSession) {
          releaseLiveCapture(false);
          state.transportState = 'stopped';
        }
        updateTransportUI();
        await transportRecord();
      }

      async function transportRecord() {
        stopPhraseAudition();
        if (state.isPlayingSequence || state.transportState === 'play_paused') {
          stopSequencePreview(false);
        }
        const rd = state.ragaDetect;

        // Resume paused recording if the live audio stream is still warm
        if (state.transportState === 'record_paused') {
          const canResumeMic = rd.sourceMode === 'mic' && state.isListening && !!state.micStream && !rd.streamEnded;
          const canResumeTab = rd.sourceMode === 'tab' && rd.isRunning && !rd.streamEnded && (!!rd.stream || (rd.pcmTap && rd.pcmTap.kind === 'android-playback'));
          if ((state.recordSource === 'mic' && canResumeMic) || (state.recordSource === 'tab' && canResumeTab)) {
            rd.isPaused = false;
            rdResetMusicMonitor(rd);
            rd.lastRenderedAutoPause = null;
            state.transportState = 'recording';
            tapeBackToLive();
            setActivePane('detective');
            updateTransportUI();
            renderRagaDetectorUI();
            return;
          }
          // Otherwise stream ended externally -> start a fresh capture on armed source
          releaseLiveCapture(false);
          state.transportState = 'stopped';
        }

        if (state.transportState === 'recording' && rd.sourceMode === state.recordSource) {
          setActivePane('detective');
          return;
        }
        if (state.transportState === 'recording') {
          releaseLiveCapture(false);
          state.transportState = 'stopped';
        }

        // Auto-open Raga & Thala pane whenever Record starts!
        setActivePane('detective');

        if (state.recordSource === 'tab') {
          await startTabAudioCapture();
        } else {
          await startMicrophoneCapture();
        }
      }

      function transportPlay() {
        stopPhraseAudition();
        if (state.transportState === 'recording' || state.transportState === 'record_paused') {
          releaseLiveCapture(false);
          state.transportState = 'stopped';
        }
        if (state.activePane !== 'practice') {
          setActivePane('practice');
        }
        if (state.transportState === 'play_paused') {
          playFullSequencePreview(state.sequencePausedIdx || 0);
          return;
        }
        if (state.transportState === 'playing') {
          return;
        }
        playFullSequencePreview(0);
      }

      function transportPause() {
        const ts = state.transportState;
        const rd = state.ragaDetect;
        if (ts === 'recording') {
          rd.isPaused = true;
          rd.autoPauseReason = null;
          rd.lastRenderedAutoPause = null;
          state.livePitchPoint = null;
          state.clockSmoothedAngleRad = null;
          state.transportState = 'record_paused';
          updateTransportUI();
          renderRagaDetectorUI();
        } else if (ts === 'record_paused') {
          transportRecord();
        } else if (ts === 'playing') {
          pauseSequencePreview();
        } else if (ts === 'play_paused') {
          playFullSequencePreview(state.sequencePausedIdx || 0);
        }
      }

      function transportStop() {
        tapeStopPlayback();
        stopPhraseAudition();
        stopSustainedSwaraTone();
        const ts = state.transportState;
        if (ts === 'recording' || ts === 'record_paused') {
          releaseLiveCapture(false);
          state.totalVoicedFrames = 0;
          state.inTuneFramesCount = 0;
          state.transportState = 'stopped';
          setActivePane('ragas');
          updateAccuracyStatUI();
          updateTransportUI();
          return;
        }
        if (ts === 'playing' || ts === 'play_paused') {
          stopSequencePreview(true);
          return;
        }
        // Already stopped: if Detective was open (e.g. tutorial preview), return cleanly to Ragas
        if (state.activePane === 'detective') {
          setActivePane('ragas');
        }
        updateTransportUI();
      }

      function releaseLiveCapture(renderAfter = true) {
        const rd = state.ragaDetect;
        if (state.isListening) {
          stopMicrophone(false);
        }
        if (rd && (rd.isRunning || rd.stream || rd.pcmTap)) {
          stopRagaDetectCapture(false);
        }
        if (rd) {
          rd.isPaused = false;
          rd.streamEnded = false;
          rdResetMusicMonitor(rd);
          rd.lastRenderedAutoPause = null;
        }
        state.livePitchPoint = null;
        state.clockSmoothedAngleRad = null;
        resetClockTrail();
        tapeBackToLive();
        if (renderAfter) {
          updateTransportUI();
          renderRagaDetectorUI();
        }
      }

      function handleExternalLiveStreamEnded() {
        const rd = state.ragaDetect;
        const hadNotes = !!(rd && rd.notes && rd.notes.length >= 6);
        if (state.isListening) stopMicrophone(false);
        else stopRagaDetectCapture(false);
        if (hadNotes && (state.transportState === 'recording' || state.transportState === 'record_paused')) {
          rd.isPaused = true;
          rd.streamEnded = true;
          rd.autoPauseReason = null;
          rd.lastRenderedAutoPause = null;
          state.transportState = 'record_paused';
          setActivePane('detective');
        } else {
          if (rd) { rd.isPaused = false; rd.streamEnded = false; rdResetMusicMonitor(rd); rd.lastRenderedAutoPause = null; }
          state.transportState = 'stopped';
          setActivePane('ragas');
        }
        updateTransportUI();
        renderRagaDetectorUI();
      }

      async function startMicrophoneCapture() {
        if (state.ragaDetect && state.ragaDetect.isRunning && state.ragaDetect.sourceMode === 'tab') {
          stopRagaDetectCapture(false);
        }

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          const banner = document.getElementById('secureContextBanner');
          if (banner) banner.classList.add('visible');
          state.transportState = 'stopped';
          setActivePane('ragas');
          updateTransportUI();
          return;
        }

        try {
          const ctx = ensureAudioContext();
          // IMPORTANT: Disable browser WebRTC echoCancellation/noiseSuppression/autoGainControl!
          let stream;
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              audio: {
                echoCancellation: false,
                noiseSuppression: false,
                autoGainControl: false,
                channelCount: 1
              }
            });
          } catch (_) {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          }

          state.micStream = stream;
          const source = ctx.createMediaStreamSource(stream);
          state.micSourceNode = source;

          // Tap 1: 4096-pt time-domain YIN pitch + Tambura comb-notch analyser
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 4096;
          analyser.smoothingTimeConstant = 0.0;
          source.connect(analyser);

          state.analyser = analyser;
          state.timeDomainBuf = new Float32Array(analyser.fftSize);
          state.isListening = true;
          state.recentPitchesHz = [];
          resetDroneSingTracker(performance.now());

          // Tap 2: raw PCM of the same mic stream for the Raga / Sruthi / Thala detector.
          const rd = state.ragaDetect;
          rd.srutiLock = 'auto';
          rdStartSession(ctx.sampleRate, false, rdCreateDefaultFrontEnd);
          // With the Tambura on the singer has set Sa (and the detector is not fed while it sounds):
          // the session stays on the selected raga and sruthi instead of starting in Auto
          rd.startedOnSelection = !!state.isDroneOn;
          rdHoldSelectionIfStartedOnIt();
          rd.stream = null; // Owned by state.micStream
          rd.sourceNode = source;
          rd.sourceMode = 'mic';
          rd.isRunning = true;
          rd.isPaused = false;
          rd.streamEnded = false;
          rd.lastUiUpdateMs = 0;
          rdAttachPcmTap(ctx, source, false, rdOnLivePcm).then(tap => {
            if (state.isListening && state.micSourceNode === source) rd.pcmTap = tap;
            else tap.disconnect();
          }).catch(err => console.warn('Raga detector could not tap the microphone:', err));

          const audioTrack = stream.getAudioTracks()[0];
          if (audioTrack) {
            audioTrack.addEventListener('ended', () => {
              if (state.isListening) handleExternalLiveStreamEnded();
            });
          }

          state.transportState = 'recording';
          updateTransportUI();
          updateExpectedNoteDisplay();
          renderRagaDetectorUI();
        } catch (err) {
          console.warn('Microphone access error:', err);
          const banner = document.getElementById('secureContextBanner');
          if (banner) {
            if (isAndroidApp()) {
              const bodySpan = banner.querySelector('[data-i18n="https_notice_body"]');
              if (bodySpan) bodySpan.textContent = t('android_mic_notice_body');
              const swBtn = document.getElementById('btnSwitchHttps');
              if (swBtn) swBtn.hidden = true;
            }
            banner.classList.add('visible');
          }
          state.transportState = 'stopped';
          setActivePane('ragas');
          updateTransportUI();
        }
      }

      /** Keeps a Mic session that began with the Tambura on (see startMicrophoneCapture) out of Auto. */
      function rdHoldSelectionIfStartedOnIt() {
        const rd = state.ragaDetect;
        if (rd && rd.startedOnSelection) {
          rd.viewSyncedToSelection = true;
          rd.chosenRagaLocked = true;
        }
      }

      function stopMicrophone(renderAfter = true) {
        state.isListening = false;
        resetDroneSingTracker(performance.now());
        const rd = state.ragaDetect;
        if (rd && rd.sourceMode === 'mic') {
          rdStopLiveFeed();
        }
        if (state.micSourceNode) {
          try { state.micSourceNode.disconnect(); } catch (_) {}
          state.micSourceNode = null;
        }
        if (state.micStream) {
          state.micStream.getTracks().forEach(tr => tr.stop());
          state.micStream = null;
        }
        if (renderAfter) {
          updateTransportUI();
          updateExpectedNoteDisplay();
          renderRagaDetectorUI();
        }
      }

      // =========================================================================
      // 9. UI RENDERING: UNIFIED RAGA COMBOBOX, VARISAI, SRUTHI RAIL & SWARA CARDS
      // =========================================================================

      function formatSwaraSequenceText(keys) {
        return keys.map(k => getSwaraVariant(k)).join(' ');
      }

      function normalizePhoneticEn(str) {
        return (str || '')
          .toLowerCase()
          .replace(/[^a-z0-9ഀ-ൿ]/g, '')
          .replace(/aa/g, 'a')
          .replace(/ee/g, 'i')
          .replace(/oo/g, 'u')
          .replace(/ow|aw/g, 'au')
          .replace(/bh/g, 'b')
          .replace(/dh/g, 'd')
          .replace(/th/g, 't')
          .replace(/kh/g, 'k')
          .replace(/gh/g, 'g')
          .replace(/ph/g, 'p')
          .replace(/sh/g, 's')
          .replace(/ch/g, 'c')
          .replace(/zh/g, 'l')
          .replace(/w/g, 'v')
          .replace(/y/g, 'i');
      }

      function renderVarisaiSelector() {
        const selectEl = document.getElementById('varisaiSelect');
        if (!selectEl) return;
        const catalog = getVarisaiCatalogForActiveRaga();

        // Ensure state.lessonKey exists in current raga's catalog
        if (!catalog.some(item => item.id === state.lessonKey)) {
          state.lessonKey = 'arohanam_avarohanam';
        }

        selectEl.innerHTML = '';
        const groups = new Map();
        catalog.forEach(item => {
          if (!groups.has(item.group)) {
            groups.set(item.group, []);
          }
          groups.get(item.group).push(item);
        });

        groups.forEach((items, groupName) => {
          const optgroup = document.createElement('optgroup');
          optgroup.label = groupName;
          items.forEach(item => {
            const opt = document.createElement('option');
            opt.value = item.id;
            opt.textContent = item.name;
            if (item.id === state.lessonKey) opt.selected = true;
            optgroup.appendChild(opt);
          });
          selectEl.appendChild(optgroup);
        });
      }

      // =========================================================================
      // 9B. UNIFIED RAGA SELECTOR, LINEAGE & GRANTHAPPURA-STYLE 4-FACET EXPLORER
      // =========================================================================

      function renderRagaCatLineage() {
        const lineageBox = document.getElementById('ragaCatLineage');
        const parentBtn = document.getElementById('btnCatParentMela');
        const janyaHead = document.getElementById('ragaCatJanyaHeading');
        const janyaChips = document.getElementById('ragaCatJanyaChips');
        if (!lineageBox) return;

        const raga = getActiveRaga();
        const melaNum = raga.isMelakarta ? raga.melaNum : raga.parentMelaNum;
        const janyas = melaNum != null ? (JANYAS_BY_MELA_NUM.get(melaNum) || []) : [];

        if (parentBtn) {
          if (!raga.isMelakarta && raga.parentMelaId) {
            parentBtn.disabled = false;
            parentBtn.textContent = `${t('raga_lineage_parent', { num: raga.parentMelaNum, name: getParentMelaName(raga) })} ↗`;
            parentBtn.dataset.targetRagaId = raga.parentMelaId;
          } else if (raga.isMelakarta && raga.melaNum != null) {
            parentBtn.disabled = true;
            parentBtn.textContent = `${t('raga_lineage_mela', { num: raga.melaNum })} · ${getRagaName(raga)}`;
            parentBtn.dataset.targetRagaId = '';
          } else {
            parentBtn.disabled = true;
            parentBtn.textContent = getRagaName(raga);
            parentBtn.dataset.targetRagaId = '';
          }
        }

        if (janyaHead) {
          janyaHead.textContent = janyas.length > 0 ? t('raga_janyas_heading', { count: janyas.length }) : '';
          janyaHead.style.display = janyas.length > 0 ? '' : 'none';
        }

        if (janyaChips) {
          janyaChips.innerHTML = '';
          if (janyas.length === 0) {
            const empty = document.createElement('span');
            empty.className = 'raga-janya-empty';
            empty.textContent = t('raga_janyas_none');
            janyaChips.appendChild(empty);
          } else {
            janyas.forEach(j => {
              const chip = document.createElement('button');
              chip.type = 'button';
              chip.className = 'raga-janya-chip' + (j.id === raga.id ? ' active' : '');
              chip.setAttribute('role', 'listitem');
              chip.textContent = getRagaName(j);
              chip.addEventListener('click', () => {
                selectRagaById(j.id, true, true);
              });
              janyaChips.appendChild(chip);
            });
          }
        }
      }

      function cycleThreeStateList(incArr, excArr, key) {
        const incIdx = incArr.indexOf(key);
        const excIdx = excArr.indexOf(key);
        if (incIdx >= 0) {
          incArr.splice(incIdx, 1);
          if (excIdx < 0) excArr.push(key);
          return 'excluded';
        }
        if (excIdx >= 0) {
          excArr.splice(excIdx, 1);
          return 'neutral';
        }
        incArr.push(key);
        return 'selected';
      }

      function ragaMatchesFacetLists(val, incArr, excArr) {
        if (incArr.length > 0 && !incArr.includes(val)) return false;
        if (excArr.length > 0 && excArr.includes(val)) return false;
        return true;
      }

      function getRagaExplorerMatches(ignoreFacet = null) {
        const ex = state.ragaExplorer;
        const q = (ex.query || '').trim().toLowerCase();
        const qNorm = normalizePhoneticEn(q);
        const scope = ex.scope || 'all';
        return CARNATIC_RAGAS.filter(r => {
          if (scope === 'melakarta' && !r.isMelakarta) return false;
          if (scope === 'popular' && r.inPopular === false) return false;
          if (q) {
            const mlMatch = r.name.toLowerCase().includes(q);
            const enName = (r.nameEn || '').toLowerCase();
            const enRaw = (r.en || '').toLowerCase();
            const enKw = (r.enKeywords || '').toLowerCase();
            const enMatch = enName.includes(q) || enRaw.includes(q) || enKw.includes(q)
              || (qNorm.length >= 2 && (normalizePhoneticEn(enName).includes(qNorm) || normalizePhoneticEn(enRaw).includes(qNorm)));
            const idMatch = r.id.toLowerCase().includes(q);
            const melaMatch = (r.melaNum && (`#${r.melaNum}` === q || String(r.melaNum) === q));
            const parentMatch = (r.parentMelaNum && (`#${r.parentMelaNum}` === q));
            if (!(mlMatch || enMatch || idMatch || melaMatch || parentMatch)) return false;
          }
          const m = r.meta;
          if (!m) return true;
          if (ignoreFacet !== 'notes' && !ragaMatchesFacetLists(m.noteBucket, ex.notesInc, ex.notesExc)) return false;
          if (ignoreFacet !== 'aroava' && !ragaMatchesFacetLists(m.diffAroAva ? 'diff' : 'same', ex.aroavaInc, ex.aroavaExc)) return false;
          if (ignoreFacet !== 'order' && !ragaMatchesFacetLists(m.isVakra ? 'vakra' : 'mono', ex.orderInc, ex.orderExc)) return false;
          if (ignoreFacet !== 'sym' && !ragaMatchesFacetLists(m.hasSymmetry ? 'yes' : 'no', ex.symInc, ex.symExc)) return false;
          return true;
        });
      }

      function countActiveRagaExplorerFilters() {
        const ex = state.ragaExplorer;
        return ex.notesInc.length + ex.notesExc.length
          + ex.aroavaInc.length + ex.aroavaExc.length
          + ex.orderInc.length + ex.orderExc.length
          + ex.symInc.length + ex.symExc.length;
      }

      function clearAllRagaExplorerFilters() {
        const ex = state.ragaExplorer;
        ex.notesInc = []; ex.notesExc = [];
        ex.aroavaInc = []; ex.aroavaExc = [];
        ex.orderInc = []; ex.orderExc = [];
        ex.symInc = []; ex.symExc = [];
        renderRagaExplorer();
      }

      function buildRagaFacetSpecs() {
        const ex = state.ragaExplorer;
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        const themeTokens = readThemeClockTokens(isLight);
        const cBrass = isLight ? '#965206' : '#EBB054';
        const cTeal  = isLight ? '#1A5669' : '#70C7DE';
        const cJade  = isLight ? '#156F4B' : '#4DD49A';
        const cPlum  = themeTokens.plum;
        const cOchre = isLight ? '#B57012' : '#F2C06B';
        const cStone = isLight ? '#7B6D60' : '#8C7E71';

        const bucketState = (inc, exc, k) => (inc.includes(k) ? 'selected' : (exc.includes(k) ? 'excluded' : 'neutral'));

        const buildEntries = (facetKey, defs, inc, exc, getKeyFn) => {
          const peer = getRagaExplorerMatches(facetKey);
          const counts = new Map();
          defs.forEach(d => counts.set(d.key, 0));
          peer.forEach(r => {
            const k = getKeyFn(r);
            counts.set(k, (counts.get(k) || 0) + 1);
          });
          return {
            total: peer.length,
            entries: defs.map(d => ({
              key: d.key,
              label: t(d.labelKey),
              color: d.color,
              value: counts.get(d.key) || 0,
              state: bucketState(inc, exc, d.key)
            }))
          };
        };

        const notesData = buildEntries('notes', [
          { key: '4',  labelKey: 'raga_bucket_notes_4',  color: cOchre },
          { key: '5',  labelKey: 'raga_bucket_notes_5',  color: cBrass },
          { key: '6',  labelKey: 'raga_bucket_notes_6',  color: cTeal  },
          { key: '7',  labelKey: 'raga_bucket_notes_7',  color: cJade  },
          { key: '8+', labelKey: 'raga_bucket_notes_8p', color: cPlum  }
        ], ex.notesInc, ex.notesExc, r => r.meta.noteBucket);

        const aroavaData = buildEntries('aroava', [
          { key: 'same', labelKey: 'raga_bucket_aroava_same', color: cBrass },
          { key: 'diff', labelKey: 'raga_bucket_aroava_diff', color: cTeal  }
        ], ex.aroavaInc, ex.aroavaExc, r => (r.meta.diffAroAva ? 'diff' : 'same'));

        const orderData = buildEntries('order', [
          { key: 'mono',  labelKey: 'raga_bucket_order_mono',  color: cJade  },
          { key: 'vakra', labelKey: 'raga_bucket_order_vakra', color: cBrass }
        ], ex.orderInc, ex.orderExc, r => (r.meta.isVakra ? 'vakra' : 'mono'));

        const symData = buildEntries('sym', [
          { key: 'yes', labelKey: 'raga_bucket_sym_yes', color: cPlum  },
          { key: 'no',  labelKey: 'raga_bucket_sym_no',  color: cStone }
        ], ex.symInc, ex.symExc, r => (r.meta.hasSymmetry ? 'yes' : 'no'));

        return [
          {
            facetKey: 'notes',
            title: t('raga_facet_notes_title'),
            bubbleKey: 'tip_facet_notes',
            inc: ex.notesInc, exc: ex.notesExc,
            ...notesData
          },
          {
            facetKey: 'aroava',
            title: t('raga_facet_aroava_title'),
            bubbleKey: 'tip_facet_aroava',
            inc: ex.aroavaInc, exc: ex.aroavaExc,
            ...aroavaData
          },
          {
            facetKey: 'order',
            title: t('raga_facet_order_title'),
            bubbleKey: 'tip_facet_order',
            inc: ex.orderInc, exc: ex.orderExc,
            ...orderData
          },
          {
            facetKey: 'sym',
            title: t('raga_facet_sym_title'),
            bubbleKey: 'tip_facet_sym',
            inc: ex.symInc, exc: ex.symExc,
            ...symData
          }
        ];
      }

      function renderRagaExplorer() {
        const gridEl = document.getElementById('ragaFacetGrid');
        const listEl = document.getElementById('ragaCatList');
        const countEl = document.getElementById('ragaCatCount');
        const chipsEl = document.getElementById('ragaCatChips');
        const clearBtn = document.getElementById('btnRagaCatClearAll');
        const clearSearchBtn = document.getElementById('btnClearRagaCatSearch');
        const toggleBtn = document.getElementById('btnRagaFacetToggle');
        const toggleLbl = document.getElementById('ragaFacetToggleLabel');
        const sortEl = document.getElementById('ragaCatSort');
        if (!gridEl || !listEl) return;

        const ex = state.ragaExplorer;
        const activeFilterCount = countActiveRagaExplorerFilters();

        if (clearSearchBtn) clearSearchBtn.classList.toggle('visible', (ex.query || '').trim().length > 0);
        if (sortEl && sortEl.value !== ex.sort) sortEl.value = ex.sort;
        document.querySelectorAll('.raga-scope-btn').forEach(btn => {
          const isAct = btn.getAttribute('data-raga-scope') === ex.scope;
          btn.classList.toggle('active', isAct);
          btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
        });
        gridEl.classList.toggle('is-collapsed', !ex.facetsOpen);
        const paneRagasEl = document.getElementById('paneRagas');
        if (paneRagasEl) paneRagasEl.classList.toggle('facets-open', !!ex.facetsOpen);
        if (toggleBtn) toggleBtn.setAttribute('aria-expanded', ex.facetsOpen ? 'true' : 'false');
        if (toggleLbl) toggleLbl.textContent = t('raga_cat_filters_show');
        const facetCountEl = document.getElementById('ragaFacetCount');
        if (facetCountEl) {
          facetCountEl.textContent = activeFilterCount > 0 ? String(activeFilterCount) : '';
          facetCountEl.hidden = activeFilterCount === 0;
        }

        renderRagaCatLineage();

        // 1. Render 4 Granthappura-style Mosaic + 3-State Tile Facet Cards
        const specs = buildRagaFacetSpecs();
        gridEl.innerHTML = '';
        specs.forEach(spec => {
          const card = document.createElement('div');
          card.className = 'raga-facet-card';
          card.dataset.facetKey = spec.facetKey;

          const head = document.createElement('div');
          head.className = 'raga-facet-head';
          head.setAttribute('data-bubble-key', spec.bubbleKey);
          const titleSpan = document.createElement('span');
          titleSpan.className = 'raga-facet-title';
          titleSpan.textContent = spec.title;
          const hintSpan = document.createElement('span');
          hintSpan.className = 'raga-facet-hint';
          const defaultHint = spec.total < CARNATIC_RAGAS.length ? `${spec.total}` : '';
          hintSpan.textContent = defaultHint;
          head.appendChild(titleSpan);
          head.appendChild(hintSpan);

          const ribbon = document.createElement('div');
          ribbon.className = 'raga-mosaic-ribbon';
          ribbon.setAttribute('role', 'group');
          ribbon.setAttribute('aria-label', spec.title);

          const tiles = document.createElement('div');
          tiles.className = 'raga-facet-tiles';

          const totalSafe = Math.max(1, spec.total);
          const hasAnySel = spec.entries.some(e => e.state === 'selected');
          const segMap = new Map();
          const tileMap = new Map();

          const cueFor = (st) => st === 'selected'
            ? t('raga_cat_cue_selected')
            : (st === 'excluded' ? t('raga_cat_cue_excluded') : t('raga_cat_cue_neutral'));

          spec.entries.forEach(e => {
            const pct = Math.round((e.value / totalSafe) * 1000) / 10;
            const titleTxt = `${e.label}: ${e.value} (${pct}%) · ${cueFor(e.state)}`;

            if (e.value > 0 || e.state !== 'neutral') {
              const seg = document.createElement('button');
              seg.type = 'button';
              seg.className = 'raga-mosaic-seg'
                + (e.state === 'selected' ? ' is-selected' : '')
                + (e.state === 'excluded' ? ' is-excluded' : '')
                + (hasAnySel && e.state === 'neutral' ? ' is-dimmed' : '');
              seg.style.flex = `${Math.max(e.value, totalSafe * 0.04)} 1 0%`;
              seg.style.background = e.color;
              seg.dataset.key = e.key;
              seg.title = titleTxt;
              seg.setAttribute('aria-label', titleTxt);
              ribbon.appendChild(seg);
              segMap.set(e.key, seg);
            }

            const tile = document.createElement('button');
            tile.type = 'button';
            tile.className = 'raga-facet-tile'
              + (e.state === 'selected' ? ' is-selected' : '')
              + (e.state === 'excluded' ? ' is-excluded' : '')
              + (e.value === 0 && e.state === 'neutral' ? ' is-zero' : '');
            tile.dataset.facet = spec.facetKey;
            tile.dataset.key = e.key;
            tile.dataset.state = e.state;
            tile.title = titleTxt;
            tile.setAttribute('aria-pressed', e.state === 'selected' ? 'true' : (e.state === 'excluded' ? 'mixed' : 'false'));

            const dot = document.createElement('span');
            dot.className = 'raga-tile-dot';
            dot.style.background = e.color;
            tile.appendChild(dot);

            if (e.state !== 'neutral') {
              const stMark = document.createElement('span');
              stMark.className = 'raga-tile-state';
              stMark.textContent = e.state === 'selected' ? '✓' : '−';
              tile.appendChild(stMark);
            }

            const lbl = document.createElement('span');
            lbl.className = 'raga-tile-lbl';
            lbl.textContent = e.label;
            tile.appendChild(lbl);

            const val = document.createElement('span');
            val.className = 'raga-tile-val';
            val.textContent = String(e.value);
            tile.appendChild(val);

            tiles.appendChild(tile);
            tileMap.set(e.key, tile);
          });

          const onHover = (key) => {
            const entry = spec.entries.find(x => x.key === key);
            if (!entry) return;
            const seg = segMap.get(key);
            const tile = tileMap.get(key);
            if (seg) seg.classList.add('is-hovered');
            if (tile) tile.classList.add('is-hovered');
            const pct = Math.round((entry.value / totalSafe) * 1000) / 10;
            hintSpan.textContent = `${entry.value} · ${pct}%`;
          };
          const onLeave = () => {
            segMap.forEach(el => el.classList.remove('is-hovered'));
            tileMap.forEach(el => el.classList.remove('is-hovered'));
            hintSpan.textContent = defaultHint;
          };
          const onToggle = (key) => {
            cycleThreeStateList(spec.inc, spec.exc, key);
            renderRagaExplorer();
          };

          segMap.forEach((el, k) => {
            el.addEventListener('pointerenter', () => onHover(k));
            el.addEventListener('pointerleave', onLeave);
            el.addEventListener('click', () => onToggle(k));
          });
          tileMap.forEach((el, k) => {
            el.addEventListener('pointerenter', () => onHover(k));
            el.addEventListener('pointerleave', onLeave);
            el.addEventListener('click', () => onToggle(k));
          });

          card.appendChild(head);
          card.appendChild(ribbon);
          card.appendChild(tiles);
          gridEl.appendChild(card);
        });

        // 2. Compute & sort final matching raga list
        const scopeTotal = CARNATIC_RAGAS.filter(r => {
          if (ex.scope === 'melakarta') return !!r.isMelakarta;
          if (ex.scope === 'popular') return r.inPopular !== false;
          return true;
        }).length;

        const matched = getRagaExplorerMatches(null).sort((a, b) => {
          if (ex.sort === 'mela') {
            const am = a.isMelakarta ? a.melaNum : (a.parentMelaNum ? a.parentMelaNum + 0.5 : 999);
            const bm = b.isMelakarta ? b.melaNum : (b.parentMelaNum ? b.parentMelaNum + 0.5 : 999);
            return (am - bm) || ((a.rank || 9999) - (b.rank || 9999));
          }
          if (ex.sort === 'notes') {
            return (a.meta.noteCount - b.meta.noteCount) || ((a.rank || 9999) - (b.rank || 9999));
          }
          if (ex.sort === 'name') {
            return getRagaName(a).localeCompare(getRagaName(b), currentLang === 'en' ? 'en' : 'ml');
          }
          return (a.rank || 9999) - (b.rank || 9999);
        });

        if (countEl) {
          countEl.textContent = matched.length === scopeTotal
            ? t('raga_cat_count_all', { total: scopeTotal })
            : t('raga_cat_count', { shown: matched.length, total: scopeTotal });
        }
        if (clearBtn) clearBtn.hidden = activeFilterCount === 0;

        // 3. Render active filter chips (or 3-state hint when unfiltered)
        if (chipsEl) {
          chipsEl.innerHTML = '';
          if (activeFilterCount === 0) {
            if (ex.facetsOpen) {
              const note = document.createElement('span');
              note.className = 'raga-cat-3state-note';
              note.textContent = t('raga_cat_3state_hint');
              chipsEl.appendChild(note);
            }
          } else {
            specs.forEach(spec => {
              spec.entries.forEach(e => {
                if (e.state === 'neutral') return;
                const chip = document.createElement('button');
                chip.type = 'button';
                chip.className = 'raga-filter-chip' + (e.state === 'excluded' ? ' is-excluded' : '');
                chip.textContent = `${e.state === 'excluded' ? t('raga_chip_exclude_prefix') : ''}${e.label} ×`;
                chip.addEventListener('click', () => {
                  const arr = e.state === 'selected' ? spec.inc : spec.exc;
                  const idx = arr.indexOf(e.key);
                  if (idx >= 0) arr.splice(idx, 1);
                  renderRagaExplorer();
                });
                chipsEl.appendChild(chip);
              });
            });
          }
        }

        // 4. Show the matching rows (clicking one puts that raga on the Swara Chakram). The row
        //    elements are built once per raga and language and then reused, so searching and
        //    filtering only re-order rows that already exist.
        if (ragaRowCacheLang !== currentLang) {
          ragaRowCache.clear();
          ragaRowCacheLang = currentLang;
        }
        if (matched.length === 0) {
          ex.focusIdx = -1;
          listEl.textContent = '';
          const empty = document.createElement('div');
          empty.className = 'raga-pop-empty';
          empty.textContent = t('raga_cat_empty');
          listEl.appendChild(empty);
          return;
        }
        if (ex.focusIdx >= matched.length) ex.focusIdx = 0;

        const rowsFrag = document.createDocumentFragment();
        matched.forEach((r, idx) => {
          let row = ragaRowCache.get(r.id);
          if (!row) {
            row = buildRagaCatRow(r);
            ragaRowCache.set(r.id, row);
          }
          const isActive = r.id === state.ragaId;
          row.className = 'raga-cat-row' + (isActive ? ' active' : '') + (idx === ex.focusIdx ? ' focused' : '');
          row.setAttribute('aria-selected', isActive ? 'true' : 'false');
          rowsFrag.appendChild(row);
        });
        listEl.textContent = '';
        listEl.appendChild(rowsFrag);
      }

      const ragaRowCache = new Map();
      let ragaRowCacheLang = '';

      /** Builds the list row of one raga: its chakram glyph, name, lineage, tags and scale. */
      function buildRagaCatRow(r) {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'raga-cat-row';
        row.setAttribute('role', 'option');
        row.dataset.ragaId = r.id;
        row.insertAdjacentHTML('afterbegin', getRagaGlyphHtml(r));
        const bodyEl = document.createElement('span');
        bodyEl.className = 'raga-cat-row-body';

        const topLine = document.createElement('span');
        topLine.className = 'raga-cat-row-top';

        const titleWrap = document.createElement('span');
        titleWrap.className = 'raga-cat-row-title';
        const nameEl = document.createElement('span');
        nameEl.className = 'raga-cat-row-name';
        nameEl.textContent = getRagaName(r);
        const melaEl = document.createElement('span');
        melaEl.className = 'raga-cat-row-mela';
        melaEl.textContent = r.isMelakarta ? `#${r.melaNum}` : (r.parentMelaNum ? `↳ #${r.parentMelaNum}` : '');
        titleWrap.appendChild(nameEl);
        if (melaEl.textContent) titleWrap.appendChild(melaEl);

        const badgesWrap = document.createElement('span');
        badgesWrap.className = 'raga-cat-row-badges';
        if (r.meta) {
          const nBadge = document.createElement('span');
          nBadge.className = 'raga-mini-tag tag-count';
          nBadge.textContent = t('raga_tag_notes', { n: r.meta.noteCount });
          badgesWrap.appendChild(nBadge);
          if (r.meta.diffAroAva) {
            const dBadge = document.createElement('span');
            dBadge.className = 'raga-mini-tag tag-diff';
            const diffParts = t('raga_tag_diff').split(' ');
            dBadge.textContent = diffParts[0];
            if (diffParts.length > 1) {
              const diffWord = document.createElement('span');
              diffWord.className = 'raga-tag-word';
              diffWord.textContent = diffParts.slice(1).join(' ');
              dBadge.appendChild(diffWord);
            }
            badgesWrap.appendChild(dBadge);
          }
          if (r.meta.isVakra) {
            const vBadge = document.createElement('span');
            vBadge.className = 'raga-mini-tag tag-vakra';
            vBadge.textContent = t('raga_tag_vakra');
            badgesWrap.appendChild(vBadge);
          }
        }

        topLine.appendChild(titleWrap);
        topLine.appendChild(badgesWrap);

        const swarasLine = document.createElement('span');
        swarasLine.className = 'raga-cat-row-swaras';
        const aroTxt = formatSwaraSequenceText(r.arohanam);
        swarasLine.textContent = (r.meta && (r.meta.diffAroAva || r.meta.isVakra))
          ? `${aroTxt}  |  ${formatSwaraSequenceText(r.avarohanam)}`
          : aroTxt;

        bodyEl.appendChild(topLine);
        bodyEl.appendChild(swarasLine);
        row.appendChild(bodyEl);
        row.addEventListener('click', () => {
          selectRagaById(r.id, true, true);
        });
        return row;
      }

      /** True on phones and tablets, where focusing a text field opens the on-screen keyboard. */
      function isTouchFirstDevice() {
        return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      }

      function openRagaExplorerAndFocusSearch(scrollIntoView = false) {
        closeDroneMenu();
        closeToolsMenu();
        closeTutorialMenu();
        hideSpeechBubble();
        setActivePane('ragas');
        const paneEl = document.getElementById('paneRagas');
        if (scrollIntoView && paneEl && window.matchMedia && window.matchMedia('(max-width: 860px)').matches) {
          const scrollBeh = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'auto' : 'smooth';
          try { paneEl.scrollIntoView({ behavior: scrollBeh, block: 'start' }); } catch (_) {}
        }
        const searchEl = document.getElementById('ragaCatSearch');
        if (searchEl && !isTouchFirstDevice()) {
          setTimeout(() => { try { searchEl.focus(); } catch (_) {} }, 10);
        }
      }

      function openTutorialMenu() {
        closeDroneMenu();
        closeToolsMenu();
        hideSpeechBubble();
        state.tutorialMenuOpen = true;
        const pop = document.getElementById('tutorialMenuPopover');
        const btn = document.getElementById('btnTutorialGuide');
        if (pop) pop.classList.add('open');
        if (btn) btn.setAttribute('aria-expanded', 'true');
      }

      function closeTutorialMenu() {
        if (!state.tutorialMenuOpen) return;
        state.tutorialMenuOpen = false;
        const pop = document.getElementById('tutorialMenuPopover');
        const btn = document.getElementById('btnTutorialGuide');
        if (pop) pop.classList.remove('open');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      }

      function openDroneMenu() {
        closeToolsMenu();
        closeTutorialMenu();
        hideSpeechBubble();
        state.droneMenuOpen = true;
        const pop = document.getElementById('droneModePopover');
        const btn = document.getElementById('btnDroneModeMenu');
        if (pop) pop.classList.add('open');
        if (btn) btn.setAttribute('aria-expanded', 'true');
      }

      function closeDroneMenu() {
        if (!state.droneMenuOpen) return;
        state.droneMenuOpen = false;
        const pop = document.getElementById('droneModePopover');
        const btn = document.getElementById('btnDroneModeMenu');
        if (pop) pop.classList.remove('open');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      }

      function openToolsMenu() {
        closeDroneMenu();
        closeTutorialMenu();
        hideSpeechBubble();
        state.toolsMenuOpen = true;
        const pop = document.getElementById('toolsPopover');
        const btn = document.getElementById('btnToolsMenu');
        if (pop) pop.classList.add('open');
        if (btn) btn.setAttribute('aria-expanded', 'true');
      }

      function closeToolsMenu() {
        if (!state.toolsMenuOpen) return;
        state.toolsMenuOpen = false;
        const pop = document.getElementById('toolsPopover');
        const btn = document.getElementById('btnToolsMenu');
        if (pop) pop.classList.remove('open');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      }

      function updateDroneModePillsUI() {
        document.querySelectorAll('.drone-mode-option').forEach(opt => {
          const isAct = !state.droneNoteKey && opt.getAttribute('data-drone-mode') === state.droneMode;
          opt.classList.toggle('active', isAct);
          opt.setAttribute('aria-checked', isAct ? 'true' : 'false');
        });
        updateDroneButtonUI();
      }

      /** Arohanam / avarohanam text under the dial (blank while the dial is neutral). */
      function syncClockScaleSeq(raga) {
        const scaleSeqEl = document.getElementById('clockScaleSeq');
        const aroEl = document.getElementById('clockAroNotes');
        const avaEl = document.getElementById('clockAvaNotes');
        if (aroEl) aroEl.textContent = raga ? formatSwaraSequenceText(raga.arohanam) : '';
        if (avaEl) avaEl.textContent = raga ? formatSwaraSequenceText(raga.avarohanam) : '';
        if (scaleSeqEl) {
          scaleSeqEl.classList.toggle('is-diff', !!raga && hasDifferingAroAva(raga));
          scaleSeqEl.classList.toggle('is-pending', !raga);
        }
      }

      function updateRagaMetadataUI() {
        const raga = getClockDisplayRaga();
        syncClockScaleSeq(raga);
        updateClockCaption(raga, getClockDialScale());
        renderRagaCatLineage();
      }

      function setActivePane(paneName) {
        const next = (paneName === 'detective' || paneName === 'practice') ? paneName : 'ragas';
        state.activePane = next;
        // Outside a listening session the heard notes belong to the Listen pane: leaving it ends a replay
        if (next !== 'detective' && !isRecordSessionActive()) tapeStopPlayback();
        const rd = state.ragaDetect;
        rd.isOpen = (next === 'detective');
        document.body.setAttribute('data-pane', next);

        const btnPractice = document.getElementById('btnPanePractice');
        const btnRagas = document.getElementById('btnPaneRagas');
        const panePractice = document.getElementById('panePractice');
        const paneRagas = document.getElementById('paneRagas');
        const paneDetective = document.getElementById('ragaDetectorDrawer');

        if (btnPractice) {
          btnPractice.classList.toggle('active', next === 'practice');
          btnPractice.setAttribute('aria-selected', next === 'practice' ? 'true' : 'false');
        }
        if (btnRagas) {
          btnRagas.classList.toggle('active', next === 'ragas');
          btnRagas.setAttribute('aria-selected', next === 'ragas' ? 'true' : 'false');
        }
        if (panePractice) panePractice.classList.toggle('active', next === 'practice');
        if (paneRagas) paneRagas.classList.toggle('active', next === 'ragas');
        if (paneDetective) paneDetective.classList.toggle('open', next === 'detective');

        updateTransportUI();

        if (next === 'ragas') {
          renderRagaExplorer();
        } else if (next === 'detective' && (rd.voicedFrames >= 6 || rd.thalaLowFlux.length >= 60)) {
          computeRagaDetectorResults();
        }
        renderRagaDetectorUI();
      }

      function selectRagaById(newRagaId, syncDropdown = true, recordRecent = true) {
        stopSequencePreview();
        const rd = state.ragaDetect;
        const inRecSession = isRecordSessionActive();
        // The sruthi the dial shows now (the tonic found in the audio while the dial follows it)
        const dialScaleId = inRecSession ? getClockDialScale().id : state.scaleId;
        state.ragaId = newRagaId;
        if (inRecSession && rd) {
          // A raga picked while listening ends Auto: the dial stays on this raga at the sruthi it
          // showed, and the signature phrases are those of this raga
          if (!rd.viewSyncedToSelection) {
            state.scaleId = dialScaleId;
            rd.viewSyncedToSelection = true;
            renderScalePills();
            if (state.isDroneOn) startTamburaDrone();
          }
          rd.chosenRagaLocked = true;
        }
        if (recordRecent) {
          rdRecordRecentSelection(state.ragaId, dialScaleId, 'manual');
        }
        updateRagaMetadataUI();
        renderVarisaiSelector();
        renderSwaraRibbon();
        updateExpectedNoteDisplay();
        if (state.activePane === 'ragas') {
          document.querySelectorAll('#ragaCatList .raga-cat-row').forEach(row => {
            const isAct = row.dataset.ragaId === state.ragaId;
            row.classList.toggle('active', isAct);
            row.setAttribute('aria-selected', isAct ? 'true' : 'false');
          });
        }
        if (rd && (rd.isOpen || rd.isRunning || inRecSession)) {
          renderRagaDetectorUI();
        }
      }

      function rdLockSruthiFromScaleBar(scaleId) {
        const rd = state.ragaDetect;
        if (!rd || (!rd.isOpen && !rd.isRunning && !isRecordSessionActive())) return;
        const idx = SCALES.findIndex(s => s.id === scaleId);
        if (idx < 0) return;
        rd.srutiLock = String(idx);
        rd.viewSyncedToSelection = true;
        rd.chosenRagaLocked = false;
        rd.liveSmooth = null;
        rd.liveWinnerKey = null;
        rd.followRagaId = null;
        if (rd.notes && rd.notes.length >= 6) {
          computeRagaDetectorResults();
        }
        renderRagaDetectorUI();
      }

      /** The sruthi key to mark on the rail: none while listening has not found the tonic yet. */
      function getSruthiRailActiveId() {
        if (!isRecordSessionActive()) return state.scaleId;
        const rd = state.ragaDetect;
        const tonicPending = isLiveDetectSource(rd) && !rd.viewSyncedToSelection && !Number.isInteger(rd.detectedTonicPc);
        return tonicPending ? '' : getClockDialScale().id;
      }

      function renderScalePills() {
        const grid = document.getElementById('scalePillsGrid');
        if (!grid) return;
        grid.innerHTML = '';

        const activeScaleId = getSruthiRailActiveId();
        SCALES.forEach(sc => {
          const isSharp = sc.id.includes('#');
          const isActive = sc.id === activeScaleId;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.dataset.scaleId = sc.id;
          btn.className = 'scale-btn' + (isSharp ? ' is-sharp' : '') + (isActive ? ' active' : '');
          btn.setAttribute('role', 'radio');
          btn.setAttribute('aria-checked', isActive ? 'true' : 'false');

          const saHz = (state.octaveMode === '2' ? sc.freq3 * 0.5 : (state.octaveMode === '4' ? sc.freq3 * 2.0 : sc.freq3));
          const kattaiFull = getScaleKattai(sc);
          btn.setAttribute('data-bubble-eyebrow', t('tip_scale_eyebrow', { kattai: kattaiFull }));
          btn.setAttribute('data-bubble-title', t('tip_scale_title', { name: sc.name, kattai: kattaiFull, hz: saHz.toFixed(1) }));
          btn.setAttribute('data-bubble-html', t('tip_scale_body', {
            desc: getScaleDesc(sc),
            low: (saHz * 0.5).toFixed(1),
            mid: saHz.toFixed(1),
            high: (saHz * 2.0).toFixed(1)
          }));

          btn.innerHTML = `
            <span class="scale-note-name">${sc.name}</span>
            <span class="scale-kattai-name"><span class="scale-kattai-num">${sc.shortKattai}</span><span class="scale-kattai-unit"> ${t('kattai_short')}</span></span>
          `;

          btn.addEventListener('click', () => {
            stopPhraseAudition();
            state.scaleId = sc.id;
            rdRecordRecentSelection(state.ragaId, state.scaleId, 'manual');
            renderScalePills();
            renderSwaraRibbon();
            updateExpectedNoteDisplay();
            rdLockSruthiFromScaleBar(state.scaleId);
            if (state.isDroneOn) {
              startTamburaDrone();
            } else if (!(state.transportState === 'recording' && state.ragaDetect.sourceMode === 'mic')) {
              playReferenceSwaraTone(getBaseSaHz(), 0.45, 'S');
            }
          });
          grid.appendChild(btn);
        });
      }

      /**
       * Raised L3 Swara Note Cards with crisp CSS vector octave dots (oct-tara / oct-mandra).
       * Hovering on desktop or Pressing-and-Holding on mobile sustains the selected instrument note.
       */
      function renderSwaraRibbon() {
        stopSustainedSwaraTone();
        const ribbon = document.getElementById('swaraRibbon');
        if (!ribbon) return;
        ribbon.innerHTML = '';
        const lines = getActiveLessonLines();
        const scale = getSelectedScale();
        let globalIdx = 0;

        lines.forEach((lineSteps, lineIdx) => {
          const lineEl = document.createElement('div');
          lineEl.className = 'swara-line';
          lineEl.setAttribute('data-line-idx', String(lineIdx));

          lineSteps.forEach((swKey) => {
            const idx = globalIdx++;
            const sw = SWARAS[swKey] || SWARAS.S;
            const hz = getSwaraTargetHz(swKey);

            const card = document.createElement('div');
            card.className = 'swara-card';
            card.id = `swara-step-${idx}`;
            card.setAttribute('role', 'listitem');
            card.setAttribute('data-step-idx', String(idx));
            card.setAttribute('data-swara-key', swKey);

            const instLabel = getInstrumentLabel(state.instrument);
            const variantTxt = getSwaraVariant(swKey);
            const fullNameTxt = getSwaraFullName(swKey);
            card.setAttribute('data-bubble-eyebrow', t('tip_swara_eyebrow', { idx: idx + 1, inst: instLabel }));
            card.setAttribute('data-bubble-title', t('tip_swara_title', { variant: variantTxt, fullName: fullNameTxt }));
            card.setAttribute('data-bubble-html', t('tip_swara_body', {
              scale: scale.name,
              kattai: getScaleKattai(scale),
              fullName: fullNameTxt,
              hz: hz.toFixed(1),
              ratio: sw.ratioText,
              inst: instLabel
            }));

            const octClass = swKey === 'S_TOP' ? ' oct-tara' : '';
            card.innerHTML = `<span class="swara-main-syllable${octClass}">${getSwaraBase(swKey)}</span>`;

            const activateCardAndStartNote = () => {
              stopSequencePreview();
              startSustainedSwaraTone(swKey, getSwaraTargetHz(swKey), card);
            };

            card.addEventListener('pointerenter', (e) => {
              if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
                activateCardAndStartNote();
              }
            });

            card.addEventListener('pointerleave', (e) => {
              if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
                scheduleStopSustainedSwaraToneOnHoverLeave();
              }
            });

            card.addEventListener('pointerdown', (e) => {
              e.preventDefault();
              activateCardAndStartNote();
            });

            card.addEventListener('pointerup', () => {
              stopSustainedSwaraTone();
            });

            card.addEventListener('pointercancel', () => {
              stopSustainedSwaraTone();
            });

            card.addEventListener('contextmenu', (e) => {
              e.preventDefault();
            });

            lineEl.appendChild(card);
          });

          ribbon.appendChild(lineEl);
        });
      }

      // Allow sliding finger across note cards on mobile touchscreens
      const swaraRibbonEl = document.getElementById('swaraRibbon');
      if (swaraRibbonEl) {
        swaraRibbonEl.addEventListener('touchmove', (e) => {
          if (!e.touches || e.touches.length === 0) return;
          const touch = e.touches[0];
          const el = document.elementFromPoint(touch.clientX, touch.clientY);
          const card = el ? el.closest('.swara-card') : null;
          if (card) {
            const swKey = card.getAttribute('data-swara-key');
            if (swKey && (!state.sustainedNote || state.sustainedNote.cardEl !== card)) {
              stopSequencePreview();
              startSustainedSwaraTone(swKey, getSwaraTargetHz(swKey), card);
            }
          } else {
            stopSustainedSwaraTone();
          }
        }, { passive: true });

        swaraRibbonEl.addEventListener('touchend', stopSustainedSwaraTone);
        swaraRibbonEl.addEventListener('touchcancel', stopSustainedSwaraTone);
      }

      function updateAccuracyStatUI() {
        const el = document.getElementById('sessionAccuracyStat');
        const metaBar = document.getElementById('stageMetaBar');
        if (!el) return;
        const showAccuracy = state.totalVoicedFrames > 0 || state.isListening;
        el.hidden = !showAccuracy;
        if (metaBar) metaBar.classList.toggle('has-accuracy', showAccuracy);
        if (state.totalVoicedFrames > 0) {
          const pct = Math.round((state.inTuneFramesCount / state.totalVoicedFrames) * 100);
          el.textContent = t('accuracy_fmt', { pct });
        } else {
          el.textContent = t('accuracy_empty');
        }
      }

      function updateExpectedNoteDisplay() {
        updateAccuracyStatUI();
      }

      function processDetectedPitch(rawFreqHz, clarity, dtSec, nowMs, isFromHoverSynth = false, baseSaOverrideHz = null) {
        state.recentPitchesHz.push(rawFreqHz);
        if (state.recentPitchesHz.length > 5) {
          state.recentPitchesHz.shift();
        }
        const sorted = [...state.recentPitchesHz].sort((a, b) => a - b);
        const medianHz = sorted[Math.floor(sorted.length / 2)];

        // Instant jump on note changes (> 45 cents); gentle micro-smoothing only within a held note
        if (state.smoothedFreqHz === null || Math.abs(1200 * Math.log2(medianHz / state.smoothedFreqHz)) > 45) {
          state.smoothedFreqHz = medianHz;
        } else {
          state.smoothedFreqHz = state.smoothedFreqHz * 0.55 + medianHz * 0.45;
        }

        const evalRes = evaluatePitchAgainstRaga(state.smoothedFreqHz, baseSaOverrideHz);
        const devCents = evalRes.deviationCents;
        const absDev = Math.abs(devCents);
        const tol = state.toleranceCents;

        state.liveCentsFromSa = evalRes.centsFromSa;
        state.liveDeviationCents = devCents;
        state.liveClarity = clarity;

        if (!isFromHoverSynth) {
          state.totalVoicedFrames++;
          if (absDev <= tol) {
            state.inTuneFramesCount++;
          }
        }

        updateAccuracyStatUI();

        // Instant-jump Swara Clock angle: jumps cleanly across swaras (> 35¢); tiny 18 ms stability micro-damping within ±35¢
        const clockSlots = getActiveClockSlots();
        const liveAngleRad = centsToClockAngleRad(evalRes.centsFromSa, clockSlots);
        const normNearKey = normalizeClockSwaraKey(evalRes.nearestSwaraKey);
        const nearSlot = clockSlots.find(s => s.keys.includes(normNearKey));
        const targetAngleRad = nearSlot ? nearSlot.angleRad : liveAngleRad;

        const jumpThresholdRad = (35 / 1200) * Math.PI * 2;
        if (state.clockSmoothedAngleRad === null) {
          state.clockSmoothedAngleRad = liveAngleRad;
        } else {
          const angDiff = Math.atan2(
            Math.sin(liveAngleRad - state.clockSmoothedAngleRad),
            Math.cos(liveAngleRad - state.clockSmoothedAngleRad)
          );
          if (Math.abs(angDiff) > jumpThresholdRad) {
            state.clockSmoothedAngleRad = liveAngleRad;
          } else {
            const alpha = 1 - Math.exp(-Math.max(0.004, dtSec) / 0.018);
            state.clockSmoothedAngleRad += angDiff * alpha;
          }
        }

        state.livePitchPoint = {
          time: nowMs,
          angleRad: state.clockSmoothedAngleRad,
          targetAngleRad,
          centsFromSa: evalRes.centsFromSa,
          deviationCents: devCents,
          nearestSwaraKey: evalRes.nearestSwaraKey,
          active: true
        };
        if (state.phraseAudition && state.phraseAudition.active) {
          // A phrase being auditioned is shown by its own ribbon on the dial: it leaves no trail
          state.clockTrail.onNote = false;
          state.clockTrail.lastAng = null;
        } else {
          stepClockTrail(state.clockTrail, nowMs, state.clockSmoothedAngleRad, devCents, normalizeClockSwaraKey(evalRes.nearestSwaraKey));
        }
      }

      // =========================================================================
      // 10A. CIRCULAR 12-SWARA CLOCK FACE INDICATOR (സ്വര ചക്രം / Swara Clock)
      //      Precision Ivory Manuscript & Tanjore Rosewood Instrument Dial
      // =========================================================================

      const CLOCK_12_SLOTS = [
        { slot: 0,  keys: ['S'] },
        { slot: 1,  keys: ['R1'] },
        { slot: 2,  keys: ['R2', 'G1'] },
        { slot: 3,  keys: ['R3', 'G2'] },
        { slot: 4,  keys: ['G3'] },
        { slot: 5,  keys: ['M1'] },
        { slot: 6,  keys: ['M2'] },
        { slot: 7,  keys: ['P'] },
        { slot: 8,  keys: ['D1'] },
        { slot: 9,  keys: ['D2', 'N1'] },
        { slot: 10, keys: ['D3', 'N2'] },
        { slot: 11, keys: ['N3'] }
      ];

      function normalizeClockSwaraKey(k) {
        return k === 'S_TOP' ? 'S' : k;
      }

      // One swara per position of the dial, for judging pitch while the dial shows no raga
      const CLOCK_NEUTRAL_SWARA_KEYS = ['S', 'R1', 'R2', 'G2', 'G3', 'M1', 'M2', 'P', 'D1', 'D2', 'N2', 'N3'];
      let clockPitchKeysCache = { ragaId: null, keys: null };

      /**
       * The swaras a live pitch is judged against: those of the raga on the dial. That is the
       * selected raga, or the one the dial follows while a song is being identified (see
       * getClockDisplayRaga). While the dial shows no raga at all, all 12 positions count.
       */
      function getClockPitchSwaraKeys() {
        const raga = getClockDisplayRaga();
        if (!raga) return CLOCK_NEUTRAL_SWARA_KEYS;
        if (clockPitchKeysCache.ragaId !== raga.id) {
          const keys = new Set(['S']);
          [...raga.arohanam, ...raga.avarohanam].forEach(k => {
            const key = normalizeClockSwaraKey(k);
            if (SWARAS[key]) keys.add(key);
          });
          clockPitchKeysCache = { ragaId: raga.id, keys: [...keys] };
        }
        return clockPitchKeysCache.keys;
      }

      function hasDifferingAroAva(raga) {
        const aroNorm = (raga.arohanam || []).map(normalizeClockSwaraKey).join(' ');
        const avaRevNorm = (raga.avarohanam || []).slice().reverse().map(normalizeClockSwaraKey).join(' ');
        return aroNorm !== avaRevNorm;
      }

      function getActiveClockSlots() {
        const raga = getClockDisplayRaga();
        const aroSet = new Set(((raga && raga.arohanam) || []).map(normalizeClockSwaraKey));
        const avaSet = new Set(((raga && raga.avarohanam) || []).map(normalizeClockSwaraKey));
        aroSet.add('S');
        avaSet.add('S');
        const sustainedKey = state.sustainedNote ? normalizeClockSwaraKey(state.sustainedNote.swaraKey) : null;

        return CLOCK_12_SLOTS.map(def => {
          const variants = def.keys.map(k => {
            const inAro = aroSet.has(k);
            const inAva = avaSet.has(k);
            return {
              key: k,
              sw: SWARAS[k],
              inAro,
              inAva,
              inRaga: inAro || inAva
            };
          });

          let anchorKey = def.keys[0];
          if (sustainedKey && def.keys.includes(sustainedKey)) {
            anchorKey = sustainedKey;
          } else {
            const activeVar = variants.find(v => v.inRaga);
            if (activeVar) anchorKey = activeVar.key;
          }

          const angleRad = -Math.PI / 2 + (def.slot / 12) * Math.PI * 2;
          return {
            slot: def.slot,
            keys: def.keys,
            variants,
            swaraKey: anchorKey,
            sw: SWARAS[anchorKey],
            inRaga: variants.some(v => v.inRaga),
            inAro: variants.some(v => v.inAro),
            inAva: variants.some(v => v.inAva),
            angleRad,
            cents: getSwaraCentsFromSa(anchorKey)
          };
        });
      }

      function centsToClockAngleRad(centsFromSa, clockSlots) {
        const wrapped = ((centsFromSa % 1200) + 1200) % 1200;
        const anchors = clockSlots.map(s => s.cents);
        anchors.push(1200);

        let hourPos = 0;
        for (let h = 0; h < 12; h++) {
          const c0 = anchors[h];
          const c1 = anchors[h + 1];
          if (wrapped >= c0 && wrapped <= c1) {
            const span = Math.max(1e-6, c1 - c0);
            hourPos = h + (wrapped - c0) / span;
            break;
          }
        }
        return -Math.PI / 2 + (hourPos / 12) * Math.PI * 2;
      }

      function traceRoundedStadiumPath(ctx, x, y, w, h, r) {
        const rr = Math.min(r, w * 0.5, h * 0.5);
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.lineTo(x + w - rr, y);
        ctx.arcTo(x + w, y, x + w, y + rr, rr);
        ctx.lineTo(x + w, y + h - rr);
        ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
        ctx.lineTo(x + rr, y + h);
        ctx.arcTo(x, y + h, x, y + h - rr, rr);
        ctx.lineTo(x, y + rr);
        ctx.arcTo(x, y, x + rr, y, rr);
        ctx.closePath();
      }

      /** Draws a crisp 4-point notched dart arrowhead with an optional background cutout halo. */
      let cachedClockTheme = null;
      let cachedClockTokens = null;
      function readThemeClockTokens(isLight) {
        const key = isLight ? 'light' : 'dark';
        if (cachedClockTheme === key && cachedClockTokens) return cachedClockTokens;
        const cs = getComputedStyle(document.documentElement);
        const readVar = (name, fb) => (cs.getPropertyValue(name) || '').trim() || fb;
        cachedClockTheme = key;
        cachedClockTokens = {
          aro: readVar('--aro-accent', isLight ? '#B34700' : '#F59E3D'),
          ava: readVar('--ava-accent', isLight ? '#0E5E73' : '#56C6DF'),
          plum: readVar('--accent-plum', isLight ? '#6E2D7D' : '#E1B8F4'),
          wellFill: readVar('--bg-deep', isLight ? '#F4F1EA' : '#100E0D')
        };
        return cachedClockTokens;
      }

      function traceDartCutoutPoly(ctx, x, y, ux, uy, aLen, aWid, aNotch, pad) {
        const px = -uy;
        const py = ux;
        const lenP = aLen + pad * 2.2;
        const widP = aWid + pad * 1.15;
        const tipX = x + ux * (lenP * 0.54);
        const tipY = y + uy * (lenP * 0.54);
        const rearX = x - ux * (lenP * 0.46);
        const rearY = y - uy * (lenP * 0.46);
        const notchX = rearX + ux * Math.max(0, aNotch - pad * 0.4);
        const notchY = rearY + uy * Math.max(0, aNotch - pad * 0.4);
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(rearX + px * widP, rearY + py * widP);
        ctx.lineTo(notchX, notchY);
        ctx.lineTo(rearX - px * widP, rearY - py * widP);
        ctx.closePath();
      }

      function drawNotchedDart(ctx, x, y, ux, uy, aLen, aWid, aNotch, fillStyle, haloStroke, haloWidth) {
        const px = -uy;
        const py = ux;
        const tipX = x + ux * (aLen * 0.52);
        const tipY = y + uy * (aLen * 0.52);
        const rearX = x - ux * (aLen * 0.48);
        const rearY = y - uy * (aLen * 0.48);
        const notchX = rearX + ux * aNotch;
        const notchY = rearY + uy * aNotch;

        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(rearX + px * aWid, rearY + py * aWid);
        ctx.lineTo(notchX, notchY);
        ctx.lineTo(rearX - px * aWid, rearY - py * aWid);
        ctx.closePath();

        if (haloStroke && haloWidth > 0) {
          ctx.save();
          ctx.strokeStyle = haloStroke;
          ctx.lineWidth = haloWidth;
          ctx.lineJoin = 'round';
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }

      /** Exact radial extent of a Swara Clock slot (exact support function for circle or horizontal stadium pill). */
      function clockSlotRadialExtent(slot, geom) {
        if (!slot) return geom.inactiveR;
        if (slot.variants && slot.variants.length > 1) {
          const pillR = geom.pillH * 0.5;
          const halfSeg = Math.max(0, geom.pillW * 0.5 - pillR);
          return halfSeg * Math.abs(Math.cos(slot.angleRad)) + pillR;
        }
        return slot.inRaga ? (slot.slot === 0 ? geom.saNodeR : geom.nodeR) : geom.inactiveR;
      }

      /** Exact signed-distance hit test for whether point (x, y) lies inside a slot's padded rim. */
      function pointInsideClockSlot(x, y, slot, geom) {
        if (!slot) return false;
        const nx = geom.cx + Math.cos(slot.angleRad) * geom.R;
        const ny = geom.cy + Math.sin(slot.angleRad) * geom.R;
        const pad = 1.8 * geom.sf;
        if (slot.variants && slot.variants.length > 1) {
          const pillR = geom.pillH * 0.5;
          const halfSeg = Math.max(0, geom.pillW * 0.5 - pillR);
          const dx = Math.max(0, Math.abs(x - nx) - halfSeg);
          const dy = Math.abs(y - ny);
          return Math.hypot(dx, dy) <= pillR + pad;
        }
        const rad = (slot.inRaga ? (slot.slot === 0 ? geom.saNodeR : geom.nodeR) : geom.inactiveR) + pad;
        return Math.hypot(x - nx, y - ny) <= rad;
      }

      /** Bisects curve evaluator evalPt(t) to locate exact visible span [tStart, tEnd] between two slot rims. */
      function findVisibleCurveSpan(evalPt, slot0, slot1, geom) {
        let lo = 0, hi = 0.5;
        for (let i = 0; i < 10; i++) {
          const mid = (lo + hi) * 0.5;
          const p = evalPt(mid);
          if (pointInsideClockSlot(p.x, p.y, slot0, geom)) lo = mid;
          else hi = mid;
        }
        const tStart = hi;

        lo = 0.5; hi = 1;
        for (let i = 0; i < 10; i++) {
          const mid = (lo + hi) * 0.5;
          const p = evalPt(mid);
          if (pointInsideClockSlot(p.x, p.y, slot1, geom)) hi = mid;
          else lo = mid;
        }
        const tEnd = lo;
        const pStart = evalPt(tStart);
        const pEnd = evalPt(tEnd);
        const tMid = (tStart + tEnd) * 0.5;
        const pMid = evalPt(tMid);
        const visLen = Math.hypot(pMid.x - pStart.x, pMid.y - pStart.y) + Math.hypot(pEnd.x - pMid.x, pEnd.y - pMid.y);
        return { tStart, tEnd, tMid, visLen };
      }

      /**
       * Draws canonical pair-wise raga scale edges with zero duplicate parallel chords:
       *   - Groups every transition by unordered slot pair {u, v} (at most 1 edge per pair)
       *   - 3 unmistakable roles: neutral slate Common, burnt saffron Arohanam-only, peacock teal Avarohanam-only
       *   - Distance-aware inward routing: step=1 follows circle R, step=2 bows cleanly inside intermediate nodes,
       *     step=5..6 deflects cleanly around the center cent-pill sanctuary (hubClearR)
       *   - Large, cutout-haloed notched-dart arrowheads centered strictly on the visible open span between nodes
       */
      function drawCanonicalRagaPaths(ctx, aroKeys, avaKeys, clockSlots, keyToSlotIdx, geom, pal) {
        const pairMap = new Map();
        const ingestSeq = (seq, isAro) => {
          const norm = (seq || []).map(normalizeClockSwaraKey);
          for (let i = 0; i < norm.length - 1; i++) {
            const s0 = keyToSlotIdx.get(norm[i]);
            const s1 = keyToSlotIdx.get(norm[i + 1]);
            if (s0 === undefined || s1 === undefined || s0 === s1) continue;
            const u = s0 < s1 ? s0 : s1;
            const v = s0 < s1 ? s1 : s0;
            const key = `${u}-${v}`;
            let rec = pairMap.get(key);
            if (!rec) {
              rec = { u, v, aroFwd: false, aroRev: false, avaFwd: false, avaRev: false };
              pairMap.set(key, rec);
            }
            const isFwd = (s0 === u);
            if (isAro) {
              if (isFwd) rec.aroFwd = true; else rec.aroRev = true;
            } else {
              if (isFwd) rec.avaFwd = true; else rec.avaRev = true;
            }
          }
        };

        ingestSeq(aroKeys, true);
        ingestSeq(avaKeys, false);

        const commonEdges = [];
        const aroEdges = [];
        const avaEdges = [];
        let sharedCount = 0;
        let commonDirectedCount = 0;

        pairMap.forEach(rec => {
          const hasAro = rec.aroFwd || rec.aroRev;
          const hasAva = rec.avaFwd || rec.avaRev;
          if (hasAro && hasAva) {
            if (rec.aroFwd && rec.avaFwd && !rec.aroRev && !rec.avaRev) {
              commonEdges.push({ s0: rec.u, s1: rec.v, role: 'common', dir: 'single' });
              commonDirectedCount++;
            } else if (rec.aroRev && rec.avaRev && !rec.aroFwd && !rec.avaFwd) {
              commonEdges.push({ s0: rec.v, s1: rec.u, role: 'common', dir: 'single' });
              commonDirectedCount++;
            } else {
              commonEdges.push({ s0: rec.u, s1: rec.v, role: 'common', dir: 'none' });
              sharedCount++;
            }
          } else if (hasAro) {
            if (rec.aroFwd && rec.aroRev) {
              aroEdges.push({ s0: rec.u, s1: rec.v, role: 'aro', dir: 'both' });
            } else {
              aroEdges.push({ s0: rec.aroFwd ? rec.u : rec.v, s1: rec.aroFwd ? rec.v : rec.u, role: 'aro', dir: 'single' });
            }
          } else if (hasAva) {
            if (rec.avaFwd && rec.avaRev) {
              avaEdges.push({ s0: rec.u, s1: rec.v, role: 'ava', dir: 'both' });
            } else {
              avaEdges.push({ s0: rec.avaFwd ? rec.u : rec.v, s1: rec.avaFwd ? rec.v : rec.u, role: 'ava', dir: 'single' });
            }
          }
        });

        const { cx, cy, R, sf, hubClearR } = geom;

        // Build exact curve descriptor (circle arc for step=1; distance-aware quadratic Bezier for step>=2)
        const buildCurve = (e) => {
          const slot0 = clockSlots[e.s0];
          const slot1 = clockSlots[e.s1];
          const p0 = { x: cx + Math.cos(slot0.angleRad) * R, y: cy + Math.sin(slot0.angleRad) * R };
          const p1 = { x: cx + Math.cos(slot1.angleRad) * R, y: cy + Math.sin(slot1.angleRad) * R };
          const cwSteps = (e.s1 - e.s0 + 12) % 12;
          const step = Math.min(cwSteps, 12 - cwSteps);

          if (step === 1) {
            const isCW = (cwSteps === 1);
            const a0 = slot0.angleRad;
            const dAng = isCW ? (Math.PI / 6) : -(Math.PI / 6);
            return {
              kind: 'arc',
              slot0, slot1, a0, dAng, isCW,
              evalPt: (t) => {
                const a = a0 + dAng * t;
                return { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R };
              },
              evalTan: (t) => {
                const a = a0 + dAng * t;
                const sgn = isCW ? 1 : -1;
                return { ux: -Math.sin(a) * sgn, uy: Math.cos(a) * sgn };
              },
              stroke: () => {
                ctx.beginPath();
                ctx.arc(cx, cy, R, a0, a0 + dAng, !isCW);
                ctx.stroke();
              }
            };
          }

          // Shorter-arc midpoint direction unit vector uMid
          let midSlotFloat;
          if (step === 6) {
            // Diametric chord: pick the side with fewer active nodes, tie-break by role
            let cwAct = 0, ccwAct = 0;
            for (let k = 1; k < 6; k++) {
              if (clockSlots[(e.s0 + k) % 12].inRaga) cwAct++;
              if (clockSlots[(e.s0 - k + 12) % 12].inRaga) ccwAct++;
            }
            const pickCW = cwAct !== ccwAct ? (cwAct < ccwAct) : (e.role === 'aro');
            midSlotFloat = (e.s0 + (pickCW ? 3 : 9)) % 12;
          } else {
            const goCW = (cwSteps <= 6);
            midSlotFloat = (e.s0 + (goCW ? step * 0.5 : -step * 0.5) + 12) % 12;
          }
          const midAng = -Math.PI / 2 + (midSlotFloat / 12) * Math.PI * 2;
          const umx = Math.cos(midAng);
          const umy = Math.sin(midAng);
          const rChord = R * Math.cos(step * Math.PI / 12);

          let rMid = rChord;
          if (step === 2) {
            const sMidIdx = Math.round(midSlotFloat) % 12;
            const sMid = clockSlots[sMidIdx];
            const isSplitMid = sMid && sMid.variants && sMid.variants.length > 1;
            const midIsObstructive = !!(sMid && (sMid.inRaga || isSplitMid));
            if (midIsObstructive || e.role !== 'common') {
              const inExt = clockSlotRadialExtent(sMid, geom);
              const clearTarget = Math.min(0.84 * R, R - inExt - 7.5 * sf);
              rMid = Math.max(hubClearR + 4 * sf, Math.min(rChord, clearTarget));
            }
          } else if (step === 3 || step === 4) {
            const pull = e.role === 'common' ? 0 : 4.5 * sf;
            rMid = Math.max(hubClearR + 5 * sf, rChord - pull);
          } else {
            // step === 5 or 6: push cleanly around center cent-pill sanctuary
            const roleSep = e.role === 'aro' ? 3.5 * sf : (e.role === 'ava' ? -2.0 * sf : 0);
            rMid = Math.max(rChord, hubClearR + 6.5 * sf + roleSep);
          }

          const rCtrl = 2 * rMid - rChord;
          const ctrlX = cx + umx * rCtrl;
          const ctrlY = cy + umy * rCtrl;

          return {
            kind: 'quad',
            slot0, slot1, p0, p1, ctrlX, ctrlY,
            evalPt: (t) => {
              const mt = 1 - t;
              return {
                x: mt * mt * p0.x + 2 * mt * t * ctrlX + t * t * p1.x,
                y: mt * mt * p0.y + 2 * mt * t * ctrlY + t * t * p1.y
              };
            },
            evalTan: (t) => {
              const mt = 1 - t;
              const tx = 2 * mt * (ctrlX - p0.x) + 2 * t * (p1.x - ctrlX);
              const ty = 2 * mt * (ctrlY - p0.y) + 2 * t * (p1.y - ctrlY);
              const len = Math.hypot(tx, ty) || 1;
              return { ux: tx / len, uy: ty / len };
            },
            stroke: () => {
              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.quadraticCurveTo(ctrlX, ctrlY, p1.x, p1.y);
              ctx.stroke();
            }
          };
        };

        const renderGroup = (edges, strokeColor, arrowColor, lineWidth) => {
          if (!edges || edges.length === 0) return;
          ctx.save();
          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = lineWidth;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          for (let i = 0; i < edges.length; i++) {
            const e = edges[i];
            const c = buildCurve(e);
            const darts = [];

            if (e.dir !== 'none') {
              const span = findVisibleCurveSpan(c.evalPt, c.slot0, c.slot1, geom);
              if (span.visLen >= 7 * sf) {
                if (e.dir === 'single') {
                  const pt = c.evalPt(span.tMid);
                  const tan = c.evalTan(span.tMid);
                  const aLen = Math.max(6.8 * sf, Math.min(9.2 * sf, span.visLen * 0.54));
                  darts.push({ x: pt.x, y: pt.y, ux: tan.ux, uy: tan.uy, aLen, aWid: aLen * 0.50, aNotch: aLen * 0.26, pad: 1.5 * sf });
                } else if (e.dir === 'both') {
                  const aLen = Math.max(5.2 * sf, Math.min(6.4 * sf, span.visLen * 0.34));
                  const dt = Math.min((span.tEnd - span.tStart) * 0.24, ((aLen * 0.55 + 1.4 * sf) / Math.max(10, span.visLen)) * (span.tEnd - span.tStart));
                  const tA = Math.max(span.tStart + 0.05, span.tMid - dt);
                  const tB = Math.min(span.tEnd - 0.05, span.tMid + dt);
                  const pA = c.evalPt(tA), tanA = c.evalTan(tA);
                  const pB = c.evalPt(tB), tanB = c.evalTan(tB);
                  darts.push(
                    { x: pA.x, y: pA.y, ux: -tanA.ux, uy: -tanA.uy, aLen, aWid: aLen * 0.52, aNotch: aLen * 0.24, pad: 1.35 * sf },
                    { x: pB.x, y: pB.y, ux: tanB.ux, uy: tanB.uy, aLen, aWid: aLen * 0.52, aNotch: aLen * 0.24, pad: 1.35 * sf }
                  );
                }
              }
            }

            // Clip out each dart silhouette before stroking so gaps stay clean over wedges and outer well
            if (darts.length > 0) {
              ctx.save();
              ctx.beginPath();
              ctx.rect(geom.cx - geom.R - 80, geom.cy - geom.R - 80, (geom.R + 80) * 2, (geom.R + 80) * 2);
              for (let di = 0; di < darts.length; di++) {
                const d = darts[di];
                traceDartCutoutPoly(ctx, d.x, d.y, d.ux, d.uy, d.aLen, d.aWid, d.aNotch, d.pad);
              }
              ctx.clip('evenodd');
              c.stroke();
              ctx.restore();
              for (let di = 0; di < darts.length; di++) {
                const d = darts[di];
                drawNotchedDart(ctx, d.x, d.y, d.ux, d.uy, d.aLen, d.aWid, d.aNotch, arrowColor, null, 0);
              }
            } else {
              c.stroke();
            }
          }
          ctx.restore();
        };

        // Z-order inside Layer 2: neutral slate Common first, then vibrant Saffron Aro, then Teal Ava
        renderGroup(commonEdges, pal.commonStroke, pal.commonArrow, 1.4 * sf);
        renderGroup(aroEdges, pal.aroEdge, pal.aroStroke, 2.25 * sf);
        renderGroup(avaEdges, pal.avaEdge, pal.avaStroke, 2.25 * sf);

        return {
          sharedCount,
          commonDirectedCount,
          exclusiveAroCount: aroEdges.length,
          exclusiveAvaCount: avaEdges.length
        };
      }

      /**
       * Packs each distinct active signature phrase (സഞ്ചാരം) onto its own concentric outer track so
       * overlapping or abutting same-direction phrases (e.g. two avarohanam motifs) stay visually
       * separate instead of merging into a single blended chain.
       */
      function layoutOuterSancharaTracks(phrases) {
        if (!phrases || phrases.length === 0) {
          return { tracks: [], cwLevels: 0, ccwLevels: 0, totalLevels: 0, maxCount: 0 };
        }
        const tracks = [];
        let maxCount = 0;
        for (let pi = 0; pi < phrases.length; pi++) {
          const p = phrases[pi];
          const pcs = p && p.pcs;
          if (!pcs || pcs.length < 2) continue;
          const steps = [];
          let cwTotal = 0;
          let ccwTotal = 0;
          const occ = new Uint8Array(24);
          const runBins = new Uint8Array(24);
          let curDir = null;
          let subLvl = 0;
          let hasJog = false;
          for (let i = 0; i < pcs.length - 1; i++) {
            const u = ((pcs[i] % 12) + 12) % 12;
            const v = ((pcs[i + 1] % 12) + 12) % 12;
            if (u === v) continue;
            const cwSteps = (v - u + 12) % 12;
            const ccwSteps = (u - v + 12) % 12;
            const isCW = cwSteps < ccwSteps || (cwSteps === ccwSteps && u < v);
            const span = isCW ? cwSteps : ccwSteps;
            if (span > 6) continue;
            const start24 = u * 2;
            const steps24 = span * 2;
            const sgn = isCW ? 1 : -1;
            let overlapsRun = false;
            for (let s = 1; s < steps24; s++) {
              const b = (start24 + sgn * s + 24) % 24;
              if (runBins[b]) { overlapsRun = true; break; }
            }
            if (curDir !== null && isCW !== curDir && overlapsRun) {
              subLvl = subLvl === 0 ? 1 : 0;
              hasJog = true;
              runBins.fill(0);
            }
            // Mark endpoints inclusively so back-to-back phrases touching at a shared swara stay separated.
            for (let s = 0; s <= steps24; s++) {
              const b = (start24 + sgn * s + 24) % 24;
              occ[b] = 1;
              if (s > 0 && s < steps24) runBins[b] = 1;
            }
            curDir = isCW;
            if (isCW) cwTotal += span; else ccwTotal += span;
            steps.push({ u, v, isCW, span, stepIdx: i, subLvl });
          }
          if (steps.length === 0) continue;
          let foot = 0;
          for (let b = 0; b < 24; b++) foot += occ[b];
          const count = Math.max(1, Number(p.count) || 1);
          if (count > maxCount) maxCount = count;
          tracks.push({ key: p.key, count, steps, primaryCW: cwTotal >= ccwTotal, occ, foot, hasJog, bandLevel: 0 });
        }

        const packBand = (items) => {
          items.sort((a, b) => (a.foot - b.foot) || (b.count - a.count) || String(a.key).localeCompare(String(b.key)));
          const levelBins = [];
          for (let i = 0; i < items.length; i++) {
            const tr = items[i];
            let chosen = 0;
            while (chosen < levelBins.length) {
              const bins = levelBins[chosen];
              let clash = false;
              for (let b = 0; b < 24; b++) {
                if (tr.occ[b] && bins[b]) { clash = true; break; }
              }
              if (!clash) break;
              chosen++;
            }
            if (chosen === levelBins.length) levelBins.push(new Uint8Array(24));
            const bins = levelBins[chosen];
            for (let b = 0; b < 24; b++) if (tr.occ[b]) bins[b] = 1;
            tr.bandLevel = chosen;
          }
          return levelBins.length;
        };

        const cwTracks = tracks.filter(t => t.primaryCW);
        const ccwTracks = tracks.filter(t => !t.primaryCW);
        const cwLevels = packBand(cwTracks);
        const ccwLevels = packBand(ccwTracks);
        return { tracks: cwTracks.concat(ccwTracks), cwLevels, ccwLevels, totalLevels: cwLevels + ccwLevels, maxCount };
      }

      // Fixed outer halo reserve outside rEnv giving the live pitch bead orbit clearance beyond hovered phrase ribbons.
      const CLOCK_SANCHARA_BAND_RESERVE = 16.5;

      /**
       * Selects only the single signature phrase currently hovered, focused, or clicked/auditioned
       * in #rdPhrasesRail. Returns an empty layout at rest so the Swara Chakram stays uncluttered.
       */
      function selectOuterSancharaLayout(phrases, activePhraseKey = null) {
        if (!phrases || phrases.length === 0 || !activePhraseKey) {
          return layoutOuterSancharaTracks([]);
        }
        const match = phrases.find(p => p && p.key === activePhraseKey);
        return match ? layoutOuterSancharaTracks([match]) : layoutOuterSancharaTracks([]);
      }

      /**
       * Draws the single hovered, focused, or clicked/auditioned signature phrase (സഞ്ചാരം) ribbon
       * cleanly outside rEnv with a filled origin dot, direction-colored arc segments (saffron CW,
       * teal CCW), a small radial jog on self-reversal, intermediate waypoint dots, and one arrival dart.
       */
      function drawOuterSancharaArcs(ctx, layout, geom, pal, spinRad, focusState, auditionState) {
        const tracks = layout ? layout.tracks : [];
        if (!tracks || tracks.length === 0 || layout.maxCount <= 0) {
          return { trackCount: 0, trackRadii: [] };
        }
        const { cx, cy, sf, rEnv, rMaxSafe } = geom;
        const focusPhraseKey = focusState && focusState.phraseKey ? focusState.phraseKey : null;
        const hasFocus = !!focusPhraseKey;
        const isHoverFocus = hasFocus && focusState.mode === 'chip';
        const activeAuditionStepIdx = (auditionState && auditionState.active && auditionState.activeStepIdx >= 1)
          ? auditionState.activeStepIdx - 1
          : -1;

        const rBase = rEnv + 4.6 * sf;
        const outerPad = 3.4 * sf;
        const jogOffset = Math.min(2.6 * sf, Math.max(0, rMaxSafe - outerPad - rBase));

        for (let i = 0; i < tracks.length; i++) {
          tracks[i].rTrack = Math.min(rMaxSafe - outerPad, rBase);
        }

        const ordered = tracks;
        const slotAngle = (pc) => -Math.PI / 2 + (pc / 12) * Math.PI * 2 + spinRad;
        ctx.save();
        for (let ti = 0; ti < ordered.length; ti++) {
          const tr = ordered[ti];
          const normW = Math.min(1, tr.count / layout.maxCount);
          const isFocused = tr.key === focusPhraseKey;
          const isDimmed = hasFocus && !isFocused;
          const restStrokeW = (1.15 + 1.05 * Math.pow(normW, 0.7)) * sf;
          const strokeW = isFocused
            ? (isHoverFocus ? Math.max(restStrokeW + 0.75 * sf, 2.2 * sf) : Math.max(restStrokeW + 0.9 * sf, 2.5 * sf))
            : restStrokeW;
          const baseAlpha = pal.isLight ? (0.30 + 0.30 * normW) : (0.34 + 0.30 * normW);
          const alpha = isFocused
            ? (isHoverFocus ? Math.min(0.86, baseAlpha + 0.30) : 0.88)
            : (isDimmed ? baseAlpha * (isHoverFocus ? 0.34 : 0.14) : baseAlpha);

          const steps = tr.steps;
          const nSteps = steps.length;
          const headLen = Math.max(4.4 * sf, strokeW * 1.45 + 1.5 * sf);
          const headHalfW = Math.max(2.05 * sf, strokeW * 0.66 + 0.7 * sf);

          // Draw each step along the phrase's dedicated concentric track (with tiny radial jog on self-reversal).
          let prevSegEndR = null;
          for (let si = 0; si < nSteps; si++) {
            const st = steps[si];
            const sgn = st.isCW ? 1 : -1;
            const segR = Math.min(rMaxSafe - 1.6 * sf, tr.rTrack + (st.subLvl ? jogOffset : 0));
            const a0Raw = slotAngle(st.u);
            const a1Raw = a0Raw + sgn * (st.span / 12) * Math.PI * 2;
            const isLast = si === nSteps - 1;
            const endTrim = isLast ? ((headLen * 0.68) / Math.max(24, segR)) : 0;
            const aStart = a0Raw;
            const aStrokeEnd = a1Raw - sgn * endTrim;
            const hasSpan = (aStrokeEnd - aStart) * sgn > 0.015;
            const isActiveStep = isFocused && focusState.mode === 'audition' && st.stepIdx === activeAuditionStepIdx;
            const segW = isActiveStep ? Math.max(strokeW + 0.8 * sf, 3.0 * sf) : strokeW;
            const frac0 = si / nSteps;
            const frac1 = (si + 1) / nSteps;
            const segAlpha0 = isActiveStep ? 0.96 : alpha * (0.48 + 0.52 * frac0);
            const segAlpha1 = isActiveStep ? 0.96 : alpha * (0.48 + 0.52 * frac1);
            const rgb = st.isCW ? pal.sancharaCwRgb : pal.sancharaCcwRgb;

            // Connect sub-track transition smoothly at a turnaround swara so the phrase remains unbroken.
            if (prevSegEndR !== null && Math.abs(prevSegEndR - segR) > 0.25) {
              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(a0Raw) * prevSegEndR, cy + Math.sin(a0Raw) * prevSegEndR);
              ctx.lineTo(cx + Math.cos(a0Raw) * segR, cy + Math.sin(a0Raw) * segR);
              ctx.strokeStyle = `rgba(${rgb}, ${segAlpha0.toFixed(2)})`;
              ctx.lineWidth = Math.max(0.95 * sf, strokeW * 0.82);
              ctx.lineCap = 'round';
              ctx.stroke();
            }

            if ((isActiveStep || (isFocused && isHoverFocus)) && hasSpan) {
              ctx.beginPath();
              ctx.arc(cx, cy, segR, aStart, aStrokeEnd, !st.isCW);
              ctx.strokeStyle = st.isCW ? pal.sancharaCwHalo : pal.sancharaCcwHalo;
              ctx.lineWidth = segW + (isActiveStep ? 2.6 : 1.9) * sf;
              ctx.lineCap = 'round';
              ctx.stroke();
            }

            if (hasSpan) {
              const sx = cx + Math.cos(aStart) * segR;
              const sy = cy + Math.sin(aStart) * segR;
              const ex = cx + Math.cos(aStrokeEnd) * segR;
              const ey = cy + Math.sin(aStrokeEnd) * segR;
              let paint = `rgba(${rgb}, ${segAlpha1.toFixed(2)})`;
              if (Math.hypot(ex - sx, ey - sy) >= 4) {
                const grad = ctx.createLinearGradient(sx, sy, ex, ey);
                grad.addColorStop(0, `rgba(${rgb}, ${segAlpha0.toFixed(2)})`);
                grad.addColorStop(1, `rgba(${rgb}, ${segAlpha1.toFixed(2)})`);
                paint = grad;
              }
              ctx.beginPath();
              ctx.arc(cx, cy, segR, aStart, aStrokeEnd, !st.isCW);
              ctx.strokeStyle = paint;
              ctx.lineWidth = segW;
              ctx.lineCap = 'round';
              ctx.stroke();
            }

            // Subtle waypoint tick on intermediate vertices so multi-note contours remain legible.
            if (si > 0) {
              const wx = cx + Math.cos(a0Raw) * segR;
              const wy = cy + Math.sin(a0Raw) * segR;
              ctx.beginPath();
              ctx.arc(wx, wy, Math.max(1.0 * sf, strokeW * 0.56), 0, Math.PI * 2);
              ctx.fillStyle = `rgba(${rgb}, ${Math.min(0.95, segAlpha0 + 0.12).toFixed(2)})`;
              ctx.fill();
            }

            prevSegEndR = segR;
          }

          // Filled origin marker at the start of the phrase (knocks out hairline seam against arc).
          const first = steps[0];
          const firstR = Math.min(rMaxSafe - 1.6 * sf, tr.rTrack + (first.subLvl ? jogOffset : 0));
          const firstAng = slotAngle(first.u);
          const ox = cx + Math.cos(firstAng) * firstR;
          const oy = cy + Math.sin(firstAng) * firstR;
          const firstRgb = first.isCW ? pal.sancharaCwRgb : pal.sancharaCcwRgb;
          ctx.beginPath();
          ctx.arc(ox, oy, Math.max(1.8 * sf, strokeW * 1.02), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${firstRgb}, ${Math.min(0.92, alpha * 0.78).toFixed(2)})`;
          ctx.fill();
          ctx.strokeStyle = pal.wellFill || pal.interiorFill;
          ctx.lineWidth = 0.9 * sf;
          ctx.stroke();

          // Single terminal arrival arrowhead along the tangent of the phrase's closing step.
          const last = steps[nSteps - 1];
          const lastSgn = last.isCW ? 1 : -1;
          const lastR = Math.min(rMaxSafe - 1.6 * sf, tr.rTrack + (last.subLvl ? jogOffset : 0));
          const aTip = slotAngle(last.u) + lastSgn * (last.span / 12) * Math.PI * 2;
          const dartCenterAng = aTip - lastSgn * ((headLen * 0.44) / Math.max(24, lastR));
          const hx = cx + Math.cos(dartCenterAng) * lastR;
          const hy = cy + Math.sin(dartCenterAng) * lastR;
          const ux = -Math.sin(aTip) * lastSgn;
          const uy = Math.cos(aTip) * lastSgn;
          const lastRgb = last.isCW ? pal.sancharaCwRgb : pal.sancharaCcwRgb;
          const lastActive = isFocused && focusState.mode === 'audition' && last.stepIdx === activeAuditionStepIdx;
          const headColor = `rgba(${lastRgb}, ${(lastActive ? 0.96 : alpha).toFixed(2)})`;
          drawNotchedDart(ctx, hx, hy, ux, uy, headLen, headHalfW, headLen * 0.22, headColor, null, 0);
        }
        ctx.restore();
        return {
          trackCount: tracks.length,
          trackRadii: tracks.map(t => ({ key: t.key, rTrack: Math.round(t.rTrack * 10) / 10, primaryCW: t.primaryCW }))
        };
      }

      // Phone (single-column) layout, where the dial fills the width of its well. Keep in step with
      // the 860px breakpoint of .workspace-split / .swara-clock-wrap in the stylesheet.
      const CLOCK_FILL_LAYOUT_QUERY = '(max-width: 860px)';
      // Dial size (CSS px) that the drawing constants of drawSwaraClockCanvas are tuned for there.
      const CLOCK_DESIGN_PX = 260;
      let clockFillLayout = null;

      /**
       * Magnification of the whole dial drawing. It is 1 on the two-column layout. On the phone
       * layout the dial is laid out at CLOCK_DESIGN_PX and magnified to fill its well.
       */
      function getClockZoom(boxW, boxH) {
        if (!clockFillLayout) clockFillLayout = window.matchMedia(CLOCK_FILL_LAYOUT_QUERY);
        return clockFillLayout.matches ? Math.max(1, Math.min(boxW, boxH) / CLOCK_DESIGN_PX) : 1;
      }

      const CLOCK_FOLLOW_HOLD_MS = 1600;
      const CLOCK_BLOOM_MS = 380;
      // The dial is repainted only when something it shows has changed, and this often regardless
      // (a safety net; the test suites also pass with it switched off)
      const CLOCK_IDLE_REDRAW_MS = 500;
      let clockBackdropCanvas = null;
      let clockBackdropKey = '';

      // ---- Note trail -------------------------------------------------------------------------
      // In a song the pitch moves from swara to swara faster than the eye can follow one jumping
      // bead. So the swaras it has just left stay on the dial for a while, much fainter than the
      // current one and with a smaller bead, each one fainter and smaller than the one after it:
      // the note before the current one at 34% strength with a bead 60% as wide, the one before
      // that at 21% and 50%, then 12% and 42%, and the fourth one back is gone. With no new note
      // a past one keeps its strength for CLOCK_TRAIL_KEEP_MS and has faded out after
      // CLOCK_TRAIL_GONE_MS.
      //
      // A "note" is one of the 12 positions of the dial that the pitch stays on:
      //   - for CLOCK_TRAIL_MIN_HOLD_MS when it sits still (within CLOCK_TRAIL_STEADY_RAD) close to
      //     the swara (within CLOCK_TRAIL_CENTRE_RAD on average), which is what a sung or played
      //     note does;
      //   - for CLOCK_TRAIL_UNSETTLED_HOLD_MS otherwise. Pitch that is moving, or sits between two
      //     swaras, is usually on its way somewhere (a slide, the turn of an oscillation, or the
      //     pitch tracker catching up after a leap), so it has to stay longer before it counts.
      // Each note remembers
      //   - where the pitch rested (its bead on the pitch orbit),
      //   - how far it swung around that place, which is its gamakam, and how far it slid on the
      //     way out when the pitch glided on instead of jumping (its arc),
      //   - how far from the swara it was on average (in tune or not: its colour).
      // Example: S held, then a slide up to G3, then a jump to P. The dial shows the live bead on
      // P, a small bead at 34% on G3, and a smaller one at 21% on S with an arc reaching from S to G3.
      const CLOCK_TRAIL_MIN_HOLD_MS = 50;
      const CLOCK_TRAIL_UNSETTLED_HOLD_MS = 120;
      const CLOCK_TRAIL_CENTRE_RAD = (30 / 1200) * Math.PI * 2;
      const CLOCK_TRAIL_STEADY_RAD = (40 / 1200) * Math.PI * 2;
      // One reading counts for at most CLOCK_TRAIL_MAX_READING_GAP_MS of hold, and "sits still" is
      // judged over the readings of the last CLOCK_TRAIL_SETTLE_WINDOW_MS. These suit a screen
      // that updates 20 times a second or more; below that, quick notes drop out of the trail.
      // Tried and not kept (ui_audit/sim_trail.js): 70 and 72 ms. A steady 15-updates-a-second
      // screen then keeps 12 of 13 notes of a quick melody instead of 4, but with irregular frame
      // timing, which is the usual case, notes that were not sung rise from 15 to 26 of about 530
      // and a slide is drawn whole in 28 of 40 runs instead of 36.
      const CLOCK_TRAIL_MAX_READING_GAP_MS = 34;
      const CLOCK_TRAIL_SETTLE_WINDOW_MS = 52;
      const CLOCK_TRAIL_REJOIN_MS = 250;        // back on the same position this soon: still the same note
      const CLOCK_TRAIL_GRACE_MS = 130;         // away from the note for less than this: an excursion, not yet a departure
      // Strength (opacity) and bead width 0, 1, 2, 3 and 4 notes ago. Only the current note is
      // strong: the one before it is a third as strong and its bead 60% as wide.
      const CLOCK_TRAIL_ALPHA_BY_AGE = [1, 0.34, 0.21, 0.12, 0];
      const CLOCK_TRAIL_SIZE_BY_AGE = [1, 0.60, 0.50, 0.42, 0.36];
      const CLOCK_TRAIL_ARC_STRENGTH = 0.6;     // an arc is this strong compared with its note's bead
      const CLOCK_TRAIL_STEP_EASE_MS = 35;      // how quickly a note eases one step down
      const CLOCK_TRAIL_KEEP_MS = 1200;
      const CLOCK_TRAIL_GONE_MS = 3500;
      // A glide or a jump? A move of up to 80 cents between two readings is a glide. A larger step
      // is a jump, unless the readings on the way show a slide all the same: at least two
      // different pitches between the two notes, each further along than the one before, and
      // none of them held (see isClockTrailTransitSlide). That second test keeps slides whole when
      // frames are dropped: the smoothed pitch then moves in a few large steps instead of many
      // small ones. (ui_audit/sim_trail.js --seeds=40, a 300-cent slide under irregular frame
      // timing: by the step size alone 26 of 40 runs took it for a jump, with this test 4 of 40.)
      const CLOCK_TRAIL_GLIDE_RAD = (80 / 1200) * Math.PI * 2;
      const CLOCK_TRAIL_SLIDE_STEP_RAD = (15 / 1200) * Math.PI * 2;   // two pitches on the way differ by more than this
      const CLOCK_TRAIL_SLIDE_DWELL_MS = 60;    // a pitch on the way held this long is a stop, so not a slide
      const CLOCK_TRAIL_MAX_TRANSIT = 48;       // readings remembered between two notes
      const CLOCK_TRAIL_SWING_RELAX_MS = 700;   // the swing shown for the current note is that of the last moments
      const CLOCK_TRAIL_MAX_NOTES = 6;

      function createClockTrail() {
        // gliding: the pitch has not jumped since it was last on the newest note
        // glideOff: where it is now, measured from that note's place along the way it went
        // transit: the same, with the time, for every reading since it left that note, as a flat
        //          list [where, when, where, when, ...] (null when that is not known)
        return { notes: [], pending: null, onNote: false, gliding: false, glideOff: 0, transit: null, lastAng: null, lastMs: 0, easedMs: 0, frameKey: '' };
      }

      function resetClockTrail() {
        const frameKey = state.clockTrail.frameKey;
        state.clockTrail = createClockTrail();
        state.clockTrail.frameKey = frameKey;
      }

      function wrapAngleDiff(rad) {
        return Math.atan2(Math.sin(rad), Math.cos(rad));
      }

      /**
       * Feeds one live pitch reading into the trail.
       *   angRad    where the pitch bead is on the dial
       *   devCents  how far the pitch is from the nearest swara of the raga
       *   swaraKey  that swara (for example 'G3')
       */
      function stepClockTrail(trail, nowMs, angRad, devCents, swaraKey) {
        const slotStep = (Math.PI * 2) / 12;
        const slot = ((Math.round((angRad + Math.PI / 2) / slotStep) % 12) + 12) % 12;
        const slotAng = -Math.PI / 2 + slot * slotStep;
        const off = wrapAngleDiff(angRad - slotAng);
        const hadReading = trail.lastAng !== null;
        const dtMs = hadReading ? nowMs - trail.lastMs : 0;
        const move = hadReading ? wrapAngleDiff(angRad - trail.lastAng) : 0;
        const chained = hadReading && dtMs < 120;    // this reading follows straight on the one before
        trail.lastAng = angRad;
        trail.lastMs = nowMs;

        const head = trail.notes[0];
        if (head && head.slot === slot && (nowMs - head.lastMs) <= CLOCK_TRAIL_REJOIN_MS) {
          // On the current note (or back on it after an excursion)
          const relax = 1 - Math.exp(-Math.max(0, dtMs) / CLOCK_TRAIL_SWING_RELAX_MS);
          head.lo = Math.min(off, head.lo + (off - head.lo) * relax);
          head.hi = Math.max(off, head.hi + (off - head.hi) * relax);
          head.restSum += off;
          head.restN++;
          head.devSum += devCents;
          head.devN++;
          head.swaraKey = swaraKey;
          head.lastMs = nowMs;
          trail.pending = null;
          trail.onNote = true;
          trail.gliding = true;
          trail.glideOff = off;
          trail.transit = [];
          return;
        }

        // Somewhere else: on the way from the newest note to wherever the pitch settles next.
        // While it glides, or once the way it went shows a slide, that note's arc follows it.
        trail.onNote = false;
        if (head && trail.transit && chained && Math.abs(trail.glideOff + move) < Math.PI * 0.95) {
          trail.glideOff += move;
          if (Math.abs(move) > CLOCK_TRAIL_GLIDE_RAD) trail.gliding = false;
          if (trail.gliding || isClockTrailTransitSlide(trail.transit, trail.glideOff)) {
            head.lo = Math.min(head.lo, trail.glideOff);
            head.hi = Math.max(head.hi, trail.glideOff);
          }
          if (trail.transit.length < CLOCK_TRAIL_MAX_TRANSIT * 2) trail.transit.push(trail.glideOff, nowMs);
        } else {
          trail.gliding = false;
          trail.transit = null;
        }

        // How long the pitch has been seen on this position. Each reading adds the time since the
        // one before it, but no more than CLOCK_TRAIL_MAX_READING_GAP_MS: after a stall (a busy
        // page, a gap in the audio) two readings far apart do not make a held note.
        let pending = trail.pending;
        if (!pending || pending.slot !== slot) {
          pending = trail.pending = { slot, sinceMs: nowMs, heldMs: 0, lo: off, hi: off, offSum: 0, devSum: 0, n: 0, recent: [] };
        } else {
          pending.heldMs += Math.min(dtMs, CLOCK_TRAIL_MAX_READING_GAP_MS);
        }
        pending.lo = Math.min(pending.lo, off);
        pending.hi = Math.max(pending.hi, off);
        pending.offSum += off;
        pending.devSum += devCents;
        pending.n++;

        // Settled: the readings of the last CLOCK_TRAIL_SETTLE_WINDOW_MS (two of them at least)
        // sit still and close to the swara
        const recent = pending.recent;
        recent.push(nowMs, off);
        while (recent.length > 2 && recent[0] < nowMs - CLOCK_TRAIL_SETTLE_WINDOW_MS) recent.splice(0, 2);
        let recentLo = off;
        let recentHi = off;
        let recentAbsSum = 0;
        for (let i = 1; i < recent.length; i += 2) {
          recentLo = Math.min(recentLo, recent[i]);
          recentHi = Math.max(recentHi, recent[i]);
          recentAbsSum += Math.abs(recent[i]);
        }
        const recentCount = recent.length / 2;
        const settled = recentCount >= 2
          && (recentHi - recentLo) <= CLOCK_TRAIL_STEADY_RAD
          && (recentAbsSum / recentCount) <= CLOCK_TRAIL_CENTRE_RAD;
        if (pending.heldMs >= (settled ? CLOCK_TRAIL_MIN_HOLD_MS : CLOCK_TRAIL_UNSETTLED_HOLD_MS)) {
          trail.notes.unshift({
            slot, slotAng, lo: pending.lo, hi: pending.hi, restSum: pending.offSum, restN: pending.n,
            devSum: pending.devSum, devN: pending.n, swaraKey, startMs: pending.sinceMs, lastMs: nowMs, shown: 0
          });
          if (trail.notes.length > CLOCK_TRAIL_MAX_NOTES) trail.notes.length = CLOCK_TRAIL_MAX_NOTES;
          trail.pending = null;
          trail.onNote = true;
          trail.gliding = true;
          trail.glideOff = off;
          trail.transit = [];
        }
      }

      /**
       * True when the readings since the pitch left a note show a slide rather than a jump: at
       * least two different pitches on the way to where it is now, each further along than the
       * one before, and none of them held.
       *   transit  where and when the earlier readings were: [where, when, where, when, ...],
       *            "where" measured from the note's place, oldest first
       *   nowOff   where the pitch is now, measured the same way
       * Examples, from G3 (0) on the way to P (300 cents):
       *   155, 173, 230 a frame or two apart          a slide
       *   58, 58, 58                                  a jump (after a jump the pitch reading may hang
       *                                               on one in-between value for a few frames)
       *   200 held for 160 ms, then 300               a jump from a note in between that was too
       *                                               short to be kept (here D2), not a slide from G3
       */
      function isClockTrailTransitSlide(transit, nowOff) {
        const dir = Math.sign(nowOff);
        const reach = Math.abs(nowOff);
        let last = Math.PI / 12;      // the pitches on the way lie outside the note's own position
        let onTheWay = 0;
        let runStart = null;          // first of the readings that stayed on one pitch on the way
        let runSinceMs = 0;
        for (let i = 0; i < transit.length; i += 2) {
          const along = transit[i] * dir;
          const atMs = transit[i + 1];
          if (along < last - CLOCK_TRAIL_SLIDE_STEP_RAD) return false;                 // it turned back
          if (along <= Math.PI / 12 || along >= reach - CLOCK_TRAIL_SLIDE_STEP_RAD) continue;   // not on the way
          if (runStart !== null && Math.abs(along - runStart) <= CLOCK_TRAIL_SLIDE_STEP_RAD) {
            if (atMs - runSinceMs >= CLOCK_TRAIL_SLIDE_DWELL_MS) return false;          // it stopped there
          } else {
            runStart = along;
            runSinceMs = atMs;
          }
          if (along > last + CLOCK_TRAIL_SLIDE_STEP_RAD) {
            onTheWay++;
            last = along;
          }
        }
        return onTheWay >= 2;
      }

      /**
       * True once the pitch has left the newest note of the trail for good: there has been no
       * reading on it for longer than an excursion takes (CLOCK_TRAIL_GRACE_MS). Until then the
       * notes before it keep their places.
       */
      function hasClockTrailLeftHead(trail, nowMs) {
        return trail.notes.length > 0 && (nowMs - trail.notes[0].lastMs) > CLOCK_TRAIL_GRACE_MS;
      }

      /**
       * True when the newest note of the trail is drawn as a past note, with a bead of its own:
       * the pitch has left it for good, or has stopped, or has jumped away from it. While the
       * pitch only glides away (an oscillation, a slide) the note stays the current one: its arc
       * shows the way, and its bead follows when the pitch has left for good.
       *   live   the live pitch bead is showing
       */
      function isClockTrailHeadReleased(trail, nowMs, live) {
        if (trail.notes.length === 0) return false;
        if (hasClockTrailLeftHead(trail, nowMs) || !live) return true;
        return !trail.onNote && !trail.gliding;
      }

      /** Value of a by-age table (strength or bead width) at a note's eased place in the queue. */
      function clockTrailByAge(table, place) {
        const pos = Math.max(0, Math.min(table.length - 1, place));
        const i = Math.min(table.length - 2, Math.floor(pos));
        return table[i] + (table[i + 1] - table[i]) * (pos - i);
      }

      /** Opacity of a trail note: stepped down by how many notes ago it was, then faded out by time. */
      function getClockTrailNoteAlpha(note, nowMs) {
        const byAge = clockTrailByAge(CLOCK_TRAIL_ALPHA_BY_AGE, note.shown);
        const idleMs = nowMs - note.lastMs;
        if (idleMs <= CLOCK_TRAIL_KEEP_MS) return byAge;
        if (idleMs >= CLOCK_TRAIL_GONE_MS) return 0;
        const u = (idleMs - CLOCK_TRAIL_KEEP_MS) / (CLOCK_TRAIL_GONE_MS - CLOCK_TRAIL_KEEP_MS);
        return byAge * (1 - u * u * (3 - 2 * u));
      }

      /** Width of a trail note's bead as a share of the live bead's, by how many notes ago it was. */
      function getClockTrailNoteSize(note) {
        return clockTrailByAge(CLOCK_TRAIL_SIZE_BY_AGE, note.shown);
      }

      /**
       * Eases every trail note toward its place in the queue (0 = the current note, 1 = the one
       * before it, and so on) and drops the notes that have faded out. Once per painted frame.
       * The newest note takes place 1 as soon as it is drawn as a past note (so it turns faint and
       * small at once when the pitch jumps away); the older ones move down one place when the
       * pitch has left it for good, or when the next note has been made.
       *   live      the live pitch bead is showing
       *   instant   no easing (reduced motion)
       */
      function easeClockTrail(trail, nowMs, live, instant) {
        const dtMs = trail.easedMs ? Math.min(100, Math.max(0, nowMs - trail.easedMs)) : 16;
        trail.easedMs = nowMs;
        const k = instant ? 1 : 1 - Math.exp(-dtMs / CLOCK_TRAIL_STEP_EASE_MS);
        const base = hasClockTrailLeftHead(trail, nowMs) ? 1 : 0;
        const headPlace = isClockTrailHeadReleased(trail, nowMs, live) ? 1 : 0;
        for (let i = 0; i < trail.notes.length; i++) {
          const n = trail.notes[i];
          n.shown += ((i === 0 ? headPlace : i + base) - n.shown) * k;
        }
        // (a note fainter than 2% is not painted any more)
        while (trail.notes.length > 0 && getClockTrailNoteAlpha(trail.notes[trail.notes.length - 1], nowMs) < 0.02) {
          trail.notes.pop();
        }
      }

      /** True while something on the dial is moving, so that it needs a repaint on every frame. */
      function isClockInMotion(nowMs) {
        const rd = state.ragaDetect;
        const lp = state.livePitchPoint;
        const pa = state.phraseAudition;
        return !!(
          (lp && lp.active && (nowMs - lp.time) < 180) ||
          state.clockTrail.notes.length > 0 ||
          state.clockBloomStartMs ||
          Math.abs(state.clockPetalSpinRad || 0) > 0 ||
          (pa && pa.active) ||
          state.isCalibrating ||
          state.isPlayingSequence ||
          (rd && rd.isRunning && !rd.isPaused && state.transportState === 'recording')
        );
      }

      /** Everything the resting dial depends on, as one string: when it changes the dial is repainted. */
      function getClockDrawSignature(rect, dpr, raga, isLight, nowMs) {
        const rd = state.ragaDetect;
        const pa = state.phraseAudition;
        const lp = state.livePitchPoint;
        const chroma = rd && (rd.chroma12Absolute || rd.chroma12Relative);
        let chromaSum = 0;
        if (chroma) {
          for (let i = 0; i < 12; i++) chromaSum += (chroma[i] || 0) * (i + 1);
        }
        return [
          Math.round(rect.width), Math.round(rect.height), dpr, isLight ? 'L' : 'D', currentLang,
          raga ? raga.id : '', getClockDialScale().id, state.temperament, state.toleranceCents,
          state.transportState, state.activePane,
          rd ? `${rd.isOpen ? 1 : 0}${rd.isRunning ? 1 : 0}${rd.isPaused ? 1 : 0}${rd.viewSyncedToSelection ? 1 : 0}${rd.rotationFilterActive ? 1 : 0}` : '',
          rd ? `${rd.rotationTopMask}|${rd.sourceMode}|${rd.detectedTonicPc}` : '',
          chromaSum.toFixed(4),
          state.hoveredSancharaKey || '',
          (pa && pa.active) ? `${pa.phraseKey}:${pa.activeStepIdx}` : '',
          (lp && lp.active && (nowMs - lp.time) < 180) ? 1 : 0,
          state.sustainedNote ? state.sustainedNote.swaraKey : '',
          state.isDroneOn ? (state.droneNoteKey || state.droneMode) : ''
        ].join('|');
      }

      /** True for what is heard live: the Mic or Tab / App audio (not an analysed file). */
      function isLiveDetectSource(rd) {
        return !!rd && (rd.sourceMode === 'tab' || rd.sourceMode === 'mic');
      }

      /**
       * True while the dial shows what is being identified from the Mic or from Tab / App audio
       * instead of the selected raga: from the start of listening until the user picks a raga.
       */
      function isClockFollowingDetection() {
        const rd = state.ragaDetect;
        if (!isLiveDetectSource(rd) || rd.chosenRagaLocked) return false;
        const live = rd.isRunning || isRecordSessionActive();
        const hasData = !!(rd.chroma12Absolute || rd.chroma12Relative);
        return live || (rd.isOpen && hasData);
      }

      /**
       * True while the dial is drawn on the tonic found in the audio instead of the selected
       * sruthi: a listening session in which the user has picked neither a sruthi nor a raga.
       */
      function isClockOnDetectedTonic() {
        const rd = state.ragaDetect;
        return isLiveDetectSource(rd) && (rd.isRunning || rd.isOpen || isRecordSessionActive())
          && !rd.viewSyncedToSelection && Number.isInteger(rd.detectedTonicPc);
      }

      /**
       * Auto: the app chooses both the sruthi and the raga, and the dial shows the top raga found
       * so far. It ends when the user picks a sruthi (a key or a Sa rotation) or a raga (a
       * possibility, a recent choice, or one from the Ragas list), and returns with the Auto button
       * or Reset.
       */
      function isRdAutoMode() {
        const rd = state.ragaDetect;
        if (!rd || !isRecordSessionActive()) return false;
        const isLocked = rd.srutiLock !== 'auto' && Number.isInteger(Number(rd.srutiLock)) && !!SCALES[Number(rd.srutiLock)];
        return !isLocked && !rd.rotationFilterActive && !rd.chosenRagaLocked && !rd.viewSyncedToSelection;
      }

      /**
       * The raga the dial shows. Normally this is the selected raga. While the Mic or Tab / App
       * audio is being identified and the user has not picked a raga, the dial follows the top
       * deduced possibility
       * instead, held for CLOCK_FOLLOW_HOLD_MS so that it does not flip on every analysis pass.
       * Returns null while there is no possibility to show: the dial is then drawn neutral.
       * The selected raga (state.ragaId) itself only ever changes when the user picks one.
       */
      function getClockDisplayRaga(nowMs) {
        const rd = state.ragaDetect;
        const selected = getActiveRaga();
        if (!rd) return selected;
        if (!isClockFollowingDetection()) {
          rd.followRagaId = null;
          rd.followPendingId = null;
          return selected;
        }

        const v = rd.verdict;
        const top = (v && v.state !== 'cannot_tell' && rd.candidates && rd.candidates.length > 0) ? rd.candidates[0] : null;
        const dialPc = SCALES.findIndex(s => s.id === getClockDialScale().id);
        const targetId = (top && top.raga && top.tonicPc === dialPc) ? top.raga.id : '';
        const now = typeof nowMs === 'number' ? nowMs : performance.now();
        // The hold only matters while audio is being analysed; a paused or stopped view switches at once
        const holdMs = (rd.isRunning && !rd.isPaused) ? CLOCK_FOLLOW_HOLD_MS : 0;
        if (!rd.followRagaId) {
          rd.followRagaId = targetId;
          rd.followPendingId = null;
        } else if (targetId === rd.followRagaId) {
          rd.followPendingId = null;
        } else {
          if (rd.followPendingId !== targetId) {
            rd.followPendingId = targetId;
            rd.followPendingSinceMs = now;
          }
          if (now - rd.followPendingSinceMs >= holdMs) {
            rd.followRagaId = targetId;
            rd.followPendingId = null;
          }
        }
        if (!rd.followRagaId) return null;
        if (!rd.followRagaObj || rd.followRagaObj.id !== rd.followRagaId) {
          rd.followRagaObj = CARNATIC_RAGAS.find(r => r.id === rd.followRagaId) || null;
        }
        return rd.followRagaObj;
      }

      /**
       * The sruthi the dial is drawn in: the tonic detected from the live audio until the user
       * picks a sruthi or a raga, otherwise the selected sruthi.
       */
      function getClockDialScale() {
        return isClockOnDetectedTonic() ? SCALES[state.ragaDetect.detectedTonicPc] : getSelectedScale();
      }

      /**
       * Shows the dial's raga and sruthi in its top corners (no symmetry badge outside the canvas).
       * A null raga is the neutral dial: the caption then says that the app is listening.
       */
      function updateClockCaption(raga, scale) {
        const rd = state.ragaDetect;
        const pending = !raga;
        const sruthiKnown = !pending || !!(rd && (rd.viewSyncedToSelection || Number.isInteger(rd.detectedTonicPc) || state.tape.items.length > 0));
        // Called on every frame: only touch the DOM when what is shown changes
        const capturing = !!(rd && rd.isRunning && !rd.isPaused && state.transportState === 'recording');
        const captionKey = `${pending ? (capturing ? '?' : '') : raga.id}|${sruthiKnown ? scale.id : ''}|${currentLang}`;
        if (state.clockCaptionKey === captionKey) return;
        const ragaEl = document.getElementById('clockCaptionRaga');
        const melaEl = document.getElementById('clockCaptionMela');
        const sruthiEl = document.getElementById('clockCaptionSruthi');
        if (!ragaEl || !sruthiEl) return;
        state.clockCaptionKey = captionKey;
        const ragaText = pending ? (capturing ? t('clock_listening') : '') : getRagaName(raga);
        const melaText = pending
          ? ''
          : (raga.isMelakarta
              ? t('raga_lineage_mela', { num: raga.melaNum })
              : (raga.parentMelaNum ? t('rd_sub_janya', { parent: getParentMelaName(raga), num: raga.parentMelaNum }) : ''));
        const sruthiText = sruthiKnown ? `${scale.name} · ${t('clock_kattai_fmt', { k: scale.shortKattai })}` : '';
        if (ragaEl.textContent !== ragaText) ragaEl.textContent = ragaText;
        if (ragaEl.classList.contains('is-pending') !== pending) ragaEl.classList.toggle('is-pending', pending);
        if (melaEl && melaEl.textContent !== melaText) melaEl.textContent = melaText;
        if (sruthiEl.textContent !== sruthiText) sruthiEl.textContent = sruthiText;
      }

      /**
       * Lets the raga name use the dial's full top band when the dial leaves room above Sa, and
       * steps a long name down one size when it would not fit beside the Sa node.
       */
      function fitClockCaption(wrapEl, hasClearBand, boxW) {
        const ragaEl = document.getElementById('clockCaptionRaga');
        if (!wrapEl || !ragaEl) return;
        const key = `${hasClearBand ? 1 : 0}|${Math.round(boxW)}|${state.clockCaptionKey}`;
        if (state.clockCaptionFitKey === key) return;
        state.clockCaptionFitKey = key;
        wrapEl.classList.toggle('has-caption-band', hasClearBand);
        ragaEl.classList.remove('is-long');
        if (ragaEl.scrollWidth > ragaEl.clientWidth + 1) ragaEl.classList.add('is-long');
      }

      /**
       * Single-Ring Architectural Swara Chakram (സ്വര ചക്രം):
       *   - One unified circle R carrying all 12 chromatic positions (16 Carnatic swaras)
       *   - Zero outer bezel, zero watch ticks, zero rotating center clock hand
       *   - Symmetry axis drawn strictly inside R (the sole place symmetry axis appears)
       *   - Instant-jump live pitch jewel + directional cent-error arc on the outer pitch orbit,
       *     with the last few notes fading out behind it (see stepClockTrail)
       */
      function drawSwaraClockCanvas(nowMs) {
        const canvas = document.getElementById('swaraClockCanvas');
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const dpr = window.devicePixelRatio || 1;
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        // The raga on the dial (null = neutral dial: a Tab / App recording with no possibility yet)
        const raga = getClockDisplayRaga(nowMs);

        // Most of the time nothing on the dial moves: skip the repaint unless something it shows
        // has changed (with a slow refresh as a safety net).
        const drawSig = getClockDrawSignature(rect, dpr, raga, isLight, nowMs);
        if (drawSig === state.clockDrawSig && !isClockInMotion(nowMs) && (nowMs - state.clockLastDrawMs) < CLOCK_IDLE_REDRAW_MS) {
          return;
        }
        state.clockDrawSig = drawSig;
        state.clockLastDrawMs = nowMs;

        if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
          canvas.width = Math.floor(rect.width * dpr);
          canvas.height = Math.floor(rect.height * dpr);
        }

        const ctx = canvas.getContext('2d');
        ctx.save();
        const zoom = getClockZoom(rect.width, rect.height);
        state.clockZoom = zoom;
        ctx.scale(dpr * zoom, dpr * zoom);

        const W = rect.width / zoom;
        const H = rect.height / zoom;
        const isEn = currentLang === 'en';
        const uiFont = isEn ? '"Plus Jakarta Sans", sans-serif' : '"Noto Sans Malayalam", sans-serif';
        const monoFont = '"JetBrains Mono", ui-monospace, monospace';
        ctx.clearRect(0, 0, W, H);

        const neutralDial = !raga;
        const diffSeq = !!raga && hasDifferingAroAva(raga);
        const shownRagaId = raga ? raga.id : '';
        if (state.clockShownRagaId !== shownRagaId || state.clockShownLang !== currentLang) {
          if (raga && state.clockShownRagaId !== shownRagaId) state.clockBloomStartMs = nowMs;
          state.clockShownRagaId = shownRagaId;
          state.clockShownLang = currentLang;
          syncClockScaleSeq(raga);
        }
        updateClockCaption(raga, getClockDialScale());

        // AA+ Ivory Manuscript / Tanjore Rosewood 3-Role Scale Palette synced with CSS custom properties
        const themeTok = readThemeClockTokens(isLight);
        const commonStroke = isLight ? 'rgba(82, 74, 68, 0.62)' : 'rgba(198, 187, 176, 0.56)';
        const commonArrow = isLight ? '#524A44' : '#C6BBB0';
        const commonRim = isLight ? '#5C534C' : '#A69B90';
        const commonPolyWash = isLight ? 'rgba(200, 151, 58, 0.105)' : 'rgba(219, 168, 78, 0.095)';
        const aroStroke = themeTok.aro;
        const aroEdge = isLight ? 'rgba(179, 71, 0, 0.86)' : 'rgba(245, 158, 61, 0.88)';
        const aroFill = isLight ? 'rgba(179, 71, 0, 0.11)' : 'rgba(245, 158, 61, 0.17)';
        const avaStroke = themeTok.ava;
        const avaEdge = isLight ? 'rgba(14, 94, 115, 0.86)' : 'rgba(86, 198, 223, 0.88)';
        const avaFill = isLight ? 'rgba(14, 94, 115, 0.11)' : 'rgba(86, 198, 223, 0.17)';
        const brassFill = isLight ? '#965206' : '#DBA443';
        const brassFillText = isLight ? '#FFFDF9' : '#16100A';
        const jadeColor = isLight ? '#156F4B' : '#4DD49A';
        const jadeFillText = isLight ? '#FFFFFF' : '#0F1814';
        const ochreColor = isLight ? '#8A4F04' : '#F2B957';
        const terraColor = isLight ? '#B43025' : '#F27C6E';
        const cardSurface = isLight ? '#FFFFFF' : '#2A2521';
        const wellFill = themeTok.wellFill;
        const inactiveFill = isLight ? '#F1EDE5' : '#15120F';
        const interiorFill = isLight ? '#FCFAF6' : '#1C1816';

        // Ease visual chroma-bar rotation (snap immediately when reduced motion is enabled)
        const reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        const animDt = state.clockSpinLastMs ? Math.min(0.1, Math.max(0.001, (nowMs - state.clockSpinLastMs) / 1000)) : 0.016;
        state.clockSpinLastMs = nowMs;
        if (!reducedMotion && Math.abs(state.clockPetalSpinRad) > 0.004) {
          state.clockPetalSpinRad *= Math.exp(-animDt / 0.06);
        } else {
          state.clockPetalSpinRad = 0;
        }

        const rd = state.ragaDetect;
        const inDetectiveCtx = !!(rd && (rd.isOpen || rd.isRunning || isRecordSessionActive()));
        const pa = state.phraseAudition;
        const focusSancharaState = (pa && pa.active && pa.phraseKey)
          ? { mode: 'audition', phraseKey: pa.phraseKey }
          : (state.hoveredSancharaKey
            ? { mode: 'chip', phraseKey: state.hoveredSancharaKey }
            : null);
        let activeSancharas = [];
        if (inDetectiveCtx && focusSancharaState) {
          const hitList = rd.signatureSubsequences || [];
          const knownList = rd.knownSignaturePhrases || [];
          const found = hitList.find(p => p && p.key === focusSancharaState.phraseKey)
            || knownList.find(p => p && p.key === focusSancharaState.phraseKey);
          if (found) activeSancharas = [found.count > 0 ? found : { ...found, count: 1 }];
        }
        const sancharaLayout = (activeSancharas.length > 0 && focusSancharaState)
          ? selectOuterSancharaLayout(activeSancharas, focusSancharaState.phraseKey)
          : null;
        const showingSanchara = !!(sancharaLayout && sancharaLayout.tracks.length > 0);
        const sancharaBadgeEl = document.getElementById('clockCaptionSanchara');
        if (sancharaBadgeEl && sancharaBadgeEl.hidden === showingSanchara) {
          sancharaBadgeEl.hidden = !showingSanchara;
        }

        // Reserve a constant single-phrase outer halo and bottom legend gap throughout Detective mode
        // so the dial never resizes or flickers when hovering or clicking listed signature phrases.
        const reserveHalo = inDetectiveCtx ? 1 : 0;
        const topPad = (H <= 275) ? 8 : 16;
        const botPad = 10;
        const cx = W * 0.5;
        const availH = Math.max(120, H - topPad - botPad);
        const minDim = Math.min(W, availH);
        const sf = Math.max(0.76, Math.min(1.8, minDim / 238));

        const nodeShrink = 1 - 0.035 * reserveHalo;
        const nodeR = Math.round(13.8 * sf * nodeShrink * 10) / 10;
        const saNodeR = Math.round((nodeR + 1.8 * sf) * 10) / 10;
        const inactiveR = Math.round(10.0 * sf * nodeShrink * 10) / 10;
        const pillW = Math.round(40 * sf * nodeShrink);
        const pillH = Math.round(21.0 * sf * nodeShrink);

        const envDelta = Math.max(saNodeR, pillW * 0.5);
        const sancharaExtra = reserveHalo * CLOCK_SANCHARA_BAND_RESERVE * sf;
        const maxRHoriz = W * 0.5 - pillW * 0.5 - sancharaExtra - 4;
        const maxRVert = availH * 0.5 - (reserveHalo ? (envDelta + sancharaExtra) : saNodeR) - 4;
        const targetR = minDim * (0.405 - 0.024 * reserveHalo);
        const R = Math.max(54, Math.min(targetR, maxRHoriz, maxRVert));

        // When the dial is limited by width, about a third of the spare height moves from below the
        // dial to above it, where the raga caption sits (never so far that the pitch orbit is cut).
        const spareAbove = availH * 0.5 - R - (reserveHalo ? envDelta + sancharaExtra : saNodeR) - 4;
        const orbitRoom = availH * 0.5 - R - envDelta - 16.4 * sf - 3;
        const cy = topPad + availH * 0.5 + Math.max(0, Math.min(spareAbove * 0.36, orbitRoom));

        const rEnv = R + envDelta;
        const rMaxSafe = Math.min(cx, cy - 3, H - botPad - cy) - 2.2;
        const pitchBeadR = 4.2 * sf;
        // Seat the live pitch bead outside the hovered signature phrase track (rEnv + 4.6*sf + jog)
        const rPitch = Math.min(rMaxSafe - pitchBeadR - 0.6, rEnv + 12.2 * sf);
        const hubClearR = Math.max(24 * sf * nodeShrink, R * 0.30);
        const zoomNow = state.clockZoom || 1;
        state.lastClockCircle = {
          cx: cx * zoomNow,
          cy: cy * zoomNow,
          ringR: R * zoomNow,
          nodeR: nodeR * zoomNow,
          saR: saNodeR * zoomNow,
          pillW: pillW * zoomNow,
          pillH: pillH * zoomNow,
          r: (R + (reserveHalo ? 6 * sf : 0)) * zoomNow
        };
        fitClockCaption(canvas.parentElement, (cy - R - saNodeR) * zoomNow >= 34, rect.width);

        const geom = { cx, cy, R, sf, nodeR, saNodeR, inactiveR, pillW, pillH, rEnv, rMaxSafe, hubClearR };
        const pal = {
          isLight,
          interiorFill,
          wellFill,
          commonStroke,
          commonArrow,
          aroEdge,
          aroStroke,
          avaEdge,
          avaStroke,
          sancharaCwRgb: isLight ? '179, 71, 0' : '245, 158, 61',
          sancharaCcwRgb: isLight ? '14, 94, 115' : '86, 198, 223',
          sancharaTailRgb: isLight ? '120, 108, 98' : '186, 175, 164',
          sancharaCwHalo: isLight ? 'rgba(179, 71, 0, 0.20)' : 'rgba(245, 158, 61, 0.24)',
          sancharaCcwHalo: isLight ? 'rgba(14, 94, 115, 0.20)' : 'rgba(86, 198, 223, 0.24)'
        };

        const clockSlots = getActiveClockSlots();
        const tol = state.toleranceCents;

        const lp = state.livePitchPoint;
        const isLiveActive = !!(lp && lp.active && (nowMs - lp.time) < 180);

        // The note trail holds places on the dial: it starts afresh whenever the dial's Sa changes
        const trail = state.clockTrail;
        const trailFrameKey = `${getClockDialScale().id}|${state.temperament}`;
        if (trail.frameKey !== trailFrameKey) {
          resetClockTrail();
          state.clockTrail.frameKey = trailFrameKey;
        }
        const trailNotes = state.clockTrail.notes;
        easeClockTrail(state.clockTrail, nowMs, isLiveActive, reducedMotion);
        // The pitch bead is on the newest note of the trail right now
        const trailOnNote = isLiveActive && state.clockTrail.onNote;
        // That note is drawn as a past note, with a bead of its own
        const trailHeadBead = isClockTrailHeadReleased(state.clockTrail, nowMs, isLiveActive);

        // Layer 0: Soft contact shadow + matte interior disc + ONE unified neutral circle stroke at R.
        // This backdrop changes only with the dial's size or the theme, so it is painted once into
        // an offscreen canvas and copied in on every repaint.
        const backdropKey = `${canvas.width}x${canvas.height}|${dpr}|${zoom.toFixed(4)}|${isLight ? 'L' : 'D'}|${cx.toFixed(2)}|${cy.toFixed(2)}|${R.toFixed(2)}|${sf.toFixed(3)}`;
        if (!clockBackdropCanvas || clockBackdropKey !== backdropKey) {
          if (!clockBackdropCanvas) clockBackdropCanvas = document.createElement('canvas');
          clockBackdropCanvas.width = canvas.width;
          clockBackdropCanvas.height = canvas.height;
          clockBackdropKey = backdropKey;
          const bctx = clockBackdropCanvas.getContext('2d');
          bctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, 0, 0);
          bctx.clearRect(0, 0, W, H);

          const shadowDrop = 9 * sf;
          const shadowReach = R + 30 * sf;
          const shadowRgb = isLight ? '60, 42, 18' : '0, 0, 0';
          const shadowGrad = bctx.createRadialGradient(cx, cy + shadowDrop, R * 0.86, cx, cy + shadowDrop, shadowReach);
          shadowGrad.addColorStop(0, `rgba(${shadowRgb}, ${isLight ? 0.15 : 0.5})`);
          shadowGrad.addColorStop(0.5, `rgba(${shadowRgb}, ${isLight ? 0.05 : 0.2})`);
          shadowGrad.addColorStop(1, `rgba(${shadowRgb}, 0)`);
          bctx.beginPath();
          bctx.arc(cx, cy + shadowDrop, shadowReach, 0, Math.PI * 2);
          bctx.fillStyle = shadowGrad;
          bctx.fill();

          const discGrad = bctx.createRadialGradient(cx, cy - R * 0.22, R * 0.05, cx, cy, R);
          discGrad.addColorStop(0, isLight ? '#FFFFFF' : '#231F1C');
          discGrad.addColorStop(1, isLight ? '#FAF7F0' : '#1A1715');
          bctx.beginPath();
          bctx.arc(cx, cy, R, 0, Math.PI * 2);
          bctx.fillStyle = discGrad;
          bctx.fill();
          bctx.strokeStyle = isLight ? 'rgba(70, 52, 28, 0.20)' : 'rgba(255, 238, 214, 0.20)';
          bctx.lineWidth = 1.2;
          bctx.stroke();
        }
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(clockBackdropCanvas, 0, 0);
        ctx.restore();

        // Layer 1: Conical Radial Chroma Wedges (annular sectors tapering inward from R toward center)
        if (inDetectiveCtx && (rd.chroma12Absolute || rd.chroma12Relative)) {
          const clockTonicPc = isClockOnDetectedTonic() ? rd.detectedTonicPc : rdGetSelectedScalePc();
          const rel12 = rdGetChromaForTonic(clockTonicPc);
          if (rel12) {
            const ragaMask = new Uint8Array(12);
            clockSlots.forEach(s => { if (s.inRaga) ragaMask[s.slot] = 1; });
            const maxVal = Math.max(0.001, ...rel12);
            const rotActive = !!(rd.rotationFilterActive && rd.rotationTopMask);
            const spinRad = state.clockPetalSpinRad || 0;
            const rFloor = Math.max(10, R * 0.18);

            ctx.save();
            ctx.lineCap = 'butt';
            for (let sem = 0; sem < 12; sem++) {
              const norm = rel12[sem] / maxVal;
              if (norm < 0.06) continue;
              const isTopNote = rotActive && ((rd.rotationTopMask & (1 << sem)) !== 0);
              const alphaScale = rotActive ? (isTopNote ? 1.15 : 0.42) : 1.0;
              const ang = -Math.PI / 2 + (sem / 12) * Math.PI * 2 + spinRad;
              const petalLen = Math.max(4, norm * (R - rFloor - 4));
              const rInner = Math.max(rFloor, R - petalLen);
              const inSelRaga = neutralDial || ragaMask[sem] === 1;

              // Radial inward fade using neutral warm-slate for in-raga swaras (keeps teal solely for Avarohanam)
              const wRgb = sem === 0
                ? (isLight ? '21, 111, 75' : '77, 212, 154')
                : (inSelRaga
                    ? (isLight ? '146, 108, 44' : '214, 176, 110')
                    : (isLight ? '180, 48, 37' : '242, 124, 110'));
              const wAlpha = sem === 0
                ? Math.min(0.82, (0.24 + norm * 0.38) * alphaScale)
                : (inSelRaga
                    ? Math.min(0.72, (0.18 + norm * 0.34) * alphaScale)
                    : Math.min(0.72, (0.18 + norm * 0.30) * alphaScale));
              const wGrad = ctx.createRadialGradient(cx, cy, rInner, cx, cy, R);
              wGrad.addColorStop(0, `rgba(${wRgb}, ${(wAlpha * 0.42).toFixed(2)})`);
              wGrad.addColorStop(1, `rgba(${wRgb}, ${wAlpha.toFixed(2)})`);
              ctx.beginPath();
              ctx.arc(cx, cy, (rInner + R) * 0.5, ang - 0.16, ang + 0.16);
              ctx.strokeStyle = wGrad;
              ctx.lineWidth = Math.max(3, petalLen);
              ctx.stroke();

              // Crisp endpoint dot for the <= 7 top frequent notes in rotated mode
              if (isTopNote) {
                const bx = cx + Math.cos(ang) * rInner;
                const by = cy + Math.sin(ang) * rInner;
                ctx.beginPath();
                ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
                ctx.fillStyle = sem === 0 ? jadeColor : (inSelRaga ? commonRim : terraColor);
                ctx.fill();
              }
            }
            ctx.restore();
          }
        }

        // Map every swara key directly to its chromatic slot index
        const keyToSlotIdx = new Map();
        clockSlots.forEach(s => {
          s.keys.forEach(k => keyToSlotIdx.set(k, s.slot));
        });

        // Layer 2: Raga Scale Geometry (soft active-slot hull wash + neutral Common, saffron Aro-only, teal Ava-only)
        // The raga's shape blooms in whenever the dial switches to another raga
        const bloomT = (!reducedMotion && state.clockBloomStartMs)
          ? Math.min(1, Math.max(0, (nowMs - state.clockBloomStartMs) / CLOCK_BLOOM_MS))
          : 1;
        if (bloomT >= 1) state.clockBloomStartMs = 0;
        const bloomEase = 1 - Math.pow(1 - bloomT, 3);
        ctx.save();
        if (bloomEase < 1) {
          const bloomScale = 0.88 + 0.12 * bloomEase;
          ctx.globalAlpha = bloomEase;
          ctx.translate(cx, cy);
          ctx.scale(bloomScale, bloomScale);
          ctx.translate(-cx, -cy);
        }

        const ragaSlotsAll = clockSlots.filter(s => s.inRaga);
        if (ragaSlotsAll.length >= 3) {
          ctx.beginPath();
          ragaSlotsAll.forEach((s, i) => {
            const px = cx + Math.cos(s.angleRad) * R;
            const py = cy + Math.sin(s.angleRad) * R;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.closePath();
          ctx.fillStyle = commonPolyWash;
          ctx.fill();
        }
        let pathStats;
        if (!diffSeq) {
          if (ragaSlotsAll.length >= 3) {
            ctx.strokeStyle = commonStroke;
            ctx.lineWidth = 1.4 * sf;
            ctx.stroke();
          }
          pathStats = { diffSeq: false, sharedCount: ragaSlotsAll.length, commonDirectedCount: 0, exclusiveAroCount: 0, exclusiveAvaCount: 0 };
        } else {
          const stats = drawCanonicalRagaPaths(ctx, raga.arohanam, raga.avarohanam, clockSlots, keyToSlotIdx, geom, pal);
          pathStats = { diffSeq: true, ...stats };
        }

        // Layer 3: Mirror Axis of Symmetry (sole place symmetry axis is shown; strictly inside R)
        if (raga && raga.meta && raga.meta.symmetryAxes && raga.meta.symmetryAxes.length > 0) {
          const symStroke = isLight ? 'rgba(110, 45, 125, 0.72)' : 'rgba(225, 184, 244, 0.78)';
          const symFill = themeTok.plum;
          raga.meta.symmetryAxes.forEach(k => {
            const axisAng = -Math.PI / 2 + ((k / 2) / 12) * Math.PI * 2;
            const dx = Math.cos(axisAng);
            const dy = Math.sin(axisAng);

            ctx.save();
            ctx.beginPath();
            ctx.setLineDash([4, 4]);
            ctx.moveTo(cx - dx * R, cy - dy * R);
            ctx.lineTo(cx + dx * R, cy + dy * R);
            ctx.strokeStyle = symStroke;
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.restore();

            // Diamond endpoint markers ONLY on odd k (inter-node points where no swara node sits)
            if (k % 2 === 1) {
              for (const dirSign of [-1, 1]) {
                const mx = cx + dx * R * dirSign;
                const my = cy + dy * R * dirSign;
                ctx.save();
                ctx.translate(mx, my);
                ctx.rotate(axisAng + Math.PI / 4);
                ctx.fillStyle = symFill;
                ctx.fillRect(-2.5, -2.5, 5.0, 5.0);
                ctx.restore();
              }
            }
          });
        }

        ctx.restore();

        // Layer 4: Outer Sanchara ribbon shown strictly while hovering, focusing, or auditioning a listed chip
        const outerSancharaInfo = showingSanchara
          ? drawOuterSancharaArcs(ctx, sancharaLayout, geom, pal, state.clockPetalSpinRad || 0, focusSancharaState, pa)
          : { trackCount: 0, trackRadii: [] };
        state.lastClockPathStats = {
          ...pathStats,
          clockRadius: Math.round(R * 100) / 100,
          outerSancharaArcCount: outerSancharaInfo.trackCount,
          outerSancharaTracks: outerSancharaInfo.trackRadii
        };

        let activeHitKey = null;
        let liveColor = jadeColor;
        if (isLiveActive) {
          const absDev = Math.abs(lp.deviationCents);
          if (absDev <= tol) {
            liveColor = jadeColor;
            activeHitKey = normalizeClockSwaraKey(lp.nearestSwaraKey);
          } else if (absDev <= tol * 1.85) {
            liveColor = ochreColor;
          } else {
            liveColor = terraColor;
          }
        }
        const auditionActivePc = (pa && pa.active && pa.pcs && pa.activeStepIdx >= 0 && pa.activeStepIdx < pa.pcs.length)
          ? (((pa.pcs[pa.activeStepIdx] % 12) + 12) % 12)
          : -1;
        let auditionRingColor = commonRim;
        if (auditionActivePc >= 0 && pa.activeStepIdx >= 1) {
          const prevPc = ((pa.pcs[pa.activeStepIdx - 1] % 12) + 12) % 12;
          const cwSteps = (auditionActivePc - prevPc + 12) % 12;
          const ccwSteps = (prevPc - auditionActivePc + 12) % 12;
          auditionRingColor = (cwSteps < ccwSteps || (cwSteps === ccwSteps && prevPc < auditionActivePc)) ? aroStroke : avaStroke;
        }

        // Clean single-color node rim helper (neutral slate for Common, bold chromatic for Aro-only / Ava-only)
        const strokeVariantRim = (drawPathFn, v) => {
          ctx.save();
          drawPathFn();
          if (!v.inRaga) {
            ctx.strokeStyle = isLight ? 'rgba(56, 40, 26, 0.14)' : 'rgba(242, 224, 202, 0.18)';
            ctx.lineWidth = 1.0;
          } else if (diffSeq && v.inAro && !v.inAva) {
            ctx.strokeStyle = aroStroke;
            ctx.lineWidth = 2.2 * sf;
          } else if (diffSeq && !v.inAro && v.inAva) {
            ctx.strokeStyle = avaStroke;
            ctx.lineWidth = 2.2 * sf;
          } else {
            ctx.strokeStyle = commonRim;
            ctx.lineWidth = 1.3 * sf;
          }
          ctx.stroke();
          ctx.restore();
        };

        // Note trail on the nodes: a swara that was sung in tune keeps its in-tune look, fading,
        // for the next few notes. Strength per swara key, 0 to 1. While the pitch is on a note,
        // that node is drawn live instead (in tune at this very moment or not).
        const trailGlowByKey = new Map();
        trailNotes.forEach((n, i) => {
          if (i === 0 && trailOnNote) return;
          if (!n.swaraKey || Math.abs(n.devSum / n.devN) > tol) return;
          const a = getClockTrailNoteAlpha(n, nowMs);
          if (a >= 0.02 && a > (trailGlowByKey.get(n.swaraKey) || 0)) trailGlowByKey.set(n.swaraKey, a);
        });

        // Layer 5: All 12 Swara Slots (16 Variants) centered directly on single circle R
        const activeDroneKey = (state.isDroneOn && state.droneNoteKey) ? state.droneNoteKey : null;
        const droneHaloFill = isLight ? 'rgba(150, 82, 6, 0.20)' : 'rgba(219, 164, 67, 0.25)';
        const droneTintFill = isLight ? 'rgba(150, 82, 6, 0.14)' : 'rgba(219, 164, 67, 0.22)';
        const hitNodes = [];
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        clockSlots.forEach(s => {
          const nx = cx + Math.cos(s.angleRad) * R;
          const ny = cy + Math.sin(s.angleRad) * R;
          const isAuditionSlot = (s.slot === auditionActivePc);

          if (s.variants.length === 1) {
            const v = s.variants[0];
            const isTonicSa = s.slot === 0;
            const isHitNow = (activeHitKey === v.key);
            const isDroneNode = (activeDroneKey === v.key);
            const r = v.inRaga ? (isTonicSa ? saNodeR : nodeR) : inactiveR;

            hitNodes.push({ shape: 'circle', x: nx, y: ny, r: r + 5, swaraKey: v.key });

            if (isAuditionSlot) {
              ctx.beginPath();
              ctx.arc(nx, ny, r + 3.2 * sf, 0, Math.PI * 2);
              ctx.strokeStyle = auditionRingColor;
              ctx.lineWidth = 2.2 * sf;
              ctx.stroke();
            }

            if (isDroneNode) {
              ctx.beginPath();
              ctx.arc(nx, ny, r + 5.2 * sf, 0, Math.PI * 2);
              ctx.fillStyle = droneHaloFill;
              ctx.fill();
              ctx.beginPath();
              ctx.arc(nx, ny, r + 2.6 * sf, 0, Math.PI * 2);
              ctx.strokeStyle = brassFill;
              ctx.lineWidth = 2.2 * sf;
              ctx.stroke();
            }

            const circlePath = () => {
              ctx.beginPath();
              ctx.arc(nx, ny, r, 0, Math.PI * 2);
            };

            // Paints the node, either at rest or in its in-tune look. `overlay` is the second,
            // translucent pass that fades the in-tune look out over a note just left (no shadow twice).
            const paintNode = (isHitInTune, overlay) => {
              if (isHitInTune && !(isTonicSa && overlay)) {
                ctx.beginPath();
                ctx.arc(nx, ny, r + 4.5, 0, Math.PI * 2);
                ctx.fillStyle = isLight ? 'rgba(21, 111, 75, 0.20)' : 'rgba(77, 212, 154, 0.24)';
                ctx.fill();
              }

              if (isTonicSa && overlay) {
                // Sa fading out of its in-tune look keeps its brass face inside a jade ring
                // (blending the solid jade badge into the brass one would pass through a muddy olive)
                ctx.beginPath();
                ctx.arc(nx, ny, r + 1.1 * sf, 0, Math.PI * 2);
                ctx.strokeStyle = jadeColor;
                ctx.lineWidth = 2.2 * sf;
                ctx.stroke();
                return;
              }

              if (isTonicSa) {
                // Solid Brass anchor badge for Sa (turns solid Jade when sung in tune)
                ctx.save();
                ctx.shadowColor = isLight ? 'rgba(45, 31, 18, 0.14)' : 'rgba(0, 0, 0, 0.36)';
                ctx.shadowBlur = 5;
                ctx.shadowOffsetY = 1;
                circlePath();
                ctx.fillStyle = isHitInTune ? jadeColor : brassFill;
                ctx.fill();
                ctx.restore();
              } else if (v.inRaga) {
                ctx.save();
                if (!overlay) {
                  ctx.shadowColor = isLight ? 'rgba(45, 31, 18, 0.08)' : 'rgba(0, 0, 0, 0.28)';
                  ctx.shadowBlur = 4;
                  ctx.shadowOffsetY = 1;
                }
                circlePath();
                ctx.fillStyle = cardSurface;
                ctx.fill();
                ctx.restore();

                circlePath();
                if (isHitInTune) {
                  ctx.fillStyle = isLight ? 'rgba(21, 111, 75, 0.16)' : 'rgba(77, 212, 154, 0.24)';
                  ctx.fill();
                  ctx.strokeStyle = jadeColor;
                  ctx.lineWidth = 2.1;
                  ctx.stroke();
                } else {
                  if (diffSeq && v.inAro && !v.inAva) {
                    ctx.fillStyle = aroFill;
                    ctx.fill();
                  } else if (diffSeq && !v.inAro && v.inAva) {
                    ctx.fillStyle = avaFill;
                    ctx.fill();
                  }
                  strokeVariantRim(circlePath, v);
                }
              } else {
                circlePath();
                ctx.fillStyle = isDroneNode ? cardSurface : inactiveFill;
                ctx.fill();
                if (isDroneNode) {
                  circlePath();
                  ctx.fillStyle = droneTintFill;
                  ctx.fill();
                  ctx.strokeStyle = brassFill;
                  ctx.lineWidth = 2.0;
                  ctx.stroke();
                } else {
                  strokeVariantRim(circlePath, v);
                }
              }

              const fontSize = (v.inRaga || isDroneNode)
                ? Math.round((isTonicSa ? 12.6 : 10.6) * sf * nodeShrink * 10) / 10
                : Math.round(8.8 * sf * nodeShrink * 10) / 10;
              ctx.font = `${(v.inRaga || isDroneNode) ? 700 : 500} ${fontSize}px ${uiFont}`;

              if (isTonicSa) {
                ctx.fillStyle = isHitInTune ? jadeFillText : brassFillText;
              } else {
                ctx.fillStyle = isHitInTune
                  ? jadeColor
                  : (isDroneNode
                      ? brassFill
                      : (v.inRaga
                          ? (isLight ? '#1F1711' : '#F5ECE2')
                          : (isLight ? 'rgba(92, 79, 67, 0.56)' : 'rgba(190, 176, 162, 0.60)')));
              }
              ctx.fillText(getSwaraVariant(v.key), nx, ny + 0.5);
            };

            paintNode(isHitNow, false);
            const trailGlow = isHitNow ? 0 : (trailGlowByKey.get(v.key) || 0);
            if (trailGlow > 0) {
              ctx.save();
              ctx.globalAlpha = trailGlow;
              paintNode(true, true);
              ctx.restore();
            }
          } else {
            const x0 = nx - pillW * 0.5;
            const y0 = ny - pillH * 0.5;
            const halfW = pillW * 0.5;
            const pillR = pillH * 0.5;
            const fullStadiumPath = () => traceRoundedStadiumPath(ctx, x0, y0, pillW, pillH, pillR);

            if (isAuditionSlot) {
              traceRoundedStadiumPath(ctx, x0 - 2.6 * sf, y0 - 2.6 * sf, pillW + 5.2 * sf, pillH + 5.2 * sf, pillR + 2.6 * sf);
              ctx.strokeStyle = auditionRingColor;
              ctx.lineWidth = 2.0 * sf;
              ctx.stroke();
            }

            ctx.save();
            if (s.inRaga) {
              ctx.shadowColor = isLight ? 'rgba(45, 31, 18, 0.08)' : 'rgba(0, 0, 0, 0.28)';
              ctx.shadowBlur = 4;
              ctx.shadowOffsetY = 1;
            }
            fullStadiumPath();
            ctx.fillStyle = s.inRaga ? cardSurface : inactiveFill;
            ctx.fill();
            ctx.restore();

            s.variants.forEach((v, halfIdx) => {
              const hx0 = halfIdx === 0 ? x0 : nx;
              const hxCenter = hx0 + halfW * 0.5 + (halfIdx === 0 ? 0.6 : -0.6);
              const isHitNow = (activeHitKey === v.key);
              const isDroneHalf = (activeDroneKey === v.key);

              hitNodes.push({
                shape: 'rect',
                x0: hx0 - 2,
                y0: y0 - 3,
                x1: hx0 + halfW + 2,
                y1: y0 + pillH + 3,
                swaraKey: v.key
              });

              // Paints this half, either at rest or in its in-tune look (see paintNode above)
              const paintHalf = (isHitInTune) => {
                ctx.save();
                ctx.beginPath();
                ctx.rect(hx0 - (halfIdx === 0 ? 5 : 0), y0 - 5, halfW + 5, pillH + 10);
                ctx.clip();

                if (isHitInTune || isDroneHalf) {
                  traceRoundedStadiumPath(ctx, x0 - 2.5, y0 - 2.5, pillW + 5, pillH + 5, pillR + 2.5);
                  ctx.fillStyle = isHitInTune
                    ? (isLight ? 'rgba(21, 111, 75, 0.20)' : 'rgba(77, 212, 154, 0.24)')
                    : droneHaloFill;
                  ctx.fill();
                }

                // Fill each clipped half independently so the unused variant stays visually recessed
                fullStadiumPath();
                ctx.fillStyle = (v.inRaga || isDroneHalf) ? cardSurface : inactiveFill;
                ctx.fill();

                if (isHitInTune || isDroneHalf || (v.inRaga && diffSeq && (v.inAro !== v.inAva))) {
                  fullStadiumPath();
                  ctx.fillStyle = isHitInTune
                    ? (isLight ? 'rgba(21, 111, 75, 0.16)' : 'rgba(77, 212, 154, 0.24)')
                    : (isDroneHalf
                        ? droneTintFill
                        : (v.inAro && !v.inAva ? aroFill : avaFill));
                  ctx.fill();
                }

                if (isHitInTune || isDroneHalf) {
                  fullStadiumPath();
                  ctx.strokeStyle = isHitInTune ? jadeColor : brassFill;
                  ctx.lineWidth = 2.0;
                  ctx.stroke();
                } else {
                  strokeVariantRim(fullStadiumPath, v);
                }
                ctx.restore();

                ctx.font = (v.inRaga || isDroneHalf)
                  ? `700 ${Math.round(9.4 * sf * nodeShrink * 10) / 10}px ${uiFont}`
                  : `500 ${Math.round(8.2 * sf * nodeShrink * 10) / 10}px ${uiFont}`;

                ctx.fillStyle = isHitInTune
                  ? jadeColor
                  : (isDroneHalf
                      ? brassFill
                      : (v.inRaga
                          ? (isLight ? '#1F1711' : '#F5ECE2')
                          : (isLight ? 'rgba(92, 79, 67, 0.56)' : 'rgba(190, 176, 162, 0.60)')));

                ctx.fillText(getSwaraVariant(v.key), hxCenter, ny + 0.5);
              };

              paintHalf(isHitNow);
              const trailGlow = isHitNow ? 0 : (trailGlowByKey.get(v.key) || 0);
              if (trailGlow > 0) {
                ctx.save();
                ctx.globalAlpha = trailGlow;
                paintHalf(true);
                ctx.restore();
              }
            });

            const activeSplitVar = (s.variants[0].inRaga !== s.variants[1].inRaga)
              ? (s.variants[0].inRaga ? s.variants[0] : s.variants[1])
              : null;
            const divColor = activeSplitVar
              ? (diffSeq && activeSplitVar.inAro && !activeSplitVar.inAva
                  ? aroStroke
                  : (diffSeq && !activeSplitVar.inAro && activeSplitVar.inAva ? avaStroke : commonRim))
              : (isLight ? 'rgba(56, 40, 26, 0.20)' : 'rgba(242, 224, 202, 0.22)');
            ctx.beginPath();
            ctx.moveTo(nx, y0 + 0.6);
            ctx.lineTo(nx, y0 + pillH - 0.6);
            ctx.strokeStyle = divColor;
            ctx.lineWidth = activeSplitVar ? 1.3 : 1.0;
            ctx.stroke();
          }
        });

        state.clockHitNodes = hitNodes;

        // Layer 6a: Note trail on the pitch orbit (see stepClockTrail). Each of the last few notes
        // leaves a bead where the pitch rested and an arc over what it swept: its gamakam, or its
        // slide into the next note. Oldest first, so that the newer ones are painted on top.
        if (trailNotes.length > 0) {
          ctx.save();
          ctx.lineCap = 'round';
          for (let i = trailNotes.length - 1; i >= 0; i--) {
            const n = trailNotes[i];
            const noteAlpha = getClockTrailNoteAlpha(n, nowMs);
            if (noteAlpha < 0.02) continue;
            const meanDev = Math.abs(n.devSum / n.devN);
            const noteColor = meanDev <= tol ? jadeColor : (meanDev <= tol * 1.85 ? ochreColor : terraColor);

            // A past note is drawn smaller as well as fainter: its bead, and its arc a little thinner
            const noteSize = getClockTrailNoteSize(n);
            if (n.hi - n.lo > 0.02) {
              ctx.globalAlpha = noteAlpha * CLOCK_TRAIL_ARC_STRENGTH;
              ctx.beginPath();
              ctx.arc(cx, cy, rPitch, n.slotAng + n.lo, n.slotAng + n.hi);
              ctx.strokeStyle = noteColor;
              ctx.lineWidth = 2.6 * (0.55 + 0.45 * noteSize);
              ctx.stroke();
            }
            if (i > 0 || trailHeadBead) {
              const restAng = n.slotAng + n.restSum / n.restN;
              ctx.globalAlpha = noteAlpha;
              ctx.beginPath();
              ctx.arc(cx + Math.cos(restAng) * rPitch, cy + Math.sin(restAng) * rPitch,
                pitchBeadR * noteSize, 0, Math.PI * 2);
              ctx.fillStyle = noteColor;
              ctx.fill();
            }
          }
          ctx.restore();
        }

        // Layer 6: Instant-Jump Live Pitch Jewel + Cent-Error Arc orbiting outside the Swara Chakram (no rotating hand)
        if (isLiveActive && state.clockSmoothedAngleRad !== null) {
          const liveAng = state.clockSmoothedAngleRad;
          const tgtAng = typeof lp.targetAngleRad === 'number' ? lp.targetAngleRad : liveAng;
          const dAng = Math.atan2(Math.sin(liveAng - tgtAng), Math.cos(liveAng - tgtAng));

          // 6a. Directional cent-error arc along outer pitch orbit rPitch (visible when off center)
          if (Math.abs(dAng) > 0.012 && Math.abs(dAng) < Math.PI * 0.45) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, rPitch, tgtAng, tgtAng + dAng, dAng < 0);
            ctx.strokeStyle = liveColor;
            ctx.lineWidth = 2.6;
            ctx.lineCap = 'round';
            ctx.stroke();
            ctx.restore();
          }

          // 6b. Inward radial pointer tick + instant-jump jewel bead on outer orbit rPitch
          const bx = cx + Math.cos(liveAng) * rPitch;
          const by = cy + Math.sin(liveAng) * rPitch;
          const tipR = Math.max(rEnv - 0.8 * sf, rPitch - 6.2 * sf);
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(cx + Math.cos(liveAng) * tipR, cy + Math.sin(liveAng) * tipR);
          ctx.strokeStyle = liveColor;
          ctx.lineWidth = 1.9;
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(bx, by, pitchBeadR, 0, Math.PI * 2);
          ctx.fillStyle = liveColor;
          ctx.fill();
          ctx.lineWidth = 1.9;
          ctx.strokeStyle = wellFill;
          ctx.stroke();
          ctx.restore();
        }

        ctx.restore();
      }

      /** Returns target Hz for tapping a Swara Clock node, preserving detected song tuning for Sa in Detective mode. */
      /**
       * The Sa (Hz) that tones of the dial are played on while a song is being identified: the
       * dial's Sa at the tuning of the song. Null otherwise (the selected sruthi as it is).
       */
      function getClockToneSaHz() {
        const rd = state.ragaDetect;
        if (rd && (rd.isOpen || rd.isRunning || isRecordSessionActive()) && (rd.chroma12Absolute || rd.isRunning)) {
          return getClockDialScale().freq3 * Math.pow(2, (rd.tuningOffsetCents || 0) / 1200);
        }
        return null;
      }

      function getClockNodeTargetHz(swaraKey) {
        const tunedSa = getClockToneSaHz();
        if (!tunedSa) return getSwaraTargetHz(swaraKey);
        if (swaraKey === 'S') return tunedSa;
        return tunedSa * Math.pow(2, getSwaraCentsFromSa(swaraKey) / 1200);
      }

      function clientToClockPoint(clientX, clientY) {
        const canvas = document.getElementById('swaraClockCanvas');
        if (!canvas) return null;
        const rect = canvas.getBoundingClientRect();
        // Hit geometry is stored in the dial's design pixels (see getClockZoom)
        const zoom = state.clockZoom || 1;
        return { x: (clientX - rect.left) / zoom, y: (clientY - rect.top) / zoom };
      }

      // Interactive hover / press on all 16 swara nodes / split capsule halves of the Swara Clock
      function findClockNodeAtClientPoint(clientX, clientY) {
        if (!state.clockHitNodes || state.clockHitNodes.length === 0) return null;
        const pt = clientToClockPoint(clientX, clientY);
        if (!pt) return null;
        const { x, y } = pt;
        for (let i = 0; i < state.clockHitNodes.length; i++) {
          const n = state.clockHitNodes[i];
          if (n.shape === 'rect') {
            if (x >= n.x0 && x <= n.x1 && y >= n.y0 && y <= n.y1) {
              return n;
            }
          } else {
            const dx = x - n.x;
            const dy = y - n.y;
            if (dx * dx + dy * dy <= n.r * n.r) {
              return n;
            }
          }
        }
        return null;
      }

      const swaraClockCanvasEl = document.getElementById('swaraClockCanvas');
      if (swaraClockCanvasEl) {
        // Clicking any swara on the dial toggles a single-note Tambura drone on that note alone.
        // Touching a node prevents page scroll; touching elsewhere on the dial scrolls normally.
        swaraClockCanvasEl.addEventListener('touchstart', (e) => {
          const touch = e.touches[0];
          if (touch && findClockNodeAtClientPoint(touch.clientX, touch.clientY)) {
            e.preventDefault();
          }
        }, { passive: false });

        swaraClockCanvasEl.addEventListener('pointermove', (e) => {
          if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
            const hit = findClockNodeAtClientPoint(e.clientX, e.clientY);
            swaraClockCanvasEl.style.cursor = hit ? 'pointer' : '';
          }
        });

        swaraClockCanvasEl.addEventListener('pointerleave', () => {
          swaraClockCanvasEl.style.cursor = '';
        });

        swaraClockCanvasEl.addEventListener('pointerdown', (e) => {
          const hit = findClockNodeAtClientPoint(e.clientX, e.clientY);
          if (!hit) return;
          e.preventDefault();
          stopPhraseAudition();
          stopSequencePreview(true);
          tapeStopPlayback();
          stopSustainedSwaraTone();
          if (state.isDroneOn && state.droneNoteKey === hit.swaraKey) {
            stopTamburaDrone();
            return;
          }
          if (state.transportState === 'recording' && state.ragaDetect.sourceMode === 'mic' && !state.ragaDetect.startedOnSelection) {
            transportPause();
          }
          startTamburaDrone(hit.swaraKey);
        });
      }

      // =========================================================================
      // 11. ACOUSTIC SELF-CALIBRATION (സ & പ PLAYBACK + LOOPBACK LISTENING)
      // =========================================================================

      function ensureCalibrationAnalyser() {
        const ctx = ensureAudioContext();
        if (!state.calibAnalyser) {
          state.calibAnalyser = ctx.createAnalyser();
          state.calibAnalyser.fftSize = 4096;
          state.calibAnalyser.smoothingTimeConstant = 0.0;
          state.calibBuf = new Float32Array(state.calibAnalyser.fftSize);
        }
        return state.calibAnalyser;
      }

      function playCalibrationTone(freqHz, durationSec) {
        const ctx = ensureAudioContext();
        const calibAnalyser = ensureCalibrationAnalyser();
        const now = ctx.currentTime;

        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, now);
        master.gain.exponentialRampToValueAtTime(0.24, now + 0.04);
        master.gain.setValueAtTime(0.24, now + Math.max(0.08, durationSec - 0.08));
        master.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

        const osc1 = ctx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(freqHz, now);
        const g1 = ctx.createGain();
        g1.gain.value = 0.85;
        osc1.connect(g1);
        g1.connect(master);

        const osc2 = ctx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(freqHz * 2, now);
        const g2 = ctx.createGain();
        g2.gain.value = 0.12;
        osc2.connect(g2);
        g2.connect(master);

        master.connect(ctx.destination);
        master.connect(calibAnalyser);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + durationSec + 0.03);
        osc2.stop(now + durationSec + 0.03);
      }

      function computeMedian(arr) {
        if (!arr || arr.length === 0) return null;
        const sorted = [...arr].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
      }

      async function startSelfCalibration() {
        const drawer = document.getElementById('calibrationDrawer');
        const btn = document.getElementById('btnSelfCalibrate');
        drawer.classList.add('open');

        if (state.isCalibrating) {
          state.isCalibrating = false;
          btn.classList.remove('calibrating');
          return;
        }

        ensureAudioContext();
        ensureCalibrationAnalyser();

        if (state.isListening && state.micStream) {
          const track = state.micStream.getAudioTracks()[0];
          if (track && track.applyConstraints) {
            try {
              await track.applyConstraints({
                echoCancellation: false,
                noiseSuppression: false,
                autoGainControl: false
              });
            } catch (_) {}
          }
        }

        const saExpectedHz = getSwaraTargetHz('S');
        const paExpectedHz = getSwaraTargetHz('P');

        state.isCalibrating = true;
        state.calibState = 'running';
        state.calibStartTime = performance.now();
        state.calibSamplesSa = [];
        state.calibSamplesPa = [];
        state.calibSaTonePlayed = false;
        state.calibPaTonePlayed = false;
        state.calibUsedMicAcoustic = false;

        btn.classList.add('calibrating');
        const calibLbl = document.getElementById('calibBtnLabel');
        if (calibLbl) calibLbl.textContent = t('tools_calibrate_running');

        document.getElementById('calibStatusText').textContent = t('calib_checking');
        document.getElementById('calibSaExpected').textContent = t('calib_expected', { hz: saExpectedHz.toFixed(2) });
        document.getElementById('calibSaMeasured').textContent = t('calib_measured_listen');
        document.getElementById('calibSaBadge').textContent = t('calib_badge_play_sa');
        document.getElementById('calibSaProgress').style.width = '0%';

        document.getElementById('calibPaExpected').textContent = t('calib_expected', { hz: paExpectedHz.toFixed(2) });
        document.getElementById('calibPaMeasured').textContent = t('calib_measured_wait');
        document.getElementById('calibPaBadge').textContent = t('calib_waiting');
        document.getElementById('calibPaProgress').style.width = '0%';
      }

      function renderCalibrationStaticLabels() {
        const calibLbl = document.getElementById('calibBtnLabel');
        if (calibLbl) {
          calibLbl.textContent = state.calibState === 'running'
            ? t('tools_calibrate_running')
            : (state.calibState === 'done' ? t('tools_calibrate_done') : t('tools_calibrate'));
        }
        if (state.calibState === 'idle') {
          const saHz = getSwaraTargetHz('S');
          const paHz = getSwaraTargetHz('P');
          const el = (id) => document.getElementById(id);
          if (el('calibStatusText')) el('calibStatusText').textContent = t('calib_ready');
          if (el('calibSaExpected')) el('calibSaExpected').textContent = t('calib_expected', { hz: saHz.toFixed(2) });
          if (el('calibSaMeasured')) el('calibSaMeasured').textContent = t('calib_measured_empty');
          if (el('calibPaExpected')) el('calibPaExpected').textContent = t('calib_expected', { hz: paHz.toFixed(2) });
          if (el('calibPaMeasured')) el('calibPaMeasured').textContent = t('calib_measured_empty');
          if (el('calibRatioText')) el('calibRatioText').textContent = t('calib_ratio_text', { ratio: '1.5000' });
          if (el('calibOffsetText')) el('calibOffsetText').textContent = t('calib_offset_text', { offset: '+0.0' });
        }
      }

      function sampleCalibrationPitch(expectedHz) {
        let detected = null;
        if (state.isListening && state.analyser && state.timeDomainBuf) {
          state.analyser.getFloatTimeDomainData(state.timeDomainBuf);
          const micPitch = detectPitchYIN(state.timeDomainBuf, state.audioCtx.sampleRate);
          if (micPitch && micPitch.clarity >= 0.68) {
            const centsDiff = Math.abs(1200 * Math.log2(micPitch.frequency / expectedHz));
            if (centsDiff < 160) {
              detected = micPitch;
              state.calibUsedMicAcoustic = true;
            }
          }
        }
        if (!detected && state.calibAnalyser && state.calibBuf) {
          state.calibAnalyser.getFloatTimeDomainData(state.calibBuf);
          const loopPitch = detectPitchYIN(state.calibBuf, state.audioCtx.sampleRate);
          if (loopPitch && loopPitch.clarity >= 0.70) {
            const centsDiff = Math.abs(1200 * Math.log2(loopPitch.frequency / expectedHz));
            if (centsDiff < 160) {
              detected = loopPitch;
            }
          }
        }
        return detected;
      }

      function stepSelfCalibration(nowMs, dtSec) {
        if (!state.isCalibrating) return;

        const elapsed = nowMs - state.calibStartTime;
        const saExpectedHz = getSwaraTargetHz('S');
        const paExpectedHz = getSwaraTargetHz('P');

        if (elapsed < 1350) {
          if (!state.calibSaTonePlayed) {
            state.calibSaTonePlayed = true;
            playCalibrationTone(saExpectedHz, 1.30);
          }
          const pct = Math.min(100, (elapsed / 1300) * 100);
          document.getElementById('calibSaProgress').style.width = `${pct.toFixed(1)}%`;

          if (elapsed > 140 && elapsed < 1260) {
            const det = sampleCalibrationPitch(saExpectedHz);
            if (det) {
              state.calibSamplesSa.push(det.frequency);
              const medSa = computeMedian(state.calibSamplesSa);
              const errCents = 1200 * Math.log2(medSa / saExpectedHz);
              const sign = errCents >= 0 ? '+' : '';
              document.getElementById('calibSaMeasured').textContent = t('calib_measured_val', { hz: medSa.toFixed(2), err: `${sign}${errCents.toFixed(1)}` });
              processDetectedPitch(det.frequency, det.clarity, dtSec, nowMs, true);
            }
          }
          return;
        }

        if (elapsed < 2750) {
          if (!state.calibPaTonePlayed) {
            state.calibPaTonePlayed = true;
            const medSa = computeMedian(state.calibSamplesSa) || saExpectedHz;
            const saErr = 1200 * Math.log2(medSa / saExpectedHz);
            const saSign = saErr >= 0 ? '+' : '';
            document.getElementById('calibSaProgress').style.width = '100%';
            document.getElementById('calibSaBadge').textContent = t('calib_badge_ok_sa');
            document.getElementById('calibSaMeasured').textContent = t('calib_measured_val', { hz: medSa.toFixed(2), err: `${saSign}${saErr.toFixed(1)}` });

            document.getElementById('calibPaBadge').textContent = t('calib_badge_play_pa');
            playCalibrationTone(paExpectedHz, 1.30);
          }

          const paElapsed = elapsed - 1400;
          const pct = Math.max(0, Math.min(100, (paElapsed / 1300) * 100));
          document.getElementById('calibPaProgress').style.width = `${pct.toFixed(1)}%`;

          if (elapsed > 1540 && elapsed < 2680) {
            const det = sampleCalibrationPitch(paExpectedHz);
            if (det) {
              state.calibSamplesPa.push(det.frequency);
              const medPa = computeMedian(state.calibSamplesPa);
              const errCents = 1200 * Math.log2(medPa / paExpectedHz);
              const sign = errCents >= 0 ? '+' : '';
              document.getElementById('calibPaMeasured').textContent = t('calib_measured_val', { hz: medPa.toFixed(2), err: `${sign}${errCents.toFixed(1)}` });
              processDetectedPitch(det.frequency, det.clarity, dtSec, nowMs, true);
            }
          }
          return;
        }

        state.isCalibrating = false;
        state.calibState = 'done';
        const medSa = computeMedian(state.calibSamplesSa) || saExpectedHz;
        const medPa = computeMedian(state.calibSamplesPa) || paExpectedHz;

        const saErrCents = 1200 * Math.log2(medSa / saExpectedHz);
        const paErrCents = 1200 * Math.log2(medPa / paExpectedHz);
        const meanDriftCents = (saErrCents + paErrCents) * 0.5;

        const appliedOffset = Math.max(-45, Math.min(45, -meanDriftCents));
        state.calibrationOffsetCents = Math.abs(appliedOffset) < 0.05 ? 0 : appliedOffset;

        const paSign = paErrCents >= 0 ? '+' : '';
        document.getElementById('calibPaProgress').style.width = '100%';
        document.getElementById('calibPaBadge').textContent = t('calib_badge_ok_pa');
        document.getElementById('calibPaMeasured').textContent = t('calib_measured_val', { hz: medPa.toFixed(2), err: `${paSign}${paErrCents.toFixed(1)}` });

        const measuredRatio = medPa / medSa;
        const offsetSign = state.calibrationOffsetCents >= 0 ? '+' : '';
        document.getElementById('calibResultBadge').textContent = `${offsetSign}${state.calibrationOffsetCents.toFixed(1)}¢`;
        document.getElementById('calibRatioText').textContent = t('calib_ratio_text', { ratio: measuredRatio.toFixed(4) });
        document.getElementById('calibOffsetText').textContent = t('calib_offset_applied', { offset: `${offsetSign}${state.calibrationOffsetCents.toFixed(2)}` });
        document.getElementById('calibStatusText').textContent = t('calib_verified');

        const btn = document.getElementById('btnSelfCalibrate');
        if (btn) btn.classList.remove('calibrating');
        const calibLbl = document.getElementById('calibBtnLabel');
        if (calibLbl) calibLbl.textContent = t('tools_calibrate_done');
        updateExpectedNoteDisplay();
      }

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
      // =========================================================================
      // 11C. HIGH-RESOLUTION PHASE-GRID CARNATIC THALA & TEMPO DETECTOR (V3)
      //      - Onset flux from 64 ms spectra every 30 ms (supplied by the detector front end)
      //      - 120-bin high-res circular Gaussian phase correlation (sharply separates
      //        Misra Chapu 3/7=0.429 & 5/7=0.714 from Roopaka 1/3=0.333 & 2/3=0.667!)
      //      - Metric Pulse-Grid Sharpness (on-beat vs half-beat valley contrast)
      //      - Temporal EMA posterior accumulation + lock hysteresis (zero flickering!)
      // =========================================================================

      const THALA_PHASE_BINS = 120;

      function buildHighResPhaseTemplate(weights, sigmaBins = 2.8) {
        const P = THALA_PHASE_BINS;
        const M = weights.length;
        const prof = new Float64Array(P);
        for (let b = 0; b < M; b++) {
          const w = weights[b];
          const center = (b / M) * P;
          for (let i = 0; i < P; i++) {
            let d = Math.abs(i - center);
            if (d > P * 0.5) d = P - d;
            prof[i] += w * Math.exp(-0.5 * (d / sigmaBins) * (d / sigmaBins));
          }
        }
        let mean = 0;
        for (let i = 0; i < P; i++) mean += prof[i];
        mean /= P;
        let normSq = 0;
        for (let i = 0; i < P; i++) {
          prof[i] -= mean;
          normSq += prof[i] * prof[i];
        }
        const norm = Math.sqrt(Math.max(1e-12, normSq));
        for (let i = 0; i < P; i++) prof[i] /= norm;
        return prof;
      }

      const CARNATIC_THALAS = [
        {
          id: 'adi',
          name: 'ആദി താളം',
          shortLabel: 'ആദി താളം (4+2+2)',
          cycleBeats: 8,
          altCycleBeats: 4,
          template: [1.0, 0.20, 0.50, 0.20, 0.84, 0.20, 0.72, 0.20],
          altTemplate: [1.0, 0.24, 0.68, 0.24],
          dotTypes: ['samam', 'off', 'off', 'off', 'accent', 'off', 'accent', 'off'],
          minCycleSec: 1.65,
          maxCycleSec: 6.4,
          prior: 0.032
        },
        {
          id: 'roopaka',
          name: 'രൂപക താളം',
          shortLabel: 'രൂപക താളം (3 / 6)',
          cycleBeats: 6,
          altCycleBeats: 3,
          template: [1.0, 0.20, 0.54, 0.78, 0.20, 0.48],
          altTemplate: [1.0, 0.34, 0.52],
          dotTypes: ['samam', 'off', 'accent', 'off', 'off', 'off'],
          minCycleSec: 1.45,
          maxCycleSec: 4.8,
          prior: 0.018
        },
        {
          id: 'misra_chapu',
          name: 'മിശ്ര ചാപ്പ്',
          shortLabel: 'മിശ്ര ചാപ്പ് (3+2+2)',
          cycleBeats: 7,
          altCycleBeats: 7,
          // Unmistakable 3 + 2 + 2 accents on pulses 0, 3, 5 (phases 0.000, 0.429, 0.714)
          template: [1.0, 0.16, 0.16, 0.88, 0.16, 0.82, 0.16],
          altTemplate: [1.0, 0.24, 0.20, 0.90, 0.20, 0.84, 0.20],
          dotTypes: ['samam', 'off', 'off', 'accent', 'off', 'accent', 'off'],
          minCycleSec: 1.30,
          maxCycleSec: 4.4,
          prior: 0.018
        },
        {
          id: 'khanda_chapu',
          name: 'ഖണ്ഡ ചാപ്പ്',
          shortLabel: 'ഖണ്ഡ ചാപ്പ് (2+3)',
          cycleBeats: 5,
          altCycleBeats: 5,
          // Unmistakable 2 + 3 accents on pulses 0, 2 (phases 0.000, 0.400)
          template: [1.0, 0.16, 0.90, 0.18, 0.22],
          altTemplate: [1.0, 0.22, 0.90, 0.24, 0.26],
          dotTypes: ['samam', 'off', 'accent', 'off', 'off'],
          minCycleSec: 1.0,
          maxCycleSec: 3.3,
          prior: 0.012
        }
      ].map(th => ({
        ...th,
        hiResTemplate: buildHighResPhaseTemplate(th.template, 2.7),
        hiResAltTemplate: buildHighResPhaseTemplate(th.altTemplate, 2.7)
      }));

      /**
       * Accumulates multi-band positive half-wave log-spectral flux for rhythmic onset tracking:
       * - Low band (45 Hz to 240 Hz): bass drum / thoppi / samam downbeat
       * - High band (1200 Hz to 5500 Hz): tabla / mridangam sharp strokes / hi-hat / matra ticks
       */
      function ingestThalaFluxFrame(fullMag, sampleRate, fftSize, frameDtSec) {
        const rd = state.ragaDetect;
        const binHz = sampleRate / fftSize;
        const numBins = fullMag.length;

        const loA = Math.max(1, Math.floor(45 / binHz));
        const loB = Math.min(numBins - 1, Math.ceil(240 / binHz));
        const hiA = Math.max(loB + 1, Math.floor(1200 / binHz));
        const hiB = Math.min(numBins - 1, Math.ceil(5500 / binHz));
        const loLen = Math.max(1, loB - loA + 1);
        const hiLen = Math.max(1, hiB - hiA + 1);

        if (!rd.prevLogLow || rd.prevLogLow.length !== loLen || rd.prevLogHigh.length !== hiLen) {
          rd.prevLogLow = new Float32Array(loLen);
          rd.prevLogHigh = new Float32Array(hiLen);
          for (let k = 0; k < loLen; k++) rd.prevLogLow[k] = Math.log(1 + 50 * fullMag[loA + k]);
          for (let k = 0; k < hiLen; k++) rd.prevLogHigh[k] = Math.log(1 + 50 * fullMag[hiA + k]);
          rd.thalaFrameDtSec = frameDtSec;
          return;
        }

        let lowFlux = 0;
        for (let k = 0; k < loLen; k++) {
          const cur = Math.log(1 + 50 * fullMag[loA + k]);
          const diff = cur - rd.prevLogLow[k];
          if (diff > 0) lowFlux += diff;
          rd.prevLogLow[k] = cur;
        }
        let highFlux = 0;
        for (let k = 0; k < hiLen; k++) {
          const cur = Math.log(1 + 50 * fullMag[hiA + k]);
          const diff = cur - rd.prevLogHigh[k];
          if (diff > 0) highFlux += diff;
          rd.prevLogHigh[k] = cur;
        }

        rd.thalaLowFlux.push(lowFlux / loLen);
        rd.thalaHighFlux.push(highFlux / hiLen);
        rd.thalaFrameDtSec = rd.thalaFrameDtSec * 0.92 + frameDtSec * 0.08;

        // Rolling 30-second window (~900 frames at 30 Hz)
        const maxFrames = Math.min(1100, Math.max(560, Math.round(30.0 / Math.max(0.02, rd.thalaFrameDtSec))));
        if (rd.thalaLowFlux.length > maxFrames) {
          rd.thalaLowFlux.shift();
          rd.thalaHighFlux.shift();
        }
      }

      function computeThalaResult(applyHysteresis = true) {
        const rd = state.ragaDetect;
        const N = rd.thalaLowFlux.length;
        const dt = Math.max(0.018, Math.min(0.10, rd.thalaFrameDtSec || 0.035));
        if (N < Math.round(4.0 / dt)) {
          rd.thalaResult = null;
          return null;
        }

        // 1. Adaptive local mean subtraction + z-score normalization of low & high onset bands
        const normBand = (arr) => {
          const out = new Float64Array(N);
          const winR = Math.max(3, Math.round(0.24 / dt));
          let sumSq = 0;
          for (let i = 0; i < N; i++) {
            const lo = Math.max(0, i - winR);
            const hi = Math.min(N - 1, i + winR);
            let m = 0;
            for (let j = lo; j <= hi; j++) m += arr[j];
            m /= (hi - lo + 1);
            const v = Math.max(0, arr[i] - m * 1.10);
            out[i] = v;
            sumSq += v * v;
          }
          const rms = Math.sqrt(sumSq / N);
          if (rms > 1e-9) {
            for (let i = 0; i < N; i++) out[i] /= rms;
          }
          return { vec: out, rms };
        };

        const lowN = normBand(rd.thalaLowFlux);
        const highN = normBand(rd.thalaHighFlux);
        if (lowN.rms < 1e-6 && highN.rms < 1e-6) {
          rd.thalaResult = { id: 'free', name: 'ഫ്രീ ടെമ്പോ', shortLabel: 'ഫ്രീ ടെമ്പോ', bpm: 0, confidence: 0, dotTypes: [] };
          return rd.thalaResult;
        }

        const rawOdf = new Float64Array(N);
        for (let i = 0; i < N; i++) {
          rawOdf[i] = 0.54 * lowN.vec[i] + 0.46 * highN.vec[i];
        }

        // Anti-aliasing 3-tap pulse smoothing ([0.25, 0.50, 0.25] = +-32ms) prevents half-frame
        // lag quantization & human +-15ms tabla jitter from splitting true cycle peaks in half!
        const odf = new Float64Array(N);
        const lowSm = new Float64Array(N);
        for (let i = 0; i < N; i++) {
          const im = i > 0 ? i - 1 : 0;
          const ip = i + 1 < N ? i + 1 : N - 1;
          odf[i] = 0.25 * rawOdf[im] + 0.50 * rawOdf[i] + 0.25 * rawOdf[ip];
          lowSm[i] = 0.25 * lowN.vec[im] + 0.50 * lowN.vec[i] + 0.25 * lowN.vec[ip];
        }

        // 2. Zero-mean Pearson autocorrelation for lags from 0.16s up to 5.4s
        //    (Eliminates the +0.33 non-negative DC bias on smooth non-percussive Alapana!)
        const minLag = Math.max(3, Math.floor(0.16 / dt));
        const maxLag = Math.min(Math.floor(N * 0.62), Math.ceil(5.4 / dt));
        if (maxLag <= minLag + 6) {
          rd.thalaResult = null;
          return null;
        }

        let meanOdf = 0, meanLow = 0;
        for (let i = 0; i < N; i++) { meanOdf += odf[i]; meanLow += lowSm[i]; }
        meanOdf /= N; meanLow /= N;

        const zOdf = new Float64Array(N);
        const zLow = new Float64Array(N);
        let zeroEnergy = 0;
        for (let i = 0; i < N; i++) {
          zOdf[i] = odf[i] - meanOdf;
          zLow[i] = lowSm[i] - meanLow;
          zeroEnergy += zOdf[i] * zOdf[i];
        }
        if (zeroEnergy < 1e-6) {
          rd.thalaResult = { id: 'free', name: 'ഫ്രീ ടെമ്പോ', shortLabel: 'ഫ്രീ ടെമ്പോ', bpm: 0, confidence: 0, dotTypes: [] };
          return rd.thalaResult;
        }

        const acf = new Float64Array(maxLag + 1);
        const lowAcf = new Float64Array(maxLag + 1);
        for (let lag = minLag; lag <= maxLag; lag++) {
          const count = N - lag;
          let dot = 0, e1 = 0, e2 = 0;
          let lDot = 0, lE1 = 0, lE2 = 0;
          for (let i = 0; i < count; i++) {
            const a = zOdf[i], b = zOdf[i + lag];
            dot += a * b;
            e1 += a * a;
            e2 += b * b;
            const la = zLow[i], lb = zLow[i + lag];
            lDot += la * lb;
            lE1 += la * la;
            lE2 += lb * lb;
          }
          acf[lag] = (e1 > 1e-9 && e2 > 1e-9) ? (dot / Math.sqrt(e1 * e2)) : 0;
          lowAcf[lag] = (lE1 > 1e-9 && lE2 > 1e-9) ? (lDot / Math.sqrt(lE1 * lE2)) : 0;
        }

        // Exact fractional linear interpolation (prevents +/-1 frame bleeding of C/3 into 2C/7!)
        const acfExact = (lagFloat) => {
          if (lagFloat < minLag || lagFloat > maxLag) return 0;
          const i0 = Math.floor(lagFloat);
          const i1 = Math.min(maxLag, i0 + 1);
          const f = lagFloat - i0;
          return Math.max(0, acf[i0] * (1 - f) + acf[i1] * f);
        };
        const lowAcfExact = (lagFloat) => {
          if (lagFloat < minLag || lagFloat > maxLag) return 0;
          const i0 = Math.floor(lagFloat);
          const i1 = Math.min(maxLag, i0 + 1);
          const f = lagFloat - i0;
          return Math.max(0, lowAcf[i0] * (1 - f) + lowAcf[i1] * f);
        };

        // 3. Cycle-First Peak Detection with parabolic sub-frame refinement
        const cMin = Math.max(minLag + 2, Math.floor(1.0 / dt));
        const cMax = Math.min(maxLag - 1, Math.ceil(5.4 / dt));
        const cyclePeaks = [];
        for (let lag = cMin; lag <= cMax; lag++) {
          const v = acf[lag];
          if (v < 0.16 || v < acf[lag - 1] || v < acf[lag + 1]) continue;
          const denom = acf[lag - 1] - 2 * v + acf[lag + 1];
          const delta = Math.abs(denom) > 1e-9 ? Math.max(-0.5, Math.min(0.5, 0.5 * (acf[lag - 1] - acf[lag + 1]) / denom)) : 0;
          const exactLag = lag + delta;
          cyclePeaks.push({ lag: exactLag, sec: exactLag * dt, val: v, lowVal: lowAcfExact(exactLag) });
        }

        // Non-percussive Alapana gate: real percussion has crisp impulsive raw ODF spikes + strong Pearson ACF
        let rawPeakCount = 0;
        for (let i = 0; i < N; i++) if (rawOdf[i] > Math.max(1.15, meanOdf * 3.0)) rawPeakCount++;
        const spikeRateHz = rawPeakCount / (N * dt);

        cyclePeaks.sort((a, b) => (b.val + 0.35 * b.lowVal) - (a.val + 0.35 * a.lowVal));
        if (cyclePeaks.length === 0 || cyclePeaks[0].val < 0.24 || spikeRateHz < 0.45) {
          const freeObj = { id: 'free', name: 'ഫ്രീ ടെമ്പോ', shortLabel: 'ഫ്രീ ടെമ്പോ', bpm: 0, confidence: 0, dotTypes: [] };
          rd.thalaResult = freeObj;
          return freeObj;
        }

        // Build high-resolution 120-bin circular phase profile AND preserve unnormalized modulation depth!
        // Folding an M_true-beat song at a coprime fake period M_wrong (e.g. 5 on 7, or 3 on 4) smears
        // Samam evenly across every beat, collapsing accentDepth to ~0 even if unit-normalized corr looks high!
        const buildPhaseProfile = (cycleLagFloat) => {
          const P = THALA_PHASE_BINS;
          const raw = new Float64Array(P);
          const cnt = new Float64Array(P);
          for (let i = 0; i < N; i++) {
            const frac = (i / cycleLagFloat) % 1;
            const pos = frac * P;
            const b0 = Math.floor(pos) % P;
            const b1 = (b0 + 1) % P;
            const f = pos - Math.floor(pos);
            raw[b0] += odf[i] * (1 - f);
            cnt[b0] += (1 - f);
            raw[b1] += odf[i] * f;
            cnt[b1] += f;
          }
          for (let i = 0; i < P; i++) raw[i] = cnt[i] > 1e-6 ? raw[i] / cnt[i] : 0;

          // Smooth lightly (sigma = 2.0 bins = 1.67% of cycle) to absorb tiny human rubato
          const sm = new Float64Array(P);
          const kern = [0.06, 0.15, 0.28, 0.38, 0.28, 0.15, 0.06];
          let mean = 0;
          for (let i = 0; i < P; i++) {
            let acc = 0;
            for (let d = -3; d <= 3; d++) acc += raw[(i + d + P) % P] * kern[d + 3];
            sm[i] = acc;
            mean += acc;
          }
          mean /= P;
          let normSq = 0;
          const zeroMean = new Float64Array(P);
          for (let i = 0; i < P; i++) {
            zeroMean[i] = sm[i] - mean;
            normSq += zeroMean[i] * zeroMean[i];
          }
          const std = Math.sqrt(normSq / P);
          const accentDepth = mean > 1e-6 ? (std / mean) : 0;
          const norm = Math.sqrt(Math.max(1e-12, normSq));
          for (let i = 0; i < P; i++) zeroMean[i] /= norm;
          return { sm, zeroMean, accentDepth, hasVar: normSq > 1e-9 };
        };

        // Fast coarse-to-fine 120-bin circular template correlation
        const correlatePhase = (profObj, tmplUnit) => {
          if (!profObj.hasVar) return { corr: 0, bestShift: 0 };
          const P = THALA_PHASE_BINS;
          const z = profObj.zeroMean;
          let bestCorr = -1;
          let bestShift = 0;
          for (let shift = 0; shift < P; shift += 2) {
            let dot = 0;
            for (let i = 0; i < P; i++) dot += z[(i + shift) % P] * tmplUnit[i];
            if (dot > bestCorr) { bestCorr = dot; bestShift = shift; }
          }
          for (let d = -2; d <= 2; d++) {
            const shift = (bestShift + d + P) % P;
            let dot = 0;
            for (let i = 0; i < P; i++) dot += z[(i + shift) % P] * tmplUnit[i];
            if (dot > bestCorr) { bestCorr = dot; bestShift = shift; }
          }
          return { corr: Math.max(0, bestCorr), bestShift };
        };

        // Metric Pulse-Grid Sharpness: compares mean energy on exact M pulse positions vs half-beat valleys
        const evalGridSharpness = (profSm, bestShift, M) => {
          const P = THALA_PHASE_BINS;
          let onSum = 0, offSum = 0;
          for (let b = 0; b < M; b++) {
            const onIdx = (bestShift + Math.round((b / M) * P)) % P;
            const offIdx = (bestShift + Math.round(((b + 0.5) / M) * P)) % P;
            onSum += profSm[onIdx];
            offSum += profSm[offIdx];
          }
          const denom = onSum + offSum + 1e-9;
          return Math.max(-0.5, Math.min(1.0, (onSum - offSum) / denom));
        };

        // 4. Evaluate top 6 candidate cycles (+ 2x half-cycles) for every Thala class
        const evalCycles = [];
        const addCycle = (lagF, val, lowVal) => {
          const sec = lagF * dt;
          if (sec < 1.0 || sec > 5.4) return;
          if (!evalCycles.some(e => Math.abs(e.lag - lagF) < 1.5)) {
            evalCycles.push({ lag: lagF, sec, val, lowVal });
          }
        };
        cyclePeaks.slice(0, 6).forEach(cp => {
          addCycle(cp.lag, cp.val, cp.lowVal);
          if (cp.lag * 2 <= maxLag) addCycle(cp.lag * 2, acfExact(cp.lag * 2), lowAcfExact(cp.lag * 2));
        });

        const maxCycVal = Math.max(0.26, ...evalCycles.map(e => e.val));
        const maxLowCycVal = Math.max(0.15, ...evalCycles.map(e => e.lowVal));
        const bestPerClass = {};

        for (const cyc of evalCycles) {
          const C = cyc.lag;
          const cycVal = cyc.val;
          const lowCycVal = cyc.lowVal;
          if (cycVal < 0.22) continue;

          // True macro cycle C_true aligns Samam-to-Samam (high cycVal & high lowCycVal)!
          // Reject/penalize fake coprime sub-multiples (like 5*Tp on 7-beat Misra or 3*Tp on 4-beat Adi!)
          const relCycStrength = cycVal / maxCycVal;
          const relLowStrength = lowCycVal / maxLowCycVal;
          const cycleDominancePen = relCycStrength < 0.78 ? (0.78 - relCycStrength) * 0.85 : 0;

          const prof = buildPhaseProfile(C);
          const depthFactor = Math.min(1.0, prof.accentDepth / 0.65);

          // Exact fractional internal ACF fingerprints (zero +/-1 neighbor bleed!)
          const h2 = acfExact(C * 0.5);
          const h4 = 0.5 * (acfExact(C * 0.25) + acfExact(C * 0.75));
          const h8 = acfExact(C * 0.125);
          const h3 = 0.5 * (acfExact(C / 3) + acfExact((2 * C) / 3));
          const h6 = acfExact(C / 6);
          const h5 = 0.5 * (acfExact((2 * C) / 5) + acfExact((3 * C) / 5));
          const h7 = 0.25 * (acfExact((2 * C) / 7) + acfExact((3 * C) / 7) + acfExact((4 * C) / 7) + acfExact((5 * C) / 7));

          for (const th of CARNATIC_THALAS) {
            if (cyc.sec < th.minCycleSec || cyc.sec > th.maxCycleSec) continue;

            const mainMatch = correlatePhase(prof, th.hiResTemplate);
            const altMatch = correlatePhase(prof, th.hiResAltTemplate);
            let accentCorr = mainMatch.corr;
            let gridBeats = th.cycleBeats;
            let bestShift = mainMatch.bestShift;
            let usedAlt = false;

            if (th.id === 'adi' && altMatch.corr * 0.96 > accentCorr) {
              accentCorr = altMatch.corr * 0.96;
              gridBeats = 4;
              bestShift = altMatch.bestShift;
              usedAlt = true;
            } else if (th.id === 'roopaka' && altMatch.corr * 0.96 > accentCorr) {
              accentCorr = altMatch.corr * 0.96;
              gridBeats = 3;
              bestShift = altMatch.bestShift;
              usedAlt = true;
            } else if ((th.id === 'misra_chapu' || th.id === 'khanda_chapu') && altMatch.corr > accentCorr) {
              accentCorr = altMatch.corr;
              bestShift = altMatch.bestShift;
            }

            const effAccent = accentCorr * (0.45 + 0.55 * depthFactor);
            const gridSharp = evalGridSharpness(prof.sm, bestShift, gridBeats);
            let subScore = 0;
            let contrast = 0;
            let bpm = Math.round((60 * (usedAlt ? gridBeats : th.cycleBeats)) / cyc.sec);

            if (th.id === 'adi') {
              const quadStrength = Math.min(h2, h4);
              subScore = 0.26 * h2 + 0.54 * h4 + 0.20 * h8;
              contrast = quadStrength - Math.max(h3, h5, h7);
              if (h4 < 0.16) contrast -= 0.26;
              if (bpm > 155) bpm = Math.round(bpm / 2);
              if (bpm < 52) bpm = Math.round(bpm * 2);
            } else if (th.id === 'roopaka') {
              subScore = 0.58 * h3 + 0.24 * h2 + 0.18 * h6;
              contrast = h3 - Math.max(h4, h5, h7);
              if (h3 < 0.16) contrast -= 0.22;
              // Guard against 1.5x Adi alias (3 half-bars of a 4-beat song): 2C/3 is the true duple cycle!
              if (acfExact((2 * C) / 3) > cycVal * 0.82 && lowAcfExact(C * 0.5) < lowAcfExact(C / 3) * 0.35) {
                contrast -= 0.35;
              }
              if (bpm > 155) bpm = Math.round(bpm / 2);
              if (bpm < 52) bpm = Math.round(bpm * 2);
            } else if (th.id === 'misra_chapu') {
              // 7 is prime: high-res 3/7 & 5/7 phase alignment + h7 vs weak h2/h3/h4/h5!
              subScore = h7;
              contrast = h7 - Math.max(h2, h3, h4, h5);
            } else if (th.id === 'khanda_chapu') {
              // 5 is prime: high-res 2/5 phase alignment + h5 vs weak h2/h3/h4/h7!
              subScore = h5;
              contrast = h5 - Math.max(h2, h3, h4, h7);
            }

            const score = 0.36 * cycVal + 0.16 * (lowCycVal * relLowStrength) + 0.20 * subScore
              + 0.34 * effAccent + 0.14 * gridSharp + 0.32 * contrast - cycleDominancePen + th.prior;
            const prev = bestPerClass[th.id];
            if (!prev || score > prev.score) {
              bestPerClass[th.id] = {
                id: th.id,
                name: th.name,
                shortLabel: th.shortLabel,
                dotTypes: th.dotTypes,
                bpm,
                score,
                cycPeak: cycVal,
                accentCorr: effAccent
              };
            }
          }
        }

        const ranked = Object.values(bestPerClass).sort((a, b) => b.score - a.score);
        if (ranked.length === 0 || ranked[0].cycPeak < 0.26 || ranked[0].accentCorr < 0.30) {
          const freeObj = { id: 'free', name: 'ഫ്രീ ടെമ്പോ', shortLabel: 'ഫ്രീ ടെമ്പോ', bpm: 0, confidence: 0, dotTypes: [] };
          rd.thalaResult = freeObj;
          return freeObj;
        }

        let winner = ranked[0];

        // 5. Temporal EMA Evidence Smoothing & Lock Hysteresis for live listening (prevents Roopakam <-> Misra Chapu flicker!)
        if (applyHysteresis && rd.sourceMode !== 'file') {
          if (!rd.thalaVotes) {
            rd.thalaVotes = { adi: 0, roopaka: 0, misra_chapu: 0, khanda_chapu: 0 };
            CARNATIC_THALAS.forEach(th => {
              rd.thalaVotes[th.id] = bestPerClass[th.id] ? Math.max(0, bestPerClass[th.id].score) : 0;
            });
          } else {
            const alpha = 0.25;
            CARNATIC_THALAS.forEach(th => {
              const cur = bestPerClass[th.id] ? Math.max(0, bestPerClass[th.id].score) : 0;
              rd.thalaVotes[th.id] = rd.thalaVotes[th.id] * (1 - alpha) + cur * alpha;
            });
          }

          const voteRanked = CARNATIC_THALAS
            .map(th => ({ id: th.id, vote: rd.thalaVotes[th.id] || 0, obj: bestPerClass[th.id] }))
            .filter(x => x.obj)
            .sort((a, b) => b.vote - a.vote);

          // Wait until ~5.8s (2+ full cycles even for slower 2.9s Misra Chapu / Adi cycles) before locking
          const elapsedThalaSec = N * dt;
          if (voteRanked.length > 0) {
            const topVoted = voteRanked[0];
            if (elapsedThalaSec < 5.8 || !rd.lockedThalaId || !bestPerClass[rd.lockedThalaId]) {
              rd.lockedThalaId = topVoted.id;
              rd.thalaSwitchCandidate = null;
              rd.thalaSwitchStreak = 0;
            } else if (topVoted.id === rd.lockedThalaId) {
              rd.thalaSwitchCandidate = null;
              rd.thalaSwitchStreak = 0;
            } else {
              const lockedVote = rd.thalaVotes[rd.lockedThalaId] || 0;
              if (topVoted.vote > lockedVote + 0.065) {
                if (rd.thalaSwitchCandidate === topVoted.id) {
                  rd.thalaSwitchStreak++;
                } else {
                  rd.thalaSwitchCandidate = topVoted.id;
                  rd.thalaSwitchStreak = 1;
                }
                if (rd.thalaSwitchStreak >= 3) {
                  rd.lockedThalaId = topVoted.id;
                  rd.thalaSwitchCandidate = null;
                  rd.thalaSwitchStreak = 0;
                }
              } else {
                rd.thalaSwitchCandidate = null;
                rd.thalaSwitchStreak = 0;
              }
            }

            winner = { ...(bestPerClass[rd.lockedThalaId] || topVoted.obj) };
            if (winner.bpm > 0) {
              rd.thalaBpmHistory.push(winner.bpm);
              if (rd.thalaBpmHistory.length > 9) rd.thalaBpmHistory.shift();
              winner.bpm = Math.round(computeMedian(rd.thalaBpmHistory) || winner.bpm);
            }
          }
        }

        winner.confidence = Math.round(Math.max(30, Math.min(98, (winner.score / 1.05) * 95)));
        rd.thalaResult = winner;
        return winner;
      }

      const RD_PILOT_STORAGE_KEY = 'paattu_pilot_session_v5';
      // 30-song Malayalam film pilot queue + 6 non-song controls.
      const RD_PILOT_QUEUE = [
        { group: 'പൈലറ്റ് (30 മലയാളം സിനിമാ ഗാനങ്ങൾ)', items: [
          { title: 'ആരാദ്യം പറയും (മഴവിൽക്കാവടി)', raga: 'മോഹനം' },
          { title: 'അറിവിൻ നിലാവേ', raga: 'മോഹനം' },
          { title: 'രീതിഗൗള മാതൃക ഗാനം', raga: 'രീതിഗൗള' },
          { title: 'കണ്ടു ഞാൻ മിഴികളിൽ (അഭിമന്യു)', raga: 'രീതിഗൗള' },
          { title: 'കരുണ ചെയ്‌വാൻ എന്തു താമസം', raga: 'ശ്രീ' },
          { title: 'കല്പാന്തകാലത്തോളം (എന്റെ ഗ്രാമം)', raga: 'ശ്രീ' },
          { title: 'ശ്രീരാഗമോ തേടുന്നു നീ (പവിത്രം)', raga: 'ഖരഹരപ്രിയ' },
          { title: 'ഉത്തരാ സ്വയംവരം കഥകളി (ഡെയ്ഞ്ചർ ബിസ്കറ്റ്)', raga: 'ഖരഹരപ്രിയ' },
          { title: 'ആവണിതൻ പൂക്കളത്തിൽ', raga: 'ഖരഹരപ്രിയ' },
          { title: 'കണ്ണാടി ആദ്യമായെൻ (സർഗ്ഗം)', raga: 'കല്യാണി' },
          { title: 'രാജഹംസമേ (ചമയം)', raga: 'കല്യാണി' },
          { title: 'വെണ്ണിലാ ചന്ദനക്കിണ്ണം (അഴകിയ രാവണൻ)', raga: 'ആഭേരി' },
          { title: 'അനുരാഗ വിലോചനനായി (നീലത്താമര)', raga: 'ആഭേരി' },
          { title: 'താരം വാൽക്കണ്ണാടി നോക്കി (കേളി)', raga: 'ഹിന്ദോളം' },
          { title: 'പത്മതീർത്ഥമേ ഉണരൂ (ഗായത്രി)', raga: 'ഹിന്ദോളം' },
          { title: 'സംഗീതമേ അമരസല്ലാപമേ (സർഗ്ഗം)', raga: 'മധ്യമാവതി' },
          { title: 'കസ്തൂരി മണക്കുന്നല്ലോ (പിക്നിക്)', raga: 'മധ്യമാവതി' },
          { title: 'ദേവദുന്ദുഭി സാന്ദ്രലയം (എന്നെന്നും കണ്ണേട്ടന്റെ)', raga: 'ശുദ്ധധന്യാസി' },
          { title: 'സൗപർണ്ണികാമൃത വീചികൾ (കിഴക്കുണരും പക്ഷി)', raga: 'ശുദ്ധധന്യാസി' },
          { title: 'സ്വർണ്ണപ്പക്ഷി സ്വർണ്ണപ്പക്ഷി (മഴയെത്തും മുൻപേ)', raga: 'ഹംസധ്വനി' },
          { title: 'അമ്പലപ്പുഴേ ഉണ്ണിക്കണ്ണനോടു നീ (അദ്വൈതം)', raga: 'കാപി' },
          { title: 'തുമ്പി വാ തുമ്പക്കുടത്തിൻ (ഓളങ്ങൾ)', raga: 'ശിവരഞ്ജിനി' },
          { title: 'വന്ദേ മുകുന്ദ ഹരേ (ദേവാസുരം)', raga: 'ഹരികാംബോജി' },
          { title: 'പ്രമദവനം വീണ്ടും (ഹിസ് ഹൈനസ് അബ്ദുള്ള)', raga: 'ജോഗ്' },
          { title: 'അല്ലിയാമ്പൽ കടവിലന്നരയ്ക്കുവെള്ളം (റോസി)', raga: 'ശങ്കരാഭരണം' },
          { title: 'സംഗമം സംഗമം (ത്രിവേണി)', raga: 'ചാരുകേശി' },
          { title: 'കേവല മർത്ത്യഭാഷ കേൾക്കാത്ത (നഖക്ഷതങ്ങൾ)', raga: 'കീരവാണി' },
          { title: 'രാഗേന്ദു കിരണങ്ങൾ (അവൾ വിശ്വസ്തയായിരുന്നു)', raga: 'ദർബാരികാനഡ' },
          { title: 'ശിവകര ഡമരുക ലയമായി (കുടുംബസമേതം)', raga: 'ഷണ്മുഖപ്രിയ' },
          { title: 'ഗോപാംഗനേ ആത്മസഖീ (ഭരതം)', raga: 'ആനന്ദഭൈരവി' }
        ]},
        { group: 'കൺട്രോൾ ടെസ്റ്റുകൾ (6 · പറയാനാവില്ല വരേണ്ടവ)', items: [
          { title: '[Control 1] ശുദ്ധ സ്വരം / Test tone (440 Hz beep)', raga: '(none - cannot_tell)' },
          { title: '[Control 2] സംസാരം / News anchor or dialogue', raga: '(none - cannot_tell)' },
          { title: '[Control 3] കരോക്കെ / Backing-only instrumental (no vocals)', raga: '(none - cannot_tell)' },
          { title: '[Control 4] ദേവസഭാതലം (His Highness Abdulla · Ragamalika)', raga: '(ragamalika)' },
          { title: '[Control 5] സന്തതം സുമശരൻ (Ragamalika)', raga: '(ragamalika)' },
          { title: '[Control 6] ഒരു ദളം മാത്രം / Multi-raga medley (Ragamalika)', raga: '(ragamalika)' }
        ]}
      ];

      function rdLoadPilotSession() {
        try {
          const raw = localStorage.getItem(RD_PILOT_STORAGE_KEY);
          const parsed = raw ? JSON.parse(raw) : [];
          return Array.isArray(parsed) ? parsed : [];
        } catch (_) {
          return [];
        }
      }

      function rdSavePilotSession(list) {
        try {
          localStorage.setItem(RD_PILOT_STORAGE_KEY, JSON.stringify(list));
          return true;
        } catch (err) {
          console.warn('Could not save pilot session to localStorage:', err);
          return false;
        }
      }

      function rdCanonicalRagaName(inputVal) {
        const s = (inputVal || '').trim();
        if (!s) return '';
        if (RAGA_BY_ML_NAME.has(s)) return s;
        const byEn = RAGA_BY_EN_LOWER.get(s.toLowerCase());
        return byEn ? byEn.name : s;
      }

      function rdGetPilotFormMeta() {
        const val = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
        return {
          title: val('rdPilotTitle'),
          expectedRaga: rdCanonicalRagaName(val('rdPilotExpected')),
          earSruthi: val('rdPilotEarSruti'),
          judgment: val('rdPilotJudgment')
        };
      }

      let rdToastTimer = null;
      function rdShowPilotToast(msg) {
        const el = document.getElementById('rdPilotToast');
        if (!el) return;
        el.textContent = msg;
        el.classList.add('visible');
        if (rdToastTimer) clearTimeout(rdToastTimer);
        rdToastTimer = setTimeout(() => { el.classList.remove('visible'); }, 2600);
      }

      function rdPopulatePilotControls() {
        const sel = document.getElementById('rdPilotSelect');
        if (sel) {
          const prevVal = sel.value;
          sel.innerHTML = '';
          const ph = document.createElement('option');
          ph.value = '';
          ph.textContent = t('pilot_select_placeholder');
          sel.appendChild(ph);

          let idx = 0;
          RD_PILOT_QUEUE.forEach((grp, grpIdx) => {
            const og = document.createElement('optgroup');
            og.label = grpIdx === 0 ? t('pilot_group_songs') : t('pilot_group_controls');
            grp.items.forEach(item => {
              const opt = document.createElement('option');
              const flatIdx = idx++;
              opt.value = String(flatIdx);
              const dispTitle = (currentLang === 'en' && RD_PILOT_QUEUE_EN[flatIdx]) ? RD_PILOT_QUEUE_EN[flatIdx] : item.title;
              const rObj = RAGA_BY_ML_NAME.get(item.raga);
              const dispRaga = rObj ? getRagaName(rObj) : item.raga;
              opt.dataset.title = dispTitle;
              opt.dataset.raga = dispRaga;
              opt.dataset.ragaMl = item.raga;
              opt.textContent = `${dispRaga} · ${dispTitle}`;
              og.appendChild(opt);
            });
            sel.appendChild(og);
          });
          if (prevVal) sel.value = prevVal;
        }

        const dl = document.getElementById('rdRagaDatalist');
        if (dl) {
          dl.innerHTML = '';
          CARNATIC_RAGAS.forEach(r => {
            const opt = document.createElement('option');
            opt.value = getRagaName(r);
            dl.appendChild(opt);
          });
        }

        const earSel = document.getElementById('rdPilotEarSruti');
        if (earSel) {
          const prevEar = earSel.value;
          earSel.innerHTML = '';
          const ph = document.createElement('option');
          ph.value = '';
          ph.textContent = t('pilot_ear_placeholder');
          earSel.appendChild(ph);
          SCALES.forEach(sc => {
            const opt = document.createElement('option');
            opt.value = sc.id;
            opt.textContent = `${sc.name} (${getScaleKattai(sc)})`;
            earSel.appendChild(opt);
          });
          if (prevEar) earSel.value = prevEar;
        }
      }

      function rdGetSelectedScalePc() {
        const idx = SCALES.findIndex(s => s.id === state.scaleId);
        return idx >= 0 ? idx : 0;
      }

      function rdGetChromaForTonic(tonicPc) {
        const rd = state.ragaDetect;
        if (!rd) return null;
        const tPc = ((Number(tonicPc) || 0) % 12 + 12) % 12;
        if (rd.chroma12Absolute && rd.chroma12Absolute.length === 12) {
          const out = new Float64Array(12);
          for (let sem = 0; sem < 12; sem++) out[sem] = rd.chroma12Absolute[(tPc + sem) % 12];
          return out;
        }
        if (rd.chroma12Relative && rd.chroma12Relative.length === 12) {
          const detPc = Number.isInteger(rd.detectedTonicPc) ? rd.detectedTonicPc : 0;
          const shift = ((tPc - detPc) % 12 + 12) % 12;
          const out = new Float64Array(12);
          for (let sem = 0; sem < 12; sem++) out[sem] = rd.chroma12Relative[(sem + shift) % 12];
          return out;
        }
        return null;
      }

      const RD_RECENT_KEY = 'paattu_recent_raga_sruthi_v1';
      const RD_RECENT_MAX = 20;

      function rdLoadRecentSelections() {
        try {
          const raw = localStorage.getItem(RD_RECENT_KEY);
          if (!raw) return [];
          const parsed = JSON.parse(raw);
          if (!Array.isArray(parsed)) return [];
          return parsed
            .filter(x => x && CARNATIC_RAGAS.some(r => r.id === x.ragaId) && SCALES.some(s => s.id === x.scaleId))
            .slice(0, RD_RECENT_MAX);
        } catch (_) {
          return [];
        }
      }

      function rdSaveRecentSelections(items) {
        try {
          localStorage.setItem(RD_RECENT_KEY, JSON.stringify((items || []).slice(0, RD_RECENT_MAX)));
        } catch (_) {}
      }

      function rdGetRecentSelections() {
        const rd = state.ragaDetect;
        if (!rd.recentSelections) rd.recentSelections = rdLoadRecentSelections();
        return rd.recentSelections;
      }

      function rdRecordRecentSelection(ragaId, scaleId, source = 'manual') {
        if (!ragaId || !scaleId) return;
        if (!CARNATIC_RAGAS.some(r => r.id === ragaId) || !SCALES.some(s => s.id === scaleId)) return;
        const list = rdGetRecentSelections();
        const now = Date.now();
        const existing = list.find(x => x.ragaId === ragaId && x.scaleId === scaleId);
        if (existing) {
          existing.lastUsedMs = now;
          rdSaveRecentSelections(list);
          return;
        }
        if (source === 'manual' && list.length > 0 && list[0].source === 'manual' && (now - (list[0].createdMs || 0)) < 4000) {
          list[0].ragaId = ragaId;
          list[0].scaleId = scaleId;
          list[0].lastUsedMs = now;
          list[0].createdMs = now;
          rdSaveRecentSelections(list);
          return;
        }
        list.unshift({ ragaId, scaleId, lastUsedMs: now, createdMs: now, source });
        while (list.length > RD_RECENT_MAX) {
          let evictIdx = list.length - 1;
          let oldest = Infinity;
          for (let i = 1; i < list.length; i++) {
            const tm = list[i].lastUsedMs || 0;
            if (tm < oldest) {
              oldest = tm;
              evictIdx = i;
            }
          }
          list.splice(evictIdx, 1);
        }
        rdSaveRecentSelections(list);
      }

      function rdCountRagaMatchForAbsolute(raga, scalePc) {
        const rd = state.ragaDetect;
        if (!rd || !rd.chroma12Absolute || scalePc < 0) return null;
        const keySet = new Set(['S']);
        (raga.arohanam || []).forEach(k => keySet.add(normalizeClockSwaraKey(k)));
        (raga.avarohanam || []).forEach(k => keySet.add(normalizeClockSwaraKey(k)));
        let total = 0;
        let matched = 0;
        CLOCK_12_SLOTS.forEach(def => {
          if (def.keys.some(k => keySet.has(k))) {
            total++;
            if (rd.chroma12Absolute[(scalePc + def.slot) % 12] >= 0.015) matched++;
          }
        });
        return { matched, total };
      }

      function rdClearRowSlot(row) {
        row.hidden = true;
        row._selection = null;
        row._candidate = null;
        row.title = '';
        row.classList.remove('is-applied', 'is-sure', 'is-top');
        ['.rd-cand-name', '.rd-sub-match', '.rd-sub-lineage', '.rd-cand-sruti', '.rd-cand-swaras'].forEach(sel => {
          const el = row.querySelector(sel);
          if (el) { el.textContent = ''; el.title = ''; }
        });
      }

      function rdEnsureCandidateRowElement(isRecent) {
        const row = document.createElement('div');
        row.className = isRecent ? 'rd-cand-row rd-recent-row' : 'rd-cand-row';
        row.setAttribute('role', 'button');
        row.setAttribute('tabindex', '0');

        const rank = document.createElement('span');
        rank.className = 'rd-cand-rank';
        row.appendChild(rank);
        row.insertAdjacentHTML('beforeend',
          '<svg class="raga-glyph" viewBox="0 0 38 38" aria-hidden="true">'
          + '<circle class="rg-ring" cx="19" cy="19" r="14"/><polygon class="rg-shape" points=""/>'
          + '<circle class="rg-sa" cx="19" cy="5" r="2.6"/></svg>');
        const body = document.createElement('div');
        body.className = 'rd-cand-body';

        const line1 = document.createElement('div');
        line1.className = 'rd-cand-line1';
        const name = document.createElement('span');
        name.className = 'rd-cand-name';
        const sruti = document.createElement('span');
        sruti.className = 'rd-cand-sruti';
        line1.appendChild(name);
        line1.appendChild(sruti);

        if (isRecent) {
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'rd-recent-del-btn';
          delBtn.setAttribute('data-i18n-aria', 'rd_recent_del_aria');
          delBtn.setAttribute('aria-label', t('rd_recent_del_aria'));
          delBtn.innerHTML = '<svg class="ic ic-sm" aria-hidden="true"><use href="#ic-close"/></svg>';
          line1.appendChild(delBtn);
        }

        const line2 = document.createElement('div');
        line2.className = 'rd-cand-line2';
        const sub = document.createElement('span');
        sub.className = 'rd-cand-sub';
        sub.innerHTML = '<span class="rd-sub-match"></span><span class="rd-sub-lineage"></span>';
        const swaras = document.createElement('span');
        swaras.className = 'rd-cand-swaras';
        if (isRecent) line2.appendChild(sruti);
        line2.appendChild(sub);
        line2.appendChild(swaras);

        body.appendChild(line1);
        body.appendChild(line2);
        row.appendChild(body);
        return row;
      }

      function rdSetColCountBadge(elId, count) {
        const el = document.getElementById(elId);
        if (!el) return;
        const n = Math.max(0, Number(count) || 0);
        el.textContent = n > 0 ? String(n) : '';
        el.classList.toggle('visible', n > 0);
      }

      function renderRagaDetectorRecentList() {
        const rowsHost = document.getElementById('rdRecentRows');
        const emptyCard = document.getElementById('rdRecentEmptyCard');
        const clearBtn = document.getElementById('btnRdClearRecent');
        if (!rowsHost) return;
        const items = rdGetRecentSelections();
        if (clearBtn) clearBtn.classList.toggle('visible', items.length > 0);
        rdSetColCountBadge('rdRecentCount', items.length);

        const existing = rowsHost.children;
        if (items.length === 0) {
          if (emptyCard) emptyCard.hidden = false;
          for (let i = 0; i < existing.length; i++) rdClearRowSlot(existing[i]);
          return;
        }
        if (emptyCard) emptyCard.hidden = true;

        while (rowsHost.children.length < items.length) {
          rowsHost.appendChild(rdEnsureCandidateRowElement(true));
        }

        const rowTitle = t('rd_row_title');
        const delAria = t('rd_recent_del_aria');
        for (let idx = 0; idx < rowsHost.children.length; idx++) {
          const row = rowsHost.children[idx];
          const item = items[idx];
          const raga = item ? CARNATIC_RAGAS.find(r => r.id === item.ragaId) : null;
          const scaleIdx = item ? SCALES.findIndex(s => s.id === item.scaleId) : -1;
          const scaleObj = scaleIdx >= 0 ? SCALES[scaleIdx] : null;
          if (!raga || !scaleObj) {
            rdClearRowSlot(row);
            continue;
          }
          row.hidden = false;
          row._selection = { ragaId: raga.id, scaleId: scaleObj.id };
          row.title = rowTitle;
          const delBtn = row.querySelector('.rd-recent-del-btn');
          if (delBtn) delBtn.setAttribute('aria-label', delAria);
          const isApplied = !isClockFollowingDetection() && raga.id === state.ragaId && scaleObj.id === state.scaleId;
          row.classList.toggle('is-applied', isApplied);
          setRagaGlyph(row.querySelector('.raga-glyph'), raga);

          const subBase = raga.isMelakarta
            ? t('rd_sub_mela', { num: raga.melaNum })
            : (raga.parentMelaNum ? t('rd_sub_janya', { parent: getParentMelaName(raga), num: raga.parentMelaNum }) : t('rd_sub_janya_plain'));
          const matchInfo = rdCountRagaMatchForAbsolute(raga, scaleIdx);
          const matchTxt = matchInfo ? t('rd_sub_swaras', { matched: matchInfo.matched, total: matchInfo.total }) : '';
          const aroText = formatSwaraSequenceText(raga.arohanam);

          row.querySelector('.rd-cand-rank').textContent = `${idx + 1}`;
          row.querySelector('.rd-cand-name').textContent = getRagaName(raga);
          row.querySelector('.rd-sub-match').textContent = matchTxt;
          row.querySelector('.rd-sub-lineage').textContent = subBase;
          row.querySelector('.rd-cand-sruti').textContent = `${scaleObj.name} · ${getScaleKattaiShort(scaleObj)}`;
          const swEl = row.querySelector('.rd-cand-swaras');
          swEl.textContent = aroText;
          swEl.title = aroText;
        }
      }

      function rdBindCandidateRowSlots() {
        const candHost = document.getElementById('rdCandidatesRows');
        if (candHost && !candHost._slotsBound) {
          candHost._slotsBound = true;
          candHost.addEventListener('click', (e) => {
            const row = e.target && e.target.closest ? e.target.closest('.rd-cand-row') : null;
            if (row && row._candidate) applyDetectedRagaAndSruthi(row._candidate);
          });
          candHost.addEventListener('keydown', (e) => {
            const row = e.target && e.target.closest ? e.target.closest('.rd-cand-row') : null;
            if (!row || !row._candidate) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              applyDetectedRagaAndSruthi(row._candidate);
            }
          });
        }
        const recentHost = document.getElementById('rdRecentRows');
        if (recentHost && !recentHost._slotsBound) {
          recentHost._slotsBound = true;
          const removeRecentItem = (sel) => {
            if (!sel) return;
            const list = rdGetRecentSelections();
            const next = list.filter(x => !(x.ragaId === sel.ragaId && x.scaleId === sel.scaleId));
            state.ragaDetect.recentSelections = next;
            rdSaveRecentSelections(next);
            renderRagaDetectorRecentList();
          };
          recentHost.addEventListener('click', (e) => {
            const delBtn = e.target && e.target.closest ? e.target.closest('.rd-recent-del-btn') : null;
            const row = e.target && e.target.closest ? e.target.closest('.rd-cand-row') : null;
            if (!row || !row._selection) return;
            if (delBtn) {
              e.stopPropagation();
              removeRecentItem(row._selection);
            } else {
              applyRagaAndSruthiChoice(row._selection.ragaId, row._selection.scaleId, { source: 'recent' });
            }
          });
          recentHost.addEventListener('keydown', (e) => {
            if (e.target && e.target.closest && e.target.closest('.rd-recent-del-btn')) return;
            const row = e.target && e.target.closest ? e.target.closest('.rd-cand-row') : null;
            if (!row || !row._selection) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              applyRagaAndSruthiChoice(row._selection.ragaId, row._selection.scaleId, { source: 'recent' });
            } else if (e.key === 'Delete' || e.key === 'Backspace') {
              e.preventDefault();
              removeRecentItem(row._selection);
            }
          });
        }
        const clearBtn = document.getElementById('btnRdClearRecent');
        if (clearBtn && !clearBtn._bound) {
          clearBtn._bound = true;
          clearBtn.addEventListener('click', () => {
            state.ragaDetect.recentSelections = [];
            rdSaveRecentSelections([]);
            renderRagaDetectorRecentList();
          });
        }
      }

      function rdFormatCheckpointEntry(entry) {
        if (!entry) return '–';
        if (entry.state === 'cannot_tell') return t('rd_state_cannot_tell');
        const raw = (entry.top3 && entry.top3[0]) ? entry.top3[0] : '–';
        if (currentLang !== 'en') return raw;
        const m = raw.match(/^(.+)\(([^)]+)\)$/);
        if (!m) return raw;
        const rObj = RAGA_BY_ML_NAME.get(m[1]);
        return rObj ? `${getRagaName(rObj)}(${m[2]})` : raw;
      }

      function rdFindModelForRagaId(ragaId) {
        if (!ragaId) return null;
        const models = rdGetRagaModels();
        for (let i = 0; i < models.length; i++) {
          const m = models[i];
          if (m.raga && m.raga.id === ragaId) return m;
          if (m.aliases && m.aliases.some(a => a.id === ragaId)) return m;
        }
        return null;
      }

      function rdResolveSignatureScope(rd, viewTonicPc) {
        const activeRaga = getActiveRaga();
        if (rd && rd.chosenRagaLocked && activeRaga) {
          const m = rdFindModelForRagaId(activeRaga.id);
          return {
            mode: 'raga',
            label: getRagaName(activeRaga),
            models: m ? [m] : []
          };
        }
        const cands = (rd && rd.candidates && rd.candidates.length > 0) ? rd.candidates : [];
        let matching = cands.filter(c => c.tonicPc === viewTonicPc).slice(0, 6).map(c => c.entry);
        if (matching.length === 0 && cands.length > 0) {
          matching = cands.slice(0, 6).map(c => c.entry);
        }
        if (matching.length === 0 && activeRaga) {
          const fallback = rdFindModelForRagaId(activeRaga.id);
          if (fallback) matching = [fallback];
        }
        return {
          mode: 'sublist',
          label: t('rd_phrases_scope_sublist'),
          models: matching
        };
      }

      function rdFormatPhraseSwaras(phrase) {
        const map = phrase && phrase.swaraBySemitone;
        return (phrase && phrase.pcs ? phrase.pcs : []).map(sw => {
          const mlTok = (map && map[sw]) || RD_DEFAULT_SWARA_LABELS[sw];
          return localizeSwaraToken(mlTok);
        }).join(' ');
      }

      function auditionSignaturePhrase(phrase, tonicPc, chipEl) {
        if (!phrase || !phrase.pcs || phrase.pcs.length === 0) return;
        if (state.phraseAudition.active && state.phraseAudition.chipEl === chipEl) {
          stopPhraseAudition();
          return;
        }
        stopPhraseAudition();
        stopSequencePreview(true);
        tapeStopPlayback();
        if (state.isDroneOn && state.droneNoteKey) {
          stopTamburaDrone();
        }
        if (state.transportState === 'recording' && state.ragaDetect.sourceMode === 'mic') {
          transportPause();
        }
        const rd = state.ragaDetect;
        const scaleObj = SCALES[((Number(tonicPc) || 0) % 12 + 12) % 12] || getSelectedScale();
        const tuneRatio = Math.pow(2, ((rd && rd.tuningOffsetCents) || 0) / 1200);
        const baseSaHz = scaleObj.freq3 * tuneRatio;
        const clockSlots = getActiveClockSlots();

        // Build continuous nearest-octave melody contour so phrases descend/ascend musically
        const rawSemis = [phrase.pcs[0]];
        let curSemi = phrase.pcs[0];
        for (let i = 1; i < phrase.pcs.length; i++) {
          const targetPc = phrase.pcs[i];
          const curPc = ((curSemi % 12) + 12) % 12;
          let step = (targetPc - curPc + 12) % 12;
          if (step > 6) step -= 12;
          curSemi += step;
          rawSemis.push(curSemi);
        }

        const stepMs = 270;
        const pa = state.phraseAudition;
        pa.active = true;
        pa.chipEl = chipEl || null;
        pa.phraseKey = phrase.key;
        pa.pcs = phrase.pcs.slice();
        pa.activeStepIdx = 0;
        if (chipEl) chipEl.classList.add('is-playing');

        rawSemis.forEach((semi, idx) => {
          const tm = setTimeout(() => {
            if (!pa.active) return;
            pa.activeStepIdx = idx;
            const pc = ((semi % 12) + 12) % 12;
            const slot = clockSlots[pc];
            const activeVar = slot && slot.variants ? slot.variants.find(v => v.inRaga) : null;
            const swKey = activeVar ? activeVar.key : (slot ? slot.swaraKey : 'S');
            const freqHz = baseSaHz * Math.pow(2, semi / 12);
            startSustainedSwaraTone(swKey, freqHz, null, idx > 0, baseSaHz);
          }, idx * stepMs);
          pa.timers.push(tm);
        });
        pa.timers.push(setTimeout(() => {
          stopPhraseAudition();
        }, rawSemis.length * stepMs + 220));
      }

      function patchSignaturePhraseChip(chip, p, viewTonicPc, { showOwnerTag = false, highlightMatched = false } = {}) {
        const ownerObj = RAGA_BY_ML_NAME.get(p.primaryRagaName);
        const ownerLoc = ownerObj ? getRagaName(ownerObj) : p.primaryRagaName;
        const swaraText = rdFormatPhraseSwaras(p);
        chip._phrase = p;
        chip._viewTonicPc = viewTonicPc;
        chip.classList.toggle('is-matched', !!(highlightMatched && p.count > 0));
        chip.setAttribute('aria-label', `${swaraText} · ${t('rd_phrase_play_title', { raga: ownerLoc })}`);

        const swSpan = chip.querySelector('.rd-phrase-swaras');
        if (swSpan && swSpan.textContent !== swaraText) swSpan.textContent = swaraText;

        let cntSpan = chip.querySelector('.rd-phrase-count');
        if (p.count > 0) {
          const txt = `×${p.count}`;
          if (!cntSpan) {
            cntSpan = document.createElement('span');
            cntSpan.className = 'rd-phrase-count';
            const ragaRef = chip.querySelector('.rd-phrase-raga');
            chip.insertBefore(cntSpan, ragaRef || null);
          }
          if (cntSpan.textContent !== txt) cntSpan.textContent = txt;
        } else if (cntSpan) {
          cntSpan.remove();
        }

        let ragaSpan = chip.querySelector('.rd-phrase-raga');
        if (showOwnerTag && ownerLoc) {
          if (!ragaSpan) {
            ragaSpan = document.createElement('span');
            ragaSpan.className = 'rd-phrase-raga';
            chip.appendChild(ragaSpan);
          }
          if (ragaSpan.textContent !== ownerLoc) ragaSpan.textContent = ownerLoc;
        } else if (ragaSpan) {
          ragaSpan.remove();
        }
      }

      function buildSignaturePhraseChip(p, viewTonicPc, opts = {}) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'rd-phrase-chip';
        chip.setAttribute('role', 'listitem');
        chip.dataset.phraseKey = p.key;

        const playIc = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        playIc.setAttribute('class', 'ic rd-phrase-play-ic');
        playIc.setAttribute('aria-hidden', 'true');
        playIc.innerHTML = '<use href="#ic-play"/>';
        chip.appendChild(playIc);

        const swSpan = document.createElement('span');
        swSpan.className = 'rd-phrase-swaras';
        chip.appendChild(swSpan);

        patchSignaturePhraseChip(chip, p, viewTonicPc, opts);

        chip.addEventListener('click', () => {
          auditionSignaturePhrase(chip._phrase, chip._viewTonicPc, chip);
        });
        chip.addEventListener('pointerenter', (e) => {
          if (e.pointerType !== 'touch') state.hoveredSancharaKey = p.key;
        });
        chip.addEventListener('focus', () => { state.hoveredSancharaKey = p.key; });
        chip.addEventListener('pointerleave', () => {
          if (state.hoveredSancharaKey === p.key) state.hoveredSancharaKey = null;
        });
        chip.addEventListener('blur', () => {
          if (state.hoveredSancharaKey === p.key) state.hoveredSancharaKey = null;
        });
        return chip;
      }

      function syncSignaturePhraseRail(railEl, phrases, viewTonicPc, opts = {}) {
        const existing = new Map();
        Array.from(railEl.children).forEach(el => {
          const k = el.dataset && el.dataset.phraseKey;
          if (k) existing.set(k, el);
          else el.remove();
        });
        const keep = new Set(phrases.map(p => p.key));
        existing.forEach((el, k) => { if (!keep.has(k)) el.remove(); });
        phrases.forEach((p, idx) => {
          let chip = existing.get(p.key);
          if (chip) {
            patchSignaturePhraseChip(chip, p, viewTonicPc, opts);
          } else {
            chip = buildSignaturePhraseChip(p, viewTonicPc, opts);
          }
          const curAtIdx = railEl.children[idx];
          if (curAtIdx !== chip) railEl.insertBefore(chip, curAtIdx || null);
        });
      }

      function renderRagaDetectorSignaturePhrases(viewTonicPc) {
        const knownBarEl = document.getElementById('rdKnownPhrasesBar');
        const knownScopeEl = document.getElementById('rdKnownPhrasesScope');
        const knownRailEl = document.getElementById('rdKnownPhrasesRail');
        const scopeEl = document.getElementById('rdPhrasesScope');
        const railEl = document.getElementById('rdPhrasesRail');
        if (!railEl) return;
        const rd = state.ragaDetect;

        const activeRaga = getClockDisplayRaga();
        const activeModel = activeRaga ? rdFindModelForRagaId(activeRaga.id) : null;
        const knownPhrases = activeModel ? rdGetRagaKnownSignaturePhrases(rd, viewTonicPc, activeModel) : [];
        if (rd) rd.knownSignaturePhrases = knownPhrases;
        if (knownBarEl && knownRailEl) {
          knownBarEl.hidden = knownPhrases.length === 0;
          if (knownPhrases.length > 0) {
            if (knownScopeEl) knownScopeEl.textContent = t('rd_phrases_scope_raga', { raga: getRagaName(activeRaga) });
            const knownFp = `${currentLang}|${viewTonicPc}|${activeRaga.id}|`
              + knownPhrases.map(p => `${p.key}:${p.count}`).join(',');
            if (knownRailEl.dataset.fp !== knownFp) {
              knownRailEl.dataset.fp = knownFp;
              syncSignaturePhraseRail(knownRailEl, knownPhrases, viewTonicPc, { highlightMatched: true });
            }
          }
        }

        const clearStaleHover = (hitList) => {
          if (
            state.hoveredSancharaKey &&
            !hitList.some(p => p.key === state.hoveredSancharaKey) &&
            !knownPhrases.some(p => p.key === state.hoveredSancharaKey)
          ) {
            state.hoveredSancharaKey = null;
          }
        };

        const hasNotes = !!(rd && rd.notes && rd.notes.length >= 6);
        if (!hasNotes) {
          rd.signatureSubsequences = [];
          clearStaleHover([]);
          if (scopeEl) scopeEl.textContent = '';
          const fpEmpty = `empty:${currentLang}`;
          if (railEl.dataset.fp !== fpEmpty) {
            railEl.dataset.fp = fpEmpty;
            railEl.innerHTML = `<span id="rdPhrasesEmpty" class="rd-phrases-empty">${t('rd_phrases_empty')}</span>`;
          }
          return;
        }

        const scope = rdResolveSignatureScope(rd, viewTonicPc);
        const phrases = rdExtractSignatureSubsequences(rd, viewTonicPc, scope.models, { maxItems: 6 });
        rd.signatureSubsequences = phrases;

        if (scopeEl) {
          const nextScopeTxt = scope.mode === 'raga'
            ? t('rd_phrases_scope_raga', { raga: scope.label })
            : scope.label;
          scopeEl.textContent = nextScopeTxt;
          const dupScope = !!(knownBarEl && !knownBarEl.hidden && knownScopeEl && knownScopeEl.textContent === nextScopeTxt);
          scopeEl.classList.toggle('is-dup', dupScope);
        }

        if (phrases.length === 0) {
          clearStaleHover([]);
          const fpNone = `none:${currentLang}:${viewTonicPc}:${scope.mode}:${scope.label}`;
          if (railEl.dataset.fp !== fpNone) {
            railEl.dataset.fp = fpNone;
            railEl.innerHTML = `<span id="rdPhrasesEmpty" class="rd-phrases-empty">${t('rd_phrases_none_match')}</span>`;
          }
          return;
        }

        clearStaleHover(phrases);
        const showOwnerTag = scope.mode === 'sublist' && scope.models.length > 1;
        const fp = `${currentLang}|${viewTonicPc}|${scope.mode}|${showOwnerTag ? 1 : 0}|`
          + phrases.map(p => `${p.key}:${p.count}:${p.primaryRagaName}`).join(',');
        if (railEl.dataset.fp === fp) return;
        railEl.dataset.fp = fp;
        syncSignaturePhraseRail(railEl, phrases, viewTonicPc, { showOwnerTag });
      }

      function renderRagaDetectorUI() {
        rdBindCandidateRowSlots();
        renderHeardTape();
        const rd = state.ragaDetect;
        const v = rd.verdict || { state: 'cannot_tell', reason: 'listening', candidates: [], rotationPeers: [] };
        const thalaValEl = document.getElementById('rdThalaValue');
        const thalaBeatsEl = document.getElementById('rdThalaBeats');
        const familyBar = document.getElementById('rdFamilyBar');
        const familySwarasEl = document.getElementById('rdFamilySwaras');
        const rotationHintEl = document.getElementById('rdRotationHint');
        const abstainCard = document.getElementById('rdAbstainCard');
        const abstainTitle = document.getElementById('rdAbstainTitle');
        const abstainDesc = document.getElementById('rdAbstainDesc');
        const poolSelect = document.getElementById('rdRagaPool');

        if (poolSelect && poolSelect.value !== (rd.ragaPool || 'film50')) {
          poolSelect.value = rd.ragaPool || 'film50';
        }

        const isRecPaused = state.transportState === 'record_paused' || !!rd.isPaused;
        const autoPauseReason = (rd.isRunning && !isRecPaused && rd.autoPauseReason) ? rd.autoPauseReason : null;
        const captureErrMsg = (!rd.isRunning && rd.captureError) ? rd.captureError : null;
        const autoPauseBanner = document.getElementById('rdAutoPauseBanner');
        const autoPauseText = document.getElementById('rdAutoPauseText');
        if (autoPauseBanner) {
          const showBanner = !!(autoPauseReason || captureErrMsg);
          autoPauseBanner.hidden = !showBanner;
          if (autoPauseReason) autoPauseBanner.dataset.reason = autoPauseReason;
          else if (captureErrMsg) autoPauseBanner.dataset.reason = 'error';
          else delete autoPauseBanner.dataset.reason;
          if (showBanner && autoPauseText) {
            // One short line (it shares the row with its button, also on a phone); the full
            // explanation is the hover title
            const noticeText = autoPauseReason ? t(`rd_autopause_${autoPauseReason}`) : captureErrMsg;
            const noticeTitle = autoPauseReason ? t(`rd_autopause_${autoPauseReason}_title`) : captureErrMsg;
            if (autoPauseText.textContent !== noticeText) autoPauseText.textContent = noticeText;
            if (autoPauseText.title !== noticeTitle) autoPauseText.title = noticeTitle;
          }
          const keepBtn = document.getElementById('btnRdKeepListening');
          if (keepBtn) {
            if (keepBtn.hidden !== !autoPauseReason) keepBtn.hidden = !autoPauseReason;
            const keepTitle = t('rd_autopause_keep_title');
            if (keepBtn.title !== keepTitle) keepBtn.title = keepTitle;
          }
        }

        const tapKind = rd.pcmTap ? rd.pcmTap.kind : (rd.sourceMode === 'file' ? 'file' : '–');
        const procPct = rd.samplesReceived > 0
          ? `${Math.min(100, Math.round((100 * rd.samplesProcessed) / rd.samplesReceived))}%`
          : (rd.sourceMode === 'file' && rd.totalFrames > 0 ? '100%' : '–');
        const trackInfo = document.getElementById('rdTrackInfo');
        if (trackInfo) {
          if (rd.pcmTap) trackInfo.dataset.tap = rd.pcmTap.kind;
          if (rd.frontEnd && rd.totalFrames >= 100) {
            const vocalPct = Math.round((100 * rd.voicedFrames) / rd.totalFrames);
            const drumPct = Math.round(100 * rd.frontEnd.percussiveShare());
            const glidePct = Math.round((100 * rd.glideFrames) / Math.max(1, rd.voicedFrames));
            const talk = rd.talkSec > 0 ? t('pilot_track_talk', { sec: Math.round(rd.talkSec) }) : '';
            trackInfo.textContent = t('pilot_track_stats', { vocal: vocalPct, drum: drumPct, glide: glidePct, talk });
            trackInfo.classList.add('has-data');
          } else {
            trackInfo.textContent = t('pilot_track_empty');
            trackInfo.classList.remove('has-data');
          }
        }
        const healthEl = document.getElementById('rdHealthReadout');
        if (healthEl) {
          const resets = rd.songResetCount > 0 ? t('pilot_resets', { n: rd.songResetCount }) : '';
          healthEl.textContent = t('pilot_health', { tap: tapKind, pct: procPct, resets });
        }
        const cpEl = document.getElementById('rdCheckpointsReadout');
        if (cpEl) {
          cpEl.textContent = `30s: ${rdFormatCheckpointEntry(rd.checkpoints && rd.checkpoints[30])} · 60s: ${rdFormatCheckpointEntry(rd.checkpoints && rd.checkpoints[60])} · 90s: ${rdFormatCheckpointEntry(rd.checkpoints && rd.checkpoints[90])}`;
        }
        const pilotMetaEl = document.getElementById('rdPilotSummaryMeta');
        if (pilotMetaEl) {
          const savedCount = rdLoadPilotSession().length;
          const engLabel = rd.activeFrontEnd === 'neural'
            ? t('rd_engine_neural')
            : (rd.activeFrontEnd === 'dsp' ? t('rd_engine_dsp') : '');
          const baseMeta = t('pilot_summary_meta', { tap: tapKind, pct: procPct, count: savedCount });
          pilotMetaEl.textContent = engLabel ? `${engLabel} · ${baseMeta}` : baseMeta;
        }
        const engineSel = document.getElementById('rdEngineSelect');
        if (engineSel) {
          const supported = rdNeuralSupported();
          const neuralOpt = engineSel.querySelector('option[value="neural"]');
          if (neuralOpt) neuralOpt.disabled = !supported;
          const wantVal = supported ? rdGetEnginePref() : 'dsp';
          if (engineSel.value !== wantVal) engineSel.value = wantVal;
        }

        const top = rd.candidates && rd.candidates.length > 0 ? rd.candidates[0] : null;
        const isSrutiLocked = rd.srutiLock !== 'auto' && Number.isInteger(Number(rd.srutiLock)) && SCALES[Number(rd.srutiLock)];
        const hasChroma = !!(rd.chroma12Absolute || rd.chroma12Relative);
        const useSelection = !!(rd.viewSyncedToSelection && hasChroma);
        const viewTonicPc = useSelection
          ? rdGetSelectedScalePc()
          : (Number.isInteger(rd.detectedTonicPc) ? rd.detectedTonicPc : rdGetSelectedScalePc());

        if (thalaValEl && thalaBeatsEl) {
          const th = rd.thalaResult;
          if (th && th.id !== 'free' && th.bpm > 0) {
            thalaValEl.textContent = `${getThalaLabel(th)} · ${th.bpm} BPM`;
            thalaBeatsEl.innerHTML = (th.dotTypes || [])
              .map(dt => `<i class="rd-beat-dot ${dt === 'samam' ? 'samam' : (dt === 'accent' ? 'accent' : '')}"></i>`)
              .join('');
          } else if (th && th.id === 'free') {
            thalaValEl.textContent = t('thala_free');
            thalaBeatsEl.innerHTML = '';
          } else {
            thalaValEl.textContent = (rd.isRunning && !rd.isPaused) ? t('rd_thala_measuring') : '–';
            thalaBeatsEl.innerHTML = '';
          }
        }

        renderRagaDetectorSignaturePhrases(viewTonicPc);

        if (familyBar && familySwarasEl && rotationHintEl) {
          const familyLabelEl = familyBar.querySelector('[data-i18n="rd_family_label"]') || familyBar.querySelector('.rd-family-lbl');
          if (v.rotationRestricted && v.topMask) {
            const rotScale = SCALES[v.tonicPc] || getSelectedScale();
            const topCount = (v.topNotes || []).length;
            familyBar.classList.add('visible');
            if (familyLabelEl) {
              familyLabelEl.className = 'rd-family-lbl';
              familyLabelEl.removeAttribute('data-i18n');
              familyLabelEl.textContent = t('rd_family_top_label', { n: topCount, scale: rotScale.name });
            }
            familySwarasEl.textContent = formatSwaraMaskLocalized(v.topMask, top && top.entry && top.entry.swaraBySemitone);
            rotationHintEl.textContent = t('rd_hint_rotated', {
              scale: rotScale.name,
              n: topCount,
              count: v.rotationMatchCount || 0
            });
          } else if (rd.chosenRagaLocked && useSelection && rd.chroma12Absolute) {
            const selTop = rdExtractTopFrequentNotes(rd.chroma12Absolute, viewTonicPc);
            const selModel = rdFindModelForRagaId(state.ragaId);
            familyBar.classList.add('visible');
            if (familyLabelEl) {
              familyLabelEl.className = 'rd-family-lbl';
              familyLabelEl.setAttribute('data-i18n', 'rd_family_label');
              familyLabelEl.textContent = t('rd_family_label');
            }
            familySwarasEl.textContent = selTop.mask
              ? formatSwaraMaskLocalized(selTop.mask, selModel && selModel.swaraBySemitone)
              : formatSwaraSequenceText(getActiveRaga().arohanam);
            const hasRot = (rd.candidates || []).some(c => c.isRotationPeer);
            rotationHintEl.textContent = hasRot ? t('rd_hint_grahabhedam') : t('rd_hint_possibilities');
          } else if (top && v.state !== 'cannot_tell') {
            familyBar.classList.add('visible');
            if (familyLabelEl) {
              familyLabelEl.className = 'rd-family-lbl';
              familyLabelEl.setAttribute('data-i18n', 'rd_family_label');
              familyLabelEl.textContent = t('rd_family_label');
            }
            familySwarasEl.textContent = v.familyMask
              ? formatSwaraMaskLocalized(v.familyMask, top.entry && top.entry.swaraBySemitone)
              : formatSwaraSequenceText(top.raga.arohanam);
            const hasRot = (rd.candidates || []).some(c => c.isRotationPeer);
            rotationHintEl.textContent = hasRot ? t('rd_hint_grahabhedam') : t('rd_hint_possibilities');
          } else {
            familyBar.classList.remove('visible');
          }
          const bannerShown = !!(autoPauseBanner && !autoPauseBanner.hidden);
          const loadingNeural = !!(rd.isRunning && rd.activeFrontEnd === 'neural' && rd.neuralStatus === 'loading');
          if (loadingNeural && !bannerShown) {
            rotationHintEl.textContent = t('rd_neural_loading');
            rotationHintEl.hidden = false;
          } else {
            rotationHintEl.hidden = bannerShown || !familyBar.classList.contains('visible');
          }
        }
        // Swap Ragas tab icon in place (0px shift) while browsing Ragas during live capture to cue return.
        const paneRagasUse = document.getElementById('paneRagasIcon');
        const btnPaneRagasEl = document.getElementById('btnPaneRagas');
        const canReturnLive = state.activePane === 'ragas' && isRecordSessionActive();
        if (paneRagasUse) paneRagasUse.setAttribute('href', canReturnLive ? '#ic-return-live' : '#ic-catalog');
        if (btnPaneRagasEl) {
          if (canReturnLive) btnPaneRagasEl.title = t('mode_ragas_return_title');
          else btnPaneRagasEl.removeAttribute('title');
        }

        // Sync sruthi rail dimming, active key highlight, and Swara Clock rotation bar status.
        syncSruthiAutoState();
        const rotBadgeEl = document.getElementById('clockRotateBadge');
        const rotAutoBtn = document.getElementById('btnClockRotateAuto');
        if (rotBadgeEl) {
          if (rd.rotationFilterActive) {
            const nTop = (rd.rotationTopNotes || []).length;
            const selScale = getSelectedScale();
            rotBadgeEl.hidden = false;
            rotBadgeEl.textContent = nTop > 0
              ? `${selScale.name} · ${t('clock_rotate_top_badge', { n: nTop })}`
              : `${selScale.name} · ${t('clock_kattai_fmt', { k: selScale.shortKattai })}`;
            rotBadgeEl.classList.add('is-active');
          } else if (isSrutiLocked) {
            rotBadgeEl.hidden = false;
            rotBadgeEl.textContent = getSelectedScale().name;
            rotBadgeEl.classList.add('is-active');
          } else {
            rotBadgeEl.hidden = true;
            rotBadgeEl.textContent = t('clock_rotate_idle_hint');
            rotBadgeEl.classList.remove('is-active');
          }
        }
        if (rotAutoBtn) {
          rotAutoBtn.hidden = false;
        }

        renderRagaDetectorRecentList();

        const candHost = document.getElementById('rdCandidatesRows');
        if (!candHost) return;
        const existingCandRows = candHost.children;
        if (!top || v.state === 'cannot_tell') {
          rdSetColCountBadge('rdDeducedCount', 0);
          for (let i = 0; i < existingCandRows.length; i++) rdClearRowSlot(existingCandRows[i]);
          if (abstainCard && abstainTitle && abstainDesc) {
            abstainCard.hidden = false;
            if (v.reason === 'rotation_no_match') {
              const rotScale = SCALES[v.tonicPc] || getSelectedScale();
              const swStr = v.topMask ? formatSwaraMaskLocalized(v.topMask) : '–';
              abstainTitle.textContent = t('rd_abstain_rot_nomatch_title', { scale: rotScale.name });
              abstainDesc.textContent = t('rd_abstain_rot_nomatch_desc', {
                scale: rotScale.name,
                n: (v.topNotes || []).length,
                swaras: swStr
              });
            } else if (v.reason === 'too_few_swaras') {
              abstainTitle.textContent = t('rd_abstain_few_title');
              abstainDesc.textContent = t('rd_abstain_few_desc');
            } else if (v.reason === 'non_vocal') {
              abstainTitle.textContent = t('rd_abstain_nonvocal_title');
              abstainDesc.textContent = t('rd_abstain_nonvocal_desc');
            } else if (v.reason === 'out_of_pool') {
              abstainTitle.textContent = t('rd_abstain_pool_title');
              abstainDesc.textContent = t('rd_abstain_pool_desc');
            } else if (v.reason === 'poor_fit' || v.reason === 'uncertain') {
              abstainTitle.textContent = t('rd_abstain_poor_title');
              abstainDesc.textContent = t('rd_abstain_poor_desc');
            } else if (rd.isRunning) {
              abstainTitle.textContent = t('rd_abstain_listening_title');
              abstainDesc.textContent = t('rd_abstain_listening_desc');
            } else {
              abstainTitle.textContent = t('rd_abstain_ready_title');
              abstainDesc.textContent = t('rd_abstain_ready_desc');
            }
          }
          return;
        }

        if (abstainCard) abstainCard.hidden = true;
        const cands = rd.candidates || [];
        rdSetColCountBadge('rdDeducedCount', cands.length);
        while (candHost.children.length < cands.length) {
          candHost.appendChild(rdEnsureCandidateRowElement(false));
        }

        const rowTitle = t('rd_row_title');
        for (let idx = 0; idx < candHost.children.length; idx++) {
          const row = candHost.children[idx];
          const c = cands[idx];
          if (!c) {
            rdClearRowSlot(row);
            continue;
          }
          row.hidden = false;
          row._candidate = c;
          row.title = rowTitle;
          const isApplied = !isClockFollowingDetection() && c.raga.id === state.ragaId && c.scaleObj.id === state.scaleId;
          row.classList.toggle('is-sure', idx === 0 && v.state === 'sure');
          row.classList.toggle('is-applied', isApplied);
          row.classList.toggle('is-top', idx === 0);
          setRagaGlyph(row.querySelector('.raga-glyph'), c.raga);

          const localizedAliases = (c.aliases && c.aliases.length > 0)
            ? c.aliases.slice(0, 2).map(a => getRagaName(a))
            : (c.aliasNames || []).slice(0, 2).map(n => {
                const rObj = RAGA_BY_ML_NAME.get(n);
                return rObj ? getRagaName(rObj) : n;
              });
          const aliasText = localizedAliases.length > 0 ? ` (${localizedAliases.join(', ')})` : '';
          const subBase = c.raga.isMelakarta
            ? t('rd_sub_mela', { num: c.raga.melaNum })
            : (c.raga.parentMelaNum ? t('rd_sub_janya', { parent: getParentMelaName(c.raga), num: c.raga.parentMelaNum }) : t('rd_sub_janya_plain'));
          const rotTag = c.isRotationPeer ? ` · ${t('rd_sub_grahabhedam')}` : '';
          const aroText = formatSwaraSequenceText(c.raga.arohanam);
          const extraLoc = (c.extraSwaras || []).slice(0, 2).map(localizeSwaraToken).join(' ');
          const extraText = extraLoc ? ` · ${t('rd_sub_anya', { swaras: extraLoc })}` : '';

          row.querySelector('.rd-cand-rank').textContent = `#${idx + 1}`;
          row.querySelector('.rd-cand-name').textContent = `${getRagaName(c.raga)}${aliasText}`;
          row.querySelector('.rd-sub-match').textContent = t('rd_sub_swaras', { matched: c.matchedCount, total: c.scaleSize });
          row.querySelector('.rd-sub-lineage').textContent = `${subBase}${rotTag}`;
          row.querySelector('.rd-cand-sruti').textContent = `${c.scaleObj.name} · ${getScaleKattaiShort(c.scaleObj)}`;
          const swEl = row.querySelector('.rd-cand-swaras');
          swEl.textContent = `${aroText}${extraText}`;
          swEl.title = `${aroText}${extraText}`;
        }
      }

      function applyRagaAndSruthiChoice(ragaId, scaleId, opts = {}) {
        if (!ragaId || !scaleId) return;
        stopPhraseAudition();
        state.scaleId = scaleId;
        const rd = state.ragaDetect;
        if (rd) {
          rd.viewSyncedToSelection = true;
          rd.chosenRagaLocked = true;
          // Re-analyze existing captured notes immediately for the newly chosen raga + pitch without stopping capture
          if (rd.notes && rd.notes.length >= 6) {
            computeRagaDetectorResults();
          }
        }
        rdRecordRecentSelection(ragaId, scaleId, opts.source || 'deduced');
        renderScalePills();
        selectRagaById(ragaId, true, false);
        if (state.isDroneOn) {
          startTamburaDrone();
        } else {
          if (state.transportState === 'recording' && rd && rd.sourceMode === 'mic') {
            // Briefly gate mic detector ingestion during the 0.75s reference Sa cue so analysis keeps running cleanly
            rd.selfToneMuteUntilMs = performance.now() + 900;
          }
          const tuneCents = (rd && (rd.chroma12Absolute || rd.isRunning))
            ? (rd.tuningOffsetCents || 0)
            : 0;
          const tunedSaHz = getBaseSaHz() * Math.pow(2, tuneCents / 1200);
          playReferenceSwaraTone(tunedSaHz, 0.75, 'S');
        }
      }

      function applyDetectedRagaAndSruthi(candidate) {
        if (!candidate) return;
        applyRagaAndSruthiChoice(candidate.raga.id, candidate.scaleObj.id, { source: 'deduced' });
      }

      /**
       * Rotates the underlying detected note distribution on the Swara Chakram:
       *   dir = -1 (Rotate Left / counter-clockwise): raises Sa by +1 semitone (petals shift left)
       *   dir = +1 (Rotate Right / clockwise): lowers Sa by -1 semitone (petals shift right)
       * Restricts identified ragas to those matching the top frequent notes (<= 7) relative to Sa.
       */
      function rotateSwaraClockDistribution(dir) {
        const rd = state.ragaDetect;
        if (!rd) return;
        stopPhraseAudition();
        const dialScale = getClockDialScale();
        const curPc = Math.max(0, SCALES.findIndex(s => s.id === dialScale.id));
        const pitchDelta = dir < 0 ? 1 : -1;
        const nextPc = (curPc + pitchDelta + 12) % 12;

        // Animate chroma bars smoothly in the direction of rotation
        state.clockPetalSpinRad = (state.clockPetalSpinRad || 0) + (dir < 0 ? (Math.PI / 6) : -(Math.PI / 6));
        state.scaleId = SCALES[nextPc].id;
        rd.srutiLock = String(nextPc);
        rd.rotationFilterActive = true;
        rd.viewSyncedToSelection = true;
        rd.chosenRagaLocked = false;
        rd.liveSmooth = null;
        rd.liveWinnerKey = null;
        rd.followRagaId = null;

        renderScalePills();
        renderSwaraRibbon();
        updateExpectedNoteDisplay();
        updateClockCaption(getClockDisplayRaga(), getClockDialScale());
        if (state.isDroneOn) startTamburaDrone();

        if (rd.notes && rd.notes.length >= 6) {
          computeRagaDetectorResults();
        }
        renderRagaDetectorUI();
      }

      function syncSruthiAutoState() {
        const isAutoPitch = isRdAutoMode();
        const sruthiRailEl = document.querySelector('.sruthi-rail');
        if (sruthiRailEl) sruthiRailEl.classList.toggle('is-auto-pitch', isAutoPitch);
        const activeScaleId = getSruthiRailActiveId();
        document.querySelectorAll('#scalePillsGrid .scale-btn').forEach(btn => {
          const isActive = btn.dataset.scaleId === activeScaleId;
          btn.classList.toggle('active', isActive);
          btn.setAttribute('aria-checked', isActive ? 'true' : 'false');
        });
        const rotAutoBtn = document.getElementById('btnClockRotateAuto');
        if (rotAutoBtn) {
          rotAutoBtn.classList.toggle('is-auto', isAutoPitch);
          rotAutoBtn.setAttribute('aria-pressed', isAutoPitch ? 'true' : 'false');
        }
      }

      function toggleAutoPitchLock() {
        const rd = state.ragaDetect;
        if (!rd) return;
        // Off (a sruthi or a raga has been picked): one tap brings Auto back
        if (!isRdAutoMode()) {
          clearClockRotationFilter();
          return;
        }
        // On: keep the sruthi the dial shows now
        const dialScale = getClockDialScale();
        state.scaleId = dialScale.id;
        renderScalePills();
        rdLockSruthiFromScaleBar(dialScale.id);
      }

      function clearClockRotationFilter() {
        const rd = state.ragaDetect;
        if (!rd) return;
        stopPhraseAudition();
        rd.rotationFilterActive = false;
        rd.rotationTopNotes = [];
        rd.rotationTopMask = 0;
        rd.rotationMatchCount = 0;
        rd.srutiLock = 'auto';
        rd.viewSyncedToSelection = false;
        rd.chosenRagaLocked = false;
        rd.startedOnSelection = false;
        rd.liveSmooth = null;
        rd.liveWinnerKey = null;
        rd.followRagaId = null;
        if (rd.notes && rd.notes.length >= 6) {
          computeRagaDetectorResults();
        }
        renderRagaDetectorUI();
      }

      function stopRagaDetectCapture(renderAfter = true) {
        const rd = state.ragaDetect;
        if (rd.sourceMode === 'mic' && state.isListening) {
          stopMicrophone(renderAfter);
          return;
        }
        const src = rd.sourceNode;
        rdStopLiveFeed();
        if (src) {
          try { src.disconnect(); } catch (_) {}
        }
        if (rd.stream) {
          rd.stream.getTracks().forEach(tr => { try { tr.stop(); } catch (_) {} });
          rd.stream = null;
        }
        if (renderAfter) renderRagaDetectorUI();
      }

      async function setupRagaDetectStream(stream, mode) {
        const rd = state.ragaDetect;
        const ctx = ensureAudioContext();
        const audioTracks = stream.getAudioTracks();
        if (!audioTracks || audioTracks.length === 0) {
          stream.getTracks().forEach(tr => tr.stop());
          return false;
        }

        stream.getVideoTracks().forEach(vt => {
          try { vt.stop(); } catch (_) {}
        });

        const audioOnlyStream = new MediaStream(audioTracks);
        const src = ctx.createMediaStreamSource(audioOnlyStream);
        const stereo = mode === 'tab';
        rd.srutiLock = 'auto';
        rdStartSession(ctx.sampleRate, stereo, rdCreateDefaultFrontEnd);
        rd.stream = audioOnlyStream;
        rd.sourceNode = src;
        rd.sourceMode = mode;
        rd.isRunning = true;
        rd.isPaused = false;
        rd.streamEnded = false;
        rd.lastUiUpdateMs = 0;

        let tap = null;
        try {
          tap = await rdAttachPcmTap(ctx, src, stereo, rdOnLivePcm);
        } catch (err) {
          console.warn('Raga detector could not tap the audio stream:', err);
        }
        if (!tap || !rd.isRunning || rd.sourceNode !== src) {
          if (tap) tap.disconnect();
          if (rd.sourceNode === src) stopRagaDetectCapture(false);
          return !!tap;
        }
        rd.pcmTap = tap;

        audioTracks[0].addEventListener('ended', () => {
          if (state.ragaDetect.isRunning && state.ragaDetect.sourceNode === src) {
            handleExternalLiveStreamEnded();
          }
        });

        state.transportState = 'recording';
        updateTransportUI();
        renderRagaDetectorUI();
        return true;
      }

      async function startTabAudioCapture() {
        stopRagaDetectCapture(false);
        if (state.isListening) stopMicrophone(false);
        if (state.isDroneOn) stopTamburaDrone();
        stopSequencePreview(false);

        state.ragaDetect.captureError = null;

        // Native Android APK path: bridge Android 10+ AudioPlaybackCapture (MediaProjection)
        if (isAndroidApp() && window.AndroidBridge.startAppAudioCapture) {
          resetRagaDetectorAccumulators();
          state.transportState = 'recording';
          updateTransportUI();
          try {
            window.AndroidBridge.startAppAudioCapture();
          } catch (err) {
            console.warn('Android app audio capture failed:', err);
            state.transportState = 'stopped';
            setActivePane('ragas');
            updateTransportUI();
          }
          return;
        }

        if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
          state.ragaDetect.captureError = t('rd_err_no_tab_audio');
          state.transportState = 'stopped';
          renderRagaDetectorUI();
          updateTransportUI();
          return;
        }

        resetRagaDetectorAccumulators();
        try {
          const stream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: {
              echoCancellation: false,
              noiseSuppression: false,
              autoGainControl: false
            }
          });
          const ok = await setupRagaDetectStream(stream, 'tab');
          if (!ok) {
            state.ragaDetect.captureError = t('rd_err_no_audio_track');
            state.transportState = 'stopped';
            renderRagaDetectorUI();
            updateTransportUI();
          }
        } catch (err) {
          console.warn('Tab audio capture cancelled/failed:', err);
          state.transportState = 'stopped';
          setActivePane('ragas');
          updateTransportUI();
        }
      }

      /**
       * "Keep listening" on the auto-pause notice: ends the automatic pause at once and switches
       * automatic pausing off until Reset or the end of this listening session.
       */
      function keepListeningThroughAutoPause() {
        const rd = state.ragaDetect;
        if (!rd) return;
        rd.autoPauseOff = true;
        rd.autoPauseReason = null;
        rd.lastRenderedAutoPause = null;
        if (rd.musicMon) rd.musicMon.badStreak = 0;
        updateTransportUI();
        renderRagaDetectorUI();
      }

      /**
       * The Sa (Hz) that live pitch is judged against, or null for the selected sruthi as it is.
       * Tab / App audio: the dial's Sa at the tuning of the song. Mic: the Sa found in the singing
       * while the dial follows it; the exact selected sruthi once the singer has picked one, so
       * that practice against a chosen sruthi is judged strictly.
       */
      function getLivePitchSaHz() {
        const rd = state.ragaDetect;
        if (!rd) return null;
        const tuneRatio = Math.pow(2, (rd.tuningOffsetCents || 0) / 1200);
        if (rd.sourceMode === 'tab') {
          const pc = rd.viewSyncedToSelection ? rdGetSelectedScalePc() : rd.detectedTonicPc;
          return (pc !== null && SCALES[pc]) ? SCALES[pc].freq3 * tuneRatio : null;
        }
        if (rd.sourceMode === 'mic' && isClockOnDetectedTonic()) {
          return SCALES[rd.detectedTonicPc].freq3 * tuneRatio;
        }
        return null;
      }

      function stepRagaDetectorLive(nowMs, dtSec, plotPitch = true) {
        const rd = state.ragaDetect;
        if (!rd.isRunning || rd.isPaused || !rd.frontEnd) return false;

        const curAutoPause = rd.autoPauseReason || null;
        const autoPauseChanged = curAutoPause !== rd.lastRenderedAutoPause;
        if (autoPauseChanged) {
          rd.lastRenderedAutoPause = curAutoPause;
          if (curAutoPause) {
            state.livePitchPoint = null;
            state.clockSmoothedAngleRad = null;
          }
          updateTransportUI();
          if (rd.isOpen) renderRagaDetectorUI();
        }
        if (curAutoPause) return false;

        let didPlotLead = false;
        const lead = rd.liveLead;
        if (plotPitch && lead && (performance.now() - lead.atMs) < 120) {
          processDetectedPitch(lead.hz, lead.clarity, dtSec, nowMs, true, getLivePitchSaHz());
          didPlotLead = true;
        }

        if (nowMs - rd.lastUiUpdateMs >= 360) {
          rd.lastUiUpdateMs = nowMs;
          computeRagaDetectorResults();
          if (rd.isOpen) renderRagaDetectorUI();
          else {
            renderHeardTape();
            updateClockCaption(getClockDisplayRaga(), getClockDialScale());
          }
        }
        return didPlotLead;
      }

      // =========================================================================
      // 11F. HEARD NOTES: what was heard since the last Reset, replayed note by note
      // =========================================================================

      const TAPE_LOW = -7;              // lowest note kept: mandra Ma (7 semitones below the home Sa)
      const TAPE_HIGH = 19;             // highest: tara Pa
      const TAPE_CLUSTER_CENTS = 60;    // max distance from a cluster's running mean when tracing sung notes
      const TAPE_SEG_MAX_GAP = 4;       // frames: bridge brief unvoiced dips up to 40 ms inside one note
      const TAPE_MIN_TURN_FRAMES = 4;   // frames: keep notes and gamakam turning points of at least 40 ms
      const TAPE_MIN_PASS_FRAMES = 8;   // frames: intermediate semitones on a monotonic slide must hold 80 ms
      const TAPE_PASS_ADJ_GAP = 8;      // frames: neighbor window used to recognize monotonic pass-through slides
      const TAPE_PASS_GLIDE_CENTS = 60; // cents: skip a pass-through whose first and last third drift further
      const TAPE_MERGE_GAP = 6;         // frames: the same swara again within 60 ms is one longer note
      const TAPE_PHRASE_GAP = 25;       // frames: a silence of 250 ms ends a phrase
      const TAPE_WIDE_LEAP = 9;         // semitones: a leap this wide inside a phrase is suspicious
      const TAPE_MAX_GAP_FRAMES = 60;   // a longer silence is replayed as 0.6 s
      const TAPE_SHORT_FRAMES = 12;     // notes under 120 ms are drawn smaller
      const TAPE_SPEEDS = [1, 0.75, 0.5, 0.25];
      const TAPE_SPEED_LABELS = ['1×', '¾×', '½×', '¼×'];
      const TAPE_TOKEN_W = 36;          // px per note on the strip (keep in step with .tape-note)
      const TAPE_PAD = 10;              // px of empty track before the first and after the last note (the strip's edge fade)
      const TAPE_STEP_MIN_MS = 380;     // a stepped note sounds at least this long...
      const TAPE_STEP_MAX_MS = 1500;    // ...and at most this long
      const TAPE_REPEAT_MIN_NOTES = 4;  // Play from the live end goes back at least this many notes...
      const TAPE_REPEAT_MAX_NOTES = 24; // ...and at most this many when the phrase has no break
      const TAPE_NOTE_MAX_MS = 2500;    // in a replay a note sounds at most this long (a long held note is not stretched further)
      const TAPE_GAP_MAX_MS = 1000;     // ...and the silence after it lasts at most this long

      /**
       * Turns the held notes heard so far into the line to replay.
       *
       * Each note becomes a swara relative to `tonicPc` (0 = C ... 11 = B) on the tuning grid
       * (`tuningBins`, in 10-cent bins). The octave reported by the pitch tracker cannot be taken
       * at face value: in a full film mix the classic engine often lands an octave off for a note
       * or for a whole phrase. So every note may sit in any octave of the singable register
       * (mandra Ma to tara Pa around the octave that holds most of the singing), and the
       * smoothest line through them is chosen: the sum of the steps between successive notes,
       * plus a penalty for leaving the tracker's octave. The penalty is high when the tracker's
       * own line is smooth (few leaps of a sixth or more inside phrases) and low when it is not.
       *
       * For example the tracker's S, N2 an octave down, S, R2 two octaves up comes out as
       * S N2(mandra) S R2: the two wild leaps are folded back, the true step below Sa stays.
       *
       * Returns { items, homeSemi }: homeSemi is the home Sa in semitones above C2; each item is
       * { rel, pos, oct, start, end, d, gap, brk } with rel = semitones above the home Sa,
       * pos = 0..11 on the dial, oct = -1 / 0 / 1, start, end, d in frames, gap = frames of
       * silence before the next note, brk = a phrase ends here.
       */
      function buildHeardTape(notes, tuningBins, tonicPc) {
        const n = notes ? notes.length : 0;
        if (n === 0) return { items: [], homeSemi: tonicPc + 12 };
        const rel = new Array(n);
        const octTime = new Map();
        for (let i = 0; i < n; i++) {
          rel[i] = Math.round((notes[i].b - tuningBins) / 10) - tonicPc;
          const o = Math.floor(rel[i] / 12);
          octTime.set(o, (octTime.get(o) || 0) + notes[i].d);
        }
        let home = 0;
        let homeTime = -1;
        octTime.forEach((t, o) => {
          if (t > homeTime) { homeTime = t; home = o; }
        });
        const base = 12 * home;
        const gapBefore = (i) => notes[i].f - (notes[i - 1].f + notes[i - 1].d);

        // How far the tracker's octaves can be trusted: the share of wide leaps inside phrases
        let pairs = 0;
        let wide = 0;
        for (let i = 1; i < n; i++) {
          if (gapBefore(i) >= TAPE_PHRASE_GAP) continue;
          pairs++;
          if (Math.abs(rel[i] - rel[i - 1]) >= TAPE_WIDE_LEAP) wide++;
        }
        const octavePenalty = (pairs > 0 && wide / pairs > 0.04) ? 1.0 : 5.0;

        // The smoothest line through the octaves each note may take (Viterbi)
        const cand = new Array(n);
        const cost = new Array(n);
        const back = new Array(n);
        for (let i = 0; i < n; i++) {
          const r = rel[i] - base;
          const pc = ((r % 12) + 12) % 12;
          const cs = [];
          for (let c = pc - 24; c <= pc + 24; c += 12) {
            if (c >= TAPE_LOW && c <= TAPE_HIGH) cs.push(c);
          }
          cand[i] = cs;
          cost[i] = new Array(cs.length);
          back[i] = new Array(cs.length).fill(-1);
          const stepWeight = (i > 0 && gapBefore(i) >= TAPE_PHRASE_GAP) ? 0.35 : 1;
          for (let k = 0; k < cs.length; k++) {
            const stay = (cs[k] === r ? 0 : octavePenalty) + 0.02 * Math.abs(cs[k] - 6);
            if (i === 0) {
              cost[i][k] = stay;
              continue;
            }
            let bestCost = Infinity;
            let bestFrom = -1;
            for (let j = 0; j < cand[i - 1].length; j++) {
              const c = cost[i - 1][j] + stepWeight * Math.abs(cs[k] - cand[i - 1][j]);
              if (c < bestCost) { bestCost = c; bestFrom = j; }
            }
            cost[i][k] = bestCost + stay;
            back[i][k] = bestFrom;
          }
        }
        const line = new Array(n);
        let k = 0;
        for (let j = 1; j < cand[n - 1].length; j++) {
          if (cost[n - 1][j] < cost[n - 1][k]) k = j;
        }
        for (let i = n - 1; i >= 0; i--) {
          line[i] = cand[i][k];
          k = back[i][k];
        }

        // The same swara again after a tiny gap is one longer note
        const items = [];
        for (let i = 0; i < n; i++) {
          const last = items.length > 0 ? items[items.length - 1] : null;
          const start = notes[i].f;
          const end = notes[i].f + notes[i].d;
          if (last && last.rel === line[i] && start - last.end <= TAPE_MERGE_GAP) {
            last.end = end;
            continue;
          }
          items.push({ rel: line[i], start, end });
        }
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          it.pos = ((it.rel % 12) + 12) % 12;
          it.oct = Math.floor(it.rel / 12);
          it.d = it.end - it.start;
          it.gap = i + 1 < items.length ? Math.max(0, items[i + 1].start - it.end) : 0;
          it.brk = i + 1 < items.length && it.gap >= TAPE_PHRASE_GAP;
        }
        return { items, homeSemi: tonicPc + base };
      }

      /** Index of the heard note that starts at, or last before, a frame of the session. */
      function tapeIndexAtFrame(items, frame) {
        let lo = 0;
        let hi = items.length - 1;
        let ans = 0;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          if (items[mid].start <= frame) { ans = mid; lo = mid + 1; } else { hi = mid - 1; }
        }
        return ans;
      }

      /**
       * Segments the 10 ms 1-cent pitch contour (optionally extended by a provisional live DSP tail
       * ahead of committed neural frames) into replay note spans `{ b, d, f }`.
       *
       * Unlike `rd.notes` (which stays strictly gated so glides do not skew raga scoring), this
       * keeps shorter sung notes and gamakam turning points (>= 40 ms) without dropping frames to
       * settle/deviation buffers, while still suppressing isolated 1-frame pitch spikes and fast
       * intermediate semitones passed through during a monotonic slide.
       */
      function segmentTapeFromContour(contour, contourStart, tuningCents, tail = null, tailStart = 0) {
        const cLen = contour ? contour.length : 0;
        const tLen = tail ? tail.length : 0;
        if (cLen === 0 && tLen === 0) return [];

        let base = contourStart || 0;
        let totalLen = cLen;
        let tClip = 0;
        let tailOff = cLen;
        if (cLen === 0) {
          base = tailStart || 0;
          totalLen = tLen;
          tailOff = 0;
        } else if (tLen > 0) {
          const cEnd = base + cLen;
          tClip = Math.max(0, cEnd - tailStart);
          const tRem = Math.max(0, tLen - tClip);
          tailOff = (tailStart + tClip) - base;
          if (tRem > 0) totalLen = tailOff + tRem;
        }
        const rawAt = (i) => {
          if (cLen > 0 && i < cLen) return contour[i];
          if (i >= tailOff) return tail[tClip + (i - tailOff)];
          return -1;
        };
        const at = (i) => {
          const v = rawAt(i);
          if (v < 0) return -1;
          const a = i > 0 ? rawAt(i - 1) : -1;
          const b = i + 1 < totalLen ? rawAt(i + 1) : -1;
          if (a < 0 || b < 0) return v;
          return a <= v ? (v <= b ? v : (a <= b ? b : a)) : (a <= b ? a : (v <= b ? b : v));
        };
        const medianOf = (arr) => {
          const sorted = arr.slice().sort((a, b) => a - b);
          return sorted[sorted.length >> 1];
        };

        const raw = [];
        let vals = [];
        let sum = 0;
        let start = 0;
        let end = 0;
        let gap = 0;
        const flush = () => {
          if (vals.length === 0) return;
          raw.push({ med: medianOf(vals), vals, start: base + start, end: base + end });
          vals = [];
          sum = 0;
        };
        for (let i = 0; i < totalLen; i++) {
          const v = at(i);
          if (v < 0) {
            gap++;
            if (vals.length > 0 && gap > TAPE_SEG_MAX_GAP) flush();
            continue;
          }
          if (vals.length === 0 || Math.abs(v - sum / vals.length) <= TAPE_CLUSTER_CENTS) {
            if (vals.length === 0) start = i;
            vals.push(v);
            sum += v;
            end = i + 1;
            gap = 0;
          } else {
            flush();
            vals = [v];
            sum = v;
            start = i;
            end = i + 1;
            gap = 0;
          }
        }
        flush();

        const runs = [];
        for (let i = 0; i < raw.length; i++) {
          const r = raw[i];
          const semi = Math.round((r.med - tuningCents) / 100);
          const prev = runs.length > 0 ? runs[runs.length - 1] : null;
          if (prev && prev.semi === semi && r.start - prev.end <= TAPE_MERGE_GAP) {
            for (let j = 0; j < r.vals.length; j++) prev.vals.push(r.vals[j]);
            prev.end = r.end;
          } else {
            runs.push({ semi, vals: r.vals, start: r.start, end: r.end });
          }
        }

        const out = [];
        for (let i = 0; i < runs.length; i++) {
          const r = runs[i];
          const voiced = r.vals.length;
          if (voiced < TAPE_MIN_TURN_FRAMES) continue;
          const prev = (i > 0 && r.start - runs[i - 1].end <= TAPE_PASS_ADJ_GAP) ? runs[i - 1] : null;
          const next = (i + 1 < runs.length && runs[i + 1].start - r.end <= TAPE_PASS_ADJ_GAP) ? runs[i + 1] : null;
          const isPass = !!(prev && next && ((prev.semi < r.semi && r.semi < next.semi) || (prev.semi > r.semi && r.semi > next.semi)));
          if (isPass) {
            if (voiced < TAPE_MIN_PASS_FRAMES) continue;
            const third = Math.max(1, Math.floor(voiced / 3));
            let head = 0;
            let tailSum = 0;
            for (let j = 0; j < third; j++) {
              head += r.vals[j];
              tailSum += r.vals[voiced - 1 - j];
            }
            if (Math.abs(tailSum - head) / third > TAPE_PASS_GLIDE_CENTS) continue;
          }
          const last = out.length > 0 ? out[out.length - 1] : null;
          if (last && last.semi === r.semi && r.start - last.end <= TAPE_MERGE_GAP) {
            for (let j = 0; j < r.vals.length; j++) last.vals.push(r.vals[j]);
            last.end = r.end;
          } else {
            out.push({ semi: r.semi, vals: r.vals.slice(), start: r.start, end: r.end });
          }
        }
        return out.map(r => ({ b: medianOf(r.vals) / 10, d: r.end - r.start, f: r.start }));
      }

      /** The notes heard in this session (rebuilt when the contour, the dial's Sa or the tuning change). */
      function getHeardTape() {
        const rd = state.ragaDetect;
        const tape = state.tape;
        const contour = (rd && rd.pitchContour) || [];
        const cStart = (rd && rd.contourStartFrame) || 0;
        const tail = (rd && rd.liveTailContour) || [];
        const tStart = (rd && rd.liveTailStartFrame) || 0;
        const tSeq = (rd && rd.liveTailSeq) || 0;
        const tonicPc = Math.max(0, SCALES.findIndex(sc => sc.id === getClockDialScale().id));
        const tuneCents = (rd && rd.tuningOffsetCents) || 0;
        const key = `${cStart}|${contour.length}|${tStart}|${tail.length}|${tSeq}|${tonicPc}|${tuneCents}`;
        if (tape.key !== key) {
          const notes = segmentTapeFromContour(contour, cStart, tuneCents, tail, tStart);
          const built = buildHeardTape(notes, tuneCents / 10, tonicPc);
          tape.key = key;
          tape.items = built.items;
          tape.homeSemi = built.homeSemi;
          // The cursor stays on the same moment of the song
          if (tape.cursor >= 0) {
            if (tape.items.length === 0) {
              tape.cursor = -1;
              tape.cursorFrame = -1;
            } else {
              tape.cursor = tapeIndexAtFrame(tape.items, tape.cursorFrame);
            }
          }
        }
        return tape;
      }

      /** The swara that the raga on the dial uses at a dial position (the plain name when it uses none). */
      function tapeSwaraAt(pos, clockSlots) {
        const used = clockSlots[pos].variants.find(v => v.inRaga);
        return { key: used ? used.key : CLOCK_NEUTRAL_SWARA_KEYS[pos], inRaga: !!used };
      }

      /** The home Sa of the heard notes in Hz: the dial's Sa, in the octave that was sung, at the tuning of the song. */
      function tapeHomeSaHz() {
        const rd = state.ragaDetect;
        return RD_C2_HZ * Math.pow(2, state.tape.homeSemi / 12 + ((rd && rd.tuningOffsetCents) || 0) / 1200);
      }

      /** True while the heard notes are on screen: during a listening session, or in the Listen pane after one. */
      function isTapeInReach() {
        return isRecordSessionActive() || state.activePane === 'detective';
      }

      function isTapeSounding() {
        return state.tape.playing || state.tape.holdTimer !== null;
      }

      function tapeClearTimers() {
        const tape = state.tape;
        if (tape.timer !== null) { clearTimeout(tape.timer); tape.timer = null; }
        if (tape.holdTimer !== null) { clearTimeout(tape.holdTimer); tape.holdTimer = null; }
      }

      /** Stops the replay where it is; the cursor stays on its note. */
      function tapeStopPlayback() {
        const tape = state.tape;
        const wasSounding = isTapeSounding();
        tapeClearTimers();
        tape.playing = false;
        if (wasSounding) {
          stopSustainedSwaraTone();
          tapeSyncControls();
        }
      }

      /** Back to the live end: no note selected, the strip follows the newest note. */
      function tapeBackToLive() {
        tapeStopPlayback();
        state.tape.cursor = -1;
        state.tape.cursorFrame = -1;
        state.tape.repeatFrame = -1;
        state.tape.followLive = true;
        renderHeardTape();
      }

      /** Sounds one heard note on the Varisai instrument; the dial shows it like any played note. */
      function tapeSoundItem(idx) {
        const item = state.tape.items[idx];
        if (!item) return;
        const key = tapeSwaraAt(item.pos, getActiveClockSlots()).key;
        const saHz = tapeHomeSaHz();
        const hz = saHz * Math.pow(2, item.oct + getSwaraCentsFromSa(key) / 1200);
        startSustainedSwaraTone(key, hz, null, true);
        // The dial judges this note against the Sa it was played on, not the selected sruthi
        if (state.sustainedNote) state.sustainedNote.saHz = saHz;
      }

      function tapeFrameMs() {
        const rd = state.ragaDetect;
        return ((rd && rd.frameSec) || 0.01) * 1000;
      }

      /**
       * A replay takes over from everything else that sounds or listens: the listening pauses
       * (what was heard must not change under the cursor, and the microphone must not hear the
       * replay), and a phrase audition or a Varisai that is playing stops.
       */
      function tapeTakeOver() {
        if (state.transportState === 'recording') transportPause();
        stopPhraseAudition();
        if (state.isDroneOn && state.droneNoteKey) stopTamburaDrone();
        if (state.isPlayingSequence || state.transportState === 'play_paused') stopSequencePreview(true);
      }

      /** Moves the cursor to a note and sounds it once. */
      function tapeGoTo(idx) {
        const tape = getHeardTape();
        const n = tape.items.length;
        if (n === 0 || !isTapeInReach()) return;
        tapeTakeOver();
        tapeClearTimers();
        tape.playing = false;
        tape.repeatFrame = -1;
        const i = Math.max(0, Math.min(n - 1, idx));
        const item = tape.items[i];
        tape.cursor = i;
        tape.cursorFrame = item.start;
        tapeSoundItem(i);
        const holdMs = Math.max(TAPE_STEP_MIN_MS, Math.min(TAPE_STEP_MAX_MS, (item.d * tapeFrameMs()) / TAPE_SPEEDS[tape.speedIdx]));
        tape.holdTimer = setTimeout(() => {
          tape.holdTimer = null;
          stopSustainedSwaraTone();
        }, holdMs);
        renderHeardTape();
      }

      /** One note back (dir = -1) or forward (dir = 1). From the live end, back is the last note heard. */
      function tapeStep(dir) {
        const tape = getHeardTape();
        const n = tape.items.length;
        if (n === 0) return;
        if (tape.cursor < 0) {
          if (dir < 0) tapeGoTo(n - 1);
          return;
        }
        const next = tape.cursor + dir;
        if (next >= 0 && next < n) tapeGoTo(next);
      }

      /** Where Play starts when no earlier note is selected: the beginning of the last phrase. */
      function tapeLastPhraseStart(items) {
        let i = items.length - 1;
        while (i > 0) {
          const count = items.length - i;
          if (count >= TAPE_REPEAT_MAX_NOTES) break;
          if (count >= TAPE_REPEAT_MIN_NOTES && items[i - 1].brk) break;
          i--;
        }
        return i;
      }

      /** Plays from a note to the last one heard, each note as long as it was heard (at the chosen speed). */
      function tapePlayFrom(idx) {
        const tape = state.tape;
        const items = tape.items;
        tapeClearTimers();
        if (idx < 0 || idx >= items.length) {
          tape.playing = false;
          tapeSyncControls();
          return;
        }
        const speed = TAPE_SPEEDS[tape.speedIdx];
        const item = items[idx];
        const isLast = idx === items.length - 1;
        tape.playing = true;
        tape.cursor = idx;
        tape.cursorFrame = item.start;
        tapeSoundItem(idx);
        const durMs = Math.min(TAPE_NOTE_MAX_MS, Math.max(isLast ? TAPE_STEP_MIN_MS : 70, (item.d * tapeFrameMs()) / speed));
        const gapFrames = Math.min(item.gap, TAPE_MAX_GAP_FRAMES);
        const gapMs = Math.min(TAPE_GAP_MAX_MS, (gapFrames * tapeFrameMs()) / speed);
        // A silence follows (or this is the last note): the note stops. Otherwise it glides into the next one.
        if (isLast || gapFrames > 4) {
          tape.holdTimer = setTimeout(() => {
            tape.holdTimer = null;
            stopSustainedSwaraTone();
          }, durMs);
        }
        tape.timer = setTimeout(() => {
          tape.timer = null;
          if (isLast) {
            tape.playing = false;
            tapeSyncControls();
          } else {
            tapePlayFrom(idx + 1);
          }
        }, durMs + (isLast ? 0 : gapMs));
        renderHeardTape();
      }

      /**
       * Play / pause of the replay. Play starts at the selected note. With no earlier note
       * selected it plays the last phrase; pressed again when a replay has reached the end, it
       * plays the same stretch once more (so a line can be practised over and over).
       */
      function tapeTogglePlay() {
        const tape = getHeardTape();
        const n = tape.items.length;
        if (n === 0 || !isTapeInReach()) return;
        if (tape.playing) {
          tapeStopPlayback();
          return;
        }
        tapeTakeOver();
        let from;
        if (tape.cursor >= 0 && tape.cursor < n - 1) from = tape.cursor;
        else if (tape.repeatFrame >= 0) from = tapeIndexAtFrame(tape.items, tape.repeatFrame);
        else from = tapeLastPhraseStart(tape.items);
        tape.repeatFrame = tape.items[from].start;
        tapePlayFrom(from);
      }

      function tapeCycleSpeed() {
        const tape = state.tape;
        tape.speedIdx = (tape.speedIdx + 1) % TAPE_SPEEDS.length;
        tapeSyncControls();
      }

      /** Enables, labels and marks the replay buttons for where the cursor is. */
      function tapeSyncControls() {
        const tape = state.tape;
        const n = tape.items.length;
        const setDisabled = (btn, off) => {
          if (btn && btn.disabled !== off) btn.disabled = off;
        };
        const setLabel = (btn, label) => {
          if (btn && btn.getAttribute('aria-label') !== label) btn.setAttribute('aria-label', label);
        };
        const playBtn = document.getElementById('btnTapePlay');
        const speedBtn = document.getElementById('btnTapeSpeed');
        setDisabled(document.getElementById('btnTapePrev'), n === 0 || tape.cursor === 0);
        setDisabled(document.getElementById('btnTapeNext'), n === 0 || tape.cursor < 0 || tape.cursor >= n - 1);
        setDisabled(playBtn, n === 0);
        if (playBtn) {
          const icon = tape.playing ? 'ic-pause' : 'ic-play';
          if (playBtn.dataset.icon !== icon) {
            playBtn.dataset.icon = icon;
            playBtn.classList.toggle('is-playing', tape.playing);
            playBtn.setAttribute('aria-pressed', tape.playing ? 'true' : 'false');
            setSvgIcon(document.getElementById('tapePlayIcon'), icon);
          }
          setLabel(playBtn, t(tape.playing ? 'tape_pause_aria' : 'tape_play_aria'));
        }
        if (speedBtn) {
          const label = TAPE_SPEED_LABELS[tape.speedIdx];
          if (speedBtn.textContent !== label) speedBtn.textContent = label;
          setLabel(speedBtn, t('tape_speed_aria', { speed: label }));
        }
      }

      /**
       * Draws the strip of heard notes. Only the notes in view are in the page (the strip can hold
       * thousands); each has the same width, so a note's place is its index times TAPE_TOKEN_W.
       * While listening the strip follows the newest note; when the cursor moves, the strip brings
       * it into view (after that it can be scrolled away by hand).
       */
      function renderHeardTape() {
        const strip = document.getElementById('heardTape');
        const track = document.getElementById('heardTapeTrack');
        if (!strip || !track) return;
        const tape = getHeardTape();
        const items = tape.items;
        const n = items.length;
        const emptyEl = document.getElementById('heardTapeEmpty');
        if (emptyEl && emptyEl.hidden !== (n > 0)) emptyEl.hidden = n > 0;
        tapeSyncControls();
        // A pointer is down on the strip: it holds still until the pointer lifts
        if (tape.held) return;

        const trackW = n > 0 ? n * TAPE_TOKEN_W + 2 * TAPE_PAD : 0;
        if (tape.trackW !== trackW) {
          tape.trackW = trackW;
          track.style.width = `${trackW}px`;
        }
        const viewW = strip.clientWidth;
        if (viewW <= 0) return;

        if (tape.cursor >= 0) {
          if (tape.shownCursor !== tape.cursor) {
            tape.shownCursor = tape.cursor;
            const x = TAPE_PAD + tape.cursor * TAPE_TOKEN_W;
            if (x < strip.scrollLeft + TAPE_TOKEN_W || x > strip.scrollLeft + viewW - 2 * TAPE_TOKEN_W) {
              strip.scrollLeft = Math.max(0, x - viewW / 2 + TAPE_TOKEN_W / 2);
            }
          }
        } else {
          tape.shownCursor = -1;
          if (tape.followLive) strip.scrollLeft = Math.max(0, trackW - viewW);
        }

        const scrollX = strip.scrollLeft;
        const first = Math.max(0, Math.floor((scrollX - TAPE_PAD) / TAPE_TOKEN_W) - 3);
        const last = Math.min(n - 1, Math.ceil((scrollX + viewW - TAPE_PAD) / TAPE_TOKEN_W) + 3);
        const clockSlots = getActiveClockSlots();
        const hasRaga = !!getClockDisplayRaga();
        const swaras = [];
        for (let pos = 0; pos < 12; pos++) swaras.push(tapeSwaraAt(pos, clockSlots));
        const isLive = tape.cursor < 0 && state.transportState === 'recording';
        const renderKey = [tape.key, first, last, tape.cursor, isLive ? 1 : 0, currentLang, hasRaga ? 1 : 0,
          swaras.map(s => s.key + (s.inRaga ? '' : '-')).join(',')].join('|');
        if (tape.renderKey === renderKey) return;
        tape.renderKey = renderKey;
        const html = [];
        for (let i = first; i <= last; i++) {
          const it = items[i];
          const swara = swaras[it.pos];
          let cls = 'tape-note';
          let current = '';
          if (i === tape.cursor) {
            cls += ' is-cursor';
            current = ' aria-current="true"';
          }
          if (isLive && i === n - 1) cls += ' is-newest';
          if (it.d < TAPE_SHORT_FRAMES) cls += ' is-short';
          if (it.oct > 0) cls += ' is-tara';
          if (it.oct < 0) cls += ' is-mandra';
          if (hasRaga && !swara.inRaga) cls += ' is-foreign';
          if (it.brk) cls += ' ends-phrase';
          html.push(`<button type="button" class="${cls}" style="left:${TAPE_PAD + i * TAPE_TOKEN_W}px" data-i="${i}" tabindex="-1"${current}>${getSwaraVariant(swara.key)}</button>`);
        }
        track.innerHTML = html.join('');
      }

      // =========================================================================
      // 12. LANGUAGE & THEME CONTROLLERS + MAIN ANIMATION LOOP & EVENT LISTENERS
      // =========================================================================

      function applyTheme(theme) {
        const next = theme === 'dark' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', next);
        cachedClockTheme = null;
        const icon = document.getElementById('themeToggleIcon');
        if (icon) setSvgIcon(icon, next === 'dark' ? 'ic-sun' : 'ic-moon');
        const toggleThemeBtn = document.getElementById('btnThemeToggle');
        if (toggleThemeBtn) toggleThemeBtn.setAttribute('aria-pressed', next === 'dark' ? 'true' : 'false');
        try { localStorage.setItem('paattu_theme', next); } catch (_) {}
        try {
          if (isAndroidApp() && window.AndroidBridge.onThemeChanged) {
            window.AndroidBridge.onThemeChanged(next);
          }
        } catch (_) {}
        if (state.activePane === 'ragas') {
          renderRagaExplorer();
        }
      }

      // Android native WebView bridge callbacks (no-ops unless invoked by Android host)
      window.__paattuAndroidCaptureStarted = function (sampleRate, stereo) {
        const rd = state.ragaDetect;
        rd.srutiLock = 'auto';
        rdStartSession(sampleRate || 16000, stereo !== false, rdCreateDefaultFrontEnd);
        state.recordSource = 'tab';
        rd.sourceMode = 'tab';
        rd.isRunning = true;
        rd.isPaused = false;
        rd.streamEnded = false;
        rd.lastRenderedAutoPause = null;
        rd.lastUiUpdateMs = 0;
        rd.androidStopRequested = false;
        rd.pcmTap = {
          kind: 'android-playback',
          disconnect() {
            try {
              if (isAndroidApp() && window.AndroidBridge.stopAppAudioCapture) {
                rd.androidStopRequested = true;
                window.AndroidBridge.stopAppAudioCapture();
              }
            } catch (_) {}
          }
        };
        state.transportState = 'recording';
        setActivePane('detective');
        updateTransportUI();
        renderRagaDetectorUI();
      };

      window.__paattuAndroidPcm = function (b64, totalFrames) {
        const rd = state.ragaDetect;
        if (!rd.isRunning || rd.isPaused || !rd.frontEnd || !b64) return;
        const bin = atob(b64);
        const bytes = bin.length;
        const view = new DataView(new ArrayBuffer(bytes));
        for (let i = 0; i < bytes; i++) view.setUint8(i, bin.charCodeAt(i));
        const stereo = !!rd.inputStereo;
        const frames = stereo ? (bytes >> 2) : (bytes >> 1);
        if (frames <= 0) return;
        const left = new Float32Array(frames);
        const right = stereo ? new Float32Array(frames) : null;
        if (stereo) {
          for (let i = 0; i < frames; i++) {
            left[i] = view.getInt16(i * 4, true) / 32768.0;
            right[i] = view.getInt16(i * 4 + 2, true) / 32768.0;
          }
        } else {
          for (let i = 0; i < frames; i++) {
            left[i] = view.getInt16(i * 2, true) / 32768.0;
          }
        }
        rdOnLivePcm(left, right, { totalSamples: typeof totalFrames === 'number' ? totalFrames : undefined });
      };

      window.__paattuAndroidCaptureStopped = function (errCode) {
        const rd = state.ragaDetect;
        // The native side also confirms a stop that the page itself asked for (Stop pressed, or a
        // switch to Mic). The page has already moved on by then, so that confirmation changes nothing.
        const askedByPage = !!rd.androidStopRequested;
        rd.androidStopRequested = false;
        if (askedByPage && !errCode) return;
        if (rd.pcmTap && rd.pcmTap.kind === 'android-playback') {
          rd.pcmTap = null; // Avoid re-entrancy calling stopAppAudioCapture again
        }
        const hadNotes = !!(rd.notes && rd.notes.length >= 6);
        if (rd.isRunning && rd.sourceMode === 'tab') {
          rdStopLiveFeed();
        }
        if (hadNotes && !errCode) {
          rd.isPaused = true;
          rd.streamEnded = true;
          state.transportState = 'record_paused';
        } else {
          rd.isPaused = false;
          rd.streamEnded = false;
          state.transportState = 'stopped';
          if (errCode) setActivePane('ragas');
        }
        if (errCode) {
          rd.captureError = errCode === 'min_sdk'
            ? t('rd_err_android_min')
            : (errCode === 'denied' ? t('rd_err_android_denied') : String(errCode));
        } else {
          rd.captureError = null;
        }
        updateTransportUI();
        renderRagaDetectorUI();
      };

      // =========================================================================
      // 13. KUYIL MASCOT INTERACTIVE ANIMATED TUTORIAL ENGINE
      // =========================================================================
      const TUT_SEEN_KEY = 'ept_guide_seen_v1';
      const TUT_STEP_MS = 5800;

      const TUTORIAL_RECIPES = {
        sing: {
          titleKey: 'tut_r_sing_title',
          steps: [
            { target: '#btnSourceMic',     titleKey: 'tut_r_sing_s1_t', bodyKey: 'tut_r_sing_s1_b', safeAutoPane: 'detective', actionMood: 'listen' },
            { target: '#clockRotateBar',   titleKey: 'tut_r_sing_s2_t', bodyKey: 'tut_r_sing_s2_b', ensurePane: 'detective', actionMood: 'tap' },
            { target: '#rdPhrasesBar',     titleKey: 'tut_r_sing_s4_t', bodyKey: 'tut_r_sing_s4_b', ensurePane: 'detective', actionMood: 'idle' }
          ]
        },
        youtube: {
          titleKey: 'tut_r_yt_title',
          steps: [
            { target: '#btnSourceTab',     titleKey: 'tut_r_yt_s1_t', bodyKey: 'tut_r_yt_s1_b', appTitleKey: 'tut_r_yt_s1_app_t', appBodyKey: 'tut_r_yt_s1_app_b', safeAutoPane: 'detective', actionMood: 'listen' },
            { target: '#rdEvidenceStrip',  titleKey: 'tut_r_yt_s3_t', bodyKey: 'tut_r_yt_s3_b', ensurePane: 'detective', actionMood: 'listen' },
            { target: '#rdCandidatesList', titleKey: 'tut_r_yt_s4_t', bodyKey: 'tut_r_yt_s4_b', ensurePane: 'detective', actionMood: 'idle' }
          ]
        },
        pitch: {
          titleKey: 'tut_r_pitch_title',
          steps: [
            { target: '.sruthi-rail',      titleKey: 'tut_r_pitch_s1_t', bodyKey: 'tut_r_pitch_s1_b', ensurePane: 'ragas', actionMood: 'tap' },
            { target: '#droneSplitWrap',   titleKey: 'tut_r_pitch_s2_t', bodyKey: 'tut_r_pitch_s2_b', ensurePane: 'ragas', actionMood: 'listen' },
            { target: '#btnSourceMic',     titleKey: 'tut_r_pitch_s3_t', bodyKey: 'tut_r_pitch_s3_b', ensurePane: 'ragas', actionMood: 'listen' },
            { target: '.clock-well',       titleKey: 'tut_r_pitch_s4_t', bodyKey: 'tut_r_pitch_s4_b', ensurePane: 'ragas', actionMood: 'listen' }
          ]
        },
        explore: {
          titleKey: 'tut_r_explore_title',
          steps: [
            { target: '#btnPaneRagas',     titleKey: 'tut_r_explore_s1_t', bodyKey: 'tut_r_explore_s1_b', safeAutoPane: 'ragas', actionMood: 'tap' },
            { target: '#ragaCatList',      titleKey: 'tut_r_explore_s2_t', bodyKey: 'tut_r_explore_s2_b', ensurePane: 'ragas', actionMood: 'tap' },
            { target: '#btnPanePractice',  titleKey: 'tut_r_explore_s3_t', bodyKey: 'tut_r_explore_s3_b', safeAutoPane: 'practice', actionMood: 'tap' },
            { target: '#btnPlaySequence',  titleKey: 'tut_r_explore_s4_t', bodyKey: 'tut_r_explore_s4_b', ensurePane: 'practice', actionMood: 'listen' }
          ]
        },
        learn: {
          titleKey: 'tut_r_learn_title',
          steps: [
            { target: '#btnSourceTab',     titleKey: 'tut_r_learn_s1_t', bodyKey: 'tut_r_learn_s1_b', appTitleKey: 'tut_r_learn_s1_app_t', appBodyKey: 'tut_r_learn_s1_app_b', safeAutoPane: 'detective', actionMood: 'listen' },
            { target: '#heardTape',        titleKey: 'tut_r_learn_s2_t', bodyKey: 'tut_r_learn_s2_b', ensurePane: 'detective', actionMood: 'idle' },
            { target: '#tapeControls',     titleKey: 'tut_r_learn_s3_t', bodyKey: 'tut_r_learn_s3_b', ensurePane: 'detective', actionMood: 'tap' }
          ]
        }
      };

      const tutState = {
        active: false,
        recipeId: null,
        stepIdx: 0,
        paused: false,
        elapsedMs: 0,
        lastTickMs: 0,
        rafId: null,
        flightRafId: null,
        mascotPos: null,
        stepTimers: [],
        paneBefore: 'ragas'
      };

      function tutClearTimers() {
        while (tutState.stepTimers.length > 0) {
          clearTimeout(tutState.stepTimers.pop());
        }
        if (tutState.rafId) {
          cancelAnimationFrame(tutState.rafId);
          tutState.rafId = null;
        }
        if (tutState.flightRafId) {
          cancelAnimationFrame(tutState.flightRafId);
          tutState.flightRafId = null;
        }
      }

      function tutSetMascotTransform(mascotEl, x, y, facing, bankDeg) {
        mascotEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        const flipEl = mascotEl.querySelector('.tut-kuyil-flip');
        if (flipEl) {
          flipEl.style.transform = `scaleX(${facing < 0 ? -1 : 1}) rotate(${(bankDeg || 0).toFixed(1)}deg)`;
        }
        tutState.mascotPos = { x, y, facing: facing < 0 ? -1 : 1 };
      }

      function tutGetGuidePerchPos(mascotEl) {
        const mw = mascotEl.offsetWidth || 60;
        const mh = mascotEl.offsetHeight || 56;
        const guideBtn = document.getElementById('btnTutorialGuide');
        if (!guideBtn) return { x: Math.max(8, window.innerWidth - mw - 24), y: 12, facing: -1 };
        const gr = guideBtn.getBoundingClientRect();
        return {
          x: Math.max(4, Math.min(window.innerWidth - mw - 4, gr.left + gr.width * 0.5 - mw * 0.5)),
          y: Math.max(2, gr.top - mh * 0.55),
          facing: -1
        };
      }

      function tutFlyMascotTo(mascotEl, dest, onArrive, animate) {
        if (tutState.flightRafId) {
          cancelAnimationFrame(tutState.flightRafId);
          tutState.flightRafId = null;
        }
        const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const start = tutState.mascotPos || tutGetGuidePerchPos(mascotEl);
        const dx = dest.x - start.x;
        const dy = dest.y - start.y;
        const dist = Math.hypot(dx, dy);
        if (!animate || reduced || dist < 12) {
          tutSetMascotTransform(mascotEl, dest.x, dest.y, dest.facing, 0);
          if (onArrive) onArrive();
          return;
        }
        const flyFacing = dx < -6 ? -1 : (dx > 6 ? 1 : dest.facing);
        const lift = Math.max(36, Math.min(130, dist * 0.28));
        const ctrlX = (start.x + dest.x) * 0.5;
        const ctrlY = Math.max(2, Math.min(start.y, dest.y) - lift);
        const durMs = Math.max(460, Math.min(760, 400 + dist * 0.36));
        const t0 = performance.now();
        mascotEl.setAttribute('data-mood', 'travel');
        const tick = (now) => {
          if (!tutState.active) return;
          const u = Math.min(1, (now - t0) / durMs);
          // Smooth cubic ease in-out along a soaring parabolic arc
          const t = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
          const inv = 1 - t;
          const x = inv * inv * start.x + 2 * inv * t * ctrlX + t * t * dest.x;
          const y = inv * inv * start.y + 2 * inv * t * ctrlY + t * t * dest.y;
          const bankDeg = (1 - 2 * u) * -14;
          tutSetMascotTransform(mascotEl, x, y, u > 0.9 ? dest.facing : flyFacing, bankDeg);
          if (u < 1) {
            tutState.flightRafId = requestAnimationFrame(tick);
          } else {
            tutState.flightRafId = null;
            tutSetMascotTransform(mascotEl, dest.x, dest.y, dest.facing, 0);
            if (onArrive) onArrive();
          }
        };
        tutState.flightRafId = requestAnimationFrame(tick);
      }

      function markGuideSeen() {
        try { localStorage.setItem(TUT_SEEN_KEY, '1'); } catch (_) {}
        const dot = document.getElementById('guideUnseenDot');
        if (dot) dot.hidden = true;
      }

      function initGuideUnseenDot() {
        const dot = document.getElementById('guideUnseenDot');
        if (!dot) return;
        let seen = false;
        try { seen = localStorage.getItem(TUT_SEEN_KEY) === '1'; } catch (_) {}
        dot.hidden = seen;
      }

      function tutGetCurrentStep() {
        const recipe = TUTORIAL_RECIPES[tutState.recipeId];
        if (!recipe) return null;
        return recipe.steps[tutState.stepIdx] || null;
      }

      function tutTriggerClickRipple(cx, cy) {
        const ripple = document.getElementById('tutClickRipple');
        if (!ripple) return;
        ripple.style.left = `${Math.round(cx)}px`;
        ripple.style.top = `${Math.round(cy)}px`;
        ripple.classList.remove('is-pulsing');
        void ripple.offsetWidth;
        ripple.classList.add('is-pulsing');
      }

      function tutPositionOverlay(opts) {
        if (!tutState.active) return;
        const step = tutGetCurrentStep();
        if (!step) return;
        const targetEl = document.querySelector(step.target);
        const spotEl = document.getElementById('tutSpotlight');
        const mascotEl = document.getElementById('tutMascot');
        const dockEl = document.getElementById('tutCaptionDock');
        if (!targetEl || !spotEl || !mascotEl || !dockEl) return;

        const r = targetEl.getBoundingClientRect();
        const pad = 5;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const sx = Math.max(4, r.left - pad);
        const sy = Math.max(4, r.top - pad);
        const sw = Math.min(vw - sx - 4, Math.max(24, r.width + pad * 2));
        const sh = Math.min(vh - sy - 4, Math.max(24, r.height + pad * 2));

        spotEl.style.left = `${Math.round(sx)}px`;
        spotEl.style.top = `${Math.round(sy)}px`;
        spotEl.style.width = `${Math.round(sw)}px`;
        spotEl.style.height = `${Math.round(sh)}px`;

        // Smart dock flip: keep caption dock clear of the highlighted target
        const dockRectPrev = dockEl.getBoundingClientRect();
        const dockH = dockRectPrev.height || 168;
        const dockBottomTop = vh - dockH - 20;
        const overlapsBottom = (sy + sh) > dockBottomTop && (sx + sw) > (vw - 410);
        dockEl.classList.toggle('is-top', overlapsBottom && sy > (dockH + 80));

        // Compute landing perch directly ON the target button/menu (never covering Swara Chakram face)
        const mw = mascotEl.offsetWidth || 60;
        const mh = mascotEl.offsetHeight || 56;
        const footFracY = 0.90;
        const clockEl = document.querySelector('.swara-clock-wrap');
        const cRect = clockEl ? clockEl.getBoundingClientRect() : null;
        const hasClock = !!(cRect && cRect.width > 0 && cRect.height > 0);
        const clampX = (x) => Math.max(4, Math.min(vw - mw - 4, x));
        const clampY = (y) => Math.max(2, Math.min(vh - mh - 4, y));

        const targetCenterX = r.left + r.width * 0.5;
        let landX = clampX(targetCenterX - mw * 0.5);
        let landY = r.top - mh * footFracY;
        let facing = targetCenterX >= vw * 0.5 ? -1 : 1;
        let tapX = targetCenterX;
        let tapY = r.top + Math.min(r.height * 0.5, 22);

        if (step.target === '.clock-well' && hasClock) {
          // Perch on the outer top-right rim corner so the Swara Chakram stays completely readable
          landX = clampX(cRect.right - mw * 0.72);
          landY = clampY(cRect.top - mh * 0.62);
          facing = -1;
          tapX = cRect.left + cRect.width * 0.5;
          tapY = cRect.top + 16;
        } else if (r.top < mh * 0.72) {
          // Top header button/menu: land on the pill's outer right corner leaning inward so its icon and label stay legible
          const fitsRight = (r.right + mw * 0.72) <= (vw - 4);
          landX = fitsRight ? clampX(r.right - mw * 0.22) : clampX(r.left - mw * 0.78);
          landY = clampY(r.bottom - mh * 0.90);
          facing = fitsRight ? -1 : 1;
        } else if (r.height > 110) {
          // Tall panel/list: perch cleanly atop the left-center header rim
          const perchX = r.left + Math.min(r.width * 0.45, 128);
          landX = clampX(perchX - mw * 0.5);
          landY = clampY(r.top - mh * footFracY);
          facing = 1;
          tapX = perchX;
          tapY = r.top + 14;
        } else {
          // Compact buttons and horizontal bars: land feet squarely on the top border
          landY = clampY(r.top - mh * footFracY);
        }

        // Avoid parking the sparrow underneath the tutorial caption dock
        const dockNow = dockEl.getBoundingClientRect();
        if (dockNow.width > 0 && dockNow.height > 0 &&
            !(landX + mw <= dockNow.left || landX >= dockNow.right || landY + mh <= dockNow.top || landY >= dockNow.bottom)) {
          landY = clampY(dockNow.top - mh - 4);
        }

        const dest = { x: landX, y: landY, facing, tapX, tapY };
        if (opts && opts.animate) {
          tutFlyMascotTo(mascotEl, dest, opts.onArrive, true);
        } else if (!tutState.flightRafId) {
          tutSetMascotTransform(mascotEl, dest.x, dest.y, dest.facing, 0);
        }
        return dest;
      }

      function tutSyncDockText() {
        if (!tutState.active) return;
        const recipe = TUTORIAL_RECIPES[tutState.recipeId];
        const step = tutGetCurrentStep();
        if (!recipe || !step) return;
        const total = recipe.steps.length;
        const isLast = tutState.stepIdx >= total - 1;
        const onAndroid = isAndroidApp();

        const badgeEl = document.getElementById('tutRecipeBadge');
        const counterEl = document.getElementById('tutStepCounter');
        const titleEl = document.getElementById('tutStepTitle');
        const bodyEl = document.getElementById('tutStepBody');
        const prevBtn = document.getElementById('btnTutPrev');
        const nextBtn = document.getElementById('btnTutNext');
        const pauseIcon = document.getElementById('tutPauseIcon');
        const pauseLabel = document.getElementById('tutPauseLabel');
        const dotsEl = document.getElementById('tutStepDots');

        if (badgeEl) badgeEl.textContent = t(recipe.titleKey);
        if (counterEl) counterEl.textContent = t('tut_step_of', { cur: tutState.stepIdx + 1, total });
        if (titleEl) titleEl.textContent = t((onAndroid && step.appTitleKey) ? step.appTitleKey : step.titleKey);
        if (bodyEl) bodyEl.textContent = t((onAndroid && step.appBodyKey) ? step.appBodyKey : step.bodyKey);
        if (prevBtn) {
          prevBtn.textContent = t('tut_prev');
          prevBtn.disabled = tutState.stepIdx <= 0;
        }
        if (nextBtn) {
          nextBtn.textContent = isLast ? t('tut_done') : t('tut_next');
        }
        if (pauseLabel && pauseIcon) {
          if (isLast && tutState.paused && tutState.elapsedMs >= TUT_STEP_MS) {
            pauseLabel.textContent = t('tut_replay');
            setSvgIcon(pauseIcon, 'ic-reset');
          } else if (tutState.paused) {
            pauseLabel.textContent = t('tut_resume');
            setSvgIcon(pauseIcon, 'ic-play');
          } else {
            pauseLabel.textContent = t('tut_pause');
            setSvgIcon(pauseIcon, 'ic-pause');
          }
        }
        if (dotsEl) {
          dotsEl.innerHTML = '';
          for (let i = 0; i < total; i++) {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'tut-step-dot' + (i === tutState.stepIdx ? ' active' : '');
            dot.setAttribute('aria-label', t('tut_step_of', { cur: i + 1, total }));
            dot.addEventListener('click', () => tutGoToStep(i));
            dotsEl.appendChild(dot);
          }
        }
      }

      function tutTickProgress(nowMs) {
        if (!tutState.active) return;
        const fillEl = document.getElementById('tutProgressFill');
        if (!tutState.paused) {
          const dt = tutState.lastTickMs ? Math.min(120, Math.max(0, nowMs - tutState.lastTickMs)) : 0;
          tutState.elapsedMs += dt;
          const pct = Math.min(100, (tutState.elapsedMs / TUT_STEP_MS) * 100);
          if (fillEl) fillEl.style.width = `${pct.toFixed(1)}%`;
          if (tutState.elapsedMs >= TUT_STEP_MS) {
            const recipe = TUTORIAL_RECIPES[tutState.recipeId];
            if (recipe && tutState.stepIdx < recipe.steps.length - 1) {
              tutGoToStep(tutState.stepIdx + 1);
              return;
            }
            tutState.paused = true;
            tutSyncDockText();
            return;
          }
        }
        tutState.lastTickMs = nowMs;
        tutState.rafId = requestAnimationFrame(tutTickProgress);
      }

      function tutGoToStep(idx) {
        const recipe = TUTORIAL_RECIPES[tutState.recipeId];
        if (!recipe) return;
        tutClearTimers();
        tutState.stepIdx = Math.max(0, Math.min(recipe.steps.length - 1, idx));
        tutState.elapsedMs = 0;
        tutState.lastTickMs = performance.now();

        const step = tutGetCurrentStep();
        if (step.ensurePane && state.activePane !== step.ensurePane) {
          setActivePane(step.ensurePane);
        }

        const fillEl = document.getElementById('tutProgressFill');
        if (fillEl) fillEl.style.width = '0%';
        tutSyncDockText();

        const targetEl = document.querySelector(step.target);
        if (targetEl && targetEl.scrollIntoView) {
          const r = targetEl.getBoundingClientRect();
          if (r.top < 12 || r.bottom > window.innerHeight - 12) {
            const scrollBeh = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'auto' : 'smooth';
            try { targetEl.scrollIntoView({ behavior: scrollBeh, block: 'nearest' }); } catch (_) {}
          }
        }

        const mascotEl = document.getElementById('tutMascot');
        tutPositionOverlay({
          animate: true,
          onArrive: () => {
            if (!tutState.active) return;
            const destNow = tutPositionOverlay();
            if (mascotEl) mascotEl.setAttribute('data-mood', 'tap');
            if (destNow) tutTriggerClickRipple(destNow.tapX, destNow.tapY);
            tutState.stepTimers.push(setTimeout(() => {
              if (!tutState.active) return;
              if (step.safeAutoPane && state.activePane !== step.safeAutoPane) {
                setActivePane(step.safeAutoPane);
                tutPositionOverlay();
              }
              if (mascotEl) mascotEl.setAttribute('data-mood', step.actionMood || 'idle');
            }, 460));
          }
        });

        tutState.rafId = requestAnimationFrame(tutTickProgress);
      }

      function startTutorial(recipeId) {
        if (!TUTORIAL_RECIPES[recipeId]) return;
        closeTutorialMenu();
        closeDroneMenu();
        closeToolsMenu();
        hideSpeechBubble();
        markGuideSeen();
        tutState.paneBefore = state.activePane;

        tutState.active = true;
        tutState.recipeId = recipeId;
        tutState.paused = false;
        document.body.classList.add('tut-active');

        const layer = document.getElementById('tutOverlayLayer');
        if (layer) {
          layer.hidden = false;
          layer.setAttribute('aria-hidden', 'false');
        }
        // Start flight directly from the perched sparrow sitting on the Guide button
        const mascotEl = document.getElementById('tutMascot');
        if (mascotEl) {
          const origin = tutGetGuidePerchPos(mascotEl);
          tutSetMascotTransform(mascotEl, origin.x, origin.y, origin.facing, 0);
        }
        tutGoToStep(0);
      }

      function stopTutorial() {
        if (!tutState.active) return;
        tutClearTimers();
        tutState.active = false;
        tutState.recipeId = null;
        tutState.paused = false;
        tutState.mascotPos = null;
        document.body.classList.remove('tut-active');
        const layer = document.getElementById('tutOverlayLayer');
        if (layer) {
          layer.hidden = true;
          layer.setAttribute('aria-hidden', 'true');
        }
        // If the tutorial previewed Detective while stopped, return cleanly to Ragas
        if (state.transportState === 'stopped' && state.activePane === 'detective') {
          setActivePane(tutState.paneBefore || 'ragas');
        }
      }

      window.__paattuHandleBack = function () {
        if (tutState.active) { stopTutorial(); return true; }
        if (state.tutorialMenuOpen) { closeTutorialMenu(); return true; }
        if (state.droneMenuOpen) { closeDroneMenu(); return true; }
        if (state.toolsMenuOpen) { closeToolsMenu(); return true; }
        const calib = document.getElementById('calibrationDrawer');
        if (calib && calib.classList.contains('open')) { calib.classList.remove('open'); return true; }
        if (isRecordSessionActive() && state.activePane !== 'detective') { setActivePane('detective'); return true; }
        if (state.transportState !== 'stopped') { transportStop(); return true; }
        if (state.activePane !== 'ragas') { setActivePane('ragas'); return true; }
        return false;
      };

      function applyLanguage(lang) {
        currentLang = (lang === 'en') ? 'en' : 'ml';
        document.documentElement.setAttribute('lang', currentLang);
        document.title = t('doc_title');
        const descMeta = document.querySelector('meta[name="description"]');
        if (descMeta) descMeta.setAttribute('content', t('doc_desc'));
        try { localStorage.setItem('paattu_lang', currentLang); } catch (_) {}

        const btnMl = document.getElementById('btnLangMl');
        const btnEn = document.getElementById('btnLangEn');
        if (btnMl) {
          btnMl.classList.toggle('active', currentLang === 'ml');
          btnMl.setAttribute('aria-pressed', currentLang === 'ml' ? 'true' : 'false');
        }
        if (btnEn) {
          btnEn.classList.toggle('active', currentLang === 'en');
          btnEn.setAttribute('aria-pressed', currentLang === 'en' ? 'true' : 'false');
        }

        document.querySelectorAll('[data-i18n]').forEach(el => {
          const key = el.getAttribute('data-i18n');
          if (key) el.textContent = t(key);
        });
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
          const key = el.getAttribute('data-i18n-placeholder');
          if (key) el.setAttribute('placeholder', t(key));
        });
        document.querySelectorAll('[data-i18n-aria]').forEach(el => {
          const key = el.getAttribute('data-i18n-aria');
          if (key) el.setAttribute('aria-label', t(key));
        });

        // Re-render all dynamic components in the active language
        updateTransportUI();
        updateDroneButtonUI();
        updateDroneModePillsUI();
        updateRagaMetadataUI();
        renderRagaExplorer();
        renderVarisaiSelector();
        renderScalePills();
        renderSwaraRibbon();
        renderCalibrationStaticLabels();
        rdPopulatePilotControls();
        renderRagaDetectorUI();
        updateAccuracyStatUI();
        if (tutState.active) {
          tutSyncDockText();
          tutPositionOverlay();
        }
        hideSpeechBubble();
      }

      function tickLoop(nowMs) {
        const dtSec = Math.min(0.1, Math.max(0.001, (nowMs - state.lastFrameTime) / 1000));
        state.lastFrameTime = nowMs;

        if (state.isCalibrating) {
          stepSelfCalibration(nowMs, dtSec);
          drawSwaraClockCanvas(nowMs);
          requestAnimationFrame(tickLoop);
          return;
        }

        const rd = state.ragaDetect;
        const isRecPaused = state.transportState === 'record_paused' || !!(rd && rd.isPaused);

        if (rd && rd.isRunning && !isRecPaused && rd.sourceMode === 'tab') {
          stepRagaDetectorLive(nowMs, dtSec, true);
          drawSwaraClockCanvas(nowMs);
          requestAnimationFrame(tickLoop);
          return;
        }

        let detected = null;
        const isMicAutoPaused = !!(rd && rd.isRunning && rd.autoPauseReason && !state.isDroneOn);
        if (state.isListening && !isRecPaused && !isMicAutoPaused && state.analyser && state.timeDomainBuf) {
          state.analyser.getFloatTimeDomainData(state.timeDomainBuf);
          detected = detectMicPitch(state.timeDomainBuf, state.audioCtx.sampleRate, nowMs);
        }

        if (detected) {
          processDetectedPitch(detected.frequency, detected.clarity, dtSec, nowMs, false, getLivePitchSaHz());

          if (state.isDroneOn) {
            if (!state.droneVoiceConfirmed && state.droneLastVoiceMs > 0 && (nowMs - state.droneLastVoiceMs) > 450) {
              state.droneVoicedCount = 0;
              state.droneSingStartMs = null;
            }
            state.droneLastVoiceMs = nowMs;
            if (state.droneSingStartMs === null) {
              state.droneSingStartMs = nowMs;
            }
            state.droneVoicedCount = (state.droneVoicedCount || 0) + 1;
            if (state.droneVoicedCount >= 4) {
              state.droneVoiceConfirmed = true;
            }
          }
        }

        let didPlotLead = false;
        if (
          state.isListening &&
          !isRecPaused &&
          !state.isDroneOn &&
          rd &&
          rd.isRunning &&
          rd.sourceMode === 'mic'
        ) {
          didPlotLead = !!stepRagaDetectorLive(nowMs, dtSec, !detected && rd.isOpen);
        }

        // A played note (Varisai, a tapped swara) is exact, so it is shown without the smoothing
        // that detected pitch gets: the bead, its colour and the swara it is judged against all
        // change on the same frame. (With the smoothing, the first two frames of every new note
        // showed the old pitch judged against the new swara: a red flash of the bead, and in the
        // note trail the old note took over the new swara's name.)
        const showsPlayedNote = !detected && !didPlotLead && !!state.sustainedNote;
        if (showsPlayedNote) {
          if (state.shownPlayedHz !== state.sustainedNote.freqHz) {
            state.shownPlayedHz = state.sustainedNote.freqHz;
            state.recentPitchesHz = [];
            state.smoothedFreqHz = null;
          }
          processDetectedPitch(state.sustainedNote.freqHz, 0.99, dtSec, nowMs, true, state.sustainedNote.saHz || null);
        } else {
          state.shownPlayedHz = null;
          if (!detected && !didPlotLead) {
            state.livePitchPoint = null;
            state.clockSmoothedAngleRad = null;
          }
        }

        if (
          state.isDroneOn &&
          state.droneVoiceConfirmed &&
          state.droneSingStartMs !== null &&
          (nowMs - state.droneSingStartMs) >= 1000
        ) {
          if ((nowMs - state.droneLastVoiceMs) < 650 || state.droneVoicedCount >= 8) {
            stopTamburaDrone();
          } else {
            state.droneVoiceConfirmed = false;
            state.droneVoicedCount = 0;
            state.droneSingStartMs = null;
          }
        }

        drawSwaraClockCanvas(nowMs);
        requestAnimationFrame(tickLoop);
      }

      function bindUIEvents() {
        // Direct Mic / Tab (App) Listening Toggles + Shared Pause Button + Varisai Play/Stop Toggle
        const btnPause = document.getElementById('btnTransportPause');
        const btnPlaySeq = document.getElementById('btnPlaySequence');
        const btnSrcMic = document.getElementById('btnSourceMic');
        const btnSrcTab = document.getElementById('btnSourceTab');
        if (btnPause) btnPause.addEventListener('click', transportPause);
        if (btnPlaySeq) {
          btnPlaySeq.addEventListener('click', () => {
            if (state.transportState === 'playing' || state.transportState === 'play_paused') {
              transportStop();
            } else {
              transportPlay();
            }
          });
        }
        if (btnSrcMic) btnSrcMic.addEventListener('click', () => toggleRecordSource('mic'));
        if (btnSrcTab) btnSrcTab.addEventListener('click', () => toggleRecordSource('tab'));

        document.getElementById('btnToggleDrone').addEventListener('click', toggleTamburaDrone);

        // Unified Raga Lineage parent Melakarta button inside #paneRagas
        const btnCatParentMela = document.getElementById('btnCatParentMela');
        if (btnCatParentMela) {
          btnCatParentMela.addEventListener('click', () => {
            const targetId = btnCatParentMela.dataset.targetRagaId;
            if (targetId) selectRagaById(targetId, true, true);
          });
        }

        // Kuyil Interactive Guide Menu & Dock controls
        const btnTutGuide = document.getElementById('btnTutorialGuide');
        if (btnTutGuide) {
          btnTutGuide.addEventListener('click', (e) => {
            e.stopPropagation();
            markGuideSeen();
            if (state.tutorialMenuOpen) closeTutorialMenu();
            else openTutorialMenu();
          });
        }
        document.querySelectorAll('[data-tut-recipe]').forEach(btn => {
          btn.addEventListener('click', () => {
            const recId = btn.getAttribute('data-tut-recipe');
            if (recId) startTutorial(recId);
          });
        });
        const btnTutClose = document.getElementById('btnTutClose');
        if (btnTutClose) btnTutClose.addEventListener('click', stopTutorial);
        const btnTutPrev = document.getElementById('btnTutPrev');
        if (btnTutPrev) {
          btnTutPrev.addEventListener('click', () => {
            if (tutState.stepIdx > 0) tutGoToStep(tutState.stepIdx - 1);
          });
        }
        const btnTutNext = document.getElementById('btnTutNext');
        if (btnTutNext) {
          btnTutNext.addEventListener('click', () => {
            const recipe = TUTORIAL_RECIPES[tutState.recipeId];
            if (!recipe) return;
            if (tutState.stepIdx >= recipe.steps.length - 1) stopTutorial();
            else tutGoToStep(tutState.stepIdx + 1);
          });
        }
        const btnTutPause = document.getElementById('btnTutPause');
        if (btnTutPause) {
          btnTutPause.addEventListener('click', () => {
            const recipe = TUTORIAL_RECIPES[tutState.recipeId];
            if (!recipe) return;
            const isFinished = tutState.stepIdx >= recipe.steps.length - 1 && tutState.paused && tutState.elapsedMs >= TUT_STEP_MS;
            if (isFinished) {
              tutState.paused = false;
              tutGoToStep(0);
              return;
            }
            tutState.paused = !tutState.paused;
            tutState.lastTickMs = performance.now();
            tutSyncDockText();
            if (!tutState.paused && !tutState.rafId) {
              tutState.rafId = requestAnimationFrame(tutTickProgress);
            }
          });
        }
        window.addEventListener('resize', () => { if (tutState.active) tutPositionOverlay(); }, { passive: true });
        window.addEventListener('scroll', () => { if (tutState.active) tutPositionOverlay(); }, { passive: true });

        // Tambura split-button dropdown bindings
        const btnDroneMode = document.getElementById('btnDroneModeMenu');
        if (btnDroneMode) {
          btnDroneMode.addEventListener('click', (e) => {
            e.stopPropagation();
            if (state.droneMenuOpen) closeDroneMenu();
            else openDroneMenu();
          });
        }
        document.querySelectorAll('.drone-mode-option').forEach(opt => {
          opt.addEventListener('click', () => {
            state.droneMode = opt.getAttribute('data-drone-mode') || 'sa-only';
            startTamburaDrone(null);
            closeDroneMenu();
          });
        });

        // Tools Popover bindings
        const btnTools = document.getElementById('btnToolsMenu');
        if (btnTools) {
          btnTools.addEventListener('click', (e) => {
            e.stopPropagation();
            if (state.toolsMenuOpen) closeToolsMenu();
            else openToolsMenu();
          });
        }

        // Close popovers on outside click; keyboard shortcuts (Space Pause/Play, Escape Stop, '/' Search)
        document.addEventListener('click', (e) => {
          if (state.tutorialMenuOpen && !e.target.closest('#tutorialMenuWrap')) closeTutorialMenu();
          if (state.droneMenuOpen && !e.target.closest('#droneSplitWrap')) closeDroneMenu();
          if (state.toolsMenuOpen && !e.target.closest('#toolsMenuWrap')) closeToolsMenu();
        });
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') {
            if (activeBubbleTarget || pendingBubbleTarget) hideSpeechBubble();
            if (tutState.active) { stopTutorial(); return; }
            if (state.tutorialMenuOpen || state.droneMenuOpen || state.toolsMenuOpen) {
              closeTutorialMenu();
              closeDroneMenu();
              closeToolsMenu();
              return;
            }
            if (state.transportState !== 'stopped') {
              transportStop();
            } else if (state.isDroneOn && state.droneNoteKey) {
              stopTamburaDrone();
            }
          } else if (tutState.active) {
            const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
            if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                const recipe = TUTORIAL_RECIPES[tutState.recipeId];
                if (recipe && tutState.stepIdx < recipe.steps.length - 1) tutGoToStep(tutState.stepIdx + 1);
                else stopTutorial();
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                if (tutState.stepIdx > 0) tutGoToStep(tutState.stepIdx - 1);
              } else if (e.key === ' ') {
                e.preventDefault();
                const pBtn = document.getElementById('btnTutPause');
                if (pBtn) pBtn.click();
              }
            }
          } else if (e.key === ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
            if (tag !== 'input' && tag !== 'textarea' && tag !== 'select' && tag !== 'button') {
              if (isTapeInReach() && (state.tape.playing || state.tape.cursor >= 0)) {
                // A replay is on, or a heard note is selected: Space plays and pauses the replay
                e.preventDefault();
                tapeTogglePlay();
              } else if (state.transportState !== 'stopped') {
                e.preventDefault();
                transportPause();
              } else if (state.activePane === 'practice') {
                e.preventDefault();
                transportPlay();
              }
            }
          } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && isTapeInReach()) {
            // One heard note back or forward (unless a list, a field or another control has the keys)
            const focused = document.activeElement;
            if (!focused || focused === document.body || (focused.closest && focused.closest('#tapeBar'))) {
              e.preventDefault();
              tapeStep(e.key === 'ArrowLeft' ? -1 : 1);
            }
          } else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
            if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
              e.preventDefault();
              openRagaExplorerAndFocusSearch(false);
            }
          }
        });

        // Language Switcher (മ | EN)
        const btnLangMl = document.getElementById('btnLangMl');
        const btnLangEn = document.getElementById('btnLangEn');
        if (btnLangMl) btnLangMl.addEventListener('click', () => applyLanguage('ml'));
        if (btnLangEn) btnLangEn.addEventListener('click', () => applyLanguage('en'));

        // Theme Switcher
        const btnThemeToggle = document.getElementById('btnThemeToggle');
        if (btnThemeToggle) {
          try {
            const saved = localStorage.getItem('paattu_theme');
            applyTheme(saved === 'dark' ? 'dark' : 'light');
          } catch (_) {
            applyTheme('light');
          }
          btnThemeToggle.addEventListener('click', () => {
            const cur = document.documentElement.getAttribute('data-theme');
            applyTheme(cur === 'dark' ? 'light' : 'dark');
          });
        }

        // Primary Header Mode Tabs (Ragas [default] | Varisai; Mic / Tab open live detection directly)
        const btnPaneRagas = document.getElementById('btnPaneRagas');
        const btnPanePractice = document.getElementById('btnPanePractice');
        if (btnPaneRagas) {
          btnPaneRagas.addEventListener('click', () => {
            setActivePane(state.activePane === 'ragas' && isRecordSessionActive() ? 'detective' : 'ragas');
          });
        }
        if (btnPanePractice) btnPanePractice.addEventListener('click', () => setActivePane('practice'));

        // Granthappura-Style Raga Classifier & Explorer bindings (Unified Single Ragam Selector)
        const ragaCatSearch = document.getElementById('ragaCatSearch');
        if (ragaCatSearch) {
          ragaCatSearch.addEventListener('input', (e) => {
            state.ragaExplorer.query = e.target.value;
            state.ragaExplorer.focusIdx = 0;
            renderRagaExplorer();
          });
          ragaCatSearch.addEventListener('keydown', (e) => {
            const rows = document.querySelectorAll('#ragaCatList .raga-cat-row');
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              if (rows.length > 0) {
                state.ragaExplorer.focusIdx = (state.ragaExplorer.focusIdx + 1) % rows.length;
                rows.forEach((r, i) => r.classList.toggle('focused', i === state.ragaExplorer.focusIdx));
                const focusedEl = rows[state.ragaExplorer.focusIdx];
                if (focusedEl && focusedEl.scrollIntoView) focusedEl.scrollIntoView({ block: 'nearest' });
              }
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              if (rows.length > 0) {
                state.ragaExplorer.focusIdx = (state.ragaExplorer.focusIdx - 1 + rows.length) % rows.length;
                rows.forEach((r, i) => r.classList.toggle('focused', i === state.ragaExplorer.focusIdx));
                const focusedEl = rows[state.ragaExplorer.focusIdx];
                if (focusedEl && focusedEl.scrollIntoView) focusedEl.scrollIntoView({ block: 'nearest' });
              }
            } else if (e.key === 'Enter') {
              e.preventDefault();
              const pickEl = rows[state.ragaExplorer.focusIdx >= 0 ? state.ragaExplorer.focusIdx : 0];
              if (pickEl && pickEl.dataset.ragaId) {
                selectRagaById(pickEl.dataset.ragaId, true, true);
              }
            } else if (e.key === 'Escape') {
              e.preventDefault();
              e.stopPropagation();
              if (state.ragaExplorer.query) {
                state.ragaExplorer.query = '';
                state.ragaExplorer.focusIdx = -1;
                ragaCatSearch.value = '';
                renderRagaExplorer();
              } else {
                ragaCatSearch.blur();
              }
            }
          });
        }
        const btnClearRagaCatSearch = document.getElementById('btnClearRagaCatSearch');
        if (btnClearRagaCatSearch) {
          btnClearRagaCatSearch.addEventListener('click', () => {
            state.ragaExplorer.query = '';
            state.ragaExplorer.focusIdx = -1;
            if (ragaCatSearch) { ragaCatSearch.value = ''; ragaCatSearch.focus(); }
            renderRagaExplorer();
          });
        }
        document.querySelectorAll('.raga-scope-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            state.ragaExplorer.scope = btn.getAttribute('data-raga-scope') || 'all';
            renderRagaExplorer();
          });
        });
        const ragaCatSort = document.getElementById('ragaCatSort');
        if (ragaCatSort) {
          ragaCatSort.addEventListener('change', (e) => {
            state.ragaExplorer.sort = e.target.value || 'popular';
            renderRagaExplorer();
          });
        }
        const btnRagaFacetToggle = document.getElementById('btnRagaFacetToggle');
        if (btnRagaFacetToggle) {
          btnRagaFacetToggle.addEventListener('click', () => {
            state.ragaExplorer.facetsOpen = !state.ragaExplorer.facetsOpen;
            renderRagaExplorer();
          });
        }
        const rdPilotDetailsEl = document.getElementById('rdPilotDetails');
        const rdDrawerEl = document.getElementById('ragaDetectorDrawer');
        if (rdPilotDetailsEl && rdDrawerEl) {
          rdPilotDetailsEl.addEventListener('toggle', () => {
            rdDrawerEl.classList.toggle('pilot-open', rdPilotDetailsEl.open);
          });
        }
        // Forward vertical mouse-wheel scrolling sideways on scrollbar-free chip rails
        ['ragaCatJanyaChips', 'rdKnownPhrasesRail', 'rdPhrasesRail'].forEach(id => {
          const el = document.getElementById(id);
          if (!el) return;
          el.addEventListener('wheel', (e) => {
            if (el.scrollWidth <= el.clientWidth + 1) return;
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
              e.preventDefault();
              el.scrollLeft += e.deltaY;
            }
          }, { passive: false });
        });
        const btnRagaCatClearAll = document.getElementById('btnRagaCatClearAll');
        if (btnRagaCatClearAll) {
          btnRagaCatClearAll.addEventListener('click', clearAllRagaExplorerFilters);
        }

        // Swara Clock Rotation UI bindings (Ragam Identifying mode)
        const btnClockRotateLeft = document.getElementById('btnClockRotateLeft');
        const btnClockRotateRight = document.getElementById('btnClockRotateRight');
        const btnClockRotateAuto = document.getElementById('btnClockRotateAuto');
        if (btnClockRotateLeft) btnClockRotateLeft.addEventListener('click', () => rotateSwaraClockDistribution(-1));
        if (btnClockRotateRight) btnClockRotateRight.addEventListener('click', () => rotateSwaraClockDistribution(1));
        if (btnClockRotateAuto) btnClockRotateAuto.addEventListener('click', toggleAutoPitchLock);

        // Calibration & Export inside Tools Menu
        const btnSelfCal = document.getElementById('btnSelfCalibrate');
        if (btnSelfCal) {
          btnSelfCal.addEventListener('click', () => {
            closeToolsMenu();
            startSelfCalibration();
          });
        }
        const btnCloseCalib = document.getElementById('btnCloseCalib');
        if (btnCloseCalib) {
          btnCloseCalib.addEventListener('click', () => {
            document.getElementById('calibrationDrawer').classList.remove('open');
          });
        }

        const rdRagaPool = document.getElementById('rdRagaPool');
        if (rdRagaPool) {
          rdRagaPool.addEventListener('change', (e) => {
            const rd = state.ragaDetect;
            rd.ragaPool = e.target.value === 'all' ? 'all' : 'film50';
            rd.liveSmooth = null;
            rd.liveWinnerKey = null;
            rd.followRagaId = null;
            computeRagaDetectorResults();
            renderRagaDetectorUI();
          });
        }

        const btnRdReset = document.getElementById('btnRdReset');
        if (btnRdReset) {
          btnRdReset.addEventListener('click', () => {
            stopPhraseAudition();
            tapeBackToLive();
            const rd = state.ragaDetect;
            const wasPaused = rd.isPaused;
            rd.srutiLock = 'auto';
            rd.rotationFilterActive = false;
            rd.chosenRagaLocked = false;
            const startedOnSelection = rd.startedOnSelection;
            if (rd.isRunning) {
              rdStartSession(rd.inputRate, rd.inputStereo, rdCreateDefaultFrontEnd);
              rd.isPaused = wasPaused;
            } else {
              resetRagaDetectorAccumulators();
            }
            rd.startedOnSelection = startedOnSelection;
            rdHoldSelectionIfStartedOnIt();
            renderRagaDetectorUI();
          });
        }

        const btnRdKeepListening = document.getElementById('btnRdKeepListening');
        if (btnRdKeepListening) btnRdKeepListening.addEventListener('click', keepListeningThroughAutoPause);

        // Heard notes: replay buttons, taps on notes, sideways scrolling
        const bindTapeBtn = (id, handler) => {
          const el = document.getElementById(id);
          if (el) el.addEventListener('click', handler);
        };
        bindTapeBtn('btnTapePrev', () => tapeStep(-1));
        bindTapeBtn('btnTapeNext', () => tapeStep(1));
        bindTapeBtn('btnTapePlay', tapeTogglePlay);
        bindTapeBtn('btnTapeSpeed', tapeCycleSpeed);
        const tapeStripEl = document.getElementById('heardTape');
        if (tapeStripEl) {
          // While a pointer is down on the strip it holds still (no following, no redraw), so that
          // the note under the finger is still the same one when the finger lifts
          tapeStripEl.addEventListener('pointerdown', () => {
            state.tape.held = true;
          });
          const releaseTape = () => {
            if (!state.tape.held) return;
            // (after the click that this release may complete)
            setTimeout(() => {
              if (!state.tape.held) return;
              state.tape.held = false;
              renderHeardTape();
            }, 0);
          };
          tapeStripEl.addEventListener('pointerup', releaseTape);
          tapeStripEl.addEventListener('pointercancel', releaseTape);
          tapeStripEl.addEventListener('pointerleave', releaseTape);
          tapeStripEl.addEventListener('click', (e) => {
            const note = e.target && e.target.closest ? e.target.closest('.tape-note') : null;
            state.tape.held = false;
            if (note) tapeGoTo(Number(note.dataset.i));
          });
          let tapeScrollFrame = 0;
          tapeStripEl.addEventListener('scroll', () => {
            const tape = state.tape;
            // Scrolled back by hand: stop following the newest note until the strip is at its end again
            tape.followLive = tapeStripEl.scrollLeft >= tape.trackW - tapeStripEl.clientWidth - TAPE_TOKEN_W;
            if (!tapeScrollFrame) {
              tapeScrollFrame = requestAnimationFrame(() => {
                tapeScrollFrame = 0;
                renderHeardTape();
              });
            }
          }, { passive: true });
          // A mouse wheel moves the strip sideways (when it holds more notes than fit)
          tapeStripEl.addEventListener('wheel', (e) => {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && tapeStripEl.scrollWidth > tapeStripEl.clientWidth) {
              tapeStripEl.scrollLeft += e.deltaY;
              e.preventDefault();
            }
          }, { passive: false });
        }
        window.addEventListener('resize', renderHeardTape);

        const rdEngineSelect = document.getElementById('rdEngineSelect');
        if (rdEngineSelect) {
          rdEngineSelect.addEventListener('change', () => {
            rdSetEnginePref(rdEngineSelect.value);
            const rd = state.ragaDetect;
            if (rd.isRunning) {
              const wasPaused = rd.isPaused;
              rdStartSession(rd.inputRate, rd.inputStereo, rdCreateDefaultFrontEnd);
              rd.isPaused = wasPaused;
            }
            renderRagaDetectorUI();
          });
        }

        const btnRdExport = document.getElementById('btnRdExport');
        if (btnRdExport) {
          btnRdExport.addEventListener('click', () => {
            closeToolsMenu();
            const meta = rdGetPilotFormMeta();
            const diag = rdBuildDiagnostics(meta.title || meta.expectedRaga ? meta : null);
            const filename = `raga-detect-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`;
            const payload = JSON.stringify(diag);
            if (isAndroidApp() && window.AndroidBridge.exportJson) {
              window.AndroidBridge.exportJson(filename, payload);
              return;
            }
            const blob = new Blob([payload], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          });
        }

        const rdPilotSelect = document.getElementById('rdPilotSelect');
        if (rdPilotSelect) {
          rdPilotSelect.addEventListener('change', (e) => {
            const opt = e.target.selectedOptions && e.target.selectedOptions[0];
            if (!opt || !opt.dataset.title) return;
            const titleEl = document.getElementById('rdPilotTitle');
            const expEl = document.getElementById('rdPilotExpected');
            const judgEl = document.getElementById('rdPilotJudgment');
            if (titleEl) titleEl.value = opt.dataset.title;
            if (expEl) expEl.value = opt.dataset.raga || '';
            if (judgEl) judgEl.value = '';
          });
        }

        const btnRdCopyScorecard = document.getElementById('btnRdCopyScorecard');
        if (btnRdCopyScorecard) {
          btnRdCopyScorecard.addEventListener('click', async () => {
            const line = rdBuildScorecardLine(rdGetPilotFormMeta());
            try {
              if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(line);
                rdShowPilotToast(t('pilot_toast_copied'));
              } else {
                window.prompt('Scorecard line:', line);
              }
            } catch (_) {
              window.prompt('Scorecard line:', line);
            }
          });
        }

        const btnRdSavePilot = document.getElementById('btnRdSavePilot');
        if (btnRdSavePilot) {
          btnRdSavePilot.addEventListener('click', () => {
            const meta = rdGetPilotFormMeta();
            const entry = rdBuildDiagnostics(meta);
            const list = rdLoadPilotSession();
            list.push(entry);
            if (rdSavePilotSession(list)) {
              rdShowPilotToast(t('pilot_toast_saved', { n: list.length }));
              renderRagaDetectorUI();
            } else {
              rdShowPilotToast(t('pilot_toast_quota'));
            }
          });
        }

        const btnRdExportBundle = document.getElementById('btnRdExportBundle');
        if (btnRdExportBundle) {
          btnRdExportBundle.addEventListener('click', () => {
            const list = rdLoadPilotSession();
            if (list.length === 0) {
              rdShowPilotToast(t('pilot_toast_need_song'));
              return;
            }
            const bundle = { version: 5, exportedAt: new Date().toISOString(), count: list.length, songs: list };
            const filename = `paattu-pilot-bundle-${list.length}songs-${new Date().toISOString().slice(0, 10)}.json`;
            const payload = JSON.stringify(bundle);
            if (isAndroidApp() && window.AndroidBridge.exportJson) {
              window.AndroidBridge.exportJson(filename, payload);
              rdShowPilotToast(t('pilot_toast_downloaded', { n: list.length }));
              return;
            }
            const blob = new Blob([payload], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            rdShowPilotToast(t('pilot_toast_downloaded', { n: list.length }));
          });
        }

        const btnRdClearPilot = document.getElementById('btnRdClearPilot');
        if (btnRdClearPilot) {
          btnRdClearPilot.addEventListener('click', () => {
            const list = rdLoadPilotSession();
            if (list.length === 0) { rdShowPilotToast(t('pilot_toast_empty')); return; }
            if (!window.confirm(t('pilot_confirm_clear', { n: list.length }))) return;
            rdSavePilotSession([]);
            rdShowPilotToast(t('pilot_toast_cleared'));
            renderRagaDetectorUI();
          });
        }

        rdBindCandidateRowSlots();

        const varisaiSelect = document.getElementById('varisaiSelect');
        if (varisaiSelect) {
          varisaiSelect.addEventListener('change', (e) => {
            stopSequencePreview(true);
            state.lessonKey = e.target.value;
            renderSwaraRibbon();
            updateExpectedNoteDisplay();
          });
        }

        const instrumentSelect = document.getElementById('instrumentSelect');
        if (instrumentSelect) {
          instrumentSelect.addEventListener('change', (e) => {
            state.instrument = e.target.value;
            renderSwaraRibbon();
            if (!state.isPlayingSequence) {
              playReferenceSwaraTone(getBaseSaHz(), 0.45, 'S');
            }
          });
        }

        const btnSpeedDown = document.getElementById('btnSpeedDown');
        if (btnSpeedDown) {
          btnSpeedDown.addEventListener('click', () => {
            setSequenceSpeed((state.sequenceSpeed || 1.0) - 0.1);
          });
        }

        const btnSpeedUp = document.getElementById('btnSpeedUp');
        if (btnSpeedUp) {
          btnSpeedUp.addEventListener('click', () => {
            setSequenceSpeed((state.sequenceSpeed || 1.0) + 0.1);
          });
        }

        const btnSwitchHttps = document.getElementById('btnSwitchHttps');
        if (btnSwitchHttps) {
          btnSwitchHttps.addEventListener('click', () => {
            window.location.href = window.location.href.replace(/^http:/, 'https:');
          });
        }
      }

      // Hide the single web-only Android APK download link inside the Android app, and point
      // standalone file:// copies to the hosted GitHub Pages APK.
      function configurePlatformLinks() {
        const apkFallbackUrl = 'https://cibu.github.io/ente-paattu-teacher/downloads/EntePaattuTeacher.apk';
        if (isAndroidApp()) {
          document.body.classList.add('is-android-app');
        } else if (window.location.protocol === 'file:') {
          const link = document.getElementById('linkDownloadAndroid');
          if (link) {
            link.href = apkFallbackUrl;
            link.target = '_blank';
            link.rel = 'noopener';
          }
        }
      }

      // Initialize App (Default state: Stopped with Ragas listing & filtering immediately open)
      configurePlatformLinks();
      initGuideUnseenDot();
      bindUIEvents();
      setActivePane('ragas');
      applyLanguage(currentLang);
      requestAnimationFrame(tickLoop);
      // Web fonts can arrive after the first paint: fit the dial caption again once they are ready
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          state.clockCaptionFitKey = null;
          state.clockDrawSig = null;
        });
      }
      // Build the raga language models while the page is idle, so the first detection starts at once
      setTimeout(() => {
        try {
          rdGetRagaModels();
        } catch (err) {
          console.warn('Raga model build failed:', err);
        }
      }, 800);
})();
