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
- Result header shows inference source label ("AI 추론" vs "내장 DB 추론") — must be correct on first render.
- Disease detail page shows pharmacy OTC (일반의약품) guidance section sourced from MFDS lookups via OTC keywords; shows AI-only notice when API fails.
- Disease detail "대표적인 증상" renders as compact pill-shaped chips in a multi-column grid; user-selected symptoms highlighted with dark green background + bold text.
- Fixed bottom ad slot on result and disease detail pages — always visible regardless of scroll; consistent placeholder format shared by both pages.
- All user-facing text must be Korean (including AI-returned matched symptoms); known symptom codes map to Korean labels as fallback.
- Vite + React + JSX + Tailwind CSS; icons from lucide-react; `@/` path alias for imports.

## Decisions, constraints & rationale

- Flow is 6 steps: (1–4 symptom/companion-symptom), Step 5 = recent food intake check, Step 6 = subjective/free-text input.
- 20 diseases in the matching engine; each has a `foods` array for association scoring (empty arrays guarded, e.g. 감기).
- Food selections and free-text food names feed the matching score (e.g. raw fish + abdominal pain/diarrhea raises 식중독/장염 match).
- Supabase migration: switched to user's external Supabase project via `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`); edge function uses secrets `GEMINI_API_KEY`, `HLIS_API_KEY`, `MFDS_API_KEY`.
- Gemini API call: `gemini-3.5-flash-lite:generateContent` endpoint, API key via `x-goog-api-key` header (no `?key=` param). Deployed to the external Supabase project.
- Fixed: `resultSource` timing bug — analysis result and its source saved atomically so first render shows correct label.
- Fixed: English keyword leakage — edge function instructs Korean-only responses; frontend maps known symptom codes to Korean labels. Applies to new analyses only.
- Fixed: OTC drug guidance missing — `otcKeywords` from AI result passed through the frontend adapter so the detail page performs MFDS OTC lookups.
- Fixed: green highlight for selected symptoms not appearing on AI results — detail page only read built-in-DB selected-symptom state and ignored AI result's matched keywords; now it also matches chip Korean labels against the AI result's matched keywords so highlights render for both AI 추론 and 내장 DB 추론 paths. Caveat: if AI returns a synonym not exactly matching a label, that chip stays gray; user may report cases to refine matching rules.
- Public API status (error logging exposed in edge function response):
  - e약은요 (MFDS DrbEasyDrugInfoService): key registered but returns "등록되지 않은 서비스키" (code 30) — 활용 신청 not approved on data.go.kr; same key reusable after approval.
  - HLIS disease-code service (`B551182/DissMediaCodeInfoService1`): returns "서비스 없음/폐기됨" (code 12) — deprecated or URL changed; needs replacement service.
  - Until approved, UI shows AI guidance only in the pharmacy section.
- Bottom-fixed ad slots are placeholder-only; consistent format shared across result and detail pages.

## Open questions & assumptions

- Disease matching scoring algorithm details (weights, thresholds) inferred from implementation; not documented.
- Scope may be limited to digestive/GI conditions; expansion plans unclear.
- No persistence/session-save confirmed; assume single-session, stateless flow.
- Medical accuracy of disease-food associations and disclaimers needs domain expert validation.
- Ad slot integration (network/code) not yet specified.
- Whether AI reliably returns Korean-only keywords in all cases; frontend code-label fallback mitigates but long-tail codes may not all be mapped. Also: AI keyword↔label matching for green highlight is exact-match; synonyms may miss — awaiting user reports to refine.
- Pending user action: data.go.kr API 활용 신청 approval for e약은요; HLIS replacement endpoint TBD.