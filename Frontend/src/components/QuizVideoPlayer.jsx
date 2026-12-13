import { useEffect, useRef, useState } from 'react';
import { APP } from '../lib/config.js';
import { currentAccountId, fetchWithAuth } from '../lib/api.js';
import { preferredVideoQuality, saveVideoQuality, videoSource, VIDEO_QUALITIES } from '../lib/videoQuality.js';
import videojs from 'video.js';

const Icon = ({ name }) => {
  const paths = {
    play: <path fill="currentColor" d="M6 3.5a1 1 0 0 1 1.5-.86l13 8.5a1 1 0 0 1 0 1.72l-13 8.5A1 1 0 0 1 6 20.5z" />,
    pause: <><rect x="5" y="3" width="5" height="18" rx="1" fill="currentColor" /><rect x="14" y="3" width="5" height="18" rx="1" fill="currentColor" /></>,
    volume: <><path d="M3 9v6h4l5 4V5L7 9H3Z" /><path d="M16 9a4 4 0 0 1 0 6M18.5 5.5a9 9 0 0 1 0 13" /></>,
    muted: <><path d="M3 9v6h4l5 4V5L7 9H3Z" /><path d="m16 9 5 6m0-6-5 6" /></>,
    settings: <><path d="M10 2h4l.5 2.4c.5.2 1 .5 1.4.8l2.3-.8 2 3.5-1.8 1.6c.1.5.1 1 .1 1.5s0 1-.1 1.5l1.8 1.6-2 3.5-2.3-.8c-.4.3-.9.6-1.4.8L14 20h-4l-.5-2.4c-.5-.2-1-.5-1.4-.8l-2.3.8-2-3.5 1.8-1.6a9 9 0 0 1 0-3L3.8 7.9l2-3.5 2.3.8c.4-.3.9-.6 1.4-.8L10 2Z" /><circle cx="12" cy="11" r="3" /></>,
    fullscreen: <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />,
    exitFullscreen: <path d="M3 8h5V3m13 5h-5V3M3 16h5v5m13-5h-5v5" />,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
};

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const value = Math.floor(seconds);
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
}

const isDirectSource = value => /^(https?:)?\/\//i.test(value) || value.startsWith('/');

const mimeFor = url => {
  const ext = (url.split('?')[0].match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase();
  return { m3u8: 'application/x-mpegURL', mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', ogv: 'video/ogg' }[ext] || 'video/mp4';
};

const absoluteSrc = value => {
  try {
    return new URL(value, window.location.origin).toString();
  } catch {
    return value;
  }
};

/**
 * Account-bound mark that drifts around the picture, so a leaked recording can be traced to the account.
 * It is created outside React and put back if someone deletes it from the DOM. A deterrent, not a download block.
 */
/**
 * Per-account watermark (deterrent only — it does NOT stop screen recording or a determined attacker).
 * Moves to a random spot every 20–40 s. If it is removed, hidden or restyled (MutationObserver),
 * the video is paused and the server is told (audit log, shown to admins as "suspicious").
 */
function useWatermark(wrapperRef, onTamper) {
  const tamperRef = useRef(onTamper);
  tamperRef.current = onTamper;
  useEffect(() => {
    const wrapper = wrapperRef.current;
    const id = currentAccountId();
    if (!wrapper || !id) return undefined;
    const mark = document.createElement('span');
    mark.className = 'cvp-watermark';
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = `ID ${String(id).replace(/-/g, '').slice(-8)}`;
    const move = () => {
      mark.style.left = `${4 + Math.random() * 60}%`;
      mark.style.top = `${6 + Math.random() * 72}%`;
    };
    const hidden = () => {
      if (!wrapper.offsetWidth) return false; // the whole player is not laid out (hidden tab/route), not tampering
      const cs = getComputedStyle(mark);
      return cs.display === 'none' || cs.visibility !== 'visible' || Number(cs.opacity) < 0.1 || mark.offsetWidth < 8 || mark.offsetHeight < 8;
    };
    let lastReport = 0;
    const report = reason => {
      const now = Date.now();
      if (now - lastReport < 30000) return;
      lastReport = now;
      tamperRef.current?.(reason);
    };
    move();
    wrapper.appendChild(mark);
    const check = () => {
      if (!mark.isConnected) { wrapper.appendChild(mark); report('removed'); return; }
      if (hidden()) { mark.removeAttribute('style'); move(); report('hidden'); }
    };
    const observer = new MutationObserver(check);
    observer.observe(wrapper, { childList: true });
    observer.observe(mark, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
    let moverTimer = 0;
    const schedule = () => { moverTimer = window.setTimeout(() => { move(); schedule(); }, 20000 + Math.random() * 20000); };
    schedule();
    const guard = setInterval(check, 3000); // catches stylesheet-based hiding that no mutation reports
    return () => { window.clearTimeout(moverTimer); clearInterval(guard); observer.disconnect(); mark.remove(); };
  }, [wrapperRef]);
}

export default function QuizVideoPlayer({ src, poster, autoPlay, muted, onError, className }) {
  const wrapperRef = useRef(null);
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  useWatermark(wrapperRef, reason => {
    playerRef.current?.pause?.();
    if (src && !isDirectSource(src)) fetchWithAuth(`${APP.api}/content/hls/${encodeURIComponent(src)}/tamper`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason }) }).catch(() => {});
  });
  const qualityChangeRef = useRef(0);
  const qualityPreferenceRef = useRef(preferredVideoQuality());
  const [playback, setPlayback] = useState(null);
  const [qualityPreference, setQualityPreference] = useState(qualityPreferenceRef.current);
  const [speed, setSpeed] = useState('1');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [isMuted, setIsMuted] = useState(!!muted);
  const [volume, setVolume] = useState(1);
  const [showRemaining, setShowRemaining] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [seekHint, setSeekHint] = useState('');
  const [seekTick, setSeekTick] = useState(0);
  const [uiVisible, setUiVisible] = useState(true);
  const hideTimerRef = useRef(0);
  const seekHintTimerRef = useRef(0);
  const settingsOpenRef = useRef(false);
  settingsOpenRef.current = settingsOpen;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const showControls = () => {
    setUiVisible(true);
    window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      const player = playerRef.current;
      if (player && !player.paused() && !player.ended() && !settingsOpenRef.current) setUiVisible(false);
    }, 2600);
  };

  useEffect(() => {
    showControls();
    return () => {
      window.clearTimeout(hideTimerRef.current);
      window.clearTimeout(seekHintTimerRef.current);
    };
  }, [playing]);

  useEffect(() => {
    if (settingsOpen) showControls();
  }, [settingsOpen]);

  useEffect(() => {
    let active = true;
    setPlayback(null);
    setPlaybackError(false);
    setLoading(true);
    if (isDirectSource(src)) {
      setPlayback({ src: absoluteSrc(src), type: mimeFor(src), qualities: [] });
      return () => { active = false; };
    }
    fetchWithAuth(`${APP.api}/content/hls/${encodeURIComponent(src)}/access`, { method: 'POST' })
      .then(async response => {
        if (!response.ok) throw new Error(`HLS access ${response.status}`);
        return response.json();
      })
      .then(({ url, type, qualities }) => {
        if (active) setPlayback({
          src: new URL(url, new URL(APP.api, window.location.origin)).toString(),
          type,
          qualities: VIDEO_QUALITIES.filter(height => Array.isArray(qualities) && qualities.includes(height)),
        });
      })
      .catch(() => { if (active) { setLoading(false); setPlaybackError(true); } });
    return () => { active = false; };
  }, [src, retryKey]);

  useEffect(() => {
    if (!playback || !hostRef.current) return;
    const element = document.createElement('video-js');
    element.className = 'video-js';
    hostRef.current.appendChild(element);
    const source = videoSource(playback, qualityPreferenceRef.current);
    const player = videojs(element, {
      controls: false,
      bigPlayButton: false,
      fluid: false,
      preload: 'auto',
      autoplay: autoPlay,
      muted,
      playsinline: true,
      poster: poster || undefined,
      sources: [{ src: source.src, type: source.type }],
    });
    playerRef.current = player;
    // Deterrents only (they do not stop a determined user): hide the browser's download, picture-in-picture and cast entries.
    // The player's blob: URLs come from hls.js/MSE and cannot be hidden from DevTools; the AES key and segments stay behind the session cookie.
    const media = element.querySelector('video');
    if (media) {
      media.setAttribute('controlsList', 'nodownload noremoteplayback noplaybackrate');
      media.setAttribute('disablePictureInPicture', '');
      media.setAttribute('disableRemotePlayback', '');
      media.draggable = false;
    }
    const onLoading = () => setLoading(true);
    const onReady = () => { setLoading(false); setPlaybackError(false); };
    const sync = () => {
      setPlaying(!player.paused() && !player.ended());
      setCurrentTime(player.currentTime() || 0);
      const length = player.duration();
      setDuration(Number.isFinite(length) ? length : 0);
      setIsMuted(player.muted());
      setVolume(player.volume());
      if (Number.isFinite(length) && length > 0) {
        const ranges = player.buffered();
        setBuffered(ranges.length ? Math.min(100, ranges.end(ranges.length - 1) / length * 100) : 0);
      }
    };
    player.on('play', sync);
    player.on('pause', sync);
    player.on('ended', sync);
    player.on('timeupdate', sync);
    player.on('durationchange', sync);
    player.on('progress', sync);
    player.on('volumechange', sync);
    player.on('loadstart', onLoading);
    player.on('waiting', onLoading);
    player.on('stalled', onLoading);
    player.on('canplay', onReady);
    player.on('playing', onReady);
    player.on('error', () => { setLoading(false); setPlaybackError(true); onErrorRef.current?.(); });
    player.ready(sync);
    return () => {
      qualityChangeRef.current += 1;
      if (playerRef.current === player) playerRef.current = null;
      player.dispose();
    };
  }, [playback, poster, autoPlay, muted]);

  useEffect(() => {
    const update = () => setIsFullscreen(document.fullscreenElement === wrapperRef.current);
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  const togglePlay = () => {
    const player = playerRef.current;
    if (!player) return;
    if (player.paused() || player.ended()) player.play()?.catch(() => {});
    else player.pause();
  };

  const changeQuality = event => {
    const preference = event.target.value;
    qualityPreferenceRef.current = preference;
    setQualityPreference(preference);
    saveVideoQuality(preference);
    const player = playerRef.current;
    if (!player || !playback) return;
    const source = videoSource(playback, preference);
    if (player.currentSrc() === source.src) return;
    const position = player.currentTime() || 0;
    const wasPlaying = !player.paused();
    const rate = player.playbackRate();
    const changeNumber = ++qualityChangeRef.current;
    player.one('loadedmetadata', () => {
      if (changeNumber !== qualityChangeRef.current) return;
      const length = player.duration();
      const resumeAt = Number.isFinite(length) && length > 0 ? Math.min(position, Math.max(0, length - 0.25)) : position;
      if (resumeAt > 0) player.currentTime(resumeAt);
      player.playbackRate(rate);
      if (wasPlaying) player.play()?.catch(() => {});
    });
    player.src({ src: source.src, type: source.type });
  };

  const seek = event => {
    const player = playerRef.current;
    if (player && duration > 0) {
      player.currentTime(Number(event.target.value));
      setCurrentTime(Number(event.target.value));
    }
  };

  const skip = seconds => {
    const player = playerRef.current;
    const length = player?.duration();
    if (!player || !Number.isFinite(length) || length <= 0) return;
    player.currentTime(Math.max(0, Math.min(length, (player.currentTime() || 0) + seconds)));
    setSeekHint(seconds > 0 ? '+10 soniya' : '−10 soniya');
    setSeekTick(tick => tick + 1);
    window.clearTimeout(seekHintTimerRef.current);
    seekHintTimerRef.current = window.setTimeout(() => setSeekHint(''), 900);
    showControls();
  };

  const handleKeyDown = event => {
    if (event.target.closest('button, input, select, textarea') || event.altKey || event.ctrlKey || event.metaKey) return;
    switch (event.key.toLowerCase()) {
      case ' ':
      case 'k': event.preventDefault(); togglePlay(); break;
      case 'arrowleft': event.preventDefault(); skip(-10); break;
      case 'arrowright': event.preventDefault(); skip(10); break;
      case 'm': event.preventDefault(); playerRef.current?.muted(!playerRef.current.muted()); break;
      case 'f': event.preventDefault(); toggleFullscreen(); break;
      case 'escape': setSettingsOpen(false); break;
      default: break;
    }
  };

  const handleSurfaceDoubleClick = event => {
    const rect = event.currentTarget.getBoundingClientRect();
    const relativeX = (event.clientX - rect.left) / rect.width;
    if (relativeX < 0.35) skip(-10);
    else if (relativeX > 0.65) skip(10);
    else toggleFullscreen();
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen()?.catch(() => {});
    else wrapperRef.current?.requestFullscreen()?.catch(() => {});
  };

  return (
    <div
      ref={wrapperRef}
      className={`cvp ${uiVisible || settingsOpen ? '' : 'cvp-idle'} ${className || ''}`}
      onPointerMove={showControls}
      onPointerDown={showControls}
      onKeyDown={handleKeyDown}
      onContextMenu={event => event.preventDefault()}
      onDragStart={event => event.preventDefault()}
      tabIndex={0}
      aria-label="Video player. Bo‘sh joy: ijro, chap va o‘ng: 10 soniya, M: ovoz, F: to‘liq ekran"
    >
      <div ref={hostRef} className="cvp-media" />
      <button type="button" className="cvp-surface" onClick={togglePlay} onDoubleClick={handleSurfaceDoubleClick} aria-label={playing ? 'Videoni to‘xtatish' : 'Videoni ijro etish'} title="Ikki marta bosish: 10 soniya o‘tkazish yoki to‘liq ekran" />
      {loading && !playbackError && <div className="cvp-loading" role="status"><span className="cvp-spinner" />Video yuklanmoqda…</div>}
      {playbackError && <div className="cvp-error" role="alert"><span>Video ochilmadi</span><button type="button" onClick={() => setRetryKey(key => key + 1)}>Qayta urinish</button></div>}
      {seekHint && <div key={seekHint + seekTick} className={`cvp-seek-hint ${seekHint.startsWith('+') ? 'is-fwd' : 'is-back'}`} aria-live="polite">{seekHint}</div>}
      {!playing && (
        <div className={`cvp-opening ${seekHint ? 'is-seeking' : ''}`} aria-hidden="true">
          <span className="cvp-glow" />
          {playback && <button type="button" className="cvp-center-play" onClick={togglePlay} aria-label="Videoni ijro etish"><Icon name="play" /></button>}
        </div>
      )}
      {settingsOpen && playback && <div className="cvp-settings" role="group" aria-label="Video sozlamalari">
        <div className="cvp-setting" role="radiogroup" aria-label="Video sifati">
          <span>Sifat</span>
          <div className="cvp-chips">
            {[{ value: 'auto', label: 'Avto' }, ...playback.qualities.map(height => ({ value: String(height), label: `${height}p` }))].map(option => (
              <button key={option.value} type="button" role="radio" aria-checked={String(videoSource(playback, qualityPreference).quality) === option.value} className="cvp-chip" disabled={playback.type !== 'hls' || !playback.qualities.length} onClick={() => changeQuality({ target: { value: option.value } })}>{option.label}</button>
            ))}
          </div>
        </div>
        <div className="cvp-setting" role="radiogroup" aria-label="Video tezligi">
          <span>Tezlik</span>
          <div className="cvp-chips">
            {[['0.5', '0,5×'], ['0.75', '0,75×'], ['1', 'Oddiy'], ['1.25', '1,25×'], ['1.5', '1,5×'], ['2', '2×']].map(([value, label]) => (
              <button key={value} type="button" role="radio" aria-checked={String(speed) === value} className="cvp-chip" onClick={() => { setSpeed(value); playerRef.current?.playbackRate(Number(value)); }}>{label}</button>
            ))}
          </div>
        </div>
      </div>}
      <div className="cvp-controls">
        <button type="button" className="cvp-button" onClick={togglePlay} aria-label={playing ? 'To‘xtatish' : 'Ijro etish'}><Icon name={playing ? 'pause' : 'play'} /></button>
        <button type="button" className="cvp-time" onClick={() => setShowRemaining(value => !value)} aria-label="O‘tgan va qolgan vaqtni almashtirish">{showRemaining ? `-${formatTime(duration - currentTime)}` : formatTime(currentTime)}</button>
        <div className="cvp-progress" style={{ '--buffered': `${buffered}%`, '--played': `${duration ? Math.min(100, currentTime / duration * 100) : 0}%` }}>
          <div className="cvp-progress-buffer" /><div className="cvp-progress-filled" />
          <input type="range" min="0" max={duration || 0} step="0.1" value={Math.min(currentTime, duration || 0)} onChange={seek} aria-label="Video vaqtini o‘tkazish" aria-valuetext={`${formatTime(currentTime)} / ${formatTime(duration)}`} disabled={!duration} />
        </div>
        <div className="cvp-right">
          <div className="cvp-volume"><button type="button" className="cvp-button" onClick={() => playerRef.current?.muted(!playerRef.current.muted())} aria-label={isMuted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}><Icon name={isMuted || volume === 0 ? 'muted' : 'volume'} /></button><input type="range" min="0" max="1" step="0.05" value={isMuted ? 0 : volume} onChange={event => { const player = playerRef.current; if (player) { player.volume(Number(event.target.value)); player.muted(false); } }} aria-label="Ovoz balandligi" /></div>
          <button type="button" className="cvp-button" onClick={() => setSettingsOpen(value => !value)} aria-label="Sozlamalar" aria-expanded={settingsOpen}><Icon name="settings" /></button>
          <button type="button" className="cvp-button" onClick={toggleFullscreen} aria-label={isFullscreen ? 'To‘liq ekrandan chiqish' : 'To‘liq ekran'}><Icon name={isFullscreen ? 'exitFullscreen' : 'fullscreen'} /></button>
        </div>
      </div>
    </div>
  );
}
