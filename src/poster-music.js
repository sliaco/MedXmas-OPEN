// Original bell melody, matching the page's synthesized Christmas soundtrack.
// Render independent PCM so every export starts on the first note.
export function createPosterMusic(duration) {
  const sampleRate = 48000;
  const OfflineContext = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OfflineContext) throw new Error('此浏览器不支持音乐合成，请更换浏览器生成视频');
  const context = new OfflineContext(1, Math.ceil(duration * sampleRate), sampleRate);
  const buffer = context.createBuffer(1, Math.ceil(duration * sampleRate), sampleRate);
  const samples = buffer.getChannelData(0);
  const melody = [0,4,7,12,7,4,2,5,9,14,9,5,4,7,11,16,11,7,2,5,9,7,4,0];
  for (let i = 0; i < samples.length; i++) {
    const time = i / sampleRate;
    let value = 0;
    for (let note = 0; note * .8 < duration; note++) {
      const age = time - note * .8;
      if (age < 0 || age > 1.65) continue;
      const frequency = 261.6256 * Math.pow(2, melody[note % melody.length] / 12);
      const envelope = age < .025 ? age / .025 : Math.exp(-4.5 * (age - .025));
      value += Math.sin(2 * Math.PI * frequency * age) * .32 * envelope;
    }
    samples[i] = value * Math.min(1, time / .02, (duration - time) / .3);
  }
  return buffer;
}
