// 키, .env, 답변 원문이 배포 파일이나 저장소(기록 포함)에 들어갔는지 본다. 찾은 값은 화면에 찍지 않는다.
// 쓰는 법: node scripts/check-secrets.mjs [--raw 답변원본폴더]   (원본 폴더가 있으면 원문 문장까지 대조한다)
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
const at = process.argv.indexOf('--raw'), rawDir = at > 0 ? process.argv[at + 1] : '../genrank-loo/.cache';
if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const mine = process.env.GENRANK_API_KEY, KEY = { test: s => /grk_[A-Za-z0-9_-]{12,}/.test(s) || !!mine && mine.length > 8 && s.includes(mine) }, found = [];
const git = (...a) => execFileSync('git', a, { maxBuffer: 1 << 30 });
const walk = d => !existsSync(d) ? [] : readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : e.isFile() ? [join(d, e.name)] : []);
// 글자만 남겨 비교한다. 띄어쓰기, 태그, 유니코드 표기(\uXXXX)가 달라도 같은 글이면 걸리게
const flat = s => s.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/<[^>]*>/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
// 한글이 많은 조각은 24자, 영문 위주 조각은 60자가 겹쳐야 원문으로 본다. 제품 이름이 나란히 놓였거나 주소가 같은 것은 원문이 아니다
const SIZES = [24, 60], shingles = SIZES.map(() => new Set()), prose = s => (s.match(/[가-힣]/g) ?? []).length >= 10; let texts = 0;
for (const f of walk(rawDir).filter(f => f.endsWith('.json'))) {
  const visit = o => { if (Array.isArray(o)) o.forEach(visit); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === 'response_text' && typeof v === 'string') { texts++; const s = flat(v); SIZES.forEach((N, k) => { for (let i = 0; i + N <= s.length; i += N) { const x = s.slice(i, i + N); if (k || prose(x)) shingles[k].add(x); } }); } else visit(v); } };
  try { visit(JSON.parse(readFileSync(f, 'utf8'))); } catch { /* 원본 폴더의 깨진 파일은 건너뛴다 */ }
}
// 화면에 출처와 함께 인용한 짧은 문장(45자 이하)만 예외로 둔다
const QUOTES = JSON.parse(readFileSync('data/ended.json', 'utf8')).flatMap(e => Object.values(e.quote ?? {}).map(q => q.text)); for (const q of QUOTES) if (q.length > 45) { console.log(`실패: 인용이 너무 길어요 (${q.length}자)`); process.exit(1); }
const quoted = QUOTES.map(flat);
function scan(where, buf) {
  if (buf.subarray(0, 8000).includes(0)) { if (KEY.test(buf.toString('latin1'))) found.push(`${where}: 키`); return; }
  const s = buf.toString('utf8'); if (KEY.test(s)) found.push(`${where}: 키`);
  if (!texts) return;
  let f = flat(s); for (const q of quoted) f = f.replaceAll(q, '|'); for (const [k, N] of SIZES.entries()) for (let i = 0; i + N <= f.length; i++) if (shingles[k].has(f.slice(i, i + N))) { found.push(`${where}: 답변 원문`); return; }
}
const badName = p => /(^|\/)\.env(\.|$)/.test(p) && !p.endsWith('.env.example') || /(^|\/)\.cache\//.test(p);
const isRaw = f => !relative(rawDir, f).startsWith('..');
const build = ['.next', 'out'].flatMap(walk).filter(f => !f.includes('.next/cache/') && !f.includes('.next/dev/')); build.forEach(f => scan(`배포 파일 ${f}`, readFileSync(f)));
const files = git('ls-files', '-co', '--exclude-standard', '-z').toString().split('\0').filter(f => f && existsSync(f) && !isRaw(f));
let nFiles = 0; for (const f of files) { try { scan(`작업 폴더 ${f}`, readFileSync(f)); nFiles++; } catch (e) { if (!['EISDIR', 'EACCES'].includes(e.code)) throw e; } if (badName(f)) found.push(`작업 폴더 ${f}: 올리면 안 되는 파일`); }
const objects = git('rev-list', '--all', '--objects').toString().split('\n').map(l => [l.slice(0, 40), l.slice(41)]).filter(o => o[1]);
for (const [, p] of objects) if (badName(p)) found.push(`저장소 기록 ${p}: 올리면 안 되는 파일`);
let nBlobs = 0;
if (objects.length) {
  const out = execFileSync('git', ['cat-file', '--batch'], { input: objects.map(o => o[0]).join('\n') + '\n', maxBuffer: 1 << 30 });
  for (let i = 0, k = 0; i < out.length; k++) { const nl = out.indexOf(10, i), [, type, size] = out.subarray(i, nl).toString().split(' '); const body = out.subarray(nl + 1, nl + 1 + +size); if (type === 'blob') { nBlobs++; scan(`저장소 기록 ${objects[k][1]}`, body); } i = nl + 2 + +size; }
}
for (const m of new Set(found)) console.log(`발견: ${m}`);
console.log(`살펴본 것: 배포 파일 ${build.length}개, 작업 폴더 ${nFiles}개, 저장소 기록 ${nBlobs}개, 대조한 답변 원문 ${texts}개${texts ? '' : ' (원본이 없어 키와 파일 이름만 봤어요)'}`);
if (found.length) { console.log('실패: 위 파일을 고치기 전에는 커밋하거나 배포하면 안 돼요.'); process.exit(1); }
console.log(texts ? '통과: 키, .env, 답변 원문이 보이지 않아요.' : '통과: 키와 .env가 보이지 않아요. 답변 원문은 대조하지 못했어요.');
