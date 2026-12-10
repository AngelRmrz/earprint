import { Slot } from 'radix-ui';
import type { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: 'primary' | 'ghost' | 'glow';
	/**
	 * Render the child element (e.g. a router <Link>) with the button styles
	 * instead of a <button>, so navigation stays a real link.
	 */
	asChild?: boolean;
}

const VARIANTS = {
	// Ink on teal: 10.5:1 contrast.
	primary:
		'bg-teal font-semibold text-ink shadow-[0_0_32px_-6px_rgb(52_209_197/0.6)] hover:brightness-110',
	ghost: 'glass font-medium text-snow hover:border-teal hover:text-teal',
	// Highlighted action ("Compartir"): amber outline with a breathing glow.
	glow: 'glow-amber border border-amber/70 bg-amber/10 font-semibold text-amber backdrop-blur hover:bg-amber hover:text-ink',
};

export function Button({
	variant = 'primary',
	asChild = false,
	className = '',
	type = 'button',
	...props
}: ButtonProps) {
	const classes = `inline-flex items-center justify-center gap-2 rounded-full cursor-pointer px-6 py-2.5 text-center transition disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`;
	if (asChild) return <Slot.Root className={classes} {...props} />;
	return <button type={type} className={classes} {...props} />;
}
