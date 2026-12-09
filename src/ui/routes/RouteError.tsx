import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { Button } from '../components/Button';
import { StatusPanel } from '../components/StatusPanel';

/** Shown for unknown URLs (404) and unexpected errors while rendering. */
export function RouteError() {
	const error = useRouteError();
	const notFound = isRouteErrorResponse(error) && error.status === 404;
	if (!notFound) console.error(error);

	return (
		<main className="px-4 py-16">
			<title>
				{notFound ? 'Page not found · earprint' : 'Error · earprint'}
			</title>
			<StatusPanel
				title={notFound ? 'Page not found' : 'Something went wrong'}
				body={
					notFound
						? 'This link does not lead to an earprint.'
						: 'An unexpected error happened. Please try again.'
				}
				actions={
					<Button asChild>
						<Link to="/">Make an earprint</Link>
					</Button>
				}
			/>
		</main>
	);
}
