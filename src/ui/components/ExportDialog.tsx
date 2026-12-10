import {
	CheckIcon,
	CircleNotchIcon,
	CopyIcon,
	DeviceMobileIcon,
	DownloadSimpleIcon,
	ExportIcon,
	ShareNetworkIcon,
	SquareIcon,
	XIcon,
} from '@phosphor-icons/react';
import { Dialog, ToggleGroup } from 'radix-ui';
import { useEffect, useRef, useState } from 'react';
import type { PosterData } from '../../export/poster';
import type { PosterFormat } from '../../export/posterLayout';
import { Button } from './Button';
import { LoadingRegion, Skeleton } from './Skeleton';

interface ExportDialogProps {
	data: PosterData;
	/** File name without extension, e.g. "earprint-rj-1-mes". */
	fileBase: string;
}

type Result =
	| { status: 'ready'; blob: Blob; url: string; file: File; canShare: boolean }
	| { status: 'error' };

const FORMATS: {
	value: PosterFormat;
	label: string;
	hint: string;
	icon: typeof SquareIcon;
	aspect: string;
}[] = [
	{
		value: 'story',
		label: 'Historia',
		hint: '9:16',
		icon: DeviceMobileIcon,
		aspect: 'aspect-[9/16]',
	},
	{
		value: 'post',
		label: 'Post',
		hint: '4:5',
		icon: SquareIcon,
		aspect: 'aspect-[4/5]',
	},
];

const canCopyImages = () =>
	typeof ClipboardItem !== 'undefined' &&
	typeof navigator.clipboard?.write === 'function';

/**
 * "Compartir": renders the recap as a PNG poster (story or post format)
 * and offers download, the system share sheet (where supported, it lists
 * the installed apps) and copy to clipboard. The export code and three.js
 * load only when the dialog opens.
 */
export function ExportDialog({ data, fileBase }: ExportDialogProps) {
	const [open, setOpen] = useState(false);
	const [format, setFormat] = useState<PosterFormat>('story');
	const [results, setResults] = useState<Partial<Record<PosterFormat, Result>>>(
		{},
	);
	const [copied, setCopied] = useState(false);
	// Results of a closed dialog are dropped; bump to ignore late ones.
	const session = useRef(0);
	const urls = useRef<string[]>([]);

	useEffect(
		() => () => {
			for (const url of urls.current) URL.revokeObjectURL(url);
		},
		[],
	);

	const generate = (next: PosterFormat) => {
		if (results[next]) return;
		const current = session.current;
		import('../../export/poster')
			.then(({ createPosterImage }) => createPosterImage(data, next))
			.then((blob): Result => {
				const url = URL.createObjectURL(blob);
				urls.current.push(url);
				const file = new File([blob], `${fileBase}-${next}.png`, {
					type: 'image/png',
				});
				const canShare =
					typeof navigator.canShare === 'function' &&
					navigator.canShare({ files: [file] });
				return { status: 'ready', blob, url, file, canShare };
			})
			.catch((error: unknown): Result => {
				console.error(error);
				return { status: 'error' };
			})
			.then((result) => {
				if (session.current === current) {
					setResults((all) => ({ ...all, [next]: result }));
				}
			});
	};

	const onOpenChange = (next: boolean) => {
		setOpen(next);
		if (next) {
			generate(format);
		} else {
			session.current++;
			for (const url of urls.current) URL.revokeObjectURL(url);
			urls.current = [];
			setResults({});
			setCopied(false);
		}
	};

	const onFormatChange = (value: string) => {
		if (!value) return; // Radix sends "" when the active item is re-clicked.
		const next = value as PosterFormat;
		setFormat(next);
		setCopied(false);
		generate(next);
	};

	const result = results[format];
	const ready = result?.status === 'ready' ? result : null;
	const aspect = FORMATS.find((f) => f.value === format)!.aspect;

	const share = () => {
		if (!ready) return;
		navigator
			.share({ files: [ready.file], title: 'Mi earprint' })
			// AbortError = the user closed the share sheet; nothing to report.
			.catch(() => undefined);
	};

	const copy = () => {
		if (!ready) return;
		navigator.clipboard
			.write([new ClipboardItem({ 'image/png': ready.blob })])
			.then(() => {
				setCopied(true);
				setTimeout(() => setCopied(false), 2000);
			})
			.catch(() => setCopied(false));
	};

	return (
		<Dialog.Root open={open} onOpenChange={onOpenChange}>
			<Dialog.Trigger asChild>
				<Button variant="glow">
					<ExportIcon aria-hidden="true" size={18} weight="bold" />
					Compartir
				</Button>
			</Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-40 bg-ink/75 backdrop-blur-sm" />
				<Dialog.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[94svh] w-[min(46rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-y-auto rounded-card glass p-6 focus:outline-none sm:flex-row">
					<div className="flex justify-center sm:w-1/2">
						<div
							className={`${aspect} max-h-[min(70svh,34rem)] w-full max-w-[19rem] overflow-hidden rounded-2xl border border-edge/60 bg-night`}
						>
							{ready ? (
								<img
									src={ready.url}
									alt={`Vista previa de la imagen (${format === 'story' ? 'historia' : 'post'})`}
									className="h-full w-full object-contain"
								/>
							) : result?.status === 'error' ? (
								<div className="grid h-full place-items-center p-6 text-center text-sm text-mist-light">
									No se pudo crear la imagen. Cierra y vuelve a intentarlo.
								</div>
							) : (
								<LoadingRegion
									label="Creando la imagen…"
									className="relative h-full"
								>
									<Skeleton className="absolute inset-0 rounded-none" />
									<div className="relative grid h-full place-items-center">
										<CircleNotchIcon
											aria-hidden="true"
											size={32}
											className="animate-spin text-teal motion-reduce:animate-none"
										/>
									</div>
								</LoadingRegion>
							)}
						</div>
					</div>

					<div className="flex flex-col gap-5 sm:w-1/2">
						<div className="flex items-start justify-between gap-4">
							<div>
								<Dialog.Title className="text-xl font-bold tracking-tight text-snow">
									Compartir tu earprint
								</Dialog.Title>
								<Dialog.Description className="mt-1 text-sm text-mist-light">
									Una imagen lista para tus historias o tu feed. Incluye los
									créditos de las fotos.
								</Dialog.Description>
							</div>
							<Dialog.Close
								aria-label="Cerrar"
								className="rounded-full p-1.5 text-mist-light hover:text-teal"
							>
								<XIcon aria-hidden="true" size={20} weight="bold" />
							</Dialog.Close>
						</div>

						<ToggleGroup.Root
							type="single"
							value={format}
							onValueChange={onFormatChange}
							aria-label="Formato"
							className="grid grid-cols-2 gap-2"
						>
							{FORMATS.map(({ value, label, hint, icon: Icon }) => (
								<ToggleGroup.Item
									key={value}
									value={value}
									className="flex items-center gap-2 rounded-2xl border border-edge px-3 py-2.5 text-left text-sm text-mist-light transition-colors hover:border-teal hover:text-teal data-[state=on]:border-teal/70 data-[state=on]:bg-teal/15 data-[state=on]:text-teal"
								>
									<Icon aria-hidden="true" size={20} />
									<span>
										<span className="block font-semibold">{label}</span>
										<span className="block text-xs text-mist">{hint}</span>
									</span>
								</ToggleGroup.Item>
							))}
						</ToggleGroup.Root>

						<div className="mt-auto flex flex-col gap-2">
							{ready ? (
								<Button asChild>
									<a href={ready.url} download={ready.file.name}>
										<DownloadSimpleIcon
											aria-hidden="true"
											size={18}
											weight="bold"
										/>
										Descargar imagen
									</a>
								</Button>
							) : (
								<Button disabled>
									<DownloadSimpleIcon
										aria-hidden="true"
										size={18}
										weight="bold"
									/>
									Descargar imagen
								</Button>
							)}
							{ready?.canShare && (
								<Button variant="ghost" onClick={share}>
									<ShareNetworkIcon
										aria-hidden="true"
										size={18}
										weight="bold"
									/>
									Compartir en una app
								</Button>
							)}
							{canCopyImages() && (
								<Button variant="ghost" onClick={copy} disabled={!ready}>
									{copied ? (
										<CheckIcon aria-hidden="true" size={18} weight="bold" />
									) : (
										<CopyIcon aria-hidden="true" size={18} weight="bold" />
									)}
									<span aria-live="polite">
										{copied ? 'Imagen copiada' : 'Copiar imagen'}
									</span>
								</Button>
							)}
						</div>
					</div>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
