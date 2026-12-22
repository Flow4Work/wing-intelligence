type Copy = [string, string];
export type Workflow = {id:string; name:Copy; steps:Copy; measurement:Copy; channels:string[]};

export const workflows: Workflow[] = [
  {
    "id": "activation-loop",
    "name": [
      "Onboarding activation loop",
      "온보딩 활성화 루프"
    ],
    "steps": [
      "Pull the onboarding funnel, find the biggest drop-off and write one PRD for it.",
      "Ship the smallest fix, read the A/B result and log the decision in the weekly review."
    ],
    "measurement": [
      "Step-by-step activation rate from signup to first live call",
      "가입부터 첫 실제 통화까지 단계별 활성화율"
    ],
    "channels": [
      "analytics",
      "product",
      "docs"
    ]
  },
  {
    "id": "gap-sweep",
    "name": [
      "Spec vs staging vs production sweep",
      "스펙·스테이징·프로덕션 대조 점검"
    ],
    "steps": [
      "Walk one module end to end and compare the spec with staging and production behavior.",
      "File every gap or regression as a ticket and re-check it after the next release."
    ],
    "measurement": [
      "Open gap tickets found and closed per sprint",
      "스프린트당 발견·해소된 빈틈 티켓 수"
    ],
    "channels": [
      "product",
      "slack",
      "github"
    ]
  },
  {
    "id": "friction-review",
    "name": [
      "Friction and UX review",
      "마찰·UX 리뷰"
    ],
    "steps": [
      "Click through one module as a new user and list every moment that causes friction.",
      "Propose the simplest UX fix, get a design review and hand scoped tickets to engineering."
    ],
    "measurement": [
      "Friction items raised, fixed and re-tested per module",
      "모듈별 마찰 항목 제기·수정·재검증 건수"
    ],
    "channels": [
      "product",
      "docs"
    ]
  },
  {
    "id": "voice-of-customer",
    "name": [
      "Customer feedback to roadmap",
      "고객 피드백에서 로드맵까지"
    ],
    "steps": [
      "Collect support tickets, drop-off interviews and power-user sessions and tag them by theme.",
      "Rank themes by usage signals and turn the top ones into roadmap bets."
    ],
    "measurement": [
      "Feedback items tagged and themes promoted to roadmap",
      "태그된 피드백 수와 로드맵에 반영된 테마 수"
    ],
    "channels": [
      "docs",
      "gmail",
      "slack"
    ]
  },
  {
    "id": "adoption-loop",
    "name": [
      "Module adoption loop",
      "모듈 도입 확장 루프"
    ],
    "steps": [
      "Find accounts that use only one module and prompt them to connect a second after first value.",
      "Measure two-module usage against a holdout and report it monthly."
    ],
    "measurement": [
      "Share of accounts using two or more modules",
      "모듈 2개 이상 사용 계정 비율"
    ],
    "channels": [
      "product",
      "analytics",
      "hubspot"
    ]
  }
];

const taskWorkflows: Record<string,string> = {
  "product-preview": "activation-loop",
  "module-map": "gap-sweep",
  "activation-baseline": "activation-loop",
  "onboarding-prd": "activation-loop",
  "spec-audit": "gap-sweep",
  "setup-checklist": "activation-loop",
  "training-flow-test": "friction-review",
  "onboarding-events": "activation-loop",
  "aha-moment-video": "friction-review",
  "pricing-page-copy": "friction-review",
  "weekly-funnel-review": "activation-loop",
  "inapp-tour-experiment": "activation-loop",
  "activation-email-loop": "activation-loop",
  "crm-handoff-test": "gap-sweep",
  "power-user-seeding": "voice-of-customer",
  "module-adoption-nudge": "adoption-loop",
  "customer-interviews": "voice-of-customer",
  "quarterly-roadmap": "voice-of-customer"
};

export function workflowForTask(id:string) {
  return workflows.find(workflow => workflow.id === taskWorkflows[id]);
}
