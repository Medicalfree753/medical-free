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
- Food selections and free-text food names feed the matching score.
- Supabase: user's external project via `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`); edge function secrets `GEMINI_API_KEY`, `HLIS_API_KEY`, `MFDS_API_KEY`. Gemini call: `gemini-3.5-flash-lite:generateContent`, key via `x-goog-api-key` header.
- Fixed: `resultSource` timing bug — analysis result and its source saved atomically so first render shows correct label.
- Fixed: English keyword leakage — edge function instructs Korean-only responses; frontend maps known symptom codes to Korean labels. Applies to new analyses only.
- Fixed: OTC drug guidance missing — `otcKeywords` from AI result passed through the frontend adapter.
- Fixed: green highlight for selected symptoms on AI results — detail page also matches chip Korean labels against AI result's matched keywords (exact match; synonyms may miss, awaiting user reports to refine).
- Public-data API call hardening (edge function `analyze-symptoms/index.ts`; Gemini inference code untouched per user):
  - serviceKey branching: if secret value already contains `%` (Encoding 키), append as-is; otherwise apply `encodeURIComponent` (Decoding 키). Common helper shared by both APIs.
  - JSON params enforced: HLIS uses `_type=json`, e약은요 uses `type=json`; response starting with `<` (XML) or parse failure is caught without crashing.
  - Failures return a unified `debugError` field (replaces earlier ad-hoc `debug` field) containing HTTP status, API `resultMsg`, error code, and response snippet.
- Public API status (per live test after hardening):
  - e약은요 (MFDS DrbEasyDrugInfoService): code 30 "등록되지 않은 서비스키" — 활용 신청 approval needed on data.go.kr.
  - HLIS disease-code service (`B551182/DissMediaCodeInfoService1`): code 12 "서비스 없음/폐기됨" — deprecated; needs replacement service.
  - Until approved, pharmacy section shows AI guidance only.

## Open questions & assumptions

- Disease matching scoring algorithm details (weights, thresholds) inferred from implementation; not documented.
- Scope may be limited to digestive/GI conditions; expansion plans unclear.
- No persistence/session-save confirmed; assume single-session, stateless flow.
- Medical accuracy of disease-food associations and disclaimers needs domain expert validation.
- Ad slot integration (network/code) not yet specified.
- AI Korean-only keyword reliability + exact-match synonym gaps for green highlight — awaiting user reports to refine.
- Pending user action: data.go.kr 활용 신청 approval for e약은요; HLIS replacement endpoint TBD.
- Whether `debugError` diagnostics will remain in production responses or be trimmed later.