# Equipbay — 3D Equipment Rental Yard Operations

Live 3D dashboard for an independent equipment rental yard: every machine in the yard, its status (available / out on rent / reserved / in service / ready for delivery), rentals, deliveries, service, customers, and revenue — at a glance.

![Equipbay 3D equipment rental yard](docs/equipbay.png)


Built with Vite + React + TypeScript + Three.js. All 3D models are procedural (no external assets); operational data is seed/demo data with a live simulation tick.

## Run

```bash
bun install
bun run dev      # http://localhost:3000
bun run build    # production build into dist/
bun run preview  # preview the production build
```

Static site — deploy `dist/` to Cloudflare Pages or any static host.
