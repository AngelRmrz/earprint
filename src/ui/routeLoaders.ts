import { data, redirect, type LoaderFunctionArgs } from 'react-router';
import {
	DEFAULT_PERIOD,
	FULL_RECAP_FALLBACK,
	FULL_VIEW_SLUG,
	isValidUsername,
	supportsFullRecap,
	parseLegacySearch,
	periodFromSlug,
	recapPath,
	type RecapParams,
} from './recapParams';

/**
 * Route loaders only validate and normalize the URL; they never fetch.
 * Data loading stays in TanStack Query so screens show their own loading
 * states and navigation is instant.
 */

const notFound = () => data('Not found', { status: 404 });

/** "/": old "?user=..." links are redirected to "/u/:user/:period". */
export function homeLoader({ request }: LoaderFunctionArgs) {
	const legacy = parseLegacySearch(new URL(request.url).search);
	return legacy ? redirect(recapPath(legacy)) : null;
}

/** "/u/:user": no period given, use the default one. */
export function userLoader({ params }: LoaderFunctionArgs) {
	if (!isValidUsername(params.user)) throw notFound();
	return redirect(recapPath({ user: params.user, period: DEFAULT_PERIOD }));
}

/** "/u/:user/:period" */
export function topLoader({ params }: LoaderFunctionArgs): RecapParams {
	if (!isValidUsername(params.user)) throw notFound();
	const period = periodFromSlug(params.period);
	if (!period) {
		throw redirect(recapPath({ user: params.user, period: DEFAULT_PERIOD }));
	}
	// Canonicalize raw values ("7day") and aliases ("7-days") to the slug.
	const canonical = recapPath({ user: params.user, period });
	if (`/u/${encodeURIComponent(params.user)}/${params.period}` !== canonical) {
		throw redirect(canonical);
	}
	return { user: params.user, period };
}

/** "/u/:user/:period/resumen" */
export function fullRecapLoader({
	params,
}: LoaderFunctionArgs): Required<RecapParams> {
	if (!isValidUsername(params.user)) throw notFound();
	const period = periodFromSlug(params.period);
	const view = 'full' as const;
	if (!period || !supportsFullRecap(period)) {
		throw redirect(
			recapPath({ user: params.user, period: FULL_RECAP_FALLBACK, view }),
		);
	}
	const canonical = recapPath({ user: params.user, period, view });
	const requested = `/u/${encodeURIComponent(params.user)}/${params.period}/${FULL_VIEW_SLUG}`;
	if (requested !== canonical) throw redirect(canonical);
	return { user: params.user, period, view };
}

/** Any other path. */
export function notFoundLoader(): never {
	throw notFound();
}
