# Project presentation evidence

## December 2026 Whisperbook refresh

Checked on 3 December 2026 against the public [`whisperbook-app`](https://github.com/whisperbook-app) organization repositories (`whisperbook-android`, `whisperbook-document`, `whisperbook-cast`, `whisperbook-conductor`, `whisperbook-voice`, `whisperbook-companion`, `whisperbook-contracts`, `whisperbook-speaker-model`, `rune-whisperbook`, and the earlier `whisper-book` and `whispbook` repos) and Hugging Face model/dataset cards (`chakibmed/literary-speaker-attribution-ettin-150m`, `chakibmed/literary-speaker-attribution-pdnc`).

- **Architecture & distribution**: Modular MIT-licensed Kotlin/Compose Android reader calling four Rust native processors (Document, Cast, Conductor, Voice) through JNI/C ABI and versioned JSON contracts, with optional paired HTTPS Companion offload. Built with assistance from Claude Code and Codex. Source-only for local builds (the earlier single-module `whisper-book` prototype still carries the v0.1 debug-signed test APK). Local processing is the default once SHA-256-verified voice packs (English Supertonic 3, French Piper Siwis/Tom) are installed; network access is used explicitly for pack downloads, HTTPS link imports, or an opted-in Companion.
- **Speaker ranker evaluation** (`whisperbook-speaker-model/docs/phase-1.md` and HF model card): Ettin 150M trained on 2,628 scenes from 20 public-domain PDNC novels (16 train, 1 validation *The Age of Innocence* for threshold selection, 3 test). Rules first, model above threshold, unknown otherwise:
  - *Pride and Prejudice*: 0.986 named-line precision, 0.317 coverage (vs 0.146 rules alone).
  - Dickens (*Hard Times* + *Oliver Twist*): 0.909 precision under strict name matching; 0.985 under the revised bare-surname judge adopted after inspecting *Hard Times* errors (0.306 coverage vs 0.163 rules alone). Keep the strict score and exploratory caveat beside the revised number.
  - Integration `cast-eval` (97 clean spans): 50 correct, 0 wrong, 47 unknown (vs 30 rules alone).
- **Phone measurements** (`whisperbook-speaker-model/docs/phase-3.md`, `docs/cross-vendor-gpu.md`, HF model card):
  - Whole novel (*The Age of Innocence*) on Nothing Phone (3) (SM8735): 80 s on Snapdragon Hexagon NPU (W8A16, 5.8–6.3× faster than CPU at under half CPU peak memory), 127 s on Adreno GPU (fp16 via QNN, 99.96% agreement with CPU, 1.4 GB peak), 498 s on CPU (fp32 ONNX). On OnePlus 6T (SDM845 / Adreno 630), QNN GPU ran ~5.8× slower than CPU.
  - Cross-vendor LiteRT OpenCL spike (fp16 storage, fp32 accumulation) placed all 1,742 encoder nodes on the Nothing Phone (3) Adreno GPU with 99.89% agreement against CPU; Mali, Xclipse, and PowerVR GPUs are untested.
  - `simpleperf` profiling on a 39,561-block book attributed 74.9% of thread samples to quadratic `source_map` scanning in Conductor's `place`; indexing reduced a phone "leave out" correction from 381–424 s (Conductor 1.4.2) to 3.0 s (Conductor 1.4.3, and 1.8 s to restore).

## October 2026 content refresh

Updated against the owner's 30 October 2026 dossier de compétences, accompanying technology clarifications, and the current public project READMEs. These are evidence checks, not fresh device benchmarks.

- BP Log: [public implementation and evaluation](https://github.com/chakib-belgaid/bp-tracker). Distinguish 91% whole-reading accuracy on 55 development photos from 99.5% digit accuracy on 187 held-out digits. One monitor only; the full-reading set informed pipeline development. The reported 268 ms phone median covers three runs on Android 10.
- Store Chat: Llama 3.1 8B LoRA, local vLLM, evaluation and integration of LM Format Enforcer (not an original custom sampler). Internal results are 97% structurally valid and enum-compliant requests and 95% semantic accuracy per attribute, not 100% schema success.
- MCQ Scan: 60% is an internal end-to-end processing-time reduction from dependency-aware parallelism, smaller-model routing and caching; it is not an isolated model-inference benchmark.
- AgentDiet: concept, Python/FastAPI authorization demonstrator, technical proposal, market analysis, budget and project plan; 2026 Hyper Open X grant financed by France 2030. MCP/A2A integration is the target, not a claimed production deployment.
- [Whispbook web studio](https://github.com/chakib-belgaid/whispbook): current README explicitly says the separate model-based annotation provider is not wired into the app. Keep the LoRA experiment separate from current studio features and from Whisperbook Android.
- [Wattch Core](https://github.com/chakib-belgaid/wattch-core): public acquisition code reviewed here contains Linux RAPL and synthetic backends. Do not advertise Apple powermetrics support from the dossier alone. The Python profiler's time-share attribution is an estimate, not direct process energy measurement. The Rust implementation was developed with AI coding assistance; it does not establish Rust expertise equivalent to Python.
- [Pocket TTS benchmark](https://github.com/chakib-belgaid/pocket-tts-android-benchmark): pinned English INT8 conversion, OnePlus 6T / Android 11 / CPU / two threads, one observed run per setting. Not a benchmark of Whisperbook or of the latest multilingual model.
- [Speculative decoding with MLX](https://github.com/chakib-belgaid/speculative-decoding-mlx): no speedup in the recorded protocol. Forty unique samples; model loading included in per-call timing; short outputs. Do not present this as warmed-up production-serving performance.
- Z-Image-Turbo Android: described as personal experimental work from the October dossier; no public source URL verified. Do not infer end-to-end speedup from single-block NPU/GPU timings.
- Inria / Qarnot: Inria research role on an ANR project with Qarnot as industrial partner; approximately 300× smaller PowerAPI binary, not a blanket container-size claim.
- Funecs: co-founder and CTO, 2014–2018; Ooredoo T-Start 2014; 2016 campaign with more than 300,000 unique participating subscriber numbers, not verified contract conversions. Engineering degree: 2017.

Legacy case studies and CVs are maintained in `public/` so future deployments preserve these corrections. Legacy case studies are static HTML to prevent the old JavaScript bundle from restoring superseded claims. PDF editions are regenerated with `npm run resume:pdf` (Playwright Chromium; `scripts/build-resume-pdfs.mjs`). The old `/live` landing pages lead to the maintained portfolio.

The dated checks below remain historical evidence for distribution and benchmark limitations.

Checked against the public upstream repositories on 6 October 2026. These are documentation and distribution checks, not hands-on Android or hardware performance tests.

## Distribution

| Project | Verified public evidence | Portfolio wording |
| --- | --- | --- |
| Whisperbook | [v0.1 release](https://github.com/chakib-belgaid/whisper-book/releases/tag/v0.1) includes `whisperbook-v0.1-debug.apk`, a SHA-256 file, and license notices. Release notes specify Android 8+, arm64, and a debug-signed testing build. | Installable Android test APK. Link to the release page so visitors see its requirements and notices. Do not equate current source features with the older downloadable build or imply Play Store distribution. |
| Wattch Core | [Public releases](https://github.com/chakib-belgaid/wattch-core/releases) has no release assets. The [quick start](https://github.com/chakib-belgaid/wattch-core#quick-start) builds the Rust workspace and installs Python from source. The [extension README](https://github.com/chakib-belgaid/wattch-core/tree/main/editors/vscode-energy-tests#development) documents building locally and launching an Extension Development Host. | Build from source. No Marketplace release is linked by the project documentation; absence of a link alone is not proof that no listing exists anywhere. |

The Whisperbook APK was not downloaded, installed, or benchmarked in this portfolio update. Wattch's build and extension instructions were inspected, not executed here. The Android browser-speech illustration and Wattch synthetic screenshot remain explicitly labeled.

## Canonical research repositories

- [pyJoules](https://github.com/powerapi-ng/pyJoules): Python energy measurement. Its README documents `pip install pyJoules` and hardware/platform limitations.
- [Joulehunter](https://github.com/powerapi-ng/joulehunter): energy profiling based on pyinstrument. GitHub marks the repository archived; its existing installation documentation is not a promise of active maintenance.
- [PowerAPI](https://github.com/powerapi-ng/powerapi): organization-owned framework for software-defined power meters.

The portfolio and its README link directly to these repositories. They do not attribute all organization work, stars, or citations to one contributor. Updating profile pins or packaging unrelated repositories is separate from this portfolio change.

## Measurements still needed

No reproducible public device benchmark or native-C comparison was found in the reviewed project documentation. Do not turn an example number, model-vendor benchmark, configured threshold, or synthetic fixture into a measured product outcome.

### Whisperbook

Record the app commit and APK checksum, model/runtime versions, device/SoC, Android version, acceleration provider, thread count, and thermal/battery conditions. Use a redistributable fixed text fixture, recording language, voice, input length, and generated audio duration.

Measure cold and warm time to first playable audio separately, synthesis wall time, and peak process PSS in MiB. Report real-time factor as synthesis seconds / audio seconds (lower is faster), or explicitly label its inverse as audio seconds generated per wall-clock second. Include repetition count, median/p95, raw logs, and the benchmark script. APK size is a download characteristic, not a substitute for runtime RAM.

### Wattch Core

Compare the daemon with a minimal native C reader on the same Linux host, reading the same RAPL domains through the same interface at identical intervals. Record CPU, kernel, commit, counter access method, privileges, workload, warmup, duration, and repeated trial order. Include an uninstrumented workload baseline.

Report daemon CPU time and peak RSS, sampling interval error and dropped samples, workload slowdown against baseline, and the C reader's corresponding costs. Preserve raw traces and commands. Separate measurement overhead from energy-estimation accuracy; synthetic data can exercise protocol behavior but cannot establish either hardware result.

Publish exact measurements only once those artifacts are available, then replace the pending evidence text in `src/content.ts` and update both translations. Keep the device, workload, version, and source link next to each number.
