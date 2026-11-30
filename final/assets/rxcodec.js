/* 오답 처방전 공유 링크: 처방전 내용을 압축해 링크(# 뒤)에 담는다.
   # 뒤는 서버로 전송되지 않으므로, 처방전은 어디에도 저장되지 않고 링크를 가진 사람만 볼 수 있다. */
(function () {
'use strict';
const b64url = bytes => {
  let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64url = str => {
  const s = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4));
  const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out;
};
async function pipe(bytes, stream) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}
const canZip = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
// 앞 글자: z = 압축, j = 압축하지 않은 JSON
async function encode(obj) {
  const raw = new TextEncoder().encode(JSON.stringify(obj));
  if (canZip) { try { return 'z' + b64url(await pipe(raw, new CompressionStream('deflate-raw'))); } catch (e) { } }
  return 'j' + b64url(raw);
}
async function decode(code) {
  const kind = code[0], body = unb64url(code.slice(1));
  const raw = kind === 'z' ? await pipe(body, new DecompressionStream('deflate-raw')) : body;
  return JSON.parse(new TextDecoder().decode(raw));
}
window.RxCodec = { encode, decode, canZip };
})();
