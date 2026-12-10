import { Tooltip, VisuallyHidden } from 'radix-ui';

export interface ChartBar {
	key: string;
	/** Row label in the screen-reader table, e.g. "22:00–23:00". */
	label: string;
	value: number;
	/** Hover text, e.g. "22:00–23:00 · 120 escuchas". */
	tooltip: string;
	/** Axis label under the bar; empty to skip it. */
	tick: string;
}

interface BarChartProps {
	/** What the chart shows; also the caption of the hidden data table. */
	title: string;
	valueLabel: string;
	bars: ChartBar[];
	/** Bar drawn in amber (the peak). */
	highlight: number | null;
	className?: string;
}

/**
 * Single-series column chart: one hue (teal), the peak in amber, thin bars
 * with 2px gaps and rounded tops on a hairline baseline. Hover shows a Radix
 * tooltip; screen readers get a visually hidden table with every value.
 */
export function BarChart({
	title,
	valueLabel,
	bars,
	highlight,
	className = 'h-20',
}: BarChartProps) {
	const max = Math.max(1, ...bars.map((b) => b.value));

	return (
		<figure>
			<div aria-hidden="true">
				<div
					className={`flex items-end gap-[2px] border-b border-edge ${className}`}
				>
					{bars.map((bar, i) => {
						const peak = i === highlight;
						return (
							<Tooltip.Root key={bar.key} delayDuration={0}>
								<Tooltip.Trigger asChild>
									{/* The whole column is the hover target, not just the bar. */}
									<div className="group flex h-full min-w-0 flex-1 items-end">
										<div
											className={`w-full rounded-t-[4px] transition-colors ${peak ? 'bg-amber shadow-[0_0_12px_rgb(247_181_53/0.5)]' : 'bg-teal/55 group-hover:bg-teal'}`}
											style={{
												height:
													bar.value > 0
														? `max(3px, ${(bar.value / max) * 100}%)`
														: 0,
											}}
										/>
									</div>
								</Tooltip.Trigger>
								<Tooltip.Portal>
									<Tooltip.Content
										side="top"
										sideOffset={6}
										className="z-50 rounded-lg border border-edge bg-night/95 px-2.5 py-1.5 text-xs text-snow tabular-nums shadow-lg"
									>
										{bar.tooltip}
									</Tooltip.Content>
								</Tooltip.Portal>
							</Tooltip.Root>
						);
					})}
				</div>
				<div className="mt-1 flex gap-[2px]">
					{bars.map((bar) => (
						<span
							key={bar.key}
							className="min-w-0 flex-1 text-center text-[0.65rem] whitespace-nowrap text-mist tabular-nums"
						>
							{bar.tick}
						</span>
					))}
				</div>
			</div>

			<VisuallyHidden.Root asChild>
				<table>
					<caption>{title}</caption>
					<thead>
						<tr>
							<th scope="col">Franja</th>
							<th scope="col">{valueLabel}</th>
						</tr>
					</thead>
					<tbody>
						{bars.map((bar) => (
							<tr key={bar.key}>
								<th scope="row">{bar.label}</th>
								<td>{bar.value}</td>
							</tr>
						))}
					</tbody>
				</table>
			</VisuallyHidden.Root>
		</figure>
	);
}
