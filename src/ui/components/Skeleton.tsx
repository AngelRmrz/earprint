import { Slot, VisuallyHidden } from 'radix-ui';
import type { HTMLAttributes, ReactNode } from 'react';

interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
	/**
	 * Render the child element with the skeleton styles instead of a <div>
	 * (Radix Slot), e.g. to keep a heading's size while its text loads.
	 */
	asChild?: boolean;
}

/**
 * Placeholder block shaped like the content it stands in for. Hidden from
 * assistive tech: the surrounding <LoadingRegion> announces the loading state.
 */
export function Skeleton({
	asChild = false,
	className = '',
	...props
}: SkeletonProps) {
	const Component = asChild ? Slot.Root : 'div';
	return (
		<Component
			aria-hidden="true"
			className={`skeleton rounded-xl ${className}`}
			{...props}
		/>
	);
}

/** Lines of placeholder text with decreasing widths. */
export function SkeletonText({
	lines = 2,
	className = '',
	lineClassName = 'h-3',
}: {
	lines?: number;
	className?: string;
	lineClassName?: string;
}) {
	return (
		<div aria-hidden="true" className={`space-y-2 ${className}`}>
			{Array.from({ length: lines }, (_, i) => (
				<Skeleton
					key={i}
					className={`rounded-full ${lineClassName}`}
					style={{ width: `${100 - i * 22}%` }}
				/>
			))}
		</div>
	);
}

/**
 * Wraps a loading layout: marks it busy and gives screen readers a single
 * text label (Radix VisuallyHidden) instead of a pile of empty boxes.
 */
export function LoadingRegion({
	label,
	className,
	children,
}: {
	label: string;
	className?: string;
	children: ReactNode;
}) {
	return (
		<div role="status" aria-busy="true" className={className}>
			<VisuallyHidden.Root>{label}</VisuallyHidden.Root>
			{children}
		</div>
	);
}
