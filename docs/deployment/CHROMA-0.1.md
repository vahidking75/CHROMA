# CHROMA 0.1 deployment
Original Codex archive SHA-256: `1feea6c3652d781fef70274487536775450c058994172b7df36a2302f012b36b`.
Original archive commit marker: `39c4f37989119cccc87abcd63beb07a5fcbbc325`.
Previous production revision: `51777693d7cf3e5a6aa19c6fd591c905ca8d3cb7`.
The archive was recovered without reconstructing the application. Deployment-only adjustments restore relative URLs, GitHub Pages CI, the existing PWA manifest, icons and service worker. Source's version is 0.1.0, not a semver continuation of the previous package's 1.0.0 label.
Local dependency install, seven unit tests (Node loader) and TypeScript/Vite production build passed.
Source qualification results are documented in QA.md. Physical mobile performance is not verified.

Live migration fix: the predecessor service worker cached unversioned demo analysis and art thumbnails under the same names. CHROMA 0.1 now loads version-specific copies and rejects incompatible cached analysis. The originals remain in the source.
