import { ToggleGroup } from 'radix-ui';
import type { TopPeriod } from '../../sources/types';
import { PERIODS } from '../recapParams';

interface PeriodPickerProps {
	value: TopPeriod;
	onChange: (period: TopPeriod) => void;
	/** Periods to offer. Default: all of them. */
	periods?: readonly (typeof PERIODS)[number][];
	/**
	 * chips: wrapping pills with full labels (home form).
	 * bar: one-row segmented glass bar with short labels (recap).
	 */
	variant?: 'chips' | 'bar';
	className?: string;
}

const STYLES = {
	chips: {
		root: 'flex flex-wrap gap-2',
		item: 'rounded-full border border-edge px-3 py-1.5 text-sm text-mist-light transition-colors hover:border-teal hover:text-teal data-[state=on]:border-teal/70 data-[state=on]:bg-teal/15 data-[state=on]:font-semibold data-[state=on]:text-teal',
	},
	bar: {
		root: 'glass flex max-w-full gap-1 overflow-x-auto rounded-full p-1',
		item: 'shrink-0 rounded-full px-3 py-1.5 text-sm whitespace-nowrap text-mist-light transition-colors hover:text-teal data-[state=on]:bg-teal data-[state=on]:font-semibold data-[state=on]:text-ink',
	},
};

export function PeriodPicker({
	value,
	onChange,
	periods = PERIODS,
	variant = 'chips',
	className = '',
}: PeriodPickerProps) {
	const styles = STYLES[variant];
	return (
		<ToggleGroup.Root
			type="single"
			value={value}
			// Radix sends "" when the active item is clicked again; ignore it.
			onValueChange={(next) => next && onChange(next as TopPeriod)}
			aria-label="Periodo"
			className={`${styles.root} ${className}`}
		>
			{periods.map((period) => (
				<ToggleGroup.Item
					key={period.value}
					value={period.value}
					aria-label={period.label}
					className={styles.item}
				>
					{variant === 'bar' ? period.short : period.label}
				</ToggleGroup.Item>
			))}
		</ToggleGroup.Root>
	);
}
