# Flat 601 Gini Sanskruti — Interactive 3D Architectural Visualization

Interactive Three.js architectural walkthrough and interior design configurator for **Mr. Sadanand Gore's Residence (Flat 601, Gini Sanskruti Society, Hadapsar, Pune)**, built from CAD sheet `A0.1`, the builder floor plan, and client consultation notes.

## Quick Start

```bash
npm install
npm run dev
```

Open the local Vite URL printed in the terminal (default `http://localhost:5173`).

### Production Build & Architectural Validation

```bash
npm run validate   # Verifies JSON schema, wall/opening alignment & full doorway walkability
npm run build      # Generates production bundle in dist/
```

## Features

- **Data-Driven 3D Architecture (`public/data/property-layout.json`)**: All walls (`0.18 m`), openings, room boundaries, curved Kids Terrace bay, and furniture coordinates are stored in **meters** and consumed directly by the 3D builder, collision engine, and 2D mini-map.
- **Three Camera Modes**:
  - **Walkthrough (`1`)**: First-person eye-level exploration (`WASD` / Arrow keys + Mouse drag look) with circle-vs-AABB sliding collision detection so you walk cleanly through doorways without passing through walls.
  - **3D Dollhouse (`2`)**: Orbiting cutaway perspective with ceilings automatically hidden.
  - **Floor Plan (`3`)**: Overhead architectural plan view + interactive **2D Mini-Map** with click-to-teleport.
- **Mobile-Friendly Touch Controls**: Virtual left movement joystick + touch-drag look + collapsible Design Studio drawer.
- **Guided Tour & Room Pills**: One-click smooth camera flight to all 11 spaces (Living Room, Meditation & Pooja, Living Terrace with swaying Jhula, Dining, Kitchen, Dry Balcony, Master Bedroom, Master Bath, Kids Bedroom, Kids Terrace, Common Washroom).
- **Interior Design Themes & Client Decision Toggles**:
  - Switch live (without reloading) between *Modern Luxury*, *Minimalist Contemporary*, and *Warm Scandinavian*.
  - Live toggles from the client chat: **Bronze Full-Length Mirror vs Panelized Family Photo Wall** (Master Bedroom), **Smart TV vs Motorized Projector**, **CNC Jali Partition vs Open Flow**, and **Daylight / Golden Sunset / 3000K Evening + Foot Lights**.
- **Built-in Audit & Brief Modal**: View all documented assumptions and architectural inconsistencies directly inside the app (also detailed in [ARCHITECTURAL_ANALYSIS.md](ARCHITECTURAL_ANALYSIS.md)).
