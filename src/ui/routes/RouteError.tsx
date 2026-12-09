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
				{notFound ? 'Página no encontrada · earprint' : 'Error · earprint'}
			</title>
			<StatusPanel
				title={notFound ? 'Página no encontrada' : 'Algo salió mal'}
				body={
					notFound
						? 'Este enlace no lleva a ningún earprint.'
						: 'Ocurrió un error inesperado. Vuelve a intentarlo.'
				}
				actions={
					<Button asChild>
						<Link to="/">Crear un earprint</Link>
					</Button>
				}
			/>
		</main>
	);
}
