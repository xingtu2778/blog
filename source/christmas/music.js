(() => {
  const button = document.querySelector('#music')
  if (!window.AudioContext) return

  // Original 6/8 miniature in D major. Each bar pairs a broken piano
  // chord with six eighth-note slots for the music box (0 lets it ring).
  const bars = [
    [[38,57,62,66], [78, 0,76,74, 0,69]],
    [[35,54,62,66], [71, 0, 0, 0,74,76]],
    [[31,50,59,62], [78, 0,81,79, 0,74]],
    [[33,52,57,61], [76, 0, 0, 0, 0,69]],
    [[42,57,61,66], [73, 0,74,76, 0,78]],
    [[35,54,62,66], [81, 0, 0,78, 0,74]],
    [[28,47,55,62], [76, 0,74,71, 0,67]],
    [[33,52,57,61], [69, 0, 0, 0,73,76]],
    [[38,57,62,66], [78, 0,81,86, 0,85]],
    [[37,52,57,64], [81, 0, 0,76, 0,73]],
    [[35,54,62,66], [74, 0,78,83, 0,81]],
    [[30,49,57,64], [78, 0, 0, 0,76,74]],
    [[31,50,59,62], [71, 0,74,79, 0,81]],
    [[33,52,57,61], [76, 0, 0,73, 0,69]],
    [[38,57,62,66], [74, 0, 0, 0, 0, 0]],
    [[38,57,64,66], [ 0, 0,69,74, 0,76]]
  ]

  // Render once, so animation frame drops cannot alter the tempo.
  function compose() {
    const rate = 24000
    const length = bars.length * 2.5 * rate
    const loop = context.createBuffer(2, length, rate)
    const left = loop.getChannelData(0)
    const right = loop.getChannelData(1)
    const samples = new Map()
    const piano = [[1,1,3.6],[2.001,.38,1.8],[3.004,.13,.85],[4.01,.065,.35]]
    const bell = [[1,1,2.9],[2.006,.23,1.15],[3.98,.075,.48],[6.74,.04,.12]]

    // Cache the short, decaying harmonics of each key. Layering samples
    // directly avoids scheduling hundreds of oscillators on the audio thread.
    function sample(key, instrument) {
      const id = instrument === bell ? key : -key
      if (samples.has(id)) return samples.get(id)
      const freq = 440 * 2 ** ((key - 69) / 12)
      const sound = new Float32Array(Math.ceil(rate * instrument[0][2]))
      const attack = rate * (instrument === bell ? .007 : .016)
      for (const [ratio, level, duration] of instrument) {
        const phase = Math.PI * 2 * freq * ratio / rate
        const decay = .0001 ** (1 / (duration * rate - attack))
        let gain = level
        for (let i = 0; i < rate * duration; i++) {
          if (i > attack) gain *= decay
          sound[i] += Math.sin(i * phase) * gain * Math.min(1, i / attack)
        }
      }
      samples.set(id, sound)
      return sound
    }

    function note(time, key, volume, instrument, pan) {
      const sound = sample(key, instrument)
      const l = volume * Math.cos((pan + 1) * Math.PI / 4)
      const r = volume * Math.sin((pan + 1) * Math.PI / 4)
      let cursor = Math.round(time * rate)
      for (let i = 0; i < sound.length; i++) {
        // Ring the last notes into the next phrase across the loop point.
        if (cursor === length) cursor = 0
        left[cursor] += sound[i] * l
        right[cursor] += sound[i] * r
        cursor++
      }
    }

    bars.forEach(([chord, melody], bar) => {
      const start = bar * 2.5
      note(start, chord[0], .104, piano, -.08)
      for (const [step, index] of [[1,1],[2,2],[3,3],[5,2]]) {
        if (step === 5 && bar % 2) continue
        note(start + step * 5/12 + .012, chord[index], step === 3 ? .058 : .042, piano, -.34)
      }
      melody.forEach((key, step) => {
        if (!key) return
        const time = start + step * 5/12
        const strength = (step % 3 === 0 ? .098 : .074) * (key > 80 ? .78 : 1)
        note(time, key, strength, bell, .22)
        if (step % 3 === 0) note(time + .625, key, strength * .16, bell, -.55)
      })
    })
    return loop
  }

  let context, volume, track, pauseTimer
  let enabled = false
  function sync() {
    clearTimeout(pauseTimer)
    if (!context) return
    const audible = enabled && !document.hidden
    const now = context.currentTime
    volume.gain.cancelScheduledValues(now)
    volume.gain.setTargetAtTime(audible ? .82 : 0, now, audible ? .06 : .022)
    if (audible) return context.resume()
    pauseTimer = setTimeout(() => context.suspend(), 150)
  }

  button.hidden = false
  button.onclick = async () => {
    button.disabled = true
    try {
      if (!context) {
        context = new AudioContext()
        volume = context.createGain()
        volume.gain.value = 0
        volume.connect(context.destination)
      }
      enabled = !enabled
      await sync()
      if (!track) {
        const loop = compose()
        track = context.createBufferSource()
        track.buffer = loop
        track.loop = true
        track.connect(volume)
        track.start()
      }
      button.textContent = enabled ? '♫ 暂停' : '♫ 音乐'
      button.title = enabled ? '暂停背景音乐' : '播放背景音乐'
    } catch (error) {
      console.warn('Music playback unavailable', error)
      enabled = false
      button.textContent = '♫ 重试'
      button.title = '重新播放背景音乐'
    } finally {
      button.setAttribute('aria-pressed', String(enabled))
      button.disabled = false
    }
  }
  document.addEventListener('visibilitychange', sync)
})()
