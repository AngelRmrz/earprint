import type { ReactNode } from 'react';
import { LoadingRegion, Skeleton, SkeletonText } from '../components/Skeleton';
import { SCENE_HEIGHT } from './TopSceneSection';

/**
 * Loading layout of the Top screen: same grid and sizes as the real one,
 * so nothing jumps when the data arrives. The title and period bar are real
 * (they only need the URL), everything else is a placeholder.
 */
export function TopSkeleton({
	user,
	header,
	periodBar,
}: {
	user: string;
	header: ReactNode;
	periodBar: ReactNode;
}) {
	return (
		<LoadingRegion label={`Leyendo lo que escucha ${user}…`}>
			<section className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.6fr)_minmax(0,0.85fr)]">
				<div className="flex flex-col gap-5">
					{header}
					<div className="flex flex-1 flex-col gap-4 rounded-card glass p-5">
						<div className="flex min-h-28 flex-1 justify-center">
							<Skeleton className="aspect-square h-full max-h-[min(16rem,calc(100svh-640px))] max-w-full rounded-2xl" />
						</div>
						<div className="flex flex-col items-center gap-2">
							<Skeleton className="h-3 w-24 rounded-full" />
							<Skeleton className="h-7 w-40 rounded-full" />
							<Skeleton className="h-3.5 w-48 rounded-full" />
						</div>
					</div>
				</div>

				<div className="flex min-w-0 flex-col gap-3">
					{periodBar}
					<Skeleton className={`${SCENE_HEIGHT} w-full rounded-card`} />
					<Skeleton className="mx-auto h-4 w-64 rounded-full" />
				</div>

				<section className="rounded-card glass p-5">
					<h2 className="mb-4 text-right font-bold text-snow">Canciones</h2>
					<ol className="space-y-5 pr-6">
						{Array.from({ length: 6 }, (_, i) => (
							<li key={i} className="flex flex-col items-end gap-1.5">
								<Skeleton className="h-3.5 w-3/4 rounded-full" />
								<Skeleton className="h-3 w-1/2 rounded-full" />
							</li>
						))}
					</ol>
				</section>
			</section>

			<section className="mt-6 rounded-card glass px-5 pt-4 pb-3">
				<div className="mb-3 flex items-baseline justify-between gap-4">
					<h2 className="font-bold text-snow">Artistas</h2>
					<Skeleton className="h-3.5 w-28 rounded-full" />
				</div>
				<div className="-mx-2 flex gap-4 overflow-hidden px-2 pb-2">
					{Array.from({ length: 9 }, (_, i) => (
						<div
							key={i}
							className="w-24 shrink-0 lg:w-auto lg:min-w-0 lg:flex-1"
						>
							<Skeleton className="aspect-square w-full" />
							<SkeletonText className="mt-2" />
						</div>
					))}
				</div>
			</section>
		</LoadingRegion>
	);
}
