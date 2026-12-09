import { LastfmError } from '../api/lastfm';

export interface ErrorMessage {
	title: string;
	body: string;
	/** Whether a "Reintentar" button makes sense. */
	canRetry: boolean;
}

/** User-facing copy (Spanish) for any error coming out of the data layer. */
export function errorMessage(error: unknown, user: string): ErrorMessage {
	if (!(error instanceof LastfmError)) {
		return {
			title: 'Algo salió mal',
			body: 'Ocurrió un error inesperado. Vuelve a intentarlo.',
			canRetry: true,
		};
	}
	switch (error.kind) {
		case 'user-not-found':
			return {
				title: `No encontramos a «${user}»`,
				body: 'Revisa cómo está escrito tu usuario de Last.fm y vuelve a intentarlo.',
				canRetry: false,
			};
		case 'private':
			return {
				title: 'Este historial es privado',
				body: 'Desactiva la opción de ocultar tu actividad de escucha reciente en los ajustes de privacidad de Last.fm y vuelve a intentarlo.',
				canRetry: true,
			};
		case 'rate-limited':
			return {
				title: 'Last.fm está saturado',
				body: 'Demasiadas peticiones a la vez. Espera unos segundos y vuelve a intentarlo.',
				canRetry: true,
			};
		case 'unavailable':
			return {
				title: 'Last.fm tiene problemas',
				body: 'Su servicio no responde. Vuelve a intentarlo en un momento.',
				canRetry: true,
			};
		case 'network':
			return {
				title: 'Parece que no tienes conexión',
				body: 'Revisa tu conexión a internet y vuelve a intentarlo.',
				canRetry: true,
			};
		case 'invalid-request':
			return {
				title: 'Algo salió mal',
				body: 'Last.fm rechazó la petición. Vuelve a intentarlo más tarde.',
				canRetry: false,
			};
	}
}
