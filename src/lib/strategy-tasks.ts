export type Task={id:string;en:string;ko:string;start:number;end:number;done:boolean;kind:string;sourceUrl?:string;channels?:string[];steps?:string[];stepsKo?:string[];status?:"planned"|"active"|"approval"|"waiting";progressDay?:number;phase?:number;milestones?:{day:number;en:string;ko:string}[];dependsOn?:string[];repeatEvery?:number;workDays?:number};
export const roadmapPhases:string[][]=[
  [
    "Foundation",
    "초기 세팅"
  ],
  [
    "Activation",
    "온보딩과 활성화"
  ],
  [
    "Adoption & retention",
    "도입 확대와 유지"
  ],
  [
    "Growth operations",
    "성과 관리"
  ]
];
export const initial:Task[]=[
  {
    "id": "product-preview",
    "phase": 0,
    "start": 1,
    "end": 1,
    "kind": "research",
    "en": "Walk through every Central module",
    "ko": "Central 전 모듈 직접 훑어보기",
    "channels": [
      "product",
      "docs"
    ],
    "steps": [
      "Sign in and click through Receptionist, Chat, CRM.",
      "Log one open question per screen in a shared doc."
    ],
    "stepsKo": [
      "Receptionist, Chat, CRM 화면을 직접 눌러 본다.",
      "화면마다 궁금한 점을 문서에 하나씩 적는다."
    ],
    "status": "planned",
    "done": true
  },
  {
    "id": "module-map",
    "phase": 0,
    "start": 2,
    "end": 7,
    "kind": "research",
    "en": "Map every module and its gaps",
    "ko": "전체 모듈 구조와 빈틈 정리",
    "channels": [
      "product",
      "docs"
    ],
    "steps": [
      "Chart the dashboard, features and module links.",
      "Mark missing connections and inconsistencies."
    ],
    "stepsKo": [
      "대시보드부터 모듈 연결 구조까지 한 장에 그린다.",
      "빠진 연결과 어긋나는 부분을 표시해 둔다."
    ],
    "status": "planned",
    "done": false,
    "dependsOn": [
      "product-preview"
    ]
  },
  {
    "id": "activation-baseline",
    "phase": 0,
    "start": 2,
    "end": 8,
    "kind": "analytics",
    "en": "Baseline onboarding drop-off",
    "ko": "온보딩 이탈 기준선 측정",
    "channels": [
      "analytics",
      "product"
    ],
    "steps": [
      "Measure step-by-step drop-off from signup to first call.",
      "Save the baseline view for weekly comparison."
    ],
    "stepsKo": [
      "가입부터 첫 통화까지 단계별 이탈률을 뽑는다.",
      "주간 비교용 기준 화면을 저장한다."
    ],
    "status": "planned",
    "done": false,
    "dependsOn": [
      "product-preview"
    ],
    "repeatEvery": 7
  },
  {
    "id": "onboarding-prd",
    "phase": 1,
    "start": 8,
    "end": 17,
    "kind": "documentation",
    "en": "Write the onboarding PRD",
    "ko": "온보딩 PRD 작성",
    "channels": [
      "docs",
      "product"
    ],
    "steps": [
      "Draft one PRD for a simpler first-run flow.",
      "Turn it into scoped tickets for design and engineering."
    ],
    "stepsKo": [
      "첫 실행 흐름을 단순화하는 PRD 한 장을 쓴다.",
      "디자인과 개발이 바로 볼 티켓으로 쪼갠다."
    ],
    "status": "planned",
    "done": false,
    "dependsOn": [
      "module-map",
      "activation-baseline"
    ]
  },
  {
    "id": "spec-audit",
    "phase": 0,
    "start": 11,
    "end": 18,
    "kind": "planning",
    "en": "Audit specs against staging and prod",
    "ko": "스펙과 스테이징·프로덕션 대조",
    "channels": [
      "slack",
      "github"
    ],
    "steps": [
      "Compare each spec with staging and production behavior.",
      "File every gap or regression as a ticket."
    ],
    "stepsKo": [
      "명세와 스테이징·프로덕션 동작을 하나씩 맞춰 본다.",
      "빠진 점과 회귀는 티켓으로 올린다."
    ],
    "status": "planned",
    "done": false,
    "dependsOn": [
      "module-map"
    ]
  },
  {
    "id": "setup-checklist",
    "phase": 1,
    "start": 14,
    "end": 24,
    "kind": "building",
    "en": "Build the first-run setup checklist",
    "ko": "첫 실행 세팅 체크리스트 구축",
    "channels": [
      "product",
      "docs"
    ],
    "steps": [
      "Design a guided checklist from website to first call.",
      "Ship it behind a flag for new accounts."
    ],
    "stepsKo": [
      "웹사이트 등록부터 첫 통화까지 안내 체크리스트를 만든다.",
      "신규 계정 대상 플래그 뒤에 먼저 배포한다."
    ],
    "status": "planned",
    "done": false,
    "dependsOn": [
      "onboarding-prd"
    ]
  },
  {
    "id": "training-flow-test",
    "phase": 1,
    "start": 14,
    "end": 24,
    "kind": "testing",
    "en": "Test website-to-agent training flow",
    "ko": "웹사이트 학습 흐름 테스트",
    "channels": [
      "product"
    ],
    "steps": [
      "Run twenty test sites through agent training.",
      "Sort failures by cause and rank the top three fixes."
    ],
    "stepsKo": [
      "테스트 사이트 20개로 학습을 돌려 본다.",
      "실패 원인을 묶어 고칠 순서 셋을 정한다."
    ],
    "status": "planned",
    "done": false,
    "dependsOn": [
      "module-map"
    ]
  },
  {
    "id": "onboarding-events",
    "phase": 1,
    "start": 10,
    "end": 19,
    "kind": "analytics",
    "en": "Instrument onboarding events",
    "ko": "온보딩 이벤트 계측 심기",
    "channels": [
      "analytics",
      "product"
    ],
    "steps": [
      "Add events for signup, training and first call.",
      "Check the funnel dashboard matches the baseline."
    ],
    "stepsKo": [
      "가입, 학습, 첫 통화 이벤트를 심는다.",
      "퍼널 화면이 기준선과 맞는지 확인한다."
    ],
    "status": "planned",
    "done": false,
    "dependsOn": [
      "activation-baseline",
      "onboarding-prd"
    ]
  },
  {
    "id": "aha-moment-video",
    "phase": 1,
    "start": 20,
    "end": 32,
    "kind": "video",
    "en": "Script the first-call demo video",
    "ko": "첫 통화 데모 영상 기획",
    "channels": [
      "youtube",
      "product"
    ],
    "steps": [
      "Write a sixty-second script of a call booked by AI.",
      "Storyboard three shots for the onboarding page."
    ],
    "stepsKo": [
      "AI가 통화를 예약까지 끝내는 60초 대본을 쓴다.",
      "온보딩 페이지용 장면 셋을 콘티로 잡는다."
    ],
    "status": "planned",
    "done": false,
    "dependsOn": [
      "module-map"
    ]
  },
  {
    "id": "pricing-page-copy",
    "phase": 2,
    "start": 20,
    "end": 36,
    "kind": "conversion",
    "en": "Tighten product page messaging",
    "ko": "제품 페이지 메시지 정리",
    "channels": [
      "analytics"
    ],
    "steps": [
      "Rewrite three module sections in plain buyer language.",
      "Link each section to the matching onboarding step."
    ],
    "stepsKo": [
      "모듈 세 곳의 소개 문구를 쉬운 말로 다시 쓴다.",
      "각 문단을 해당 온보딩 단계와 연결한다."
    ],
    "status": "planned",
    "done": false,
    "dependsOn": [
      "module-map",
      "spec-audit"
    ]
  },
  {
    "id": "weekly-funnel-review",
    "phase": 3,
    "start": 15,
    "end": 90,
    "kind": "monitoring",
    "en": "Run the weekly onboarding review",
    "ko": "주간 온보딩 리뷰 운영",
    "channels": [
      "analytics",
      "slack"
    ],
    "steps": [
      "Review the onboarding funnel every Monday.",
      "Log one decision and one owner per drop-off."
    ],
    "stepsKo": [
      "매주 월요일 온보딩 퍼널을 팀과 함께 본다.",
      "이탈 지점마다 결정 하나와 담당자 하나를 남긴다."
    ],
    "status": "planned",
    "done": false,
    "dependsOn": [
      "onboarding-events"
    ],
    "repeatEvery": 7
  },
  {
    "id": "inapp-tour-experiment",
    "phase": 2,
    "start": 21,
    "end": 40,
    "kind": "experiment",
    "en": "Test an in-app tour on signup",
    "ko": "신규 가입 인앱 투어 실험",
    "channels": [
      "analytics"
    ],
    "steps": [
      "Split new accounts into tour and no-tour arms.",
      "Compare first-call activation after two weeks."
    ],
    "stepsKo": [
      "신규 계정을 투어군과 대조군으로 나눈다.",
      "2주 뒤 첫 통화 전환율을 비교한다."
    ],
    "status": "planned",
    "done": false,
    "dependsOn": [
      "onboarding-events",
      "setup-checklist"
    ]
  },
  {
    "id": "activation-email-loop",
    "phase": 2,
    "start": 24,
    "end": 45,
    "kind": "campaign",
    "en": "Set up the activation email loop",
    "ko": "활성화 이메일 루프 세팅",
    "channels": [
      "gmail"
    ],
    "steps": [
      "Send three nudges from signup to first trained agent.",
      "Stop the loop as soon as a call is answered."
    ],
    "stepsKo": [
      "가입부터 첫 학습까지 넛지 메일 세 통을 보낸다.",
      "첫 통화가 응대되면 루프를 멈춘다."
    ],
    "status": "planned",
    "done": false,
    "dependsOn": [
      "onboarding-events"
    ]
  },
  {
    "id": "crm-handoff-test",
    "phase": 2,
    "start": 30,
    "end": 46,
    "kind": "testing",
    "en": "Test call-to-CRM handoff end to end",
    "ko": "통화에서 CRM까지 넘김 테스트",
    "channels": [
      "product"
    ],
    "steps": [
      "Place real test calls and open every CRM record.",
      "Flag any field that arrives empty or wrong."
    ],
    "stepsKo": [
      "실제 테스트 통화를 걸고 CRM 기록을 열어 본다.",
      "비어 있거나 틀린 항목을 표시한다."
    ],
    "status": "planned",
    "done": false,
    "dependsOn": [
      "spec-audit",
      "setup-checklist"
    ]
  },
  {
    "id": "power-user-seeding",
    "phase": 3,
    "start": 30,
    "end": 52,
    "kind": "seeding",
    "en": "Recruit ten Central power users",
    "ko": "Central 파워유저 10명 모집",
    "channels": [
      "discord",
      "gmail"
    ],
    "steps": [
      "Invite ten active customers into a feedback circle.",
      "Run five short sessions on their favourite shortcuts."
    ],
    "stepsKo": [
      "활발한 고객 열 명을 피드백 모임에 초대한다.",
      "자주 쓰는 기능을 주제로 짧은 대화 다섯 번을 연다."
    ],
    "status": "planned",
    "done": false,
    "dependsOn": [
      "module-map"
    ]
  },
  {
    "id": "module-adoption-nudge",
    "phase": 2,
    "start": 36,
    "end": 58,
    "kind": "growth",
    "en": "Nudge second-module adoption",
    "ko": "두 번째 모듈 도입 유도",
    "channels": [
      "product",
      "analytics"
    ],
    "steps": [
      "Prompt accounts to try a second module after first value.",
      "Measure two-module usage against the holdout."
    ],
    "stepsKo": [
      "첫 성과 뒤에 두 번째 모듈을 쓰도록 안내한다.",
      "두 모듈 사용률을 대조군과 비교한다."
    ],
    "status": "planned",
    "done": false,
    "dependsOn": [
      "inapp-tour-experiment",
      "onboarding-events"
    ]
  },
  {
    "id": "customer-interviews",
    "phase": 0,
    "start": 24,
    "end": 40,
    "kind": "research",
    "en": "Interview ten onboarding drop-offs",
    "ko": "온보딩 이탈 고객 인터뷰",
    "channels": [
      "gmail",
      "docs"
    ],
    "steps": [
      "Ask ten stalled accounts where the flow lost them.",
      "Code answers into the top friction themes."
    ],
    "stepsKo": [
      "멈춘 계정 열 곳에 어디서 막혔는지 묻는다.",
      "답변을 마찰 주제로 묶어 정리한다."
    ],
    "status": "planned",
    "done": false,
    "dependsOn": [
      "module-map"
    ]
  },
  {
    "id": "quarterly-roadmap",
    "phase": 3,
    "start": 68,
    "end": 88,
    "kind": "planning",
    "en": "Present the next-quarter roadmap",
    "ko": "다음 분기 로드맵 발표",
    "channels": [
      "docs",
      "slack"
    ],
    "steps": [
      "Turn ninety-day findings into a ranked roadmap review.",
      "Get top five bets signed off by CPO and engineering."
    ],
    "stepsKo": [
      "90일 결과를 다음 분기 우선순위로 정리한다.",
      "상위 다섯 개 과제를 CPO와 개발 리드에게 승인받는다."
    ],
    "status": "planned",
    "done": false,
    "dependsOn": [
      "weekly-funnel-review",
      "customer-interviews",
      "module-adoption-nudge"
    ]
  }
];

const roadmapVersion = "20261222-wing-v1";

/** Reads the saved plan only when it belongs to this roadmap revision; otherwise restores the generated defaults. */
export function readStoredStrategyTasks(): Task[] {
  try {
    const key = 'wing-growth-strategy-v1';
    const revisionKey = 'wing-growth-strategy-revision';
    const raw = localStorage.getItem(key);
    if (raw && localStorage.getItem(revisionKey) === roadmapVersion) {
      const saved: Task[] = JSON.parse(raw);
      if (Array.isArray(saved) && saved.every(task => task && typeof task.id === 'string' &&
        typeof task.en === 'string' && Number.isFinite(task.start) && Number.isFinite(task.end))) return saved;
    }
    localStorage.setItem(key, JSON.stringify(initial));
    localStorage.setItem(revisionKey, roadmapVersion);
  } catch { /* Use defaults if the saved plan is unreadable. */ }
  return initial;
}

export const planDetails:Record<string,{priority:string;evidence:string;evidenceKo:string;hypothesis:string;hypothesisKo:string;brief:string;briefKo:string;kpi:string;kpiKo:string;gate:string;gateKo:string;url:string}>=
{
  "product-preview": {
    "priority": "",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "Sign in to Central and tour Receptionist, Chat, CRM and the Wing Workspace app as a new user would. This is the day-one orientation and the base for every later task.",
    "briefKo": "Central에 로그인해 Receptionist, Chat, CRM, Wing Workspace 앱을 신규 사용자처럼 직접 써 봅니다. 이후 모든 작업의 출발점이 되는 1일차 오리엔테이션입니다.",
    "kpi": "Every module visited and at least ten open questions logged",
    "kpiKo": "전 모듈 방문, 궁금한 점 10개 이상 기록",
    "gate": "",
    "gateKo": "",
    "url": "/"
  },
  "module-map": {
    "priority": "P0",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "Build the full product surface map the posting asks for: dashboard, every feature, and how modules connect. Mark gaps, inconsistencies and uncaptured connections as you go.",
    "briefKo": "공고가 요구하는 제품 전체 지도를 만듭니다. 대시보드, 모든 기능, 모듈 간 연결을 한 장에 정리하고 빈틈과 불일치, 빠진 연결을 표시합니다.",
    "kpi": "One reviewed module map covering dashboard, every feature and cross-module links",
    "kpiKo": "대시보드·전 기능·모듈 연결을 담은 지도 1장 리뷰 완료",
    "gate": "Shared with design and engineering lead before onboarding work starts",
    "gateKo": "온보딩 작업 착수 전 디자인·개발 리드 공유",
    "url": "/"
  },
  "activation-baseline": {
    "priority": "P0",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "Pull the current signup-to-first-call funnel step by step so every later onboarding change has a before number. Save the view so the weekly review compares like with like.",
    "briefKo": "가입부터 첫 통화까지 현재 퍼널을 단계별로 뽑아 이후 온보딩 개선의 비교 기준을 만듭니다. 주간 리뷰에서 같은 기준으로 비교할 수 있게 화면을 저장합니다.",
    "kpi": "Step-by-step conversion baseline for signup, business setup, training and first live call",
    "kpiKo": "가입·사업정보·학습·첫 통화 단계별 전환율 기준선 확보",
    "gate": "",
    "gateKo": "",
    "url": "/"
  },
  "onboarding-prd": {
    "priority": "P0",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "Write one PRD for a simpler first-run onboarding that drives higher conversion and lower drop-offs. Keep scope small enough to ship with minimal review.",
    "briefKo": "전환을 높이고 이탈을 줄이는 더 단순한 첫 실행 온보딩 PRD를 한 장 씁니다. 최소한의 리뷰로 배포 가능한 범위로 좁게 잡습니다.",
    "kpi": "PRD approved and split into scoped tickets for design and engineering",
    "kpiKo": "PRD 승인 및 디자인·개발 티켓 분할 완료",
    "gate": "Reviewed with design and engineering in one design review",
    "gateKo": "디자인 리뷰에서 디자인·개발과 1회 검토",
    "url": "/"
  },
  "spec-audit": {
    "priority": "P1",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "Cross-reference spec vs staging vs production state to catch gaps and regressions, exactly as the posting describes. Every mismatch becomes a ticket with reproduction steps.",
    "briefKo": "공고 표현대로 스펙과 스테이징, 프로덕션 상태를 대조해 빈틈과 회귀를 잡습니다. 어긋난 항목은 재현 절차와 함께 티켓으로 올립니다.",
    "kpi": "Gap and regression list filed as tickets, each with repro steps",
    "kpiKo": "빈틈·회귀 티켓 등록, 건별 재현 절차 포함",
    "gate": "",
    "gateKo": "",
    "url": "/"
  },
  "setup-checklist": {
    "priority": "P0",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "Design a guided first-run checklist that takes a new account from website to first answered call. Build the simplest version that works and keep UI clutter out.",
    "briefKo": "신규 계정이 웹사이트 등록에서 첫 통화 응대까지 가는 안내 체크리스트를 만듭니다. 가장 단순한 동작 버전으로 만들고 화면을 어지럽히지 않습니다.",
    "kpi": "Checklist live for new accounts and step-one completion rate tracked",
    "kpiKo": "신규 계정 체크리스트 배포, 첫 단계 완료율 측정",
    "gate": "Behind a flag until the A/B test setup is ready",
    "gateKo": "A/B 실험 준비 전까지 플래그 뒤에서 운영",
    "url": "/"
  },
  "training-flow-test": {
    "priority": "P1",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "Run twenty test sites through the website-to-agent training flow and log where training misses. Sort failures by cause and rank the top three fixes.",
    "briefKo": "테스트 사이트 20개로 웹사이트 학습 흐름을 돌려 어디서 누락되는지 기록합니다. 실패를 원인별로 묶고 고칠 순서 셋을 정합니다.",
    "kpi": "Failure list by cause with top three fixes prioritized",
    "kpiKo": "원인별 실패 목록과 상위 수정 3건 우선순위 확정",
    "gate": "",
    "gateKo": "",
    "url": "/"
  },
  "onboarding-events": {
    "priority": "P0",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "Instrument the onboarding funnel in PostHog so drop-off can be read daily, not guessed. Events cover signup, business setup, training, first test call and first live call.",
    "briefKo": "온보딩 퍼널을 PostHog에 계측해 이탈을 추측이 아니라 매일 보는 숫자로 만듭니다. 가입, 사업정보, 학습, 첫 테스트 콜, 첫 실제 통화를 다룹니다.",
    "kpi": "Funnel dashboard live with events for five onboarding steps and tested values",
    "kpiKo": "온보딩 5단계 이벤트가 실제 값으로 퍼널 화면에 표시",
    "gate": "Numbers match the activation baseline before any experiment starts",
    "gateKo": "실험 시작 전 기준선과 수치 일치 확인",
    "url": "/"
  },
  "aha-moment-video": {
    "priority": "P1",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "Script a short demo video that shows a call answered and a meeting booked by Central, to be used as onboarding and in-app education. Keep it under sixty seconds and concrete.",
    "briefKo": "Central이 통화를 받아 약속까지 잡는 장면을 60초 안의 짧은 데모 영상 대본으로 만듭니다. 온보딩과 인앱 교육에 씁니다.",
    "kpi": "Script and storyboard approved, one cut embedded in onboarding",
    "kpiKo": "대본·콘티 승인, 온보딩에 1편 삽입",
    "gate": "",
    "gateKo": "",
    "url": "/market-research/channels"
  },
  "pricing-page-copy": {
    "priority": "P1",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "Translate product understanding into product marketing page copy, as the posting asks. Rewrite three module sections in plain buyer language and tie each to an onboarding step.",
    "briefKo": "공고대로 제품 이해를 제품 마케팅 페이지 문구로 옮깁니다. 모듈 세 곳의 소개를 쉬운 구매자 언어로 다시 쓰고 각각 온보딩 단계와 연결합니다.",
    "kpi": "New copy live on two pages with scroll depth and CTA click tracked",
    "kpiKo": "두 페이지 새 문구 반영, 스크롤·CTA 클릭 측정",
    "gate": "Legal or product claim check before publishing",
    "gateKo": "게시 전 제품 표현 검수",
    "url": "/market-research/competitors"
  },
  "weekly-funnel-review": {
    "priority": "P1",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "Hold a short weekly review of the onboarding funnel with design, engineering and support. Every drop-off ends with one decision and one owner so the loop keeps turning.",
    "briefKo": "디자인, 개발, 지원팀과 매주 짧게 온보딩 퍼널을 봅니다. 이탈 지점마다 결정 하나와 담당자 하나를 남겨 개선 루프를 계속 돌립니다.",
    "kpi": "Review held every week, decisions and owners logged",
    "kpiKo": "매주 리뷰 진행, 결정·담당자 기록",
    "gate": "",
    "gateKo": "",
    "url": "/"
  },
  "inapp-tour-experiment": {
    "priority": "P0",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "A/B test a guided in-app tour on new accounts to see whether it lifts first-call activation. Run on PostHog with a fixed two-week window before reading the result.",
    "briefKo": "신규 계정에 인앱 투어를 띄우는 A/B 실험으로 첫 통화 활성화가 오르는지 봅니다. PostHog에서 2주 고정 기간으로 돌린 뒤 결과를 읽습니다.",
    "kpi": "Activation lift with at least 200 accounts per arm",
    "kpiKo": "군당 200계정 이상에서 활성화 상승폭 확인",
    "gate": "Stop early only for a clear guardrail breach",
    "gateKo": "가드레일 위반이 뚜렷할 때만 조기 종료",
    "url": "/"
  },
  "activation-email-loop": {
    "priority": "P1",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "Send three short activation emails from signup to first trained agent and stop the loop once a call is answered. Keep copy plain and product-led.",
    "briefKo": "가입부터 첫 학습 완료까지 짧은 활성화 메일 세 통을 보내고, 첫 통화가 응대되면 루프를 멈춥니다. 문구는 담백하게, 제품 중심으로 씁니다.",
    "kpi": "Email-attributed activation rate with unsubscribe under one percent",
    "kpiKo": "메일 기여 활성화율 측정, 수신거부 1% 미만",
    "gate": "",
    "gateKo": "",
    "url": "/market-research/channels"
  },
  "crm-handoff-test": {
    "priority": "P1",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "Place real test calls and check that every call record lands in Central CRM with the right fields. Flag any empty or wrong field by source.",
    "briefKo": "실제 테스트 통화로 통화 기록이 Central CRM에 필드까지 맞게 들어오는지 확인합니다. 비거나 틀린 항목은 원인별로 표시합니다.",
    "kpi": "All handoff cases pass and field errors are documented by source",
    "kpiKo": "전 핸드오프 케이스 통과, 필드 오류 원인별 문서화",
    "gate": "",
    "gateKo": "",
    "url": "/"
  },
  "power-user-seeding": {
    "priority": "P1",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "Recruit ten active customers into a feedback circle and run five short sessions on how they actually use Central. Their shortcuts become next-step feature ideas.",
    "briefKo": "활발한 고객 열 명을 피드백 모임에 초대하고 Central 활용법을 주제로 짧은 대화 다섯 번을 엽니다. 그 속에서 다음 기능 아이디어를 뽑습니다.",
    "kpi": "Ten power users recruited and five feedback sessions held",
    "kpiKo": "파워유저 10명 모집, 피드백 세션 5회 진행",
    "gate": "",
    "gateKo": "",
    "url": "/market-research/demand"
  },
  "module-adoption-nudge": {
    "priority": "P1",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "After an account gets first value in one module, prompt it to connect a second module. Compare two-module usage against a holdout to see if the nudge works.",
    "briefKo": "한 모듈에서 첫 성과를 낸 계정에 두 번째 모듈 연결을 안내합니다. 대조군과 비교해 두 모듈 사용률이 오르는지 확인합니다.",
    "kpi": "Share of accounts using two or more modules",
    "kpiKo": "모듈 2개 이상 사용 계정 비율",
    "gate": "",
    "gateKo": "",
    "url": "/market-research/search"
  },
  "customer-interviews": {
    "priority": "P1",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "Talk to ten accounts that stalled during onboarding and ask where the flow lost them. Code the answers into the top friction themes and feed them into the PRD.",
    "briefKo": "온보딩 중 멈춘 계정 열 곳과 이야기해 어디서 흐름이 끊겼는지 묻습니다. 답변을 마찰 주제로 묶어 PRD에 반영합니다.",
    "kpi": "Ten interviews coded into ranked friction themes",
    "kpiKo": "인터뷰 10건, 마찰 주제 순위화",
    "gate": "",
    "gateKo": "",
    "url": "/market-research/demand"
  },
  "quarterly-roadmap": {
    "priority": "P1",
    "evidence": "",
    "evidenceKo": "",
    "hypothesis": "",
    "hypothesisKo": "",
    "brief": "Close the ninety days by turning findings into a ranked next-quarter roadmap for Central. Get the top five bets signed off by the CPO and engineering.",
    "briefKo": "90일을 마무리하며 결과를 다음 분기 Central 로드맵 우선순위로 정리합니다. 상위 다섯 개 과제를 CPO와 개발 리드에게 승인받습니다.",
    "kpi": "Roadmap reviewed by CPO and engineering with top five bets signed off",
    "kpiKo": "CPO·개발 리뷰 완료, 상위 5개 과제 승인",
    "gate": "",
    "gateKo": "",
    "url": "/"
  }
};
