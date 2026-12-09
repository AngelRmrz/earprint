import { Link } from 'react-router';
import {
	useListenerProfile,
	useTopAlbums,
	useTopArtists,
	useTopTracks,
} from '../../api/lastfm';
import type { TopPeriod } from '../../sources/types';
import { topListInsights } from '../../stats/topLists';
import { Button } from '../components/Button';
import { ArtistStrip } from '../components/ArtistStrip';
import { Cover } from '../components/Cover';
import { PeriodPicker } from '../components/PeriodPicker';
import { StatusPanel } from '../components/StatusPanel';
import { Timeline } from '../components/Timeline';
import { createCoverFinder } from '../covers';
import { errorMessage } from '../errorMessages';
import { periodLabel } from '../recapParams';
import { TopSceneSection } from './TopSceneSection';

interface TopScreenProps {
	user: string;
	period: TopPeriod;
	onPeriodChange: (period: TopPeriod) => void;
}

const LIMIT = 10;
/** Poster-style period stamp, top right. */
const STAMP: Record<TopPeriod, string> = {
	'7day': '7D',
	'1month': '1M',
	'3month': '3M',
	'6month': '6M',
	'12month': '12M',
	overall: '∞',
};
const LOCALE = 'es';
const count = new Intl.NumberFormat(LOCALE);
const percent = new Intl.NumberFormat(LOCALE, {
	style: 'percent',
	maximumFractionDigits: 0,
});

export function TopScreen({ user, period, onPeriodChange }: TopScreenProps) {
	const params = { user, period, limit: LIMIT };
	const profile = useListenerProfile(user);
	const artists = useTopArtists(params);
	const tracks = useTopTracks(params);
	const albums = useTopAlbums(params);
	const queries = [profile, artists, tracks, albums];

	const backButton = (
		<Button variant="ghost" asChild>
			<Link to="/">Probar otro usuario</Link>
		</Button>
	);

	const failed = queries.find((q) => q.isError);
	if (failed) {
		const message = errorMessage(failed.error, user);
		return (
			<Shell>
				<StatusPanel
					title={message.title}
					body={message.body}
					actions={
						<>
							{message.canRetry && (
								<Button
									onClick={() => {
										for (const q of queries) if (q.isError) void q.refetch();
									}}
								>
									Reintentar
								</Button>
							)}
							{backButton}
						</>
					}
				/>
			</Shell>
		);
	}

	if (!profile.data || !artists.data || !tracks.data || !albums.data) {
		return (
			<Shell>
				<p
					role="status"
					className="animate-pulse py-24 text-center text-mist-light"
				>
					Leyendo lo que escucha {user}&hellip;
				</p>
			</Shell>
		);
	}

	const header = (
		<div className="space-y-5">
			<p className="text-xs font-semibold tracking-[0.3em] text-mist uppercase">
				Tu earprint · {periodLabel(period)}
			</p>
			<h1>
				<span className="block text-2xl font-bold tracking-tight text-mist-light">
					El earprint de
				</span>
				<span className="block text-aurora text-5xl leading-tight font-extrabold tracking-tight break-all xl:text-6xl">
					{profile.data.username}
				</span>
			</h1>
		</div>
	);

	const periodBar = (
		<PeriodPicker
			variant="bar"
			value={period}
			onChange={onPeriodChange}
			className="mx-auto w-fit"
		/>
	);

	// "No data yet": Last.fm answers with empty lists, not an error.
	if (artists.data.items.length === 0) {
		const neverScrobbled = profile.data.playcount === 0;
		return (
			<Shell period={period}>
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
						actions={backButton}
					/>
				</div>
			</Shell>
		);
	}

	const coverFor = createCoverFinder(albums.data.items);
	const insights = topListInsights(artists.data);
	const topArtist = insights.items[0];
	const topAlbum = albums.data.items[0];
	const artistImage = (name: string, imageUrl: string | null) =>
		imageUrl ?? coverFor(name);

	return (
		<Shell period={period} action={backButton}>
			{/* Section 1: title + #1 artist | period + scene | tracks */}
			<section className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.6fr)_minmax(0,0.85fr)]">
				<div className="flex flex-col gap-5">
					{header}
					{topArtist && (
						<article className="flex flex-1 flex-col gap-4 rounded-card glass p-5">
							{/* Fills the space left by the title; square, never taller than the card. */}
							<div className="flex min-h-28 flex-1 justify-center">
								<Cover
									name={topArtist.name}
									imageUrl={artistImage(
										topArtist.name,
										artists.data.items[0]?.imageUrl ?? null,
									)}
									className="h-full max-h-[min(16rem,calc(100svh-640px))] max-w-full rounded-2xl text-4xl shadow-[0_0_40px_-8px_rgb(247_181_53/0.55)] ring-2 ring-amber"
								/>
							</div>
							<div className="min-w-0 text-center">
								<p className="text-[0.7rem] font-semibold tracking-[0.25em] text-amber uppercase">
									Artista n.º 1
								</p>
								<h2 className="mt-0.5 truncate text-2xl leading-tight font-extrabold tracking-tight text-snow">
									{topArtist.name}
								</h2>
								<p className="mt-1 text-sm text-mist-light">
									{count.format(topArtist.playcount)} escuchas ·{' '}
									<span className="text-amber">
										{percent.format(insights.topShare)} del top {LIMIT}
									</span>
								</p>
							</div>
						</article>
					)}
				</div>

				<div className="flex min-w-0 flex-col gap-3">
					{periodBar}
					<TopSceneSection
						key={`${user}-${period}`}
						covers={albums.data.items.slice(0, 5).map((a) => ({
							name: a.name,
							imageUrl: a.imageUrl,
						}))}
					/>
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

				<section className="rounded-card glass p-5">
					<h2 className="mb-4 text-right font-bold text-snow">Canciones</h2>
					<Timeline
						items={tracks.data.items.slice(0, 6).map((t) => ({
							key: `${t.artist}-${t.name}`,
							name: t.name,
							subtitle: t.artist,
						}))}
					/>
				</section>
			</section>

			{/* Section 2: artists #2-#10, full width */}
			<section className="mt-6 rounded-card glass px-5 pt-4 pb-3">
				<div className="mb-3 flex items-baseline justify-between gap-4">
					<h2 className="font-bold text-snow">Artistas</h2>
					<p className="text-sm text-mist">
						{count.format(insights.distinct)}{' '}
						{insights.distinct === 1 ? 'artista' : 'artistas'} en total
					</p>
				</div>
				<ArtistStrip
					artists={artists.data.items.slice(1).map((a, i) => ({
						rank: i + 2,
						name: a.name,
						playcount: a.playcount,
						imageUrl: artistImage(a.name, a.imageUrl),
					}))}
				/>
			</section>
		</Shell>
	);
}

function Shell({
	period,
	action,
	children,
}: {
	period?: TopPeriod;
	/** Extra control in the top bar (e.g. "Probar otro usuario"). */
	action?: React.ReactNode;
	children: React.ReactNode;
}) {
	return (
		<main className="mx-auto max-w-7xl px-4 py-4 sm:px-8">
			<div className="mb-5 flex items-center justify-between">
				<Link
					to="/"
					className="text-xl font-extrabold tracking-tight text-snow hover:text-teal"
				>
					earprint
				</Link>
				<div className="flex items-center gap-5">
					{action}
					{period && (
						<span
							aria-hidden="true"
							className="hidden text-4xl font-extralight tracking-tight text-outline sm:inline"
						>
							{STAMP[period]}
						</span>
					)}
				</div>
			</div>
			{children}
		</main>
	);
}
