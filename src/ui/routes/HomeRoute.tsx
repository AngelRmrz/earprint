import { useNavigate } from 'react-router';
import { recapPath } from '../recapParams';
import { HomeScreen } from '../screens/HomeScreen';

export function HomeRoute() {
	const navigate = useNavigate();
	return (
		<>
			<title>earprint: your listening fingerprint</title>
			<HomeScreen onSubmit={(params) => navigate(recapPath(params))} />
		</>
	);
}
