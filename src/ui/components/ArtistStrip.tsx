import { motion } from 'motion/react';
import { Cover } from './Cover';

export interface StripArtist {
	rank: number;
	name: string;
	playcount: number;
	imageUrl: string | null;
	kind: 'cover' | 'photo';
}

const plays = new Intl.NumberFormat('es');

/** Horizontal, scrollable row of artist cards. */
export function ArtistStrip({ artists }: { artists: StripArtist[] }) {
	return (
		<ol className="-mx-2 flex snap-x snap-mandatory [scrollbar-color:var(--color-edge)_transparent] gap-4 overflow-x-auto px-2 pb-2">
			{artists.map((artist, i) => (
				<motion.li
					key={artist.name}
					initial={{ opacity: 0, y: 8 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.04 * i, duration: 0.3 }}
					className="w-24 shrink-0 snap-start lg:w-auto lg:min-w-0 lg:flex-1"
				>
					<div className="relative">
						<Cover
							name={artist.name}
							imageUrl={artist.imageUrl}
							kind={artist.kind}
							className="w-full rounded-xl text-xl"
						/>
						<span className="absolute top-2 left-2 rounded-full bg-ink/80 px-2 py-0.5 text-xs font-bold text-snow tabular-nums backdrop-blur">
							{artist.rank}
						</span>
					</div>
					<p className="mt-2 truncate text-sm font-semibold text-snow">
						{artist.name}
					</p>
					<p className="text-xs text-mist tabular-nums">
						{plays.format(artist.playcount)} escuchas
					</p>
				</motion.li>
			))}
		</ol>
	);
}
