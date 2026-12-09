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
		<main className="mx-auto flex min-h-[80svh] max-w-xl flex-col justify-center px-6 py-16 text-center">
			<h1 className="bg-chrome bg-clip-text font-display text-6xl font-semibold tracking-tight text-transparent sm:text-7xl">
				earprint
			</h1>
			<p className="mt-3 text-lg text-lilac">
				Tu <span className="text-bubblegum">huella musical</span>, en cualquier
				momento del año.
			</p>

			<form
				onSubmit={submit}
				className="mt-10 space-y-6"
				noValidate
				autoComplete="off"
			>
				<div className="text-left">
					<label
						htmlFor="lastfm-user"
						className="mb-2 block text-sm font-medium text-lilac"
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
						className="w-full rounded-bubble border border-lilac-muted bg-grape-raised px-5 py-3 text-milk placeholder:text-lilac-muted/70 focus:border-cyber"
					/>
					<p
						id="lastfm-user-help"
						className={`mt-2 text-sm ${showError ? 'text-bubblegum' : 'text-lilac-muted'}`}
					>
						{showError
							? 'El usuario tiene de 2 a 32 letras, números, «-» o «_».'
							: 'Solo datos públicos. No necesitas contraseña.'}
					</p>
				</div>

				<PeriodPicker value={period} onChange={setPeriod} />

				<Button type="submit" disabled={!valid} className="w-full text-lg">
					Crear mi earprint
				</Button>
			</form>

			<p className="mt-8 text-sm text-lilac-muted">
				¿No tienes cuenta de Last.fm? Créala y conecta Spotify (o un reproductor
				que haga scrobbling) desde los ajustes de Last.fm. Solo registra lo que
				escuches después de conectarlo.
			</p>
		</main>
	);
}
