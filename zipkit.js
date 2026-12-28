/* Reads and writes the .xlsx and .docx files of the free templates in the browser (28 Dec 2026): a file is a zip; the parts we change are stored without compression (store() in build_invoicetpl.py). window.gzk */
(function () {
  'use strict';
  var TAB = (function () { var t = [], n, c, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc(b) { var c = -1, i; for (i = 0; i < b.length; i++) c = TAB[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
  function unzip(buf) {
    var v = new DataView(buf), e = buf.byteLength - 22, L = [], i, n, p; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('no zip'); n = v.getUint16(e + 10, true); p = v.getUint32(e + 16, true);
    for (i = 0; i < n; i++) { var nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true), cs = v.getUint32(p + 20, true), st = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true); L.push({ name: new TextDecoder().decode(new Uint8Array(buf, p + 46, nl)), m: v.getUint16(p + 10, true), crc: v.getUint32(p + 16, true), size: v.getUint32(p + 24, true), data: new Uint8Array(buf, st, cs) }); p += 46 + nl + xl + cl; } return L;
  }
  function zip(L) {
    var out = [], C = [], at = 0, cn = 0; L.forEach(function (f) { var nm = new TextEncoder().encode(f.name), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46)), D = 0x5D9C; h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(8, f.m, true); h.setUint16(12, D, true); h.setUint32(14, f.crc, true); h.setUint32(18, f.data.length, true); h.setUint32(22, f.size, true); h.setUint16(26, nm.length, true); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(10, f.m, true); c.setUint16(14, D, true); c.setUint32(16, f.crc, true); c.setUint32(20, f.data.length, true); c.setUint32(24, f.size, true); c.setUint16(28, nm.length, true); c.setUint32(42, at, true); out.push(h.buffer, nm, f.data); C.push(c.buffer, nm); at += 30 + nm.length + f.data.length; cn += 46 + nm.length; });
    var z = new DataView(new ArrayBuffer(22)); z.setUint32(0, 0x06054b50, true); z.setUint16(8, L.length, true); z.setUint16(10, L.length, true); z.setUint32(12, cn, true); z.setUint32(16, at, true); return out.concat(C, [z.buffer]);
  }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function swap(x, a, b) { var i = x.indexOf(a); if (i < 0 || x.indexOf(a, i + 1) >= 0) throw new Error('marker ' + a.slice(0, 40)); return x.slice(0, i) + b + x.slice(i + a.length); }
  /* one cell of a sheet: a number or a text; the look (s="…") stays */
  function cell(x, ref, v) { var n = 0; x = x.replace(new RegExp('<c r="' + ref + '"([^>]*?)(?:/>|>[\\s\\S]*?</c>)'), function (m, a) { n++; var s = (a.match(/ s="\d+"/) || [''])[0]; return typeof v === 'number' ? '<c r="' + ref + '"' + s + '><v>' + v + '</v></c>' : '<c r="' + ref + '"' + s + ' t="inlineStr"><is><t xml:space="preserve">' + esc(v) + '</t></is></c>'; }); if (n !== 1) throw new Error('cell ' + ref); return x; }
  /* job: {'xl/worksheets/sheet1.xml': function (xml) { return xml; }, …} */
  function patch(buf, job, type) { var L = unzip(buf), done = 0; L.forEach(function (f) { var j = job[f.name]; if (!j) return; if (f.m) throw new Error('packed ' + f.name); f.data = new TextEncoder().encode(j(new TextDecoder().decode(f.data))); f.size = f.data.length; f.crc = crc(f.data); done++; }); if (done !== Object.keys(job).length) throw new Error('parts'); return new Blob(zip(L), { type: type }); }
  function give(blob, name) { var a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; a.style.display = 'none'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 4000); }
  window.gzk = { unzip: unzip, zip: zip, crc: crc, esc: esc, swap: swap, cell: cell, patch: patch, give: give };
})();
