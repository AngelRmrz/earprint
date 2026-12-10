import { UserSwitchIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import type { TopPeriod } from '../../sources/types';
import {
	FULL_RECAP_FALLBACK,
	periodLabel,
	periodStamp,
	recapPath,
	supportsFullRecap,
	type RecapView,
} from '../recapParams';
import { Button } from './Button';

interface RecapShellProps {
	/** With user + period + view, the top bar shows the navigation. */
	nav?: { user: string; period: TopPeriod; view: RecapView };
	/** Extra controls just before "Probar otro usuario" (e.g. "Compartir"). */
	actions?: ReactNode;
	children: ReactNode;
}

/** Page frame for both recap views: logo, navigation and period stamp. */
export function RecapShell({ nav, actions, children }: RecapShellProps) {
	return (
		<main className="mx-auto max-w-7xl px-4 py-4 sm:px-8">
			<div className="mb-5 flex flex-wrap items-center justify-between gap-3">
				<Link
					to="/"
					className="text-xl font-extrabold tracking-tight text-snow hover:text-teal"
				>
					earprint
				</Link>
				{nav && (
					<div className="flex flex-wrap items-center gap-3 sm:gap-5">
						<ViewSwitch {...nav} />
						<div className="flex items-center gap-3">
							{actions}
							<BackButton />
						</div>
						<span
							aria-hidden="true"
							className="hidden text-4xl font-extralight tracking-tight text-outline sm:inline"
						>
							{periodStamp(nav.period)}
						</span>
					</div>
				)}
			</div>
			{children}
		</main>
	);
}

export function BackButton() {
	return (
		<Button variant="ghost" asChild>
			<Link to="/">
				<UserSwitchIcon aria-hidden="true" size={18} weight="bold" />
				Probar otro usuario
			</Link>
		</Button>
	);
}

const SWITCH_ITEM =
	'rounded-full px-4 py-1.5 text-sm whitespace-nowrap text-mist-light transition-colors hover:text-amber aria-[current=page]:bg-amber aria-[current=page]:font-semibold aria-[current=page]:text-ink';

/**
 * Top lists <-> full recap. Real links, so each view has its own URL.
 * "Siempre" has no full recap: that link falls back to 12 months.
 */
function ViewSwitch({
	user,
	period,
}: {
	user: string;
	period: TopPeriod;
	view: RecapView;
}) {
	const fullPeriod = supportsFullRecap(period) ? period : FULL_RECAP_FALLBACK;
	return (
		<nav aria-label="Vista" className="flex gap-1 rounded-full glass p-1">
			<NavLink
				end
				to={recapPath({ user, period })}
				className={SWITCH_ITEM}
				aria-label={`Top · ${periodLabel(period)}`}
			>
				Top
			</NavLink>
			<NavLink
				end
				to={recapPath({ user, period: fullPeriod, view: 'full' })}
				className={SWITCH_ITEM}
				aria-label={`Resumen completo · ${periodLabel(fullPeriod)}`}
			>
				Resumen
			</NavLink>
		</nav>
	);
}
