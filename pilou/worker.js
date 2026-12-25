// Le cerveau tourne à part pour que Pilou reste fluide pendant qu'il réfléchit.
import { WebWorkerMLCEngineHandler } from './web-llm.js';
const h = new WebWorkerMLCEngineHandler();
self.onmessage = m => h.onmessage(m);
