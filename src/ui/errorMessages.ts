import { LastfmError } from '../api/lastfm';

export interface ErrorMessage {
	title: string;
	body: string;
	/** Whether a "Try again" button makes sense. */
	canRetry: boolean;
}

/** User-facing copy for any error coming out of the data layer. */
export function errorMessage(error: unknown, user: string): ErrorMessage {
	if (!(error instanceof LastfmError)) {
		return {
			title: 'Something went wrong',
			body: 'An unexpected error happened. Please try again.',
			canRetry: true,
		};
	}
	switch (error.kind) {
		case 'user-not-found':
			return {
				title: `We couldn't find "${user}"`,
				body: 'Check the spelling of your Last.fm username and try again.',
				canRetry: false,
			};
		case 'private':
			return {
				title: 'This listening history is private',
				body: 'Turn off "Hide recent listening information" in your Last.fm privacy settings, then try again.',
				canRetry: true,
			};
		case 'rate-limited':
			return {
				title: 'Last.fm is busy right now',
				body: 'Too many requests at once. Wait a few seconds and try again.',
				canRetry: true,
			};
		case 'unavailable':
			return {
				title: 'Last.fm is having trouble',
				body: 'Their service is not responding. Please try again in a moment.',
				canRetry: true,
			};
		case 'network':
			return {
				title: 'You seem to be offline',
				body: 'Check your connection and try again.',
				canRetry: true,
			};
		case 'invalid-request':
			return {
				title: 'Something went wrong',
				body: 'Last.fm rejected the request. Please try again later.',
				canRetry: false,
			};
	}
}
