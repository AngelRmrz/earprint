import { Footer } from './ui/components/Footer';
import { HomeScreen } from './ui/screens/HomeScreen';
import { TopScreen } from './ui/screens/TopScreen';
import { useRecapParams } from './ui/useRecapParams';

function App() {
	const [params, navigate] = useRecapParams();

	return (
		<>
			{params ? (
				<TopScreen
					user={params.user}
					period={params.period}
					onPeriodChange={(period) => navigate({ ...params, period })}
					onBack={() => navigate(null)}
				/>
			) : (
				<HomeScreen onSubmit={navigate} />
			)}
			<Footer />
		</>
	);
}

export default App;
