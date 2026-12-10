import { useState } from 'react';
import { useLoaderData, useNavigate } from 'react-router';
import { periodLabel, recapPath, rollingRange } from '../recapParams';
import type { fullRecapLoader } from '../routeLoaders';
import { FullRecapScreen } from '../screens/FullRecapScreen';

export function FullRecapRoute() {
	const { user, period } = useLoaderData<typeof fullRecapLoader>();
	const navigate = useNavigate();
	// "Now" is fixed while the route is open, so the range (and the query
	// key) stays stable across renders.
	const [now] = useState(Date.now);
	// The loader only lets through periods with a fixed length.
	const range = rollingRange(period, now)!;

	return (
		<>
			<title>{`Resumen de ${user} · ${periodLabel(period)}`}</title>
			<FullRecapScreen
				user={user}
				period={period}
				range={range}
				onPeriodChange={(next) =>
					navigate(recapPath({ user, period: next, view: 'full' }))
				}
			/>
		</>
	);
}
