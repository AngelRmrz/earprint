import { Outlet, ScrollRestoration } from 'react-router';
import { Footer } from '../components/Footer';

export function RootLayout() {
	return (
		<>
			<ScrollRestoration />
			<Outlet />
			<Footer />
		</>
	);
}
