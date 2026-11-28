# Google Flow / Veo Walkthrough Video Production Guide

All four photorealistic architectural keyframes are saved in `marketing-renders/`. Upload each image as the **Start Frame (`Frames to Video`)** inside **Google Flow** (`labs.google/fx/tools/flow`) so Flow animates smooth architectural camera motion while preserving the exact Flat 601 Gini Sanskruti floor plan and bespoke client furniture.

*(Note: `marketing-renders/ref-03-dining.png` is also included as an exact Three.js geometry snapshot if you want to generate additional angle variations in Nano Banana inside Flow.)*

---

## Shot 1 — Living Room, Terrace & Pooja Meditation Space
- **Keyframe Image:** `marketing-renders/01-living-pooja-walkthrough.jpg`
- **Recommended Flow Settings:** `Frames to Video` · `Veo 3.1 Quality` · `16:9` · `8 seconds`
- **Flow Camera Prompt:**
  > Smooth architectural gimbal dolly-in at eye level moving gently forward from the sunlit French terrace doors toward the walnut Pooja mandir and living lounge. Warm afternoon sunlight glides across the cream marble floor, sheer linen curtains sway softly in the breeze, and warm 3000K cove and under-furniture foot lights glow steadily. Photorealistic real estate cinema, 24mm lens, steady motion, no flickering or morphing geometry.

---

## Shot 2 — Master Bedroom Suite, Window Seating & Bronze Mirror
- **Keyframe Image:** `marketing-renders/02-master-bedroom-suite.jpg`
- **Recommended Flow Settings:** `Frames to Video` · `Veo 3.1 Quality` · `16:9` · `8 seconds`
- **Flow Camera Prompt:**
  > Slow, steady architectural pan-and-glide from the bedroom doorway toward the cushioned 1.80m bay window seat and king bed. Soft Pune daylight filters past the Roman blind onto warm oak planks while the champagne-taupe wardrobe brass pulls, backlit display niche, and bronze mirror halo catch subtle specular reflections. Luxury interior walkthrough cinematography, smooth stabilization.

---

## Shot 3 — Dining Area & Fluted-Glass Modular Kitchen
- **Keyframe Image:** `marketing-renders/03-dining-kitchen-vista.jpg`
- **3D Layout Reference Snapshot:** `marketing-renders/ref-03-dining.png`
- **Recommended Flow Settings:** `Frames to Video` · `Veo 3.1 Quality` · `16:9` · `8 seconds`
- **Flow Camera Prompt:**
  > Smooth eye-level Steadicam push-in gliding past the 4-seater travertine dining table and linear brass pendant chandelier through the portal archway into the L-shaped modular kitchen. Crisp natural light from the dining window and warm under-cabinet LED strips reflect gently off the fluted tinted glass upper shutters and white quartz countertop. Photorealistic architectural presentation.

---

## Shot 4 — Kids / Guest Bedroom & Curved Terrace
- **Keyframe Image:** `marketing-renders/04-kids-bedroom-terrace.jpg`
- **Recommended Flow Settings:** `Frames to Video` · `Veo 3.1 Quality` · `16:9` · `8 seconds`
- **Flow Camera Prompt:**
  > Gentle architectural camera pan moving from the oak bunk bed and adjustable study desk with white back-painted glass toward the open white French grid doors and sunlit curved terracotta balcony. Sunlight illuminates the potted greenery and patterned floor tiles with soft curtain movement. Real estate marketing video, steady camera, natural lighting.

---

## Live 3D App Export Options (`http://localhost:5173/`)
1. **1-Click Full Tour Video:** Click **`Record Video`** in the top bar to automatically glide through all 11 spaces and download `Flat-601-<theme>-Walkthrough.webm`.
2. **1-Click Clean Snapshots:** Click **`Snapshot PNG`** for any room, theme (*Modern Luxury*, *Minimalist Contemporary*, *Warm Scandinavian*), or lighting mode (*Daylight*, *Sunset*, *Evening 3000K + Foot Lights*).
3. **Clean URL Capture Mode:** Append `?room=<room_id>&clean=1` (for example `?room=master_bedroom&clean=1`) to hide all HUD overlays for clean marketing captures.
