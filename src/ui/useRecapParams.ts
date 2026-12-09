import { useEffect, useState } from 'react';
import { parseRecapParams, toSearch, type RecapParams } from './recapParams';

/**
 * Keeps the current recap (user + period) in the URL, so a recap survives a
 * reload and the browser back button returns to the previous view.
 */
export function useRecapParams() {
	const [params, setParams] = useState(() =>
		parseRecapParams(window.location.search),
	);

	useEffect(() => {
		const onPopState = () =>
			setParams(parseRecapParams(window.location.search));
		window.addEventListener('popstate', onPopState);
		return () => window.removeEventListener('popstate', onPopState);
	}, []);

	const navigate = (next: RecapParams | null) => {
		const url = toSearch(next) || window.location.pathname;
		window.history.pushState(null, '', url);
		setParams(next);
	};

	return [params, navigate] as const;
}
