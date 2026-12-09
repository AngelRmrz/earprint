import { useLoaderData, useNavigate } from 'react-router';
import { periodLabel, recapPath } from '../recapParams';
import type { topLoader } from '../routeLoaders';
import { TopScreen } from '../screens/TopScreen';

export function TopRoute() {
	const { user, period } = useLoaderData<typeof topLoader>();
	const navigate = useNavigate();
	return (
		<>
			<title>{`El earprint de ${user} · ${periodLabel(period)}`}</title>
			<TopScreen
				user={user}
				period={period}
				onPeriodChange={(next) => navigate(recapPath({ user, period: next }))}
			/>
		</>
	);
}
