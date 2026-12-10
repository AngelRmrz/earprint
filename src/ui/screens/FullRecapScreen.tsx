import { ArrowClockwiseIcon } from '@phosphor-icons/react';
import {
	useListenerProfile,
	useRecentPlays,
	useTopAlbums,
	useTopTracks,
	type RecentRange,
} from '../../api/lastfm';
import type { TopPeriod } from '../../sources/types';
import { computeRecap, durationLookup } from '../../stats';
import type { PosterData } from '../../export/poster';
import { BarChart } from '../components/BarChart';
import { Button } from '../components/Button';
import { ExportDialog } from '../components/ExportDialog';
import { PeriodPicker } from '../components/PeriodPicker';
import { RecapHeader } from '../components/RecapHeader';
import { BackButton, RecapShell } from '../components/RecapShell';
import { StatusPanel } from '../components/StatusPanel';
import { errorMessage } from '../errorMessages';
import {
	WEEKDAYS_LONG,
	WEEKDAYS_NARROW,
	formatCount,
	formatDayRange,
	formatDayShort,
	formatHour,
	formatHourRange,
	formatRate,
	formatShortDuration,
	plural,
	splitDuration,
} from '../recapFormat';
import {
	FULL_RECAP_PERIODS,
	periodLabel,
	periodSlug,
	periodStamp,
} from '../recapParams';
import { FullRecapSkeleton } from './FullRecapSkeleton';
import { TopSceneSection } from './TopSceneSection';

interface FullRecapScreenProps {
	user: string;
	period: TopPeriod;
	/** Rolling window of the period, Unix seconds UTC. */
	range: { from: number; to: number };
	onPeriodChange: (period: TopPeriod) => void;
}

/** Above this share of estimated time, say so under the hours. */
const ESTIMATE_NOTE_SHARE = 0.05;
const percent = new Intl.NumberFormat('es', {
	style: 'percent',
	maximumFractionDigits: 0,
});

/** The listener's own time zone: hours and days are local to them. */
const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Level 2: the full recap, computed in the browser from every play. */
export function FullRecapScreen({
	user,
	period,
	range,
	onPeriodChange,
}: FullRecapScreenProps) {
	const recentRange: RecentRange = { user, ...range };
	const profile = useListenerProfile(user);
	const plays = useRecentPlays(recentRange);
	// Same query as the Top screen (cached): covers for the scene.
	const albums = useTopAlbums({ user, period, limit: 10 });
	// Known track lengths make the listening time less of an estimate.
	const tracks = useTopTracks({ user, period, limit: 50 });
	const nav = { user, period, view: 'full' as const };

	const failed = [profile, plays].find((q) => q.isError);
	if (failed) {
		const message = errorMessage(failed.error, user);
		const retry = () => {
			if (profile.isError) void profile.refetch();
			if (plays.isError) {
				// Resume from the failed page instead of reloading every page.
				void (plays.data ? plays.fetchNextPage() : plays.refetch());
			}
		};
		return (
			<RecapShell>
				<StatusPanel
					title={message.title}
					body={message.body}
					actions={
						<>
							{message.canRetry && (
								<Button onClick={retry}>
									<ArrowClockwiseIcon
										aria-hidden="true"
										size={18}
										weight="bold"
									/>
									Reintentar
								</Button>
							)}
							<BackButton />
						</>
					}
				/>
			</RecapShell>
		);
	}

	const periodBar = (
		<PeriodPicker
			variant="bar"
			periods={FULL_RECAP_PERIODS}
			value={period}
			onChange={onPeriodChange}
			className="mx-auto w-fit"
		/>
	);
	const header = (
		<RecapHeader
			eyebrow="Tu resumen"
			// The URL name until Last.fm returns the canonical spelling.
			name={profile.data?.username ?? user}
			period={period}
		/>
	);

	// Albums and tracks only decorate: wait for them, but never fail on them.
	const extrasSettled = !albums.isPending && !tracks.isPending;
	if (!profile.data || !plays.progress.done || !extrasSettled) {
		return (
			<RecapShell nav={nav}>
				<FullRecapSkeleton
					user={user}
					header={header}
					periodBar={periodBar}
					progress={plays.progress}
				/>
			</RecapShell>
		);
	}

	// "No data yet": an empty range is an empty list, not an error.
	if (plays.events.length === 0) {
		const neverScrobbled = profile.data.playcount === 0;
		return (
			<RecapShell nav={nav}>
				<div className="mx-auto max-w-xl space-y-10">
					{header}
					{periodBar}
					<StatusPanel
						title={
							neverScrobbled
								? 'Aún no hay escuchas registradas'
								: `Nada escuchado en: ${periodLabel(period).toLowerCase()}`
						}
						body={
							neverScrobbled
								? 'Last.fm solo registra lo que escuchas después de conectar un servicio. Pon algo de música y vuelve.'
								: 'Prueba con un periodo más largo.'
						}
					/>
				</div>
			</RecapShell>
		);
	}

	const recap = computeRecap(plays.events, {
		timeZone: timeZone(),
		now: range.to * 1000,
		durations: durationLookup(tracks.data?.items ?? []),
	});
	const days = Math.round((range.to - range.from) / 86_400);
	const refYear = new Date(range.to * 1000).getFullYear();
	const time = splitDuration(recap.listeningTime.totalMs);
	const topArtist = recap.topArtists[0];
	const topAlbum = albums.data?.items[0];
	const { patterns, streaks, totals } = recap;

	const tiles: { label: string; value: string; detail: string }[] = [
		{
			label: 'Escuchas',
			value: formatCount(totals.plays),
			detail: `${formatRate(totals.plays / days)} al día`,
		},
		{
			label: 'Artistas',
			value: formatCount(totals.artists),
			detail: 'distintos',
		},
		{
			label: 'Canciones',
			value: formatCount(totals.tracks),
			detail: 'distintas',
		},
		{
			label: 'Álbumes',
			value: formatCount(totals.albums),
			detail: 'distintos',
		},
		{
			label: 'Días con música',
			value: formatCount(patterns.activeDays),
			detail: `de ${formatCount(days)}`,
		},
		{
			label: 'Racha más larga',
			value: plural(streaks.longest?.days ?? 0, 'día'),
			detail: streaks.longest
				? formatDayRange(streaks.longest.start, streaks.longest.end)
				: 'sin racha',
		},
		{
			label: 'Día récord',
			value: patterns.peakDay
				? formatDayShort(patterns.peakDay.day, refYear)
				: '—',
			detail: patterns.peakDay ? plural(patterns.peakDay.plays, 'escucha') : '',
		},
	];

	const sceneCovers = (albums.data?.items ?? []).slice(0, 5).map((a) => ({
		name: a.name,
		imageUrl: a.imageUrl,
	}));
	const perDay = `${formatShortDuration(recap.listeningTime.totalMs / days)} al día`;
	const poster: PosterData = {
		kind: 'recap',
		eyebrow: 'TU RESUMEN',
		username: profile.data.username,
		periodLabel: periodLabel(period),
		stamp: periodStamp(period),
		sceneCovers,
		topAlbum: topAlbum
			? { name: topAlbum.name, artist: topAlbum.artist }
			: null,
		time,
		perDay,
		topArtist: topArtist
			? {
					name: topArtist.name,
					detail: `Artista n.º 1 · ${plural(topArtist.playcount, 'escucha')}`,
				}
			: null,
		byHour: patterns.byHour,
		peakHour: patterns.peakHour,
		peakLabel:
			patterns.peakHour === null ? '—' : formatHourRange(patterns.peakHour),
		// Escuchas, días con música, racha más larga, día récord.
		tiles: [tiles[0]!, tiles[4]!, tiles[5]!, tiles[6]!],
	};

	return (
		<RecapShell
			nav={nav}
			actions={
				<ExportDialog
					data={poster}
					fileBase={`earprint-${profile.data.username}-${periodSlug(period)}-resumen`}
				/>
			}
		>
			{/* Section 1: title + listening time | period + scene | when you listen */}
			<section className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.6fr)_minmax(0,0.85fr)]">
				<div className="flex flex-col gap-5">
					{header}
					<article className="flex flex-1 flex-col justify-between gap-6 rounded-card glass p-5">
						<div>
							<h2 className="text-[0.7rem] font-semibold tracking-[0.25em] text-amber uppercase">
								Tiempo escuchando
							</h2>
							<p className="mt-1 flex items-baseline gap-2">
								<span className="text-6xl leading-none font-extrabold tracking-tight text-snow tabular-nums drop-shadow-[0_0_24px_rgb(247_181_53/0.45)]">
									{time.value}
								</span>
								<span className="text-xl font-bold text-mist-light">
									{time.unit}
								</span>
							</p>
							<p className="mt-2 text-sm text-mist-light">{perDay}</p>
							{recap.listeningTime.estimatedShare > ESTIMATE_NOTE_SHARE && (
								<p className="mt-2 text-xs text-mist">
									Estimado: Last.fm no guarda cuánto dura cada escucha.
								</p>
							)}
						</div>
						{topArtist && (
							<div className="border-t border-edge/60 pt-4">
								<p className="text-[0.7rem] font-semibold tracking-[0.25em] text-mist uppercase">
									Artista n.º 1
								</p>
								<p className="mt-0.5 truncate text-lg font-bold text-snow">
									{topArtist.name}
								</p>
								<p className="text-sm text-mist-light">
									{plural(topArtist.playcount, 'escucha')} ·{' '}
									<span className="text-amber">
										{percent.format(topArtist.share)} del total
									</span>
								</p>
							</div>
						)}
					</article>
				</div>

				<div className="flex min-w-0 flex-col gap-3">
					{periodBar}
					<TopSceneSection key={`${user}-${period}`} covers={sceneCovers} />
					{topAlbum && (
						<p className="truncate text-center text-sm text-mist-light">
							<span className="text-xs font-semibold tracking-[0.25em] text-mist uppercase">
								Álbum n.º 1
							</span>{' '}
							· <span className="font-semibold text-snow">{topAlbum.name}</span>{' '}
							· {topAlbum.artist}
						</p>
					)}
				</div>

				<section className="flex flex-col gap-5 rounded-card glass p-5">
					<h2 className="font-bold text-snow">Cuándo escuchas</h2>
					<div className="space-y-2">
						<p className="text-sm text-mist-light">
							Tu hora:{' '}
							<span className="font-semibold text-snow">
								{patterns.peakHour === null
									? '—'
									: formatHourRange(patterns.peakHour)}
							</span>
						</p>
						<BarChart
							title="Escuchas por hora del día"
							valueLabel="Escuchas"
							highlight={patterns.peakHour}
							bars={patterns.byHour.map((value, hour) => ({
								key: String(hour),
								label: formatHourRange(hour),
								value,
								tooltip: `${formatHourRange(hour)} · ${plural(value, 'escucha')}`,
								tick: hour % 6 === 0 ? formatHour(hour) : '',
							}))}
						/>
					</div>
					<div className="space-y-2">
						<p className="text-sm text-mist-light">
							Tu día:{' '}
							<span className="font-semibold text-snow">
								{patterns.peakWeekday === null
									? '—'
									: WEEKDAYS_LONG[patterns.peakWeekday]}
							</span>
						</p>
						<BarChart
							title="Escuchas por día de la semana"
							valueLabel="Escuchas"
							highlight={patterns.peakWeekday}
							bars={patterns.byWeekday.map((value, day) => ({
								key: String(day),
								label: WEEKDAYS_LONG[day]!,
								value,
								tooltip: `${WEEKDAYS_LONG[day]} · ${plural(value, 'escucha')}`,
								tick: WEEKDAYS_NARROW[day]!,
							}))}
						/>
					</div>
				</section>
			</section>

			{/* Section 2: totals, streaks and records, full width */}
			<section
				aria-label="Cifras"
				className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7"
			>
				{tiles.map((tile) => (
					<div key={tile.label} className="min-w-0 rounded-card glass p-4">
						<h3 className="truncate text-xs font-semibold text-mist uppercase">
							{tile.label}
						</h3>
						<p className="mt-2 truncate text-2xl font-extrabold tracking-tight text-snow tabular-nums">
							{tile.value}
						</p>
						<p className="mt-0.5 truncate text-sm text-mist-light">
							{tile.detail}
						</p>
					</div>
				))}
			</section>
		</RecapShell>
	);
}
