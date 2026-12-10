import { createBrowserRouter } from 'react-router';
import {
	fullRecapLoader,
	homeLoader,
	notFoundLoader,
	topLoader,
	userLoader,
} from './ui/routeLoaders';
import { FullRecapRoute } from './ui/routes/FullRecapRoute';
import { HomeRoute } from './ui/routes/HomeRoute';
import { RootLayout } from './ui/routes/RootLayout';
import { RouteError } from './ui/routes/RouteError';
import { TopRoute } from './ui/routes/TopRoute';

/**
 * Routes:
 *   /                          home (old "?user=" links redirect to /u/...)
 *   /u/:user                   redirects to the default period
 *   /u/:user/:period           Level 1 Top recap, e.g. /u/addvers1/7-dias
 *   /u/:user/:period/resumen   Level 2 full recap (no "siempre")
 *   *                          404
 *
 * Errors render inside the layout, so the footer stays visible.
 * Vercel rewrites every non-API path to index.html (see vercel.json).
 */
export const router = createBrowserRouter([
	{
		element: <RootLayout />,
		hydrateFallbackElement: null,
		children: [
			{
				errorElement: <RouteError />,
				children: [
					{ index: true, loader: homeLoader, element: <HomeRoute /> },
					{ path: 'u/:user', loader: userLoader },
					{ path: 'u/:user/:period', loader: topLoader, element: <TopRoute /> },
					{
						path: 'u/:user/:period/resumen',
						loader: fullRecapLoader,
						element: <FullRecapRoute />,
					},
					{ path: '*', loader: notFoundLoader },
				],
			},
		],
	},
]);
