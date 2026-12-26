# AeroLink — 2-Minute YouTube Demo Script (0:00–1:55)

**Setup before recording:**
1. Run `node scripts/build_all.mjs` and `node scripts/serve.mjs`.
2. Open `http://127.0.0.1:8080/` (Hub) in Chrome at `1440×900`, plus tabs ready for `:8082` (Airport) and `:8083` (Directory).
3. Have a free Groq API key (`gsk_...`) on your clipboard (never shown on screen or committed).

---

### [0:00 – 0:18] Hook & Scroll-Driven Takeoff (`#sec-takeoff`)
- **Action:** Start at the top of `http://127.0.0.1:8080/`. Hover over `Ask on the way. Land with it.` and click **Take off ↓**.
- **Narration:** *"Travel disruptions split passengers across airlines, airports, and weather feeds. AeroLink unifies 6 independent agentic web origins behind one consent-first passenger hub—with a live Lenis + Canvas takeoff as you scroll into the workspace."*

### [0:18 – 0:32] BYOK Groq Setup & Key Isolation (`#sec-chat`)
- **Action:** Expand **AI model settings** in `#agent-app`, choose **Groq**, paste your `gsk_...` key.
- **Narration:** *"No backend proxy holds our keys. The official `#agent-app` runtime runs directly in the browser with strict BYOK key isolation—your key goes only to the model router, never to partner websites."*

### [0:32 – 1:05] Cross-Site Query + Consent Cards (Cancelled `AL101` + 3-Airline Compare + Gate Conflict)
- **Action:** Click **AL101 Cancelled & Options** (or **Compare All 3 Airlines**), submit, and **approve** the partner consent cards as they appear for `air_a_desk`, `air_b_desk`, `air_c_desk`, and `airport_desk`.
- **Narration:** *"Every cross-origin call pops an explicit consent card showing the exact 140-character request. The Hub compares cancelled AL101 and rebooking AL108 against AirB (`SB204`, `SB212`) and AirC (`MR501` self-transfer), while Airport & Weather flags the live Gate 12 vs. Gate 18 conflict side-by-side with timestamps—never silently picking one."*

### [1:05 – 1:25] Offline Weather Fallback & Hypothetical Diversion (`:8082` + Hub)
- **Action:** Switch briefly to `http://127.0.0.1:8082/`, click **Weather Feed: Online → Offline**, then click **Diversion DEL→JAI** back on the Hub.
- **Narration:** *"When the weather feed goes offline, AeroLink degrades gracefully and never blames weather without an explicit `linked_flight`. Hypothetical diversions like `BOM → DEL / JAI` are always labeled `Hypothetical`—never presented as a confirmed booking."*

### [1:25 – 1:42] Landing Deck & Live 6-Origin Directory (`#sec-landing` + `:8083`)
- **Action:** Click **Prepare to land ↓** to glide the plane onto the Section 3 runway deck, show the 6 online origin pills and provenance legend, and briefly show `http://127.0.0.1:8083/`.
- **Narration:** *"Landing on the Network Deck shows all 6 independent origins—Hub, 3 Airlines, Airport, and the Aviation Directory live-probing every `agent-manifest.json`."*

### [1:42 – 1:55] Official Conformance Proof & Close
- **Action:** Show terminal output of `node scripts/check.mjs` passing across all 6 sites (`Result: PASS`).
- **Narration:** *"All 6 origins build with zero warnings and pass the official `cognizant-ai-labs/agentic-web` conformance checker. Ask on the way. Land with it."*
