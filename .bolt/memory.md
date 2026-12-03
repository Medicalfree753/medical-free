# Project memory

## Product intent & audience

- Korean-language medical symptom checker (문진/증상 체크) web app focused on gastrointestinal / digestive complaints.
- Multi-step guided questionnaire → disease matching results with confidence scores and contextual tags.
- General-public self-triage; risk badges and caution notices (non-diagnostic).
- Backend uses the user's own external Supabase project: an `analyze-symptoms` edge function for AI analysis plus public-data lookups (HLIS/MFDS food/health data, MFDS 일반의약품 실시간 조회), routed through Supabase env config.

## Brand personality & voice

- Clinical, trustworthy, informative tone in Korean.
- Subtitle/explanatory copy under questions clarifies clinical purpose (e.g. "식중독, 장염, 식품 알레르기, 위장 질환 감별에 활용됩니다").
- Inline safety advisories (yellow caution badges for risk foods).

## Visual design & UX direction

- Multi-step wizard with progress bar and step counter (e.g. "5/6 · 음식 섭취").
- Selection UI: card/chip components with example descriptions; multi-select on relevant steps.
- Free-text one-line input fields alongside structured chip selections.
- Color-coded badges: yellow caution/warning; orange tags for selected food items in result cards.
- Result page: disease match cards with confidence scores + "처음부터 다시 문진하기" restart button (also on disease detail page).
- Result header shows inference source label ("AI 추론" vs "내장 DB 추론") — must be correct on first render, not only after navigating to detail and back.
- Disease detail page shows pharmacy OTC (일반의약품) guidance section sourced from MFDS lookups via OTC keywords.
- Fixed bottom ad slot on result and disease detail pages — always visible regardless of scroll; consistent placeholder format so future ad code applies to both pages together.
- All user-facing text must be Korean (including AI-returned matched symptoms); known symptom codes map to Korean labels as fallback.
- Vite + React + JSX + Tailwind CSS; icons from lucide-react; `@/` path alias for imports.

## Decisions, constraints & rationale

- Flow is 6 steps: (1–4 symptom/companion-symptom), Step 5 = recent food intake check, Step 6 = subjective/free-text input.
- 20 diseases in the matching engine; each has a `foods` array for association scoring (empty arrays guarded, e.g. 감기).
- Food selections and free-text food names feed the matching score (e.g. raw fish + abdominal pain/diarrhea raises 식중독/장염 match).
- Supabase migration: switched from Bolt built-in DB to user's external Supabase project via `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`); client reads env vars, no code change needed for connection.
- Edge function uses the external project's secrets `GEMINI_API_KEY`, `HLIS_API_KEY`, `MFDS_API_KEY`.
- Gemini API call uses newer auth spec: `gemini-3.5-flash-lite:generateContent` endpoint, no `?key=` query param; API key sent via `x-goog-api-key` header. Deployed to the external Supabase project.
- Fixed: `resultSource` state timing bug — analysis result and its source are now saved atomically so first render shows correct label (previously "내장DB 추론" showed first, flipping to "AI 추론" after detail-page roundtrip).
- Fixed: English keyword leakage ("throat", "cough") in matched symptoms — edge function now instructs Korean-only responses; frontend also maps known symptom codes to Korean labels. Applies to new analyses only.
- Fixed: OTC drug guidance missing — `otcKeywords` from AI result were dropped in the frontend adapter; now passed through so the detail page performs MFDS OTC lookups (e.g. "제산제", "소화불량").
- Bottom-fixed ad slots are placeholder-only; consistent format shared across result and detail pages for unified future insertion.

## Open questions & assumptions

- Disease matching scoring algorithm details (weights, thresholds) are inferred from implementation; not documented.
- Scope may be limited to digestive/GI conditions; expansion plans unclear.
- No persistence/session-save confirmed; assume single-session, stateless flow.
- Medical accuracy of disease-food associations and disclaimers needs domain expert validation.
- Ad slot integration (network/code) not yet specified.
- Whether AI reliably returns Korean-only keywords in all cases; frontend code-label fallback mitigates but long-tail codes may not all be mapped.