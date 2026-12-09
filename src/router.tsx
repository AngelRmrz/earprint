import { createBrowserRouter } from 'react-router';
import {
	homeLoader,
	notFoundLoader,
	topLoader,
	userLoader,
} from './ui/routeLoaders';
import { HomeRoute } from './ui/routes/HomeRoute';
import { RootLayout } from './ui/routes/RootLayout';
import { RouteError } from './ui/routes/RouteError';
import { TopRoute } from './ui/routes/TopRoute';

/**
 * Routes:
 *   /                    home (old "?user=" links redirect to /u/...)
 *   /u/:user             redirects to the default period
 *   /u/:user/:period     Level 1 Top recap, e.g. /u/addvers1/7-days
 *   *                    404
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
					{ path: '*', loader: notFoundLoader },
				],
			},
		],
	},
]);
