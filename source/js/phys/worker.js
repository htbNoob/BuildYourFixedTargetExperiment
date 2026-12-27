import { handle } from './api.js';
self.onmessage = async e => self.postMessage(await handle(e.data));
self.postMessage({ ready: true });
