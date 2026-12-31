class LevelMeter extends AudioWorkletProcessor {
  total = 0;
  count = 0;
  process(inputs) {
    const channel = inputs[0][0];
    if (channel) {
      for (const v of channel) this.total += v * v;
      this.count += channel.length;
      if (this.count >= 1024) {
        this.port.postMessage(Math.sqrt(this.total / this.count));
        this.total = this.count = 0;
      }
    }
    return true;
  }
}
registerProcessor("level-meter", LevelMeter);
