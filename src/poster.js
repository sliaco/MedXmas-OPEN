const profileEnglish = code => ({ATP:'ALWAYS TAKING PAGES',S60:'THE PRECISION PASSER',ICU:'LAST-MINUTE RESCUER',PDF:'THE KNOWLEDGE COLLECTOR',AI:'THE SILICON SCHOLAR',CT:'THE EXAM DETECTIVE',REST:'MASTER OF INNER PEACE',HOPE:'THE WHITE-COAT DREAMER'}[code] || 'MEDICAL CHRISTMAS PERSONALITY');
import QRCode from 'qrcode';
import { createPosterMusic } from './poster-music';

/* ============================================================
   MEDXMAS 2026 · 海报工作室
   - 同一套绘制逻辑产出：静态高清图 / 9:16 动态视频
   - 背景跟随白天 / 圣诞夜主题
   - 微信内置浏览器：长按保存图片，并给出视频保存指引
   ============================================================ */

const W = 1080;
const H = 1920;
const DURATION = 5;             // 动态海报时长（秒），正好转一圈
const WECHAT = /MicroMessenger/i.test(navigator.userAgent);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

const PALETTE = {
  day: {
    bgTop: '#fbf6e6', bgBottom: '#e5eed3',
    glow: 'rgba(255,247,206,.9)',
    ink: '#1f4436', sub: '#67795f', accent: '#a0483d', gold: '#a07c42',
    card: 'rgba(255,252,240,.74)', cardLine: 'rgba(60,90,60,.18)',
    snowRGB: '255,255,255', frame: 'rgba(70,100,70,.22)', badgeInk: '#fff8ec'
  },
  night: {
    bgTop: '#08131f', bgBottom: '#122c40',
    glow: 'rgba(255,216,96,.30)',
    ink: '#fff4d0', sub: '#b3c6b6', accent: '#ffd860', gold: '#ffd860',
    card: 'rgba(11,26,42,.80)', cardLine: 'rgba(255,216,96,.32)',
    snowRGB: '224,240,255', frame: 'rgba(255,216,96,.26)', badgeInk: '#0a1522'
  }
};

const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function setSerif(g, size, weight = 700) {
  g.font = `${weight} ${size}px "MED Serif","Source Han Serif SC",Georgia,serif`;
}
function setSans(g, size, weight = 500) {
  g.font = `${weight} ${size}px "MED Sans","Source Han Sans SC",system-ui,sans-serif`;
}

function fitText(g, text, maxWidth) {
  let s = String(text || '');
  if (g.measureText(s).width <= maxWidth) return s;
  while (s.length > 1 && g.measureText(s + '…').width > maxWidth) s = s.slice(0, -1);
  return s + '…';
}

function wrap(g, text, maxWidth, maxLines) {
  const chars = [...String(text || '')];
  const lines = [];
  let line = '';
  for (const ch of chars) {
    if (g.measureText(line + ch).width > maxWidth && line) {
      lines.push(line);
      line = ch;
      if (lines.length === maxLines) break;
    } else {
      line += ch;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines) {
    let rest = chars.slice(lines.join('').length).join('');
    if (rest) lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + '…';
  }
  return lines;
}

/* ---------------- 背景装饰 ---------------- */

function drawStars(g, t) {
  for (let i = 0; i < 80; i++) {
    const x = hash(i * 3.1) * W;
    const y = hash(i * 7.7) * 1320;
    const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.2 + i));
    const r = 0.8 + hash(i * 5.3) * 1.7;
    g.fillStyle = `rgba(255,231,160,${0.12 + 0.5 * tw})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
}

function drawSnow(g, t, pal) {
  const count = 95;
  const span = H + 60;
  for (let i = 0; i < count; i++) {
    const sp = 20 + hash(i * 2.7) * 62;
    const x = hash(i * 9.1) * W + Math.sin(t * 0.7 + i) * 16;
    const y = ((hash(i * 4.3) * span + t * sp) % span) - 30;
    const r = 0.9 + hash(i * 6.1) * 2.3;
    const a = 0.18 + hash(i * 8.9) * 0.42;
    g.fillStyle = `rgba(${pal.snowRGB},${a})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
}

function drawFallbackTree(g, x, y, w, h, pal) {
  const cx = x + w / 2;
  g.fillStyle = '#6d5a41';
  g.fillRect(cx - 14, y + h - 70, 28, 70);
  const layers = [[0.02, 0.42, 0.62], [0.24, 0.34, 0.5], [0.46, 0.26, 0.38]];
  layers.forEach(([top, half, height], i) => {
    g.fillStyle = i % 2 ? '#1f6b45' : '#25804f';
    g.beginPath();
    g.moveTo(cx, y + h * top);
    g.lineTo(cx + w * half, y + h * (top + height));
    g.lineTo(cx - w * half, y + h * (top + height));
    g.closePath();
    g.fill();
  });
  g.fillStyle = '#e0b34a';
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 ? w * 0.045 : w * 0.1;
    const px = cx + Math.cos(a) * r;
    const py = y + h * 0.02 + Math.sin(a) * r;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath();
  g.fill();
}

/* ---------------- 主绘制 ---------------- */

// 按内容包围盒裁切后再等比缩放，让树在画面里更饱满
function drawScene(g, src, crop, dx, dy, dw, dh) {
  const c = crop || contentCrop(src);
  const sx = c.x * src.width;
  const sy = c.y * src.height;
  const sw = c.w * src.width;
  const sh = c.h * src.height;
  if (!sw || !sh) return;
  const s = Math.min(dw / sw, dh / sh);
  const w = sw * s;
  const h = sh * s;
  g.drawImage(src, sx, sy, sw, sh, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h);
}

function contentCrop(src) {
  try {
    const t = document.createElement('canvas');
    t.width = 160;
    t.height = Math.max(1, Math.round(160 * src.height / src.width));
    const g = t.getContext('2d', { willReadFrequently: true });
    g.drawImage(src, 0, 0, t.width, t.height);
    const data = g.getImageData(0, 0, t.width, t.height).data;
    let minX = t.width, minY = t.height, maxX = -1, maxY = -1;
    for (let y = 0; y < t.height; y++) {
      for (let x = 0; x < t.width; x++) {
        if (data[(y * t.width + x) * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < 0) return { x: 0, y: 0, w: 1, h: 1 };
    const pad = 0.012;
    const x0 = clamp(minX / t.width - pad, 0, 1);
    const y0 = clamp(minY / t.height - pad, 0, 1);
    return {
      x: x0,
      y: y0,
      w: clamp((maxX - minX) / t.width + pad * 2, 0.05, 1 - x0),
      h: clamp((maxY - minY) / t.height + pad * 2, 0.05, 1 - y0)
    };
  } catch {
    return { x: 0, y: 0, w: 1, h: 1 };
  }
}

function drawPoster(g, t, opts) {
  const { night, tree, live, crop, qr, d, animate } = opts;
  const extra = Math.max(0, opts.extraHeight || 0);
  const H = 1920 + extra;
  const pal = PALETTE[night ? 'night' : 'day'];

  g.clearRect(0, 0, W, H);

  // 背景
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, pal.bgTop);
  bg.addColorStop(1, pal.bgBottom);
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  // 树后光晕
  const glow = g.createRadialGradient(W / 2, 780, 60, W / 2, 780, 640);
  glow.addColorStop(0, pal.glow);
  glow.addColorStop(1, night ? 'rgba(255,216,96,0)' : 'rgba(255,247,206,0)');
  g.fillStyle = glow;
  g.fillRect(0, 120, W, 1240);

  if (night) drawStars(g, t);
  drawSnow(g, t, pal);

  /* —— 页眉 —— */
  g.save();
  g.fillStyle = pal.ink;
  setSans(g, 42, 800);
  g.fillText('MEDXMAS 2026', 72, 134);
  g.fillStyle = pal.sub;
  setSans(g, 22, 500);
  g.fillText('医学生圣诞树制造局 · 圣诞限定档案', 72, 178);
  g.textAlign = 'right';
  g.fillStyle = pal.gold;
  setSerif(g, 28, 600);
  g.fillText('DEC. 25', W - 72, 134);
  g.textAlign = 'left';
  g.restore();

  /* —— 标题 —— */
  g.save();
  setSerif(g, 54, 600);
  let x = 72;
  for (const [text, color] of [['今年的努力，长成一棵', pal.ink], ['树', pal.accent], ['。', pal.ink]]) {
    g.fillStyle = color;
    g.fillText(text, x, 250);
    x += g.measureText(text).width;
  }
  g.restore();

  /* Textbook names sit behind the tree, away from the report and QR code. */
  g.save();
  g.beginPath();g.rect(36,290,W-72,910);g.clip();
  const names=d.bookNames?.length?d.bookNames:['今年的努力','每一页都算数'];
  for(let i=0;i<Math.min(names.length,12);i++){
    const right=i%2===1;
    const phase=i*1.73;
    const drift=animate?Math.sin(t*.55+phase)*12:0;
    g.globalAlpha=night?.22:.16;
    g.fillStyle=pal.ink;
    setSans(g,18+(i%3)*4,600);
    g.textAlign=right?'right':'left';
    const px=right?W-52:52,py=370+Math.floor(i/2)*132+drift;
    g.save();g.translate(px,py);g.rotate((right?1:-1)*.065);
    g.fillText(fitText(g,names[i],280),0,0);g.restore();
  }
  g.restore();

  /* —— 3D 树 —— */
  g.save();
  const tw = 960;
  const th = 950 + extra;
  const tx = (W - tw) / 2;
  const ty = 278;
  const breath = animate ? 1 + Math.sin(t * 1.1) * 0.008 : 1;
  g.translate(W / 2, ty + th / 2);
  g.scale(breath, breath);
  g.translate(-W / 2, -(ty + th / 2));
  if (live) {
    drawScene(g, live, crop, tx, ty, tw, th);
  } else if (tree) {
    drawScene(g, tree, crop, tx, ty, tw, th);
  } else {
    drawFallbackTree(g, tx, ty, tw, th, pal);
  }
  g.restore();

  // A scale ruler makes the deliberately oversized art tree readable.
  g.save();g.strokeStyle=pal.sub;g.fillStyle=pal.sub;g.lineWidth=2;
  const rulerX=58,rulerTop=350,rulerBottom=ty+th-40;
  g.beginPath();g.moveTo(rulerX,rulerTop);g.lineTo(rulerX,rulerBottom);
  for(let i=0;i<=10;i++){const yy=rulerBottom-(rulerBottom-rulerTop)*i/10;g.moveTo(rulerX,yy);g.lineTo(rulerX+(i%5===0?22:12),yy);}g.stroke();
  const ratio=Math.max(1,d.artRatio||1),personH=Math.max(70,Math.min(260,(rulerBottom-rulerTop)/ratio));
  const px=114,base=rulerBottom;
  g.fillStyle=pal.accent;g.beginPath();g.arc(px,base-personH*.86,personH*.085,0,Math.PI*2);g.fill();
  g.fillStyle=night?'#e6eadf':'#fffdf3';roundRect(g,px-personH*.11,base-personH*.75,personH*.22,personH*.48,8);g.fill();
  g.strokeStyle=pal.ink;g.lineWidth=Math.max(3,personH*.045);g.beginPath();
  for(const side of [-1,1]){g.moveTo(px+side*personH*.06,base-personH*.28);g.lineTo(px+side*personH*.075,base);}
  g.stroke();setSans(g,19,600);g.fillStyle=pal.sub;g.fillText('约 '+ratio.toFixed(1)+' 个你',rulerX+8,rulerTop-20);
  g.restore();
  g.save();g.translate(0,extra);
  /* —— 人格卡 —— */
  const cx = 72;
  const cy = 1240;
  const cw = W - 144;
  const ch = 300;
  g.save();

  roundRect(g, cx, cy, cw, ch, 26);
  g.fillStyle = pal.card;
  g.fill();
  g.strokeStyle = pal.cardLine;
  g.lineWidth = 2;
  g.stroke();

  // Shared static/video typography: sans for identity, serif for the English title.
  const inset=cx+34;
  g.fillStyle=pal.sub;setSans(g,18,600);
  const cardLabel=d.nickname?`${d.nickname}的圣诞人格`:'你的圣诞限定人格';
  g.fillText(fitText(g,cardLabel,cw-180),inset,cy+38);
  g.fillStyle=pal.accent;setSans(g,24,800);g.textAlign='right';
  g.fillText(d.code,cx+cw-34,cy+39);g.textAlign='left';

  let size=68;setSans(g,size,900);
  while(g.measureText(d.name).width>cw-68&&size>44){size-=2;setSans(g,size,900);}
  g.fillStyle=pal.ink;g.fillText(d.name,inset,cy+113);

  const english=profileEnglish(d.code).toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase());
  let englishSize=39;setSerif(g,englishSize,600);
  while(g.measureText(english).width>cw-70&&englishSize>26){englishSize--;setSerif(g,englishSize,600);}
  g.fillStyle=pal.accent;g.fillText(english,inset,cy+165);

  g.strokeStyle=pal.cardLine;g.lineWidth=1;
  g.beginPath();g.moveTo(inset,cy+187);g.lineTo(cx+cw-34,cy+187);g.stroke();
  g.fillStyle=pal.sub;setSerif(g,24,400);
  wrap(g,d.quote,cw-212,2).forEach((line,i)=>g.fillText(line,inset,cy+226+i*35));

  // 印章
  g.save();
  g.translate(cx + cw - 93, cy + 245);
  g.rotate(-0.22);
  g.strokeStyle = pal.accent;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, 42, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = pal.accent;
  g.textAlign = 'center';
  setSans(g, 17, 600);
  g.fillText('准予快乐', 0, -6);
  setSerif(g, 12, 400);
  g.fillText('2026.12.25', 0, 18);
  g.restore();
  g.restore();

  /* —— 数据 —— */
  g.save();

  g.fillStyle=pal.sub;setSans(g,24,500);
  const identity=[d.nickname,d.major,d.grade].filter(Boolean).join(' · ');
  g.fillText(fitText(g,identity,W-144),72,1584);

  g.fillStyle = pal.ink;
  setSans(g, 36, 700);
  g.strokeStyle=pal.cardLine;g.lineWidth=1;g.beginPath();g.moveTo(72,1608);g.lineTo(W-72,1608);g.stroke();
  setSans(g,36,800);g.fillText(String(d.count),72,1655);
  setSans(g,20,500);g.fillStyle=pal.sub;g.fillText('本教材',150,1655);
  setSans(g,36,800);g.fillStyle=pal.ink;g.fillText(String(d.pagesLabel),370,1655);
  setSans(g,20,500);g.fillStyle=pal.sub;g.fillText('页努力',660,1655);
  g.restore();

  /* —— 页脚：二维码 —— */
  g.save();
  const qs = 152;
  const qx = 72;
  const qy = 1688;
  if (qr) {
    roundRect(g, qx - 8, qy - 8, qs + 16, qs + 16, 10);
    g.fillStyle = '#fff';
    g.fill();
    g.drawImage(qr, qx, qy, qs, qs);
  }
  g.fillStyle = pal.sub;
  setSans(g, 19, 500);
  g.textAlign = 'center';
  g.fillText(d.urlLabel, qx + qs / 2, qy + qs + 32);
  g.textAlign = 'left';

  g.fillStyle = pal.ink;
  setSerif(g, 28, 700);
  g.fillText('扫码堆一棵自己的圣诞树', 268, qy + 64);
  g.fillStyle = pal.sub;
  setSans(g, 20, 500);
  g.fillText('MEDXMAS 2026 · 为每一个努力学医的你', 268, qy + 106);
  g.restore();

  g.restore();
  /* —— 画框 —— */
  g.strokeStyle = pal.frame;
  g.lineWidth = 2;
  g.strokeRect(36, 36, W - 72, H - 72);
}

/* ---------------- 导出能力 ---------------- */

async function toStandardMp4(blob) {
  const {
    Input, BlobSource, Output, Mp4OutputFormat, BufferTarget, Conversion, ALL_FORMATS
  } = await import('mediabunny');
  const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
  const output = new Output({
    // 非 fragmented MP4；完整 moov/mvhd 时长索引放在文件头部
    format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    target: new BufferTarget()
  });
  const conversion = await Conversion.init({ input, output });
  await conversion.execute();
  return new Blob([output.target.buffer], { type: 'video/mp4' });
}

async function encodeStandardMp4(canvas, assets, d, scene, liveCrop, btn, world, paint) {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
  const {
    Output, Mp4OutputFormat, BufferTarget, EncodedVideoPacketSource, EncodedPacket, AudioBufferSource
  } = await import('mediabunny');
  const fps = 30;
  const config = {
    codec: 'avc1.420028', // H.264 Baseline Level 4.0，兼容 810×1440@30
    width: canvas.width,
    height: canvas.height,
    bitrate: 6500000,
    framerate: fps,
    latencyMode: 'realtime', // 禁用时基重排/B 帧，避免负 composition offset
    avc: { format: 'avc' }
  };
  const support = await VideoEncoder.isConfigSupported(config);
  if (!support.supported) return null;

  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    target: new BufferTarget()
  });
  const source = new EncodedVideoPacketSource('avc');
  output.addVideoTrack(source, { frameRate: fps });
  const audioSource = new AudioBufferSource({ codec: 'aac', bitrate: 128000 });
  output.addAudioTrack(audioSource);
  await output.start();
  await audioSource.add(createPosterMusic(DURATION));
  audioSource.close();

  let chain = Promise.resolve();
  let encoderError = null;
  const normalizeAvcLevel = meta => {
    const raw = meta?.decoderConfig?.description;
    if (!raw) return meta;
    const src = raw instanceof ArrayBuffer
      ? new Uint8Array(raw)
      : new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
    const description = src.slice();
    if (description[0] !== 1 || description.length < 8) return meta;
    // Chromium 部分硬解编码器始终把 level_idc 写成 3.2；同步校正 avcC 与 SPS。
    description[3] = 40;
    const spsCount = description[5] & 31;
    let offset = 6;
    for (let i = 0; i < spsCount; i++) {
      if (offset + 2 > description.length) break;
      const length = (description[offset] << 8) | description[offset + 1];
      const nal = offset + 2;
      if (nal + 3 < description.length && (description[nal] & 31) === 7) description[nal + 3] = 40;
      offset = nal + length;
    }
    return {
      ...meta,
      decoderConfig: { ...meta.decoderConfig, description: description.buffer }
    };
  };
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      const packet = EncodedPacket.fromEncodedChunk(chunk);
      chain = chain.then(() => source.add(packet, normalizeAvcLevel(meta))).catch(error => { encoderError = error; });
    },
    error: error => { encoderError = error; }
  });
  encoder.configure(config);

  const spin = !!(scene && world?.setSpin);
  if (spin) world.setSpin((Math.PI * 2) / DURATION);
  const start = performance.now();
  try {
    for (let i = 0; i < DURATION * fps; i++) {
      // 实际采样与编码时间戳分离：输出始终固定 30fps、总长 5.000 秒
      const target = start + (i + 1) * 1000 / fps;
      while (performance.now() < target) await new Promise(requestAnimationFrame);
      if (encoderError) throw encoderError;
      paint(canvas, (i + 1) / fps, assets, d, true, world?.capture(960,950) || scene, {x:0,y:0,w:1,h:1});
      const frame = new VideoFrame(canvas, {
        timestamp: Math.round(i * 1000000 / fps),
        duration: Math.round(1000000 / fps)
      });
      encoder.encode(frame, { keyFrame: i % 60 === 0 });
      frame.close();
      btn.textContent = `编码中… ${((i + 1) / fps).toFixed(1)}s`;
      while (encoder.encodeQueueSize > 6) {
        await new Promise(resolve => setTimeout(resolve, 4));
        if (encoderError) throw encoderError;
      }
    }
    await encoder.flush();
    await chain;
    if (encoderError) throw encoderError;
  } finally {
    encoder.close();
    if (spin) world.setSpin(0);
  }
  await output.finalize();
  if (!output.target.buffer?.byteLength) throw new Error('MP4 编码结果为空');
  return new Blob([output.target.buffer], { type: 'video/mp4' });
}

function pickVideoMime() {
  const list = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm'
  ];
  if (typeof MediaRecorder === 'undefined') return '';
  return list.find(m => MediaRecorder.isTypeSupported(m)) || '';
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function initPosterStudio({ state, world, books, totals, profile, toast }) {
  let qrCanvas = null;
  let treeCanvas = null;
  let treeNight = null;
  let treeSignature = "";
  const extraPosterHeight=()=>Math.round(Math.min(1400,Math.max(0,(world?.getInfo().artHeight||5.7)-7)*180));
  let treeCrop = null;
  let studio = null;
  let previewRaf = 0;
  let videoUrl = '';

  const isNight = () => world?.isNight ? world.isNight() : state.theme === 'night';

  function data() {
    const list = books.filter(b => state.ids.includes(b.id));
    const m = totals(list);
    const p = profile();
    return {
      artRatio: (world?.getInfo().artHeight || 5.7) / ((Number(state.height)||170)/100),
      name: p.name,
      code: p.code,
      quote: p.quote,
      nickname: (state.nickname || '').trim(),
      major: state.major,
      grade: state.grade,
      count: list.length,
      bookNames: [...new Set(list.map(b=>b.title))],
      pagesLabel: (m.unknown ? '≥' : '') + m.pages,
      urlLabel: state.url.replace(/^https?:\/\//, '').replace(/\/$/, '')
    };
  }

  async function ensureAssets() {
    await document.fonts.ready;
    await Promise.all([document.fonts.load('900 68px "MED Sans"'),document.fonts.load('600 39px "MED Serif"')]).catch(()=>{});
    if (!qrCanvas) {
      qrCanvas = document.createElement('canvas');
      qrCanvas.width = 480;
      qrCanvas.height = 480;
      await QRCode.toCanvas(qrCanvas, state.url, {
        width: 480, margin: 1,
        color: { dark: '#173e34', light: '#ffffff' },
        errorCorrectionLevel: 'M'
      });
    }
    const night = isNight();
    const signature=JSON.stringify([night,state.ids,world?.getInfo().artHeight]);
    if (!treeCanvas || treeSignature !== signature) {
      treeSignature=signature;
      try {
        treeCanvas = world?.capture(1440, Math.round(1440*(950+extraPosterHeight())/960)) || null;
      } catch {
        treeCanvas = null;
      }
      treeNight = night;
      treeCrop = treeCanvas ? contentCrop(treeCanvas) : null;
    }
    return { qr: qrCanvas, tree: treeCanvas, crop: treeCrop, night };
  }

  function paint(canvas, t, assets, d, animate, live, cropOverride) {
    const s = canvas.width / W;
    const g = canvas.getContext('2d');
    g.setTransform(s, 0, 0, s, 0, 0);
    drawPoster(g, t, {
      extraHeight: Math.max(0,canvas.height / s - H),
      night: assets.night,
      tree: assets.tree,
      crop: cropOverride || assets.crop,
      live: live || null,
      qr: assets.qr,
      d,
      animate
    });
  }

  function buildUI() {
    if (studio) return studio;
    studio = document.createElement('div');
    studio.className = 'poster-studio';
    studio.setAttribute('role', 'dialog');
    studio.setAttribute('aria-modal', 'true');
    studio.setAttribute('aria-label', '圣诞海报');
    studio.innerHTML = `
      <div class="poster-sheet">
        <header><span>MEDXMAS / 你的圣诞纪念</span><button class="poster-close" type="button" aria-label="关闭">×</button></header>
        <div class="poster-stage"><canvas class="poster-canvas" width="540" height="960" aria-label="动态海报预览"></canvas></div>
        <p class="poster-tip" role="status" aria-live="polite"></p>
        <div class="poster-actions">
          <button class="primary" type="button" data-act="video">🎬 生成动态视频</button>
          <button class="secondary" type="button" data-act="image">🖼 保存高清图片</button>
        </div>
      </div>`;
    document.body.appendChild(studio);
    studio.addEventListener('click', e => {
      if (e.target === studio) closeStudio();
    });
    studio.querySelector('.poster-close').onclick = closeStudio;
    studio.querySelector('[data-act="image"]').onclick = () => saveImage(true);
    studio.querySelector('[data-act="video"]').onclick = recordVideo;
    document.addEventListener('keydown', onKey);
    return studio;
  }

  function onKey(e) {
    if (e.key === 'Escape') closeStudio();
  }

  function stage() {
    return studio.querySelector('.poster-stage');
  }
  function tip(text) {
    studio.querySelector('.poster-tip').textContent = text;
  }

  function openStudio() {
    buildUI();
    studio.hidden = false;
    document.body.classList.add('studio-open');
    const s = stage();
    s.innerHTML = '<canvas class="poster-canvas" width="540" height="960" aria-label="动态海报预览"></canvas>';
    const videoBtn = studio.querySelector('[data-act="video"]');
    videoBtn.hidden = WECHAT;
    videoBtn.disabled = !pickVideoMime();
    tip(WECHAT
      ? '微信内请用「保存高清图片」，长按图片即可存到相册。'
      : `点击「生成动态视频」，约 ${DURATION} 秒完成，圣诞树正好转一圈。`);
    playPreview();
  }

  function closeStudio() {
    if (!studio) return;
    cancelAnimationFrame(previewRaf);
    previewRaf = 0;
    studio.hidden = true;
    document.body.classList.remove('studio-open');
    document.removeEventListener('keydown', onKey);
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
      videoUrl = '';
    }
  }

  async function playPreview() {
    const canvas = stage().querySelector('canvas');
    if (!canvas) return;
    const assets = await ensureAssets();
    const d = data();
    canvas.height=Math.round((H+extraPosterHeight())*canvas.width/W);
    canvas.style.aspectRatio=`${W} / ${H+extraPosterHeight()}`;
    cancelAnimationFrame(previewRaf);
    const start = performance.now() - 600;
    const loop = () => {
      if (studio.hidden) return;
      const t = REDUCED ? 1.6 : ((performance.now() - start) / 1000) % (DURATION + 1.4);
      paint(canvas, t, assets, d, true);
      if (REDUCED) return;
      previewRaf = requestAnimationFrame(loop);
    };
    loop();
  }

  async function saveImage(fromStudio) {
    if (!document.body.classList.contains('revealed')) {
      toast('先完成情境旅程，再领取你的档案');
      return;
    }
    try {
      const assets = await ensureAssets();
      const d = data();
      const scale = WECHAT || innerWidth < 520 ? 1.5 : 2;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(W * scale);
      const extra=extraPosterHeight();
      canvas.height = Math.round((H+extra) * scale);
      paint(canvas, 99, assets, d, false);

      if (WECHAT) {
        if (!fromStudio) openStudio();
        const s = stage();
        s.innerHTML = `<img alt="MEDXMAS 圣诞海报，长按保存" src="${canvas.toDataURL('image/jpeg', 0.92)}">`;
        tip('长按上方图片 → 保存到相册，再发到朋友圈或状态。');
        toast('长按图片即可保存');
        return;
      }

      const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.94));
      if (!blob) throw new Error('图片生成失败');
      download(blob, 'MEDXMAS-2026-poster.jpg');
      toast(`已保存海报 ${canvas.width} × ${canvas.height}`);
      if (fromStudio) closeStudio();
    } catch (e) {
      console.error(e);
      toast('图片生成失败，请重试');
    }
  }

  async function recordVideo() {
    const canRecord = typeof MediaRecorder !== 'undefined' && !!pickVideoMime();
    const canEncode = typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
    if (!canRecord && !canEncode) {
      toast('当前浏览器不支持视频导出，已为你保存图片');
      saveImage(true);
      return;
    }
    const btn = studio.querySelector('[data-act="video"]');
    const imgBtn = studio.querySelector('[data-act="image"]');
    btn.disabled = true;
    imgBtn.disabled = true;
    btn.textContent = '准备生成…';
    try {
      const assets = await ensureAssets();
      const d = data();
      const canvas = document.createElement('canvas');
      canvas.width = 810;
      canvas.height = 1440;
      let blob = null;
      let ext = 'mp4';
      let standardError = null;
      const standardScene = document.querySelector('#scene');
      const standardCrop = standardScene && world?.setSpin ? contentCrop(standardScene) : null;
      try {
        blob = await encodeStandardMp4(canvas, assets, d, standardScene, standardCrop, btn, world, paint);
      } catch (error) {
        standardError = error;
        console.warn('标准 MP4 编码失败，尝试兼容录制', error);
      }
      if (!blob) {
      const mime = pickVideoMime();
      if (!mime) throw standardError || new Error('当前浏览器不支持视频导出');
      const stream = canvas.captureStream(30);
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const exportAudio = new AudioContextClass();
      await exportAudio.resume();
      const music = exportAudio.createBufferSource();
      music.buffer = createPosterMusic(DURATION);
      const destination = exportAudio.createMediaStreamDestination();
      music.connect(destination);
      destination.stream.getAudioTracks().forEach(track => stream.addTrack(track));
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6500000 });
      const chunks = [];
      rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      const stopped = new Promise(res => { rec.onstop = () => res(); });

      // 让 3D 圣诞树在录制期间正好转一圈
      const scene = document.querySelector('#scene');
      const spin = !!(scene && world?.setSpin);
      const liveCrop = spin ? contentCrop(scene) : null;
      if (spin) world.setSpin((Math.PI * 2) / DURATION);

      try {
        // 先画好首帧再开录，避免视频封面是空白
        paint(canvas, 0, assets, d, true, world?.capture(960,950) || null, {x:0,y:0,w:1,h:1});
        rec.start(100);
        music.start();
        const start = performance.now();
        await new Promise(resolve => {
          const frame = () => {
            const t = (performance.now() - start) / 1000;
            paint(canvas, t, assets, d, true, world?.capture(960,950) || null, {x:0,y:0,w:1,h:1});
            btn.textContent = `录制中… ${Math.min(DURATION, t).toFixed(1)}s`;
            if (t < DURATION) requestAnimationFrame(frame);
            else resolve();
          };
          frame();
        });
        rec.stop();
        await stopped;
      } finally {
        if (spin) world.setSpin(0);
        music.stop();
        stream.getTracks().forEach(track => track.stop());
        await exportAudio.close();
      }

      const type = mime.split(';')[0];
      ext = type.includes('mp4') ? 'mp4' : 'webm';
      blob = new Blob(chunks, { type });
      if (!blob.size) throw new Error('录制结果为空');

      // MediaRecorder 常输出没有完整时长索引的分片 MP4；重新封装为标准 MP4。
      btn.textContent = '正在封装标准 MP4…';
      try {
        blob = await toStandardMp4(blob);
        if (!blob.size) throw new Error('MP4 封装结果为空');
        ext = 'mp4';
      } catch (error) {
        console.warn('标准 MP4 封装失败，保留浏览器兼容格式', error);
      }
      }
      if (!blob.size) throw new Error('视频生成结果为空');

      videoUrl = URL.createObjectURL(blob);
      const s = stage();
      s.innerHTML = '';
      const video = document.createElement('video');
      video.src = videoUrl;
      video.controls = true;
      video.loop = true;
      video.muted = true;
      video.autoplay = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      s.appendChild(video);
      video.play().catch(() => {});

      tip(WECHAT
        ? '视频已生成。微信内无法直接保存，请点右上角「…」→ 在浏览器打开后下载，或直接保存图片。'
        : `动态海报已生成（${(blob.size / 1048576).toFixed(1)} MB）。`);

      btn.hidden = true;
      imgBtn.textContent = WECHAT ? '🖼 改用长按保存图片' : '🖼 保存高清图片';
      imgBtn.disabled = false;
      if (!WECHAT) {
        download(blob, `MEDXMAS-2026-motion.${ext}`);
        tip(`已开始下载 MEDXMAS-2026-motion.${ext}（${(blob.size / 1048576).toFixed(1)} MB）`);
      }
    } catch (e) {
      console.error(e);
      toast('视频生成失败，先保存图片吧');
      btn.hidden = false;
      btn.disabled = false;
      btn.textContent = '🎬 重新生成动态视频';
      imgBtn.disabled = false;
    }
  }

  function exportPoster() {
    return saveImage(false);
  }

  const videoTrigger = document.querySelector('#video-poster');
  if (videoTrigger) {
    videoTrigger.onclick = () => {
      if (!document.body.classList.contains('revealed')) {
        toast('先完成情境旅程，再领取你的档案');
        return;
      }
      openStudio();
      if (!WECHAT && !REDUCED) recordVideo();
    };
  }
  const imageTrigger = document.querySelector('#export');
  if (imageTrigger) imageTrigger.onclick = () => saveImage(false);

  return { open: openStudio, saveImage: exportPoster };
}
