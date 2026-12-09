import { ToggleGroup } from 'radix-ui';
import type { TopPeriod } from '../../sources/types';
import { PERIODS } from '../recapParams';

interface PeriodPickerProps {
	value: TopPeriod;
	onChange: (period: TopPeriod) => void;
}

export function PeriodPicker({ value, onChange }: PeriodPickerProps) {
	return (
		<ToggleGroup.Root
			type="single"
			value={value}
			// Radix sends "" when the active item is clicked again; ignore it.
			onValueChange={(next) => next && onChange(next as TopPeriod)}
			aria-label="Periodo"
			className="flex flex-wrap justify-center gap-2"
		>
			{PERIODS.map((period) => (
				<ToggleGroup.Item
					key={period.value}
					value={period.value}
					className="rounded-chip border border-lilac-muted px-3 py-1.5 text-sm text-lilac transition-colors hover:border-cyber hover:text-cyber data-[state=on]:border-transparent data-[state=on]:bg-bubblegum data-[state=on]:font-semibold data-[state=on]:text-grape"
				>
					{period.label}
				</ToggleGroup.Item>
			))}
		</ToggleGroup.Root>
	);
}
