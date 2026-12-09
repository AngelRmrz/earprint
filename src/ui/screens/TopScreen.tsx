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
import { PeriodPicker } from '../components/PeriodPicker';
import { RankedList } from '../components/RankedList';
import { StatusPanel } from '../components/StatusPanel';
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
const percent = new Intl.NumberFormat('en', {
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
			<Link to="/">Try another username</Link>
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
									Try again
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
				<p role="status" className="animate-pulse text-center text-lilac">
					Reading {user}&rsquo;s listening&hellip;
				</p>
			</Shell>
		);
	}

	const header = (
		<header className="space-y-5 text-center">
			<h1 className="font-display text-4xl font-semibold text-milk sm:text-5xl">
				<span className="bg-chrome bg-clip-text text-transparent">
					{profile.data.username}
				</span>
				&rsquo;s earprint
			</h1>
			<PeriodPicker value={period} onChange={onPeriodChange} />
		</header>
	);

	// "No data yet": Last.fm answers with empty lists, not an error.
	if (artists.data.items.length === 0) {
		const neverScrobbled = profile.data.playcount === 0;
		return (
			<Shell>
				{header}
				<StatusPanel
					title={
						neverScrobbled
							? 'No listening recorded yet'
							: `Nothing played in: ${periodLabel(period).toLowerCase()}`
					}
					body={
						neverScrobbled
							? 'Last.fm only records what you play after connecting a service. Play some music, then come back.'
							: 'Try a longer period.'
					}
					actions={backButton}
				/>
			</Shell>
		);
	}

	const coverFor = createCoverFinder(albums.data.items);
	const insights = topListInsights(artists.data);
	const topArtist = insights.items[0];

	return (
		<Shell>
			{header}

			<TopSceneSection
				key={`${user}-${period}`}
				covers={albums.data.items.slice(0, 5).map((a) => ({
					name: a.name,
					imageUrl: a.imageUrl,
				}))}
			/>

			<p className="text-center text-lilac">
				{insights.distinct.toLocaleString('en')} artists
				{topArtist && (
					<>
						{' · '}
						<span className="text-bubblegum">{topArtist.name}</span> is{' '}
						{percent.format(insights.topShare)} of your top {LIMIT}
					</>
				)}
			</p>

			<div className="grid gap-5 md:grid-cols-3">
				<RankedList
					title="Top artists"
					items={artists.data.items.map((a) => ({
						key: a.name,
						name: a.name,
						playcount: a.playcount,
						imageUrl: a.imageUrl ?? coverFor(a.name),
					}))}
				/>
				<RankedList
					title="Top tracks"
					items={tracks.data.items.map((t) => ({
						key: `${t.artist}-${t.name}`,
						name: t.name,
						subtitle: t.artist,
						playcount: t.playcount,
						imageUrl: t.imageUrl ?? coverFor(t.artist),
					}))}
				/>
				<RankedList
					title="Top albums"
					items={albums.data.items.map((a) => ({
						key: `${a.artist}-${a.name}`,
						name: a.name,
						subtitle: a.artist,
						playcount: a.playcount,
						imageUrl: a.imageUrl,
					}))}
				/>
			</div>

			<div className="flex justify-center">{backButton}</div>
		</Shell>
	);
}

function Shell({ children }: { children: React.ReactNode }) {
	return (
		<main className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
			{children}
		</main>
	);
}
