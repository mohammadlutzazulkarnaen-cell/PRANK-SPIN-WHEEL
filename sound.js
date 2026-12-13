const WheelSound = (() => {
  let ac = null;
  let master = null;
  let noiseBuf = null;
  let whoosh = null;
  let muted = false;

  try {
    muted = localStorage.getItem("spin-wheel-sound") === "off";
  } catch (_) {}

  function context() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0.8;
      master.connect(ac.destination);
    }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }

  function noise() {
    if (!noiseBuf) {
      const len = Math.floor(ac.sampleRate * 1.5);
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }

  function tone(type, freq, at, dur, peak, to) {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    if (to) o.frequency.exponentialRampToValueAtTime(to, at + 0.04);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(master);
    o.start(at);
    o.stop(at + dur + 0.02);
  }

  function whooshStart() {
    if (muted) return;
    const c = context();
    if (!c || whoosh) return;

    const src = c.createBufferSource();
    src.buffer = noise();
    src.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 700;
    filter.Q.value = 0.8;
    const gain = c.createGain();
    gain.gain.value = 0.0001;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();

    whoosh = { src, filter, gain };
  }

  function whooshSet(speed, level) {
    if (!whoosh || muted) return;
    const t = ac.currentTime;
    whoosh.filter.frequency.setTargetAtTime(600 + speed * 2400, t, 0.06);
    whoosh.gain.gain.setTargetAtTime(0.0001 + level * 0.14, t, 0.06);
  }

  function whooshStop() {
    if (!whoosh) return;
    const w = whoosh;
    whoosh = null;
    const t = ac.currentTime;
    w.gain.gain.cancelScheduledValues(t);
    w.gain.gain.setTargetAtTime(0.0001, t, 0.07);
    try {
      w.src.stop(t + 0.45);
    } catch (_) {}
  }

  function tick(level) {
    if (muted || !context()) return;
    tone("triangle", 1700, ac.currentTime, 0.05, 0.006 + level * 0.07, 820);
  }

  function win() {
    if (muted || !context()) return;
    const t0 = ac.currentTime + 0.03;

    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const t = t0 + i * 0.095;
      tone("triangle", f, t, 1.15, 0.2);
      tone("sine", f * 2.01, t, 1.15, 0.044);
    });

    const src = ac.createBufferSource();
    src.buffer = noise();
    const hp = ac.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 4200;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0 + 0.28);
    g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.05);
    src.connect(hp);
    hp.connect(g);
    g.connect(master);
    src.start(t0 + 0.28);
    src.stop(t0 + 1.1);
  }

  function setMuted(next) {
    muted = !!next;
    try {
      localStorage.setItem("spin-wheel-sound", muted ? "off" : "on");
    } catch (_) {}
    if (muted) whooshStop();
  }

  return { whooshStart, whooshSet, whooshStop, tick, win, setMuted, isMuted: () => muted };
})();
