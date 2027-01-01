export const audienceLabels = {
  members: '학회원 대상',
  all: '전체 대상',
} as const

export const demoAccounts = {
  guest: { label: '방문자', name: '' },
  student: { label: '미승인 로그인 계정', name: '박방문' },
  member: { label: '학회원', name: '김학회원' },
  restricted: { label: '참여 제한 학회원', name: '이학회원' },
  admin: { label: '관리자', name: '최운영' },
} as const

export type DemoAccount = keyof typeof demoAccounts
export type Question = {
  id: string
  label: string
  required: boolean
  limit?: number
}
export type RecruitmentGroup = { id: string; label: string; capacity: number }
export type ProjectStage = '서류' | '면접' | '운영진 검토'

export type ProjectDraft = {
  title: string
  semester: string
  audience: keyof typeof audienceLabels
  capacity: number
  recruitStart: string
  recruitEnd: string
  activityStart: string
  activityEnd: string
  description: string
  eligibility: string
  groups: RecruitmentGroup[]
  roles: string[]
  questions: Question[]
  stages: ProjectStage[]
  poster: string
  cover: string
  featured?: boolean
  related?: string[]
  target?: number
  activityMode?: 'date' | 'month'
}

export type ProjectNotice = {
  id: string
  draft: ProjectDraft
  publishedAt?: string
  recruitmentCancellation?: { at: string; reason: string }
}
export type RecruitmentStatus =
  '모집 예정' | '모집 중' | '마감' | '진행 중' | '완료'

export type ApplicationInput = {
  group: string
  firstRole: string
  secondRole: string
  answers: Record<string, string>
  consent: boolean
}

export type Application = {
  id: string
  noticeId: string
  title: string
  semester: string
  submittedAt: string
  account?: DemoAccount
  displayName?: string
  group: string
  firstRole: string
  secondRole: string
  answers: { id: string; label: string; value: string }[]
  updatedAt?: string
  cancelledAt?: string
}

export type ApplyBlock = 'login' | 'membership' | 'restriction' | 'closed'

const seoulInput = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

const seoulDisplay = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  dateStyle: 'medium',
  timeStyle: 'short',
})

function localDate(value: string) {
  return new Date(`${value}+09:00`)
}

export function formatDate(value: string) {
  if (!value) return '미정'
  const date = value.endsWith('Z') ? new Date(value) : localDate(value)
  return Number.isNaN(date.getTime()) ? '미정' : seoulDisplay.format(date)
}

export function formatDay(value: string) {
  const displayValue = value.endsWith('Z')
    ? seoulInput.format(new Date(value)).replace(' ', 'T')
    : value
  return displayValue ? displayValue.slice(5, 10).replace('-', '.') : '미정'
}

export function formatShortDateTime(value: string) {
  if (!value) return '미정'
  const displayValue = value.endsWith('Z')
    ? seoulInput.format(new Date(value)).replace(' ', 'T')
    : value
  return `${formatDay(displayValue)} ${displayValue.slice(11, 16)}`
}

export function getProjectCapacity(draft: ProjectDraft) {
  return draft.groups.length
    ? draft.groups.reduce((total, group) => total + group.capacity, 0)
    : draft.capacity
}

function demoDate(daysAway: number) {
  const date = new Date(Date.now() + daysAway * 86_400_000)
  return seoulInput.format(date).replace(' ', 'T')
}

export function currentSemester() {
  const [year, month] = seoulInput.format(new Date()).split('-')
  if (month === '01') return `${Number(year) - 1}-2`
  return `${year}-${Number(month) >= 8 ? '2' : '1'}`
}

export function getRecruitmentStatus(
  draft: ProjectDraft,
  now = Date.now(),
): RecruitmentStatus {
  if (now < localDate(draft.recruitStart).getTime()) return '모집 예정'
  if (now < localDate(draft.recruitEnd).getTime()) return '모집 중'
  if (now >= localDate(draft.activityEnd).getTime()) return '완료'
  if (now >= localDate(draft.activityStart).getTime()) return '진행 중'
  return '마감'
}

export function getApplyBlock(
  draft: ProjectDraft,
  account: DemoAccount,
  now = Date.now(),
): ApplyBlock | undefined {
  if (getRecruitmentStatus(draft, now) !== '모집 중') return 'closed'
  if (account === 'guest') return 'login'
  if (account === 'student') return 'membership'
  if (account === 'restricted') return 'restriction'
}

export const stages: ProjectStage[] = ['서류', '면접', '운영진 검토']
export const maxAnswerLength = 3000

export function blankDraft(): ProjectDraft {
  return {
    title: '',
    semester: currentSemester(),
    audience: 'members',
    capacity: 0,
    recruitStart: '',
    recruitEnd: '',
    activityStart: '',
    activityEnd: '',
    description: '',
    eligibility: '',
    groups: [],
    roles: [],
    questions: [
      {
        id: crypto.randomUUID(),
        label: '지원동기',
        required: true,
        limit: 300,
      },
      {
        id: crypto.randomUUID(),
        label: '자기소개 / 관련 경험',
        required: true,
        limit: 300,
      },
    ],
    stages: [],
    poster: '',
    cover: '',
  }
}

export function checkDraft(draft: ProjectDraft) {
  const errors: Record<string, string> = {}
  const capacity = getProjectCapacity(draft)

  if (!draft.title.trim()) errors.title = '공고 제목을 입력해 주세요.'
  if (!/^\d{4}-[12]$/.test(draft.semester))
    errors.semester = '학기를 YYYY-1 또는 YYYY-2 형식으로 입력해 주세요.'
  if (!Number.isInteger(capacity) || capacity < 0)
    errors.capacity = '정원이 올바르지 않습니다.'
  if (!draft.description.trim())
    errors.description = '프로젝트 소개를 입력해 주세요.'
  if (!draft.poster) errors.poster = '상세 화면 포스터를 선택해 주세요.'
  if (!draft.cover) errors.cover = '목록 화면 커버를 선택해 주세요.'

  const dateKeys = [
    'recruitStart',
    'recruitEnd',
    'activityStart',
    'activityEnd',
  ] as const
  for (const key of dateKeys) {
    if (Number.isNaN(localDate(draft[key]).getTime()))
      errors[key] = '날짜와 시간을 입력해 주세요.'
  }
  if (draft.recruitStart >= draft.recruitEnd)
    errors.recruitEnd ??= '모집 마감은 시작 이후여야 합니다.'
  if (draft.recruitEnd > draft.activityStart)
    errors.activityStart ??= '활동 시작은 모집 마감 이후여야 합니다.'
  if (draft.activityStart >= draft.activityEnd)
    errors.activityEnd ??= '활동 종료는 시작 이후여야 합니다.'

  const groupNames = new Set<string>()
  for (const group of draft.groups) {
    const label = group.label.trim()
    if (!label) errors[`group-${group.id}`] = '모집 구분 이름을 입력해 주세요.'
    else if (groupNames.has(label))
      errors[`group-${group.id}`] = '모집 구분 이름이 겹칩니다.'
    groupNames.add(label)
    if (!Number.isInteger(group.capacity) || group.capacity < 1)
      errors[`capacity-${group.id}`] = '정원은 1명 이상이어야 합니다.'
  }
  for (const question of draft.questions) {
    if (!question.label.trim())
      errors[`question-${question.id}`] = '문항 내용을 입력해 주세요.'
  }

  return errors
}

export function checkApplication(draft: ProjectDraft, input: ApplicationInput) {
  const errors: Record<string, string> = {}
  if (
    draft.groups.length &&
    !draft.groups.some((group) => group.id === input.group)
  ) {
    errors.group = '모집 구분을 선택해 주세요.'
  }
  if (draft.roles.length && !draft.roles.includes(input.firstRole)) {
    errors.firstRole = '희망 역할 1순위를 선택해 주세요.'
  }
  if (
    input.secondRole &&
    (!draft.roles.includes(input.secondRole) ||
      input.secondRole === input.firstRole)
  ) {
    errors.secondRole = '2순위는 1순위와 다른 역할을 선택해 주세요.'
  }
  for (const question of draft.questions) {
    const answer = input.answers[question.id]?.trim() ?? ''
    if (question.required && !answer)
      errors[question.id] = '필수 문항에 답변해 주세요.'
    const limit = question.limit ?? maxAnswerLength
    if (answer.length > limit)
      errors[question.id] =
        `답변은 ${limit.toLocaleString()}자까지 입력할 수 있습니다.`
  }
  if (!input.consent) errors.consent = '지원 정보 이용 안내를 확인해 주세요.'
  return errors
}

function sampleDraft(overrides: Partial<ProjectDraft>): ProjectDraft {
  const draft = blankDraft()
  return {
    ...draft,
    title: '라즈베리파이 IoT',
    audience: 'members',
    capacity: 6,
    recruitStart: demoDate(-3),
    recruitEnd: demoDate(6),
    activityStart: demoDate(10),
    activityEnd: demoDate(45),
    description: '센서와 소프트웨어를 활용한 IoT 프로젝트',
    eligibility: '현 학기 학회원\n라즈베리파이와 임베디드 개발에 관심 있는 분',
    poster: 'demo:blue',
    cover: 'demo:blue',
    questions: draft.questions.map((question) => ({
      ...question,
      limit: maxAnswerLength,
    })),
    stages: ['서류'],
    ...overrides,
  }
}

export function demoNotices(): ProjectNotice[] {
  const publishedAt = new Date().toISOString()
  return [
    { id: 'raspberry-pi', publishedAt, draft: sampleDraft({}) },
    {
      id: 'act-festival',
      publishedAt,
      draft: sampleDraft({
        title: 'A.C.T 페스티벌',
        audience: 'all',
        capacity: 48,
        description:
          '공학과 예술을 연결하는 프로젝트입니다. 분야별 역할을 나누어 결과물을 함께 준비합니다.',
        eligibility: '공대·미대 학생 모두 지원할 수 있습니다.',
        groups: [
          { id: 'hongik', label: '공대', capacity: 24 },
          { id: 'partner', label: '미대', capacity: 24 },
        ],
        roles: ['개발', '기획', '디자인', '운영'],
        stages: ['서류', '면접', '운영진 검토'],
        poster: 'demo:green',
        cover: 'demo:green',
        featured: true,
      }),
    },
    {
      id: 'robotics-lab',
      publishedAt,
      draft: sampleDraft({
        title: '임베디드 로봇 프로젝트',
        description: '센서와 모터를 활용해 자율 주행 로봇을 제작합니다.',
      }),
    },
    {
      id: 'vision-workshop',
      publishedAt,
      draft: sampleDraft({
        title: '컴퓨터 비전 워크숍',
        recruitStart: demoDate(-13),
        recruitEnd: demoDate(-3),
        activityStart: demoDate(4),
        activityEnd: demoDate(20),
        poster: 'demo:violet',
        cover: 'demo:violet',
      }),
    },
    {
      id: 'studio-draft',
      draft: sampleDraft({
        title: '메이커스 스튜디오',
        description:
          '팀별로 아이디어를 정리하고 하드웨어와 소프트웨어를 연결한 시제품을 제작합니다.',
        eligibility: '현 학기 학회원',
        poster: 'demo:violet',
        cover: 'demo:violet',
      }),
    },
  ]
}
