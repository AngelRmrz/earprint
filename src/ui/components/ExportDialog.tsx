import {
	CheckIcon,
	CircleNotchIcon,
	CopyIcon,
	DeviceMobileIcon,
	DownloadSimpleIcon,
	ExportIcon,
	FilmStripIcon,
	ImageIcon,
	ShareNetworkIcon,
	SquareIcon,
	XIcon,
} from '@phosphor-icons/react';
import { Dialog, Progress, ToggleGroup } from 'radix-ui';
import { useEffect, useRef, useState } from 'react';
import type { PosterData } from '../../export/poster';
import type { PosterFormat } from '../../export/posterLayout';
import { supportedVideoType } from '../../export/videoTimeline';
import { Button } from './Button';
import { LoadingRegion, Skeleton } from './Skeleton';

interface ExportDialogProps {
	data: PosterData;
	/** File name without extension, e.g. "earprint-rj-1-mes". */
	fileBase: string;
}

type Kind = 'image' | 'video';
type Key = `${Kind}:${PosterFormat}`;

type Result =
	| {
			status: 'ready';
			kind: Kind;
			blob: Blob;
			url: string;
			file: File;
			canShare: boolean;
	  }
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

const KINDS: { value: Kind; label: string; icon: typeof SquareIcon }[] = [
	{ value: 'image', label: 'Imagen', icon: ImageIcon },
	{ value: 'video', label: 'Video', icon: FilmStripIcon },
];

const canCopyImages = () =>
	typeof ClipboardItem !== 'undefined' &&
	typeof navigator.clipboard?.write === 'function';

const OPTION =
	'flex items-center gap-2 rounded-2xl border border-edge px-3 py-2.5 text-left text-sm text-mist-light transition-colors hover:border-teal hover:text-teal data-[state=on]:border-teal/70 data-[state=on]:bg-teal/15 data-[state=on]:text-teal';

/**
 * "Compartir": renders the recap as a PNG poster or a short video (story or
 * post format) and offers download, the system share sheet (where it can
 * share files, it lists the installed apps) and, for images, copy to the
 * clipboard. The export code and three.js load only when needed.
 */
export function ExportDialog({ data, fileBase }: ExportDialogProps) {
	const [open, setOpen] = useState(false);
	const [kind, setKind] = useState<Kind>('image');
	const [format, setFormat] = useState<PosterFormat>('story');
	const [results, setResults] = useState<Partial<Record<Key, Result>>>({});
	/** Recording progress of the current video, 0..1. */
	const [progress, setProgress] = useState(0);
	const [copied, setCopied] = useState(false);
	const [videoType] = useState(supportedVideoType);
	// Results of a closed dialog are dropped; bump to ignore late ones.
	const session = useRef(0);
	const urls = useRef<string[]>([]);
	/** Only one video records at a time; switching cancels it. */
	const recording = useRef<AbortController | null>(null);

	useEffect(
		() => () => {
			recording.current?.abort();
			for (const url of urls.current) URL.revokeObjectURL(url);
		},
		[],
	);

	const generate = (nextKind: Kind, nextFormat: PosterFormat) => {
		const key: Key = `${nextKind}:${nextFormat}`;
		const current = session.current;
		recording.current?.abort();
		recording.current = null;
		if (results[key]) return;

		let job: Promise<{ blob: Blob; extension: string }>;
		if (nextKind === 'video') {
			const controller = new AbortController();
			recording.current = controller;
			setProgress(0);
			let shown = 0;
			job = import('../../export/video')
				.then(({ createPosterVideo }) =>
					createPosterVideo(data, nextFormat, {
						signal: controller.signal,
						onProgress: (ratio) => {
							// Re-render on whole percents only.
							const percent = Math.floor(ratio * 100);
							if (percent !== shown) {
								shown = percent;
								setProgress(ratio);
							}
						},
					}),
				)
				.then(({ blob, type }) => ({ blob, extension: type.extension }));
		} else {
			job = import('../../export/poster')
				.then(({ createPosterImage }) => createPosterImage(data, nextFormat))
				.then((blob) => ({ blob, extension: 'png' }));
		}

		job
			.then(({ blob, extension }): Result => {
				const url = URL.createObjectURL(blob);
				urls.current.push(url);
				const file = new File(
					[blob],
					`${fileBase}-${nextFormat}.${extension}`,
					{
						type: blob.type,
					},
				);
				const canShare =
					typeof navigator.canShare === 'function' &&
					navigator.canShare({ files: [file] });
				return { status: 'ready', kind: nextKind, blob, url, file, canShare };
			})
			.catch((error: unknown): Result | null => {
				// Cancelled (closed, or another option picked): nothing to show.
				if (error instanceof DOMException && error.name === 'AbortError') {
					return null;
				}
				console.error(error);
				return { status: 'error' };
			})
			.then((result) => {
				if (result && session.current === current) {
					setResults((all) => ({ ...all, [key]: result }));
				}
			});
	};

	const onOpenChange = (next: boolean) => {
		setOpen(next);
		if (next) {
			generate(kind, format);
		} else {
			session.current++;
			recording.current?.abort();
			recording.current = null;
			for (const url of urls.current) URL.revokeObjectURL(url);
			urls.current = [];
			setResults({});
			setCopied(false);
		}
	};

	const onKindChange = (value: string) => {
		if (!value) return; // Radix sends "" when the active item is re-clicked.
		const next = value as Kind;
		setKind(next);
		setCopied(false);
		generate(next, format);
	};

	const onFormatChange = (value: string) => {
		if (!value) return;
		const next = value as PosterFormat;
		setFormat(next);
		setCopied(false);
		generate(kind, next);
	};

	const result = results[`${kind}:${format}`];
	const ready = result?.status === 'ready' ? result : null;
	const aspect = FORMATS.find((f) => f.value === format)!.aspect;
	const percent = Math.round(progress * 100);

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

	const preview = ready ? (
		ready.kind === 'video' ? (
			<video
				src={ready.url}
				autoPlay
				muted
				loop
				playsInline
				controls
				aria-label="Vista previa del video"
				className="h-full w-full object-contain"
			/>
		) : (
			<img
				src={ready.url}
				alt={`Vista previa de la imagen (${format === 'story' ? 'historia' : 'post'})`}
				className="h-full w-full object-contain"
			/>
		)
	) : result?.status === 'error' ? (
		<div className="grid h-full place-items-center p-6 text-center text-sm text-mist-light">
			No se pudo crear {kind === 'video' ? 'el video' : 'la imagen'}. Cierra y
			vuelve a intentarlo.
		</div>
	) : kind === 'video' ? (
		<LoadingRegion label="Grabando el video…" className="relative h-full">
			<Skeleton className="absolute inset-0 rounded-none" />
			<div className="relative grid h-full place-items-center p-5">
				<div className="w-full rounded-2xl glass p-4 text-center">
					<p className="font-semibold text-snow">Grabando el video&hellip;</p>
					<p className="mt-1 text-sm text-mist-light tabular-nums">
						{percent} %
					</p>
					<Progress.Root
						value={percent}
						max={100}
						getValueLabel={(value) => `${value} %`}
						aria-label="Video grabado"
						className="mt-3 h-2 overflow-hidden rounded-full bg-edge/60"
					>
						<Progress.Indicator
							className="h-full w-full rounded-full bg-teal transition-transform duration-150"
							style={{ transform: `translateX(-${100 - percent}%)` }}
						/>
					</Progress.Root>
					<p className="mt-3 text-xs text-mist">
						Se graba en tiempo real (unos 8 s). Deja esta pestaña abierta.
					</p>
				</div>
			</div>
		</LoadingRegion>
	) : (
		<LoadingRegion label="Creando la imagen…" className="relative h-full">
			<Skeleton className="absolute inset-0 rounded-none" />
			<div className="relative grid h-full place-items-center">
				<CircleNotchIcon
					aria-hidden="true"
					size={32}
					className="animate-spin text-teal motion-reduce:animate-none"
				/>
			</div>
		</LoadingRegion>
	);

	const downloadLabel =
		kind === 'video' ? 'Descargar video' : 'Descargar imagen';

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
							{preview}
						</div>
					</div>

					<div className="flex flex-col gap-5 sm:w-1/2">
						<div className="flex items-start justify-between gap-4">
							<div>
								<Dialog.Title className="text-xl font-bold tracking-tight text-snow">
									Compartir tu earprint
								</Dialog.Title>
								<Dialog.Description className="mt-1 text-sm text-mist-light">
									Una imagen o un video para tus historias o tu feed. Incluye
									los créditos de las fotos.
								</Dialog.Description>
							</div>
							<Dialog.Close
								aria-label="Cerrar"
								className="rounded-full p-1.5 text-mist-light hover:text-teal"
							>
								<XIcon aria-hidden="true" size={20} weight="bold" />
							</Dialog.Close>
						</div>

						{videoType && (
							<ToggleGroup.Root
								type="single"
								value={kind}
								onValueChange={onKindChange}
								aria-label="Tipo"
								className="grid grid-cols-2 gap-2"
							>
								{KINDS.map(({ value, label, icon: Icon }) => (
									<ToggleGroup.Item
										key={value}
										value={value}
										className={OPTION}
									>
										<Icon aria-hidden="true" size={20} />
										<span className="font-semibold">{label}</span>
									</ToggleGroup.Item>
								))}
							</ToggleGroup.Root>
						)}

						<ToggleGroup.Root
							type="single"
							value={format}
							onValueChange={onFormatChange}
							aria-label="Formato"
							className="grid grid-cols-2 gap-2"
						>
							{FORMATS.map(({ value, label, hint, icon: Icon }) => (
								<ToggleGroup.Item key={value} value={value} className={OPTION}>
									<Icon aria-hidden="true" size={20} />
									<span>
										<span className="block font-semibold">{label}</span>
										<span className="block text-xs text-mist">{hint}</span>
									</span>
								</ToggleGroup.Item>
							))}
						</ToggleGroup.Root>

						{kind === 'video' && videoType?.extension === 'webm' && (
							<p className="text-xs text-mist">
								Tu navegador graba en WebM. Si una app no lo acepta, prueba
								desde Chrome o Safari recientes, que graban MP4.
							</p>
						)}

						<div className="mt-auto flex flex-col gap-2">
							{ready ? (
								<Button asChild>
									<a href={ready.url} download={ready.file.name}>
										<DownloadSimpleIcon
											aria-hidden="true"
											size={18}
											weight="bold"
										/>
										{downloadLabel}
									</a>
								</Button>
							) : (
								<Button disabled>
									<DownloadSimpleIcon
										aria-hidden="true"
										size={18}
										weight="bold"
									/>
									{downloadLabel}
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
							{kind === 'image' && canCopyImages() && (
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
