# Contexto: plantillas de Vite para React + TypeScript

## Diferencia entre plantillas

- **TypeScript (`react-ts`)**: React + TS + `@vitejs/plugin-react`. Sin optimización automática; la memoización (`useMemo`, `useCallback`, `React.memo`) se hace a mano.
- **TypeScript + React Compiler**: lo mismo, pero con `babel-plugin-react-compiler` configurado en `vite.config.ts`. Memoiza automáticamente en tiempo de compilación.
- **TypeScript + SWC (`react-swc-ts`)**: compilación más rápida (SWC en vez de Babel), sin React Compiler.

## React Compiler: puntos clave

- Evita escribir `useMemo` / `useCallback` / `memo` manualmente en la mayoría de los casos.
- Requiere seguir las Reglas de React (componentes puros, no mutar props/state). Si un componente las rompe, el compilador simplemente no lo optimiza.
- Diseñado para React 19; en React 17/18 necesita `react-compiler-runtime`.
- Usa Babel → dev server / HMR algo más lento que la variante SWC.

## Decisión / preferencias

- Proyecto nuevo con React 19 → usar la plantilla con React Compiler.
- No agregar `useMemo`/`useCallback`/`memo` manuales salvo que haya una razón medida.
- Escribir componentes que respeten las Reglas de React para que el compilador pueda optimizarlos.

## Activar el compilador en un proyecto `react-ts` existente

```bash
npm install -D babel-plugin-react-compiler
```

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
	plugins: [
		react({
			babel: {
				plugins: ['babel-plugin-react-compiler'],
			},
		}),
	],
});
```
