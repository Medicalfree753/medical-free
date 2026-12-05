# Project memory

## Product intent & audience

- Korean-language medical symptom checker (문진/증상 체크) web app focused on gastrointestinal / digestive complaints.
- Multi-step guided questionnaire → disease matching results with confidence scores and contextual tags.
- General-public self-triage; risk badges and caution notices (non-diagnostic).
- Backend uses the user's own external Supabase project: an `analyze-symptoms` edge function for AI analysis plus public-data lookups (심평원 disease codes, MFDS e약은요 OTC drugs), routed through Supabase env config.

## Brand personality & voice

- Clinical, trustworthy, informative tone in Korean.
- Explanatory copy under questions clarifies clinical purpose (e.g. "식중독, 장염, 식품 알레르기, 위장 질환 감별에 활용됩니다").
- Inline safety advisories (yellow caution badges for risk foods).

## Visual design & UX direction

- Multi-step wizard with progress bar and step counter (e.g. "5/6 · 음식 섭취").
- Selection UI: card/chip components with example descriptions; multi-select on relevant steps; free-text one-line inputs alongside chips.
- Color-coded badges: yellow caution/warning; orange tags for selected food items in result cards.
- Result page: disease match cards with confidence scores + "처음부터 다시 문진하기" restart button (also on detail page).
- Result header shows inference source label ("AI 추론" vs "내장 DB 추론") — must be correct on first render.
- Disease detail page: pharmacy OTC (일반의약품) guidance section — now shows real MFDS drug cards (expandable: 효능/복용법/주의사항) since e약은요 API is approved; the "AI 안내만 표시됩니다" fallback notice is effectively obsolete but kept as fallback. Detail header top-right displays real 심평원 standard disease code (KCD).
- "대표적인 증상" renders as compact pill chips in a multi-column grid; user-selected symptoms highlighted dark green + bold (detail page also matches chip Korean labels against AI matched keywords; exact match).
- Fixed bottom ad slot on result and detail pages, always visible, shared placeholder format.
- All user-facing text must be Korean (including AI-returned matched symptoms); known symptom codes map to Korean labels as fallback.
- Vite + React + JSX + Tailwind CSS; icons from lucide-react; `@/` path alias.

## Decisions, constraints & rationale

- Flow is 6 steps: (1–4 symptom/companion), Step 5 recent food intake, Step 6 free-text. 20-disease matching engine with `foods` arrays (empty guarded); food selections and free-text food names feed scoring.
- Supabase via `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`); edge function secrets `GEMINI_API_KEY`, `HLIS_API_KEY`, `MFDS_API_KEY`. Gemini: `gemini-3.5-flash-lite:generateContent`, key via `x-goog-api-key` header. Gemini inference code is off-limits to changes per user.
- Fixed: `resultSource` timing bug; English keyword leakage (Korean-only edge prompt + frontend Korean label fallback); OTC `otcKeywords` passthrough; green highlight on AI results.
- Public-data API hardening (edge function): serviceKey branching; JSON params enforced; XML/parse failures caught; unified `debugError` field.
- **심평원 finalized spec (user-confirmed)**: `getDissNameCodeList1` endpoint, `medTp=2` with `medTp=1` retry on 0 results; item mapping `code: sickCd ?? dissCd`, `name: sickNm ?? dissNm ?? query`. MFDS e약은요 code must never be touched.
- **Drugs route resilience**: `/drugs` route falls back to default query `'통증'` on empty/`'undefined'`/`'null'` `q` — verified live working (HTTP 200, real drug list e.g. 에어신신파스 with 효능/복용법/주의사항), both with and without explicit `q`.
- **e약은요 API now WORKING**: user moved to a new Supabase project where the e약은요 service key is approved; real drug data returns. Previous error 30 issue resolved by this migration, no code change needed.
- Live verification: AI inference working (returns 3 diseases with `diseaseKeyword`/`drugKeyword`; occasional Gemini 503 = transient load, retry resolves); 심평원 KCD lookup working (위염 → K29).
- Frontend detail card query rules: `/kcd?q=` uses `disease.diseaseKeyword || disease.diseaseName`; `/drugs?q=` uses `disease.drugKeyword || disease.otcKeywords?.[0] || disease.diseaseName`.

## Open questions & assumptions

- Disease matching scoring algorithm details (weights, thresholds) inferred from implementation; not documented.
- Scope may be limited to digestive/GI conditions; expansion plans unclear.
- No persistence confirmed; assume single-session, stateless flow.
- Medical accuracy of disease-food associations and disclaimers needs domain expert validation.
- Ad slot integration (network/code) not yet specified.
- AI Korean-only keyword reliability + exact-match synonym gaps for green highlight — awaiting user reports to refine.
- Whether `debugError` diagnostics remain in production responses or get trimmed later.
- Awaiting user confirmation that drug cards render correctly on the detail page in a real 문진 run (assistant asked user to test).
- Intermittent Gemini 503s may look like a frozen UI; possible UX improvement (retry/loading affordance) not yet requested.