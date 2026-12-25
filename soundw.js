// คำนวณเสียงในเธรดเบื้องหลัง ภาพจึงไม่สะดุดตอนสร้างเสียง
import { growl } from './growl.js?v=1798223344';
import { bed } from './ambience.js?v=1798223344';
onmessage = async e => { const { id, f, a } = e.data; try { const d = f === 'bed' ? await bed(...a) : growl(...a); postMessage({ id, d }, [d.buffer]); } catch (x) { postMessage({ id, err: String(x) }); } };
