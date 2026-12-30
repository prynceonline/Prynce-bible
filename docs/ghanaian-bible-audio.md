# Ghanaian Bible audio — engineering plan

## Goal
Provide verse-aligned narration inside the PRYNCE BIBLE reader and player, starting with Asante Twi, Akuapem Twi and Ewe. Add Fante, Ga and other Ghanaian languages only after suitable text/audio data and voice quality are verified.

## Candidate open tools and datasets

1. **BibleTTS / OpenSLR SLR129** — aligned verse audio/text for Asante Twi, Akuapem Twi and Ewe among other languages. Dataset is CC BY-SA 4.0. Published archives are very large (about 14–18 GiB per language); do not download them into the browser or bundle them into the static website. Use a separate model-training/inference service and retain attribution/share-alike obligations.
   - https://masakhane-io.github.io/bibleTTS/
   - https://www.openslr.org/129/

2. **Fast Ghana Voice** — open-source ONNX Runtime-based offline TTS for Twi, Ewe and Dagbani. The repository describes CPU inference and mobile/browser portability. Verify the model-weight licence and test pronunciation/verse accuracy before production integration.
   - https://github.com/michsethowusu/fast-ghana-voice

3. **Ghana AudioDiT** — research/model option with broad Ghanaian language coverage including Asante Twi, Akuapem Twi, Fante, Ewe, Dagbani and Ga. This is a model-serving project, not a lightweight static-site library. Confirm model card, weights, compute, commercial-use terms and output quality before use.
   - https://huggingface.co/ghananlpcommunity/ghana-audiodit

4. **Browser SpeechSynthesis** — current lightweight fallback in the reader. It only uses voices installed and exposed by the user's browser/device; it cannot guarantee any Ghanaian language or accurate Scripture pronunciation.

## Proposed architecture
- Keep the existing PRYNCE reader and audio player as the user-facing interface.
- Add a same-origin TTS API adapter to a separately deployed inference service; do not expose model server secrets in browser JavaScript.
- Request speech by translation, language, book, chapter and verse.
- Cache only generated audio with a content hash and a rights/retention policy.
- Keep verse timing metadata so the reader can highlight the verse currently being spoken.
- Offer audio download only when both text and generated recording licences permit it.
- Use small compressed audio segments for mobile data savings; provide a low-bandwidth option.
- Maintain a visible voice/language label and report unsupported voices honestly.

## Acceptance tests before claiming release
- Native speaker review for pronunciation, tone marks, names and theological terms.
- Compare spoken words against the selected translation, verse by verse.
- Test Asante Twi and Akuapem Twi separately; do not label one as the other.
- Test Ewe and any additional language independently.
- Test playback, pause, resume, seek, next/previous verse, network interruption and offline cached playback.
- Measure model latency and memory on a modest CPU; avoid requiring a GPU for the basic website.
- Document dataset, model, voice and Bible-text attribution and licence in the app.

## Current state
No Ghanaian neural voice service is deployed by this repository. The browser's built-in speech option remains a device-dependent fallback. This roadmap does not imply that the above models or datasets have been installed or that every Bible translation may be narrated or redistributed.
