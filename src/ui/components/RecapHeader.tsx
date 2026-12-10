import type { TopPeriod } from '../../sources/types';
import { periodLabel } from '../recapParams';

/** Big left-aligned poster title shared by both recap views. */
export function RecapHeader({
	name,
	period,
	eyebrow = 'Tu earprint',
}: {
	name: string;
	period: TopPeriod;
	eyebrow?: string;
}) {
	return (
		<div className="space-y-5">
			<p className="text-xs font-semibold tracking-[0.3em] text-mist uppercase">
				{eyebrow} · {periodLabel(period)}
			</p>
			<h1>
				<span className="block text-2xl font-bold tracking-tight text-mist-light">
					El earprint de
				</span>
				<span className="block text-aurora text-5xl leading-tight font-extrabold tracking-tight break-all xl:text-6xl">
					{name}
				</span>
			</h1>
		</div>
	);
}
