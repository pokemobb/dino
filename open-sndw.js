// ปั้นเสียงในเธรดเบื้องหลัง: เสียงร้อง ฉาก เอฟเฟกต์ และกลองศึก ภาพในเกมจึงไม่สะดุดเพราะเสียง
import { growl } from './growl.js';
import { bed } from './ambience.js?v=1798450704';
import { cook } from './sound.js?v=1798450704';
import { tuneAll } from './open-tune.js?v=1798450704';
onmessage = async e => { const { id, f, a } = e.data; try { if (f === 'tune') { const d = tuneAll(...a); postMessage({ id, d }, Object.values(d).map(o => o.buffer)); return; } const d = f === 'bed' ? await bed(...a) : f === 'cook' ? await cook(...a) : growl(...a), o = d.buffer.byteLength === d.byteLength ? d : d.slice(); postMessage({ id, d: o }, [o.buffer]); } catch (x) { postMessage({ id, err: String(x) }); } };
