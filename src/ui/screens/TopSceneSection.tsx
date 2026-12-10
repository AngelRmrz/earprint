import { useReducedMotion } from 'motion/react';
import { lazy, Suspense, useState } from 'react';
import { createLiveClock, fixedClock } from '../../scenes/clock';
import type { SceneCover } from '../../scenes/TopScene';
import { INTRO_END } from '../../scenes/topTimeline';
import { supportsWebGL } from '../../scenes/webgl';
import { Cover } from '../components/Cover';
import { Skeleton } from '../components/Skeleton';

// three.js is large: only download it when a recap is shown.
const TopScene = lazy(() => import('../../scenes/TopScene'));

/** Final, settled frame used when motion is reduced. */
const STILL_CLOCK = fixedClock(INTRO_END + 1);

/** Scene height; follows the viewport so the recap fits one screen. Shared with skeletons. */
export const SCENE_HEIGHT = 'h-[clamp(240px,calc(100svh-450px),460px)]';

/**
 * The 3D scene, or a static cover row without WebGL. Mount it with a `key`
 * that changes with the data, so each new recap replays the intro.
 */
export function TopSceneSection({
	covers,
	label = 'Álbumes más escuchados',
}: {
	covers: SceneCover[];
	/** Start of the accessible description; the album names follow. */
	label?: string;
}) {
	const reducedMotion = useReducedMotion() ?? false;
	const [webgl] = useState(supportsWebGL);
	const [liveClock] = useState(() => createLiveClock());

	if (!webgl) {
		return (
			<div className="flex justify-center gap-3 py-6">
				{covers.slice(0, 5).map((cover) => (
					<Cover
						key={cover.name}
						name={cover.name}
						imageUrl={cover.imageUrl}
						className="w-20 rounded-xl text-xl sm:w-28"
					/>
				))}
			</div>
		);
	}

	return (
		<div
			className={`${SCENE_HEIGHT} w-full overflow-hidden rounded-card border border-edge/60`}
			role="img"
			aria-label={`${label}: ${covers.map((c) => c.name).join(', ')}`}
		>
			<Suspense fallback={<Skeleton className="h-full w-full rounded-none" />}>
				<TopScene
					covers={covers}
					clock={reducedMotion ? STILL_CLOCK : liveClock}
					animate={!reducedMotion}
					className="h-full w-full"
				/>
			</Suspense>
		</div>
	);
}
