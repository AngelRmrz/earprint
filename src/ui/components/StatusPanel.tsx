import type { ReactNode } from 'react';

interface StatusPanelProps {
	title: string;
	body: ReactNode;
	actions?: ReactNode;
}

/** Centered message for errors and empty states. */
export function StatusPanel({ title, body, actions }: StatusPanelProps) {
	return (
		<div
			role="status"
			className="mx-auto max-w-md rounded-bubble bg-grape-raised p-8 text-center"
		>
			<h2 className="font-display text-2xl font-semibold text-milk">{title}</h2>
			<div className="mt-3 text-lilac">{body}</div>
			{actions && (
				<div className="mt-6 flex flex-wrap justify-center gap-3">
					{actions}
				</div>
			)}
		</div>
	);
}
