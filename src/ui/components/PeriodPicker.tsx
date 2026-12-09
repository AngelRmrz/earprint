import { ToggleGroup } from 'radix-ui';
import type { TopPeriod } from '../../sources/types';
import { PERIODS } from '../recapParams';

interface PeriodPickerProps {
	value: TopPeriod;
	onChange: (period: TopPeriod) => void;
	className?: string;
}

export function PeriodPicker({
	value,
	onChange,
	className = '',
}: PeriodPickerProps) {
	return (
		<ToggleGroup.Root
			type="single"
			value={value}
			// Radix sends "" when the active item is clicked again; ignore it.
			onValueChange={(next) => next && onChange(next as TopPeriod)}
			aria-label="Periodo"
			className={`flex flex-wrap gap-2 ${className}`}
		>
			{PERIODS.map((period) => (
				<ToggleGroup.Item
					key={period.value}
					value={period.value}
					className="rounded-full border border-edge px-3 py-1.5 text-sm text-mist-light transition-colors hover:border-teal hover:text-teal data-[state=on]:border-teal/70 data-[state=on]:bg-teal/15 data-[state=on]:font-semibold data-[state=on]:text-teal"
				>
					{period.label}
				</ToggleGroup.Item>
			))}
		</ToggleGroup.Root>
	);
}
