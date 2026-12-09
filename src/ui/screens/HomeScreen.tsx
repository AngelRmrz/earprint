import { useState, type FormEvent } from 'react';
import type { TopPeriod } from '../../sources/types';
import { Button } from '../components/Button';
import { PeriodPicker } from '../components/PeriodPicker';
import {
	DEFAULT_PERIOD,
	isValidUsername,
	type RecapParams,
} from '../recapParams';

interface HomeScreenProps {
	onSubmit: (params: RecapParams) => void;
}

export function HomeScreen({ onSubmit }: HomeScreenProps) {
	const [user, setUser] = useState('');
	const [period, setPeriod] = useState<TopPeriod>(DEFAULT_PERIOD);
	const [touched, setTouched] = useState(false);

	const trimmed = user.trim();
	const valid = isValidUsername(trimmed);
	const showError = touched && trimmed.length > 0 && !valid;

	const submit = (event: FormEvent) => {
		event.preventDefault();
		setTouched(true);
		if (valid) onSubmit({ user: trimmed, period });
	};

	return (
		<main className="relative mx-auto max-w-7xl overflow-hidden px-4 py-6 sm:px-8">
			<p className="text-xl font-extrabold tracking-tight text-snow">
				earprint
			</p>

			<div className="grid min-h-[78svh] items-center gap-12 py-10 lg:grid-cols-2">
				<div className="relative z-10 space-y-8">
					<div className="space-y-4">
						<p className="text-xs font-semibold tracking-[0.3em] text-mist uppercase">
							Tu huella musical
						</p>
						<h1 className="text-5xl leading-[1.05] font-extrabold tracking-tight text-snow sm:text-6xl">
							Tu música,
							<br />
							<span className="text-aurora">cuando quieras.</span>
						</h1>
						<p className="max-w-md text-lg text-mist-light">
							Tus artistas, canciones y álbumes de la última semana, del mes o
							de siempre, en una escena para compartir.
						</p>
					</div>

					<form
						onSubmit={submit}
						className="max-w-md space-y-6 rounded-card glass p-6"
						noValidate
						autoComplete="off"
					>
						<div>
							<label
								htmlFor="lastfm-user"
								className="mb-2 block text-sm font-semibold text-snow"
							>
								Usuario de Last.fm
							</label>
							<input
								id="lastfm-user"
								name="user"
								value={user}
								onChange={(e) => setUser(e.target.value)}
								onBlur={() => setTouched(true)}
								autoComplete="username"
								autoCapitalize="none"
								spellCheck={false}
								placeholder="tu-usuario"
								aria-invalid={showError}
								aria-describedby="lastfm-user-help"
								className="w-full rounded-full border border-edge bg-night/80 px-5 py-3 text-snow placeholder:text-mist focus:border-teal"
							/>
							<p
								id="lastfm-user-help"
								className={`mt-2 text-sm ${showError ? 'text-rose' : 'text-mist'}`}
							>
								{showError
									? 'El usuario tiene de 2 a 32 letras, números, «-» o «_».'
									: 'Solo datos públicos. No necesitas contraseña.'}
							</p>
						</div>

						<PeriodPicker value={period} onChange={setPeriod} />

						<Button type="submit" disabled={!valid} className="w-full">
							Crear mi earprint
						</Button>
					</form>

					<p className="max-w-md text-sm text-mist">
						¿No tienes cuenta de Last.fm? Créala y conecta Spotify (o un
						reproductor que haga scrobbling) desde los ajustes de Last.fm. Solo
						registra lo que escuches después de conectarlo.
					</p>
				</div>

				{/* The aura: concentric arches, the visual signature */}
				<div
					aria-hidden="true"
					className="pointer-events-none absolute inset-x-0 bottom-0 h-[60svh] lg:relative lg:h-[70svh]"
				>
					<div className="absolute inset-0 bg-aura opacity-60 lg:opacity-100" />
				</div>
			</div>
		</main>
	);
}
