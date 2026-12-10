import { Progress } from 'radix-ui';
import type { ReactNode } from 'react';
import type { RecentPlaysProgress } from '../../api/lastfm';
import { LoadingRegion, Skeleton, SkeletonText } from '../components/Skeleton';
import { formatCount } from '../recapFormat';
import { SCENE_HEIGHT } from './TopSceneSection';

/** Fake bar heights (%) so the chart placeholders look like charts. */
const HOUR_SHAPE = [
	30, 18, 10, 6, 4, 4, 8, 20, 34, 40, 44, 50, 56, 52, 48, 50, 58, 66, 74, 86,
	96, 90, 70, 48,
];
const WEEKDAY_SHAPE = [62, 58, 66, 70, 84, 96, 76];

/** Above this many pages, explain why it takes a while. */
const SLOW_PAGES = 10;

/**
 * Loading layout of the full recap, same grid as the real screen. The scene
 * slot carries the real progress (Radix Progress), since a long history
 * takes many throttled requests.
 */
export function FullRecapSkeleton({
	user,
	header,
	periodBar,
	progress,
}: {
	user: string;
	header: ReactNode;
	periodBar: ReactNode;
	progress: RecentPlaysProgress;
}) {
	const percent = Math.round(progress.ratio * 100);
	const started = progress.totalPages > 0;

	return (
		<LoadingRegion label={`Leyendo las escuchas de ${user}…`}>
			<section className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.6fr)_minmax(0,0.85fr)]">
				<div className="flex flex-col gap-5">
					{header}
					<div className="flex flex-1 flex-col justify-between gap-6 rounded-card glass p-5">
						<div className="space-y-3">
							<Skeleton className="h-3 w-32 rounded-full" />
							<Skeleton className="h-16 w-44" />
							<Skeleton className="h-3.5 w-36 rounded-full" />
						</div>
						<div className="space-y-2 border-t border-edge/60 pt-4">
							<Skeleton className="h-3 w-24 rounded-full" />
							<Skeleton className="h-5 w-40 rounded-full" />
						</div>
					</div>
				</div>

				<div className="flex min-w-0 flex-col gap-3">
					{periodBar}
					<div
						className={`${SCENE_HEIGHT} relative grid w-full place-items-center overflow-hidden rounded-card`}
					>
						<Skeleton className="absolute inset-0 rounded-card" />
						<div className="relative w-[min(22rem,85%)] rounded-card glass p-5 text-center">
							<p className="font-semibold text-snow">
								Leyendo tus escuchas&hellip;
							</p>
							<p className="mt-1 text-sm text-mist-light tabular-nums">
								{started
									? `${formatCount(progress.loadedPlays)} de ${formatCount(progress.totalPlays)}`
									: 'Conectando con Last.fm'}
							</p>
							<Progress.Root
								value={started ? percent : null}
								max={100}
								getValueLabel={(value) => `${value} %`}
								aria-label="Escuchas descargadas"
								className="mt-4 h-2 overflow-hidden rounded-full bg-edge/60"
							>
								<Progress.Indicator
									className="h-full w-full rounded-full bg-teal transition-transform duration-300 data-[state=indeterminate]:w-1/3 data-[state=indeterminate]:animate-pulse"
									style={{
										transform: `translateX(-${started ? 100 - percent : 0}%)`,
									}}
								/>
							</Progress.Root>
							{progress.totalPages > SLOW_PAGES && (
								<p className="mt-3 text-xs text-mist">
									Last.fm entrega 200 escuchas por petición; un historial grande
									tarda un poco.
								</p>
							)}
						</div>
					</div>
					<Skeleton className="mx-auto h-4 w-64 rounded-full" />
				</div>

				<section className="flex flex-col gap-5 rounded-card glass p-5">
					<h2 className="font-bold text-snow">Cuándo escuchas</h2>
					<ChartSkeleton shape={HOUR_SHAPE} />
					<ChartSkeleton shape={WEEKDAY_SHAPE} />
				</section>
			</section>

			<section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
				{Array.from({ length: 7 }, (_, i) => (
					<div key={i} className="rounded-card glass p-4">
						<Skeleton className="h-3 w-16 rounded-full" />
						<Skeleton className="mt-3 h-7 w-20" />
						<SkeletonText lines={1} className="mt-2" />
					</div>
				))}
			</section>
		</LoadingRegion>
	);
}

function ChartSkeleton({ shape }: { shape: number[] }) {
	return (
		<div aria-hidden="true" className="space-y-2">
			<Skeleton className="h-3 w-28 rounded-full" />
			<div className="flex h-20 items-end gap-[2px] border-b border-edge/60">
				{shape.map((height, i) => (
					<Skeleton
						key={i}
						className="flex-1 rounded-none rounded-t-[4px]"
						style={{ height: `${height}%` }}
					/>
				))}
			</div>
		</div>
	);
}
