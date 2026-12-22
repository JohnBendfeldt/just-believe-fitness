import { useMemo, useState } from 'react';
import { ExternalLink, Maximize2, Minimize2, PictureInPicture2, Tv, X } from 'lucide-react';
import type { YouTubePreset } from '../services/storage';
import { buildYouTubeEmbedSrc } from '../utils/youtube';

export type YouTubeLayoutMode = 'closed' | 'split' | 'floating';

interface YouTubeDeckProps {
  layoutMode: YouTubeLayoutMode;
  onChangeLayoutMode: (mode: YouTubeLayoutMode) => void;
  currentUrl: string;
  presets: YouTubePreset[];
  onSelectUrl: (url: string) => void;
  onSavePreset: (title: string, url: string) => void;
  onLaunchHudPip: () => void;
  isHudPipActive: boolean;
}

export function YouTubeDeck({
  layoutMode,
  onChangeLayoutMode,
  currentUrl,
  presets,
  onSelectUrl,
  onSavePreset,
  onLaunchHudPip,
  isHudPipActive,
}: YouTubeDeckProps) {
  const [draftUrl, setDraftUrl] = useState(currentUrl);
  const [floatingLarge, setFloatingLarge] = useState(false);
  const [isSavingPreset, setIsSavingPreset] = useState(false);
  const [presetNameDraft, setPresetNameDraft] = useState('');
  const embedSrc = useMemo(() => buildYouTubeEmbedSrc(currentUrl), [currentUrl]);

  const handleLoadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftUrl.trim()) {
      onSelectUrl(draftUrl.trim());
    }
  };

  const handleSavePresetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = draftUrl.trim();
    const trimmedName = presetNameDraft.trim();
    if (!trimmedUrl || !trimmedName) return;
    onSavePreset(trimmedName, trimmedUrl);
    setPresetNameDraft('');
    setIsSavingPreset(false);
  };

  if (layoutMode === 'closed') {
    return null;
  }

  if (layoutMode === 'floating') {
    return (
      <aside
        className={`youtube-floating-pip ${floatingLarge ? 'large' : ''}`}
        id="youtube-floating-player"
        aria-label="YouTube mini-player"
      >
        <div className="youtube-floating-bar">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Tv size={14} aria-hidden="true" /> YouTube Mini-Player
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              className="btn btn-sm"
              id="yt-float-size-toggle"
              onClick={() => setFloatingLarge((v) => !v)}
              title={floatingLarge ? 'Shrink mini player' : 'Expand mini player'}
              aria-label={floatingLarge ? 'Shrink mini player' : 'Expand mini player'}
            >
              {floatingLarge ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              id="yt-switch-to-split"
              onClick={() => onChangeLayoutMode('split')}
              title="Expand to Split Theater"
            >
              Split View
            </button>
            <button
              type="button"
              className="btn btn-sm"
              id="yt-close-floating"
              onClick={() => onChangeLayoutMode('closed')}
              title="Close YouTube player"
              aria-label="Close YouTube mini-player"
            >
              <X size={14} />
            </button>
          </div>
        </div>
        <div className="youtube-frame-box" style={{ borderRadius: 0, border: 0 }}>
          {embedSrc ? (
            <iframe
              src={embedSrc}
              title="YouTube Ride Video"
              allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share"
              sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
              allowFullScreen
            />
          ) : (
            <div style={{ display: 'grid', placeItems: 'center', height: '100%', padding: 16 }}>
              Paste a valid YouTube link in Split View.
            </div>
          )}
        </div>
      </aside>
    );
  }

  return (
    <section
      className="youtube-split-card"
      id="youtube-split-theater"
      aria-label="YouTube workout theater"
    >
      <div className="youtube-toolbar">
        <form
          onSubmit={handleLoadSubmit}
          style={{ display: 'flex', flex: '1 1 260px', gap: '8px', flexWrap: 'wrap' }}
        >
          <input
            id="youtube-url-input"
            className="youtube-url-input"
            type="text"
            aria-label="YouTube video, Shorts, or playlist URL"
            placeholder="Paste YouTube video, Shorts, or playlist URL..."
            value={draftUrl}
            onChange={(e) => setDraftUrl(e.target.value)}
          />
          <button type="submit" id="youtube-load-btn" className="btn btn-sm btn-primary">
            Play Video
          </button>
        </form>

        <button
          type="button"
          id="yt-switch-to-floating"
          className="btn btn-sm"
          onClick={() => onChangeLayoutMode('floating')}
          title="Shrink video to corner overlay"
        >
          <PictureInPicture2 size={15} /> Corner PiP
        </button>

        <button
          type="button"
          id="yt-popout-hud-pip"
          className={`btn btn-sm ${isHudPipActive ? 'btn-primary' : ''}`}
          onClick={onLaunchHudPip}
          title="Float JB Fitness gauges over the native YouTube app"
        >
          <ExternalLink size={15} /> {isHudPipActive ? 'HUD Floating' : 'Float HUD over YouTube App'}
        </button>

        <button
          type="button"
          id="yt-close-split"
          className="btn btn-sm"
          onClick={() => onChangeLayoutMode('closed')}
          title="Close YouTube theater"
          aria-label="Close YouTube theater"
        >
          <X size={15} />
        </button>
      </div>

      <div className="youtube-frame-box">
        {embedSrc ? (
          <iframe
            src={embedSrc}
            title="YouTube Workout Theater"
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
            allowFullScreen
          />
        ) : (
          <div
            style={{
              display: 'grid',
              placeItems: 'center',
              height: '100%',
              color: 'var(--text-muted)',
              padding: '20px',
              textAlign: 'center',
            }}
          >
            Paste any YouTube link or choose a preset below to train along.
          </div>
        )}
      </div>

      <div className="youtube-presets">
        {presets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setDraftUrl(preset.videoIdOrUrl);
              onSelectUrl(preset.videoIdOrUrl);
            }}
          >
            {preset.title}
          </button>
        ))}
        {!isSavingPreset && (
          <button
            type="button"
            id="youtube-save-favorite-btn"
            className="btn btn-sm"
            disabled={!draftUrl.trim()}
            onClick={() => {
              setPresetNameDraft('Favorite Workout');
              setIsSavingPreset(true);
            }}
          >
            + Save Current Link
          </button>
        )}
      </div>

      {isSavingPreset && (
        <form className="youtube-save-inline" onSubmit={handleSavePresetSubmit}>
          <input
            id="youtube-save-name-input"
            className="youtube-url-input"
            type="text"
            aria-label="Bookmark name for this YouTube video"
            placeholder="Bookmark name (e.g. 30-Min Scenic Climb)"
            value={presetNameDraft}
            autoFocus
            onChange={(e) => setPresetNameDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setIsSavingPreset(false);
              }
            }}
          />
          <button
            type="submit"
            id="youtube-confirm-save-preset-btn"
            className="btn btn-sm btn-primary"
            disabled={!presetNameDraft.trim() || !draftUrl.trim()}
          >
            Save Bookmark
          </button>
          <button
            type="button"
            id="youtube-cancel-save-preset-btn"
            className="btn btn-sm"
            onClick={() => setIsSavingPreset(false)}
          >
            Cancel
          </button>
        </form>
      )}

      <p
        id="youtube-premium-tip"
        style={{
          margin: '8px 0 0',
          padding: '7px 10px',
          borderRadius: '8px',
          background: 'rgba(255, 255, 255, 0.035)',
          border: '1px solid var(--hairline)',
          fontSize: '0.73rem',
          lineHeight: 1.4,
          color: 'var(--text-secondary)',
        }}
      >
        <strong>YouTube Premium ad-free tip:</strong> On <strong>Android/Desktop</strong>, tap{' '}
        <strong>Float HUD over YouTube App</strong> to watch inside your signed-in YouTube app.
        On <strong>iPhone</strong>, start your video in the YouTube app, swipe home into YouTube&apos;s
        ad-free PiP window, then switch back to Bluefy so Bluetooth stays live.
      </p>
    </section>
  );
}
