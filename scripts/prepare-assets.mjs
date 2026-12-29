import { mkdir, cp } from 'node:fs/promises';
// r180 requires explicitly hosted Basis decoder files. They are local for offline use.
await mkdir('public/decoders/basis', { recursive: true });
await cp('node_modules/three/examples/jsm/libs/basis', 'public/decoders/basis', { recursive: true });
console.log('Local KTX2/Basis decoder prepared from the pinned Three.js package.');
