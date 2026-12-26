# My Diary preview (source of the claude.ai artifact)

`index.html` is the exact page behind the founder's preview link
https://claude.ai/artifact/G6kFCd6ndjPtagywhymRjb (private to the founder). It is **not part of the app**: no build,
no test suite and no route on dilowish.com use it. It is kept here only so the next session can change the preview
without rebuilding it from memory (a session's container can be replaced).

- Demo only: pages and photos stay in that browser (localStorage), nothing is uploaded.
- Speaking uses the browser's own `SpeechRecognition` (the artifact declares the `speech` capability).
- HEIC photos are converted on the phone with **heic-to 1.6.7** (LGPL-3.0, libheif inside), loaded from jsDelivr only
  when a HEIC photo is chosen. It is not an npm dependency of DILO; using it in the real app needs the founder's approval.
- To update the artifact: edit `index.html`, then republish it to the same artifact.
