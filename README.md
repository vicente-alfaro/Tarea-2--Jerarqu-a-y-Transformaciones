# Three.js — Jerarquías 3D articuladas

Proyecto con tres escenas en Three.js para practicar transformaciones encadenadas y jerarquías 3D.

## Ejecutar

```bash
npm install
npm run dev
```

## Escenas incluidas

### A — Brazo robótico articulado

Jerarquía:

```text
base -> hombro -> codo -> muñeca -> dedo izquierdo
                              -> dedo derecho
```

Cumple:

- Al menos 5 eslabones en cadena.
- Cada articulación rota en su eje local.
- Controles con GUI para cada articulación.
- Controles por teclado:
  - `Q / E`: base
  - `W / S`: hombro
  - `A / D`: codo
  - `R / F`: muñeca
  - `Z / X`: dedos
- Animación automática con ciclo suave.

### B — Sistema solar

Jerarquía:

```text
sol -> planeta 1 -> luna
sol -> planeta 2 -> luna 1 -> luna 2
sol -> planeta 3 -> luna 1 -> luna 2
```

Cumple:

- Sol más grande que los planetas.
- 3 planetas.
- 1 o 2 lunas por planeta.
- Cada planeta orbita al sol.
- Cada luna orbita a su planeta.
- Velocidades distintas de órbita y rotación.
- Control de velocidad global con GUI.

### C — Criatura articulada

Criatura: mantarraya mecánica.

Jerarquía de nodos:

```text
cuerpo
├── cabeza
├── ala izquierda
├── ala derecha
├── cola base
│   └── cola media
│       └── punta de cola
└── aleta dorsal
```

Cumple:

- Más de 6 nodos.
- Animación cíclica con `Math.sin(t)`.
- Amplitudes y fases distintas por parte.
- Movimiento continuo tipo nado/vuelo.

## Tecnologías

- Three.js
- Vite
- lil-gui
- JavaScript
