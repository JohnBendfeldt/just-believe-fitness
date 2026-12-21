import type {
  ActiveSegmentSummary,
  AthleteProfile,
  SportMode,
  ZoneDefinition,
} from '../types/fitness';
import {
  ZONE_PALETTE,
  cueDisplayLabel,
  formatDistanceTarget,
  formatDistanceValue,
  formatDuration,
  formatPaceSeconds,
  formatRowingSplit,
  formatRunningPacePerMile,
  getEffectiveRowFtpWatts,
  getEffectiveRunThresholdPaceSec,
  getRunningSpeedZones,
  rowingWattsToSplitSecPer500m,
} from '../utils/zones';
import { TileArrangeArrows, TileArrangeGrip } from './TileReorderControls';
import { getTileArrangeSectionProps, type TileArrangeBinding } from '../utils/tileArrange';

interface IntervalTargetCardProps {
  id?: string;
  className?: string;
  sport?: SportMode;
  info: ActiveSegmentSummary | null;
  profile?: AthleteProfile;
  powerZones?: ZoneDefinition[];
  hrZones?: ZoneDefinition[];
  arrange?: TileArrangeBinding;
}

/** Cockpit-sized card showing the current interval or distance stage targets, countdown, and what's next. */
export function IntervalTargetCard({
  id = 'interval-target-card',
  className = '',
  sport = 'cycling',
  info,
  profile,
  powerZones,
  hrZones,
  arrange,
}: IntervalTargetCardProps) {
  const dist = info?.distanceMode;
  const targetColor = info ? ZONE_PALETTE[info.segment.targetZone].color : '#fb923c';
  const freeLabel =
    sport === 'running' ? 'Free Run' : sport === 'rowing' ? 'Free Row' : 'Free Ride';

  const runThresholdSec = profile ? getEffectiveRunThresholdPaceSec(profile) : 540;
  const runSpeedZones = sport === 'running' ? getRunningSpeedZones(runThresholdSec) : null;
  const effRowFtp = profile ? getEffectiveRowFtpWatts(profile) : 150;
  const z3Power = powerZones?.[2];
  const z4Power = powerZones?.[3];
  const z4Hr = hrZones?.[3];

  return (
    <section
      className={`metric-card interval-target-card tabular ${className}`.trim()}
      id={id}
      data-tile-id="interval"
      aria-label={dist ? 'Current distance challenge targets' : 'Current interval targets'}
      {...getTileArrangeSectionProps(arrange)}
    >
      <header
        className="metric-zone-header dial-zone-header"
        style={{ background: '#232B38', color: '#CBD5E1' }}
      >
        <span className="dial-header-title">
          {arrange && <TileArrangeGrip />}
          {dist ? 'Distance Goal' : 'Interval'}
        </span>
        {arrange ? (
          <TileArrangeArrows arrange={arrange} />
        ) : (
          <span className="dial-header-zone" style={{ color: '#fb923c' }}>
            {info
              ? dist
                ? dist.isGoalComplete
                  ? 'COMPLETE'
                  : `Stage ${info.index + 1}/${info.totalSegments} · ${Math.round(dist.overallProgressPct)}%`
                : `Block ${info.index + 1}/${info.totalSegments}`
              : freeLabel}
          </span>
        )}
      </header>

      {info ? (
        <div className="cockpit-card-body interval-body">
          <div className="interval-name">
            <span className="interval-cue">
              {dist?.isGoalComplete ? 'CHALLENGE COMPLETE' : cueDisplayLabel(info.segment.cue)}
            </span>
            <strong>{info.segment.label}</strong>
          </div>
          <div className="interval-clock">
            {dist
              ? dist.isGoalComplete
                ? formatDistanceTarget(dist.totalTargetMeters, dist.unit)
                : formatDistanceValue(dist.totalRemainingMeters, dist.unit)
              : formatDuration(info.remainingSec)}
          </div>
          {dist && (
            <div className="interval-distance-meta">
              <div className="interval-distance-row">
                <span>
                  {dist.isGoalComplete
                    ? 'Goal reached · cool down or save'
                    : `Stage left: ${formatDistanceValue(dist.stageRemainingMeters, dist.unit)}`}
                </span>
                <span>
                  {dist.isGoalComplete
                    ? '100%'
                    : dist.etaRemainingSec !== null
                      ? `ETA ${formatDuration(dist.etaRemainingSec)}`
                      : 'ETA --'}
                </span>
              </div>
              <div className="interval-distance-track" aria-hidden="true">
                <div
                  className="interval-distance-fill"
                  style={{
                    width: `${dist.overallProgressPct}%`,
                    backgroundColor: dist.isGoalComplete ? '#22C55E' : targetColor,
                  }}
                />
              </div>
            </div>
          )}
          <div className="quad-grid interval-targets">
            {sport === 'running' && info.targets.targetSpeedMphRange ? (
              <>
                <div className="quad-cell">
                  <span className="quad-label">Speed</span>
                  <span className="quad-val">
                    {info.targets.targetSpeedMphRange[0].toFixed(1)}–
                    {info.targets.targetSpeedMphRange[1].toFixed(1)}
                  </span>
                  <span className="quad-sub">
                    mph ({formatRunningPacePerMile(info.targets.targetSpeedMphRange[1])}/mi)
                  </span>
                </div>
                <div className="quad-cell">
                  <span className="quad-label">Incline</span>
                  <span className="quad-val">
                    {(info.targets.targetInclinePct ?? 1.0).toFixed(1)}%
                  </span>
                  <span className="quad-sub">grade</span>
                </div>
              </>
            ) : sport === 'rowing' && info.targets.targetSplitSecRange ? (
              <>
                <div className="quad-cell">
                  <span className="quad-label">Split /500m</span>
                  <span className="quad-val">
                    {formatRowingSplit(info.targets.targetSplitSecRange[0])}–
                    {formatRowingSplit(info.targets.targetSplitSecRange[1])}
                  </span>
                  <span className="quad-sub">
                    {info.targets.minWatts}–{info.targets.maxWatts}W
                  </span>
                </div>
                <div className="quad-cell">
                  <span className="quad-label">Stroke Rate</span>
                  <span className="quad-val">
                    {info.segment.cadenceRange[0]}–{info.segment.cadenceRange[1]}
                  </span>
                  <span className="quad-sub">spm</span>
                </div>
              </>
            ) : (
              <>
                <div className="quad-cell">
                  <span className="quad-label">Power</span>
                  <span className="quad-val">
                    {info.targets.minWatts}–{info.targets.maxWatts}
                  </span>
                  <span className="quad-sub">watts</span>
                </div>
                <div className="quad-cell">
                  <span className="quad-label">Cadence</span>
                  <span className="quad-val">
                    {info.segment.cadenceRange[0]}–{info.segment.cadenceRange[1]}
                  </span>
                  <span className="quad-sub">rpm</span>
                </div>
              </>
            )}
          </div>
          <div className="quad-burn-footer interval-next">
            <span>
              {info.nextSegment
                ? `Next: ${cueDisplayLabel(info.nextSegment.cue)} · ${info.nextSegment.label}`
                : dist?.isGoalComplete
                  ? 'Goal complete'
                  : 'Final stage'}
            </span>
            <strong>
              {sport === 'running'
                ? `${info.segment.cadenceRange[0]}–${info.segment.cadenceRange[1]} spm`
                : sport === 'rowing'
                  ? `Damper ${info.targets.suggestedResistanceLow}–${info.targets.suggestedResistanceHigh}`
                  : `Res ${info.targets.suggestedResistanceLow}–${info.targets.suggestedResistanceHigh}`}
            </strong>
          </div>
        </div>
      ) : (
        <div className="cockpit-card-body interval-body">
          <div className="interval-name">
            <span className="interval-cue">OPEN STUDIO TARGETS</span>
            <strong>{freeLabel}</strong>
          </div>
          <div className="quad-grid interval-targets">
            {sport === 'running' && runSpeedZones ? (
              <>
                <div className="quad-cell">
                  <span className="quad-label" style={{ color: ZONE_PALETTE[3].color }}>
                    Base (Z3)
                  </span>
                  <span className="quad-val">
                    {runSpeedZones[2].minValue.toFixed(1)}–{(runSpeedZones[2].maxValue ?? runSpeedZones[3].minValue).toFixed(1)}
                  </span>
                  <span className="quad-sub">
                    mph · {formatPaceSeconds(runThresholdSec)}/mi Thr
                  </span>
                </div>
                <div className="quad-cell">
                  <span className="quad-label" style={{ color: ZONE_PALETTE[4].color }}>
                    Burn (Z4+)
                  </span>
                  <span className="quad-val">≥ {runSpeedZones[3].minValue.toFixed(1)}</span>
                  <span className="quad-sub">
                    mph{z4Hr ? ` · ≥ ${z4Hr.minValue} bpm` : ''}
                  </span>
                </div>
              </>
            ) : sport === 'rowing' && z3Power && z4Power ? (
              <>
                <div className="quad-cell">
                  <span className="quad-label" style={{ color: ZONE_PALETTE[3].color }}>
                    Steady (Z3)
                  </span>
                  <span className="quad-val">
                    {z3Power.minValue}–{z3Power.maxValue}W
                  </span>
                  <span className="quad-sub">
                    {formatRowingSplit(rowingWattsToSplitSecPer500m(effRowFtp))}/500m FTP
                  </span>
                </div>
                <div className="quad-cell">
                  <span className="quad-label" style={{ color: ZONE_PALETTE[4].color }}>
                    Burn (Z4+)
                  </span>
                  <span className="quad-val">≥ {z4Power.minValue}W</span>
                  <span className="quad-sub">
                    {z4Hr ? `or ≥ ${z4Hr.minValue} bpm` : 'Orange / Red'}
                  </span>
                </div>
              </>
            ) : z3Power && z4Power ? (
              <>
                <div className="quad-cell">
                  <span className="quad-label" style={{ color: ZONE_PALETTE[3].color }}>
                    Base (Z3)
                  </span>
                  <span className="quad-val">
                    {z3Power.minValue}–{z3Power.maxValue}
                  </span>
                  <span className="quad-sub">watts steady</span>
                </div>
                <div className="quad-cell">
                  <span className="quad-label" style={{ color: ZONE_PALETTE[4].color }}>
                    Burn (Z4+)
                  </span>
                  <span className="quad-val">≥ {z4Power.minValue}W</span>
                  <span className="quad-sub">
                    {z4Hr ? `or ≥ ${z4Hr.minValue} bpm` : 'Orange / Red'}
                  </span>
                </div>
              </>
            ) : null}
          </div>
          <div className="quad-burn-footer interval-next">
            <span>Pick a guided workout or challenge above</span>
            <strong>1 pt / min</strong>
          </div>
        </div>
      )}
    </section>
  );
}
