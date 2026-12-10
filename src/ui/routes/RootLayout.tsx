import { Tooltip } from 'radix-ui';
import { Outlet, ScrollRestoration } from 'react-router';
import { Footer } from '../components/Footer';

export function RootLayout() {
	return (
		<Tooltip.Provider>
			<ScrollRestoration />
			<Outlet />
			<Footer />
		</Tooltip.Provider>
	);
}
