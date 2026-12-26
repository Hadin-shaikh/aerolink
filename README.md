# AeroLink — Open Agentic Web Passenger Mesh

**Ask on the way. Land with it.**

AeroLink is a 6-origin Open Agentic Web showcase built on [`cognizant-ai-labs/agentic-web`](https://github.com/cognizant-ai-labs/agentic-web) (`nsdeploy` / `#agent-app` runtime + Action Bridge). A single passenger hub coordinates **three independent airlines**, an **airport & weather desk**, and a **live aviation agent directory**—with explicit user consent cards, strict BYOK key isolation, and full synthetic-data provenance.

---

## Architecture (6 Independent Local Origins)

```text
                    +-----------------------------------+
                    |   AeroLink Hub (:8080)            |
                    |   aerolink_hub (hub_front)        |
                    |   3-Square Lenis + Sky Canvas UI  |
                    +-----------------+-----------------+
                                      |
          Consent-Gated Action Bridge | (closed peer_policy + allowed_peers)
     +----------------+---------------+---------------+----------------+
     |                |               |               |                |
     v                v               v               v                v
+----------+    +----------+    +----------+    +------------+   +-----------+
| AirA     |    | AirB     |    | AirC     |    | Airport &  |   | Aviation  |
| :8081    |    | :8084    |    | :8085    |    | Weather    |   | Directory |
| air_a_   |    | air_b_   |    | air_c_   |    | :8082      |   | :8083     |
| desk     |    | desk     |    | desk     |    | airport_   |   | aviation_ |
+----------+    +----------+    +----------+    | desk       |   | directory |
                                                +------------+   +-----------+
```

| Port | Origin Folder | Network | Role & Key Capabilities |
|---|---|---|---|
| `8080` | `hub/` | `aerolink_hub` | 3-section vertical scroll Hub (`Takeoff` → `In-Flight Chat` → `Landing`) + `#agent-app` |
| `8081` | `airline_a/` | `air_a_desk` | **AirA (AeroVayu)**: Cancelled `AL101`, rebooking `AL108`, connection `AL220` (`MCT 60m`), baggage |
| `8084` | `airline_b/` | `air_b_desk` | **AirB (SkyBridge Air)**: `BOM→DEL` (`SB204`, `SB212`), `BOM→JAI` (`SB305`), `DEL→BLR` (`SB410`), 18m wallet credit |
| `8085` | `airline_c/` | `air_c_desk` | **AirC (Meridian Regional)**: `MR501` / `MR518` self-transfer, hotel/meal notes, `cargo_supported: false`, stale `MR999` |
| `8082` | `airport/` | `airport_desk` | Gate conflict (`Gate 18` airport vs `Gate 12` airline), `Online/Offline` weather toggle, BOM wheelchair privacy categories, hypothetical `BOM → DEL / JAI` diversion |
| `8083` | `directory/` | `aviation_directory` | Live-fetches `agent-manifest.json` from all 6 origins via `sites-registry.json` (`list_networks`) |

---

## Quick Start (Local)

```powershell
# 1. (Optional) Regenerate fresh time-varying synthetic datasets
node scripts/generate_data.mjs

# 2. Build all 6 agentified sites into dist/
node scripts/build_all.mjs

# 3. Serve all 6 independent origins (ports 8080-8085)
node scripts/serve.mjs
```

Open **http://127.0.0.1:8080/** in Chrome/Edge.

### Using a Free Groq BYOK Key
1. Scroll to Section 2 (**In-Flight Workspace**) on `http://127.0.0.1:8080/`.
2. Expand **AI model settings** inside `#agent-app`.
3. Select **Groq** and paste your `gsk_...` API key (stored only in browser memory/settings; never written to the repo or sent to partner sites).
4. Click any **Flagship Scenario** button (e.g. `AL101 Cancelled & Options`, `Compare All 3 Airlines`, `AL108 Gate Conflict & Weather`).

---

## Synthetic Data Provenance

Every record returned by site actions and bridge actions carries:

| Field | Values / Format | Purpose |
|---|---|---|
| `synthetic` | `true` | Marks all schedules, fares, gates, and weather as synthetic demo data |
| `source` | `air_a_desk`, `air_b_desk`, `air_c_desk`, `airport_desk`, `aviation_directory`, `aerolink_hub` | Identifies the authoring origin |
| `updated_at` | ISO-8601 timestamp | Enables staleness detection (e.g. `MR999` >18h stale record) |
| `verification_status` | `Confirmed`, `Provider-reported`, `Unverified`, `Hypothetical`, `Simulated` | Prevents overclaiming; surfaces gate conflicts and illustrative diversions |

---

## Conformance Proof (`check_site.mjs`)

While `node scripts/serve.mjs` is running, verify any or all 6 origins against the official `cognizant-ai-labs/agentic-web` Stage 1 conformance checker:

```powershell
node scripts/check.mjs hub
node scripts/check.mjs airline_a
node scripts/check.mjs airline_b
node scripts/check.mjs airline_c
node scripts/check.mjs airport
node scripts/check.mjs directory
```

All 6 sites build cleanly with **0 warnings / 0 errors** and pass Stage 1 checks (`S1`, `M1–M5`, `L1`, `N1–N12`, `F1`, `R1`, `P1`, `P3`, `P5` partner consent, `P6` key isolation).
