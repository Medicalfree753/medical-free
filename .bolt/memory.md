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
- Disease detail page: pharmacy OTC (일반의약품) guidance section; shows AI-only notice when e약은요 API unavailable. Detail header top-right displays real 심평원 standard disease code (KCD).
- "대표적인 증상" renders as compact pill chips in a multi-column grid; user-selected symptoms highlighted dark green + bold (detail page also matches chip Korean labels against AI matched keywords; exact match).
- Fixed bottom ad slot on result and detail pages, always visible, shared placeholder format.
- All user-facing text must be Korean (including AI-returned matched symptoms); known symptom codes map to Korean labels as fallback.
- Vite + React + JSX + Tailwind CSS; icons from lucide-react; `@/` path alias.

## Decisions, constraints & rationale

- Flow is 6 steps: (1–4 symptom/companion), Step 5 recent food intake, Step 6 free-text. 20-disease matching engine with `foods` arrays (empty guarded); food selections and free-text food names feed scoring.
- Supabase via `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`); edge function secrets `GEMINI_API_KEY`, `HLIS_API_KEY`, `MFDS_API_KEY`. Gemini: `gemini-3.5-flash-lite:generateContent`, key via `x-goog-api-key` header. Gemini inference code is off-limits to changes per user.
- Fixed: `resultSource` timing bug (result + source saved atomically); English keyword leakage (Korean-only edge prompt + frontend Korean label fallback); OTC `otcKeywords` passthrough; green highlight on AI results.
- Public-data API hardening (edge function): serviceKey branching — if secret contains `%` append as-is, else `encodeURIComponent`; JSON params enforced (`_type=json` / `type=json`); XML/parse failures caught; unified `debugError` field (status, resultMsg, code, snippet).
- **심평원 finalized spec (user-confirmed)**: URL `https://apis.data.go.kr/B551182/diseaseInfoService1/getDissNameCodeList1`; params `serviceKey=${encodeServiceKey(serviceKey)}&numOfRows=5&pageNo=1&sickType=1&medTp=2&diseaseType=SICK_NM&searchText=${encodeURIComponent(query)}&_type=json`; on 0 results retry with `medTp=1`. Response items map `code: String(first.sickCd ?? first.dissCd ?? '')`, `name: String(first.sickNm ?? first.dissNm ?? query)`. MFDS e약은요 code must never be touched.
- **Drugs route resilience (user-requested via Gemini consult, applied)**: `/drugs` route no longer 400s on empty/`'undefined'`/`'null'` `q` — falls back to default query `'통증'` (기본 상비약 조회).
- Live verification (assistant-tested): AI inference working (returns 3 diseases with `diseaseKeyword`/`drugKeyword`; occasional 503 = transient server load, retry resolves), 심평원 KCD lookup working (위염 → K29). e약은요 still error 30 "등록되지 않은 서비스키" — caused by data.go.kr 활용신청 not approved (per portal docs), not a code issue. Until approval, pharmacy section shows AI guidance only.
- Frontend detail card query rules: `/kcd?q=` uses `disease.diseaseKeyword || disease.diseaseName`; `/drugs?q=` uses `disease.drugKeyword || disease.otcKeywords?.[0] || disease.diseaseName` (confirmed already compliant).

## Open questions & assumptions

- Disease matching scoring algorithm details (weights, thresholds) inferred from implementation; not documented.
- Scope may be limited to digestive/GI conditions; expansion plans unclear.
- No persistence confirmed; assume single-session, stateless flow.
- Medical accuracy of disease-food associations and disclaimers needs domain expert validation.
- Ad slot integration (network/code) not yet specified.
- AI Korean-only keyword reliability + exact-match synonym gaps for green highlight — awaiting user reports to refine.
- Pending user action: data.go.kr 활용신청 approval for e약은요 (심의-type service; may require dev-stage auto-approval + 운영단계 심의). Once approved, drug list auto-displays with no code change; check 마이페이지 approval status.
- Whether `debugError` diagnostics remain in production responses or get trimmed later.