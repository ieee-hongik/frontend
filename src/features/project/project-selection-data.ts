import {
  blankDraft,
  demoAccounts,
  getProjectCapacity,
  getRecruitmentStatus,
} from './project-data'
import type {
  Application,
  DemoAccount,
  ProjectDraft,
  ProjectNotice,
  ProjectStage,
} from './project-data'

export const selectionDemoId = 'act-selection'
const operationsReadyId = 'act-operations-ready'
const operationsRunningId = 'act-operations-running'
const correctionDemoId = 'act-result-correction'
export const projectDemoIds = [
  selectionDemoId,
  operationsReadyId,
  operationsRunningId,
  correctionDemoId,
]
export const finalStage = '최종' as const
export type SelectionStage = ProjectStage | typeof finalStage
export type Decision = '미결정' | '통과' | '탈락' | '보류'
export type PublishedDecision = Extract<Decision, '통과' | '탈락'>
export type ResultCorrection = {
  applicationId: string
  stage: SelectionStage
  before: PublishedDecision
  after: PublishedDecision
  reason: string
  correctedAt: string
}
export type Interview = { date: string; place: string; status: string }
export type Withdrawal = {
  kind: '자진하차' | '강제하차'
  reason: string
  restriction: string
  scope: string
}
export type Selection = {
  decisions: Partial<Record<SelectionStage, Record<string, Decision>>>
  released?: Partial<Record<SelectionStage, Record<string, Decision>>>
  corrections?: ResultCorrection[]
  published: SelectionStage[]
  interviews: Record<string, Interview>
  announcement: string
  memos: Record<string, string>
  forfeits: Record<string, 'selection' | 'participation'>
  withdrawn: Record<string, Withdrawal>
  deadline?: string
  startedAt?: string
  endedAt?: string
  endReason?: string
  cancelledAt?: string
  simulatedNow?: number
}

export const emptySelection: Selection = {
  decisions: {},
  published: [],
  interviews: {},
  announcement: '',
  memos: {},
  forfeits: {},
  withdrawn: {},
}

const demoNames = [
  '22 김동규',
  '23 이서윤',
  '24 박민서',
  '23 최지훈',
  '24 윤채원',
]
const demoRoles = ['개발', '디자인', '운영', '개발', '디자인']
const demoSecondRoles = ['운영', '기획', '개발', '기획', '운영']
const demoGroups = ['공대', '미대', '공대', '공대', '미대']
const demoIds = demoNames.map((_, index) => 'act-applicant-' + (index + 1))

export function selectionFixture() {
  const date = (days: number) =>
    new Date(Date.now() + days * 86_400_000 + 9 * 3_600_000)
      .toISOString()
      .slice(0, 16)
  const draft: ProjectDraft = {
    ...blankDraft(),
    title: 'ACT 페스티벌',
    semester: '2026-2',
    recruitStart: date(-14),
    recruitEnd: date(-2),
    activityStart: date(7),
    activityEnd: date(21),
    description: '공학과 예술을 연결하는 ACT 페스티벌 프로젝트입니다.',
    groups: [
      { id: 'engineering', label: '공대', capacity: 24 },
      { id: 'art', label: '미대', capacity: 24 },
    ],
    roles: ['개발', '디자인', '운영', '기획'],
    stages: ['서류', '면접', '운영진 검토'],
    poster: 'demo:green',
  }
  const notice: ProjectNotice = {
    id: selectionDemoId,
    publishedAt: new Date(Date.now() - 14 * 86_400_000).toISOString(),
    draft,
  }
  const applications: Application[] = demoIds.map((id, index) => ({
    id,
    noticeId: notice.id,
    title: draft.title,
    semester: draft.semester,
    account: index === 0 ? 'member' : undefined,
    submittedAt: new Date(Date.now() - (8 - index) * 86_400_000).toISOString(),
    group: demoGroups[index],
    firstRole: demoRoles[index],
    secondRole: demoSecondRoles[index],
    answers: draft.questions.map((question, answerIndex) => ({
      id: question.id,
      label: question.label,
      value:
        answerIndex === 0
          ? '공학과 예술을 연결하는 프로젝트에 참여하고 싶습니다.'
          : '팀 프로젝트에서 일정 조율과 결과 발표를 경험했습니다.',
    })),
  }))
  const decisions = (values: Decision[]) =>
    Object.fromEntries(values.map((value, index) => [demoIds[index], value]))
  const selection: Selection = {
    ...emptySelection,
    decisions: {
      서류: decisions(['미결정', '미결정', '통과', '탈락', '탈락']),
      면접: decisions(['미결정', '통과', '보류']),
      '운영진 검토': decisions(['통과', '통과', '통과']),
      최종: decisions(['통과', '통과', '미결정']),
    },
    interviews: Object.fromEntries(
      demoIds.slice(0, 3).map((id, index) => [
        id,
        {
          date: '2026-10-05T18:' + ['00', '20', '40'][index],
          place: '대면 · H301',
          status: ['예정', '완료', '재일정'][index],
        },
      ]),
    ),
  }
  return { notice, applications, selection }
}

export function projectSelectionFixtures() {
  const fixture = selectionFixture()
  const iso = (days: number) =>
    new Date(Date.now() + days * 86_400_000).toISOString()
  const seoul = (days: number) =>
    new Date(Date.now() + days * 86_400_000 + 9 * 3_600_000)
      .toISOString()
      .slice(0, 16)
  const deadline = seoul(-2)
  const operationFixtures = [
    {
      id: operationsReadyId,
      title: 'ACT 페스티벌 (활동 예정 데모)',
      running: false,
    },
    {
      id: operationsRunningId,
      title: 'ACT 페스티벌 (운영·종료 데모)',
      running: true,
    },
  ].map(({ id, title, running }) => {
    const applications = fixture.applications
      .slice(0, 3)
      .map((application, index) => ({
        ...application,
        id: id + '-applicant-' + (index + 1),
        noticeId: id,
        title,
        account: running && index === 0 ? ('member' as const) : undefined,
        displayName: demoNames[index],
      }))
    const decisions = Object.fromEntries(
      applications.map(({ id }) => [id, '통과' as const]),
    )
    const selection: Selection = {
      ...emptySelection,
      decisions: { 최종: decisions },
      released: { 최종: decisions },
      published: [finalStage],
      deadline,
      startedAt: running ? iso(-1) : undefined,
      withdrawn: running
        ? {
            [applications[2].id]: {
              kind: '자진하차',
              reason: '개인 일정으로 활동을 계속하기 어렵습니다.',
              restriction: '제한 없음',
              scope: 'Project',
            },
          }
        : {},
    }
    const notice: ProjectNotice = {
      id,
      publishedAt: iso(-14),
      draft: {
        ...fixture.notice.draft,
        title,
        recruitEnd: seoul(-5),
        activityStart: running ? seoul(-1) : fixture.notice.draft.activityStart,
        stages: [],
      },
    }
    return { notice, applications, selection }
  })
  const correctionTitle = 'ACT 페스티벌 (결과 정정 데모)'
  const correctionApplications = fixture.applications
    .slice(0, 3)
    .map((application, index) => ({
      ...application,
      id: correctionDemoId + '-applicant-' + (index + 1),
      noticeId: correctionDemoId,
      title: correctionTitle,
      displayName: demoNames[index],
    }))
  const essayResults: Record<string, Decision> = Object.fromEntries(
    correctionApplications.map(({ id }, index) => [
      id,
      index === 0 ? '탈락' : '통과',
    ]),
  )
  const correctionFixture = {
    notice: {
      ...fixture.notice,
      id: correctionDemoId,
      draft: { ...fixture.notice.draft, title: correctionTitle },
    },
    applications: correctionApplications,
    selection: {
      ...emptySelection,
      decisions: { 서류: essayResults },
      released: { 서류: essayResults },
      published: ['서류' as const],
    },
  }
  return [fixture, ...operationFixtures, correctionFixture]
}

export function applicantName(application: Application) {
  if (application.displayName) return application.displayName
  const demoIndex = demoIds.indexOf(application.id)
  if (demoIndex !== -1) return demoNames[demoIndex]
  return application.account ? demoAccounts[application.account].name : '지원자'
}

export function applicantNumber(application: Application) {
  const demoIndex = demoIds.indexOf(application.id)
  return demoIndex === -1
    ? application.id.slice(0, 8).toUpperCase()
    : 'ACT-026-00' + (demoIndex + 1)
}

export function selectionStages(draft: ProjectDraft): SelectionStage[] {
  return [...draft.stages, finalStage]
}

export function stageLabel(stage: SelectionStage, index: number) {
  return stage === finalStage
    ? finalStage
    : index + 1 + '차 ' + (stage === '서류' ? '지원서' : stage)
}

export function selectionApplicants(
  applications: Application[],
  noticeId: string,
) {
  return applications.filter(
    (application) =>
      application.noticeId === noticeId && !application.cancelledAt,
  )
}

export function getDecision(
  selection: Selection,
  stage: SelectionStage,
  id: string,
): Decision {
  const value = selection.decisions[stage]?.[id]
  return stage === finalStage && value === '보류'
    ? '미결정'
    : (value ?? '미결정')
}

function publicDecision(
  selection: Selection,
  stage: SelectionStage,
  id: string,
) {
  return selection.released?.[stage]?.[id]
}

export function publishedResult(
  selection: Selection,
  stage: SelectionStage,
  id: string,
) {
  if (!selection.published.includes(stage)) return
  const decision = publicDecision(selection, stage, id)
  if (decision === '통과' || decision === '탈락') return decision
}

export function correctionWindowClosed(selection: Selection, now = Date.now()) {
  return Boolean(
    selection.startedAt ||
    selection.endedAt ||
    selection.cancelledAt ||
    confirmationElapsed(selection, now),
  )
}

export function managedStatus(notice: ProjectNotice, selection?: Selection) {
  if (notice.recruitmentCancellation || selection?.cancelledAt) return '취소'
  if (selection?.endedAt) return '완료'
  if (selection?.startedAt) return '진행 중'
  if (selection?.deadline) return '마감'
  return getRecruitmentStatus(notice.draft)
}

export function stageApplicants(
  applications: Application[],
  stages: SelectionStage[],
  stage: SelectionStage,
  selection: Selection,
) {
  if (selection.published.includes(stage)) {
    return applications.filter(({ id }) =>
      Boolean(publicDecision(selection, stage, id)),
    )
  }
  const previous = stages.slice(0, stages.indexOf(stage))
  return applications.filter(
    (application) =>
      !selection.forfeits[application.id] &&
      previous.every(
        (step) => publicDecision(selection, step, application.id) === '통과',
      ),
  )
}

function deadlineTime(selection: Selection) {
  return Date.parse((selection.deadline ?? '') + '+09:00')
}

export function confirmationElapsed(selection: Selection, now = Date.now()) {
  return Boolean(
    selection.deadline &&
    (selection.simulatedNow ?? now) >= deadlineTime(selection),
  )
}

export function acceptedApplicants(
  applications: Application[],
  selection: Selection,
) {
  return selection.published.includes(finalStage)
    ? applications.filter((application) =>
        selection.published.every(
          (stage) =>
            publicDecision(selection, stage, application.id) === '통과',
        ),
      )
    : []
}

export function confirmedApplicants(
  applications: Application[],
  selection: Selection,
) {
  return confirmationElapsed(selection)
    ? acceptedApplicants(applications, selection).filter(
        (item) => !selection.forfeits[item.id],
      )
    : []
}

export function memberSelection(
  application: Application,
  selection: Selection,
) {
  let stage: SelectionStage | undefined
  let result: PublishedDecision | undefined
  for (const step of selection.published) {
    const published = publishedResult(selection, step, application.id)
    if (!published) break
    stage = step
    result = published
    if (result === '탈락') break
  }
  const forfeit = selection.forfeits[application.id]
  const withdrawn = selection.withdrawn[application.id]
  const rejected = result === '탈락'
  const accepted = stage === finalStage && result === '통과'
  const confirmed =
    accepted &&
    !forfeit &&
    confirmationElapsed(selection) &&
    !selection.cancelledAt
  const canForfeit =
    !application.cancelledAt && !forfeit && !rejected && !selection.cancelledAt
  return {
    stage,
    result,
    forfeit,
    withdrawn,
    rejected,
    accepted,
    confirmed,
    canSelect: canForfeit && Boolean(stage) && !accepted,
    canParticipate: canForfeit && accepted && !confirmationElapsed(selection),
    complete: confirmed && Boolean(selection.endedAt) && !withdrawn,
    active:
      confirmed &&
      Boolean(selection.startedAt) &&
      !selection.endedAt &&
      !withdrawn,
    ended: rejected || accepted || Boolean(forfeit || selection.cancelledAt),
  }
}

export function publishBlock(
  notice: ProjectNotice,
  selection: Selection,
  applications: Application[],
  stage: SelectionStage,
) {
  const stages = selectionStages(notice.draft)
  const index = stages.indexOf(stage)
  if (
    !notice.publishedAt ||
    index < 0 ||
    getRecruitmentStatus(notice.draft) === '모집 중' ||
    getRecruitmentStatus(notice.draft) === '모집 예정'
  )
    return '모집 마감 후 결과를 공개할 수 있습니다.'
  if (selection.published.includes(stage)) return '이미 공개된 결과입니다.'
  if (
    !stages.slice(0, index).every((step) => selection.published.includes(step))
  )
    return '이전 전형 결과를 먼저 공개해 주세요.'
  const eligible = stageApplicants(applications, stages, stage, selection)
  if (!eligible.length) return '공개할 지원자가 없습니다.'
  if (
    eligible.some(({ id }) =>
      ['미결정', '보류'].includes(getDecision(selection, stage, id)),
    )
  )
    return '미결정 또는 보류가 남아 있습니다. 해당 지원자의 판정을 마친 뒤 다시 공개하세요.'
  if (stage !== finalStage) return
  const accepted = eligible.filter(
    ({ id }) => getDecision(selection, stage, id) === '통과',
  )
  if (exceedsCapacity(notice.draft, accepted))
    return '최종 합격 인원이 모집 정원을 초과합니다.'
}

function exceedsCapacity(draft: ProjectDraft, accepted: Application[]) {
  return draft.groups.length
    ? draft.groups.some(
        (group) =>
          accepted.filter((item) => item.group === group.label).length >
          group.capacity,
      )
    : accepted.length > getProjectCapacity(draft)
}

export type SelectionAction =
  | {
      kind: 'decide'
      stage: SelectionStage
      decisions: Record<string, Decision>
    }
  | { kind: 'publish'; stage: SelectionStage; deadline?: string }
  | ({ kind: 'correct' } & Omit<ResultCorrection, 'correctedAt'>)
  | { kind: 'interview'; id: string; interview: Interview; decision: Decision }
  | { kind: 'announcement'; text: string }
  | { kind: 'memo'; id: string; text: string; decision: Decision }
  | { kind: 'forfeit'; id: string; value: 'selection' | 'participation' }
  | { kind: 'advanceDemoClock' }
  | { kind: 'start' }
  | { kind: 'withdraw'; id: string; details: Withdrawal }
  | { kind: 'end'; reason: string }
  | { kind: 'cancel'; reason: string }

export function changeSelection(
  notice: ProjectNotice,
  applications: Application[],
  selection: Selection,
  action: SelectionAction,
  account: DemoAccount,
): Selection | string {
  if (notice.recruitmentCancellation) return '모집이 취소된 공고입니다.'
  const now = new Date().toISOString()
  if (action.kind === 'forfeit') {
    const application = applications.find(
      (item) => item.id === action.id && item.account === account,
    )
    if (!application) return '본인의 지원 내역만 변경할 수 있습니다.'
    const status = memberSelection(application, selection)
    const allowed =
      action.value === 'selection' ? status.canSelect : status.canParticipate
    if (!allowed) return '현재 이 지원을 포기할 수 없습니다.'
    return {
      ...selection,
      forfeits: { ...selection.forfeits, [action.id]: action.value },
    }
  }
  if (account !== 'admin' || !notice.publishedAt)
    return '관리자 권한이 필요합니다.'
  if (selection.cancelledAt || selection.endedAt)
    return '종료된 활동은 변경할 수 없습니다.'

  const stages = selectionStages(notice.draft)
  switch (action.kind) {
    case 'decide': {
      if (
        action.stage === finalStage &&
        Object.values(action.decisions).includes('보류')
      )
        return '최종 판정은 합격 또는 불합격으로 설정해 주세요.'
      if (selection.published.includes(action.stage))
        return '공개된 판정은 변경할 수 없습니다.'
      if (
        !stages.includes(action.stage) ||
        ['모집 중', '모집 예정'].includes(getRecruitmentStatus(notice.draft))
      )
        return '해당 전형을 진행할 수 없습니다.'
      const eligible = stageApplicants(
        applications,
        stages,
        action.stage,
        selection,
      )
      const ids = Object.keys(action.decisions)
      if (
        !ids.length ||
        ids.some((id) => !eligible.some((item) => item.id === id))
      )
        return '현재 전형의 판정 대상을 확인해 주세요.'
      return {
        ...selection,
        decisions: {
          ...selection.decisions,
          [action.stage]: {
            ...selection.decisions[action.stage],
            ...action.decisions,
          },
        },
      }
    }
    case 'publish': {
      const error = publishBlock(notice, selection, applications, action.stage)
      if (error) return error
      const eligible = stageApplicants(
        applications,
        stages,
        action.stage,
        selection,
      )
      const released = {
        ...selection.released,
        [action.stage]: Object.fromEntries(
          eligible.map(({ id }) => [
            id,
            getDecision(selection, action.stage, id),
          ]),
        ),
      }
      const published = [...selection.published, action.stage]
      if (action.stage === finalStage) {
        if (!(Date.parse((action.deadline ?? '') + '+09:00') > Date.now()))
          return '참여 포기 마감은 현재 이후로 지정해 주세요.'
        return { ...selection, published, released, deadline: action.deadline }
      }
      return { ...selection, published, released }
    }
    case 'correct': {
      if (correctionWindowClosed(selection))
        return '참여 확정 후에는 공개 결과를 정정할 수 없습니다.'
      const { applicationId, stage, before, after } = action
      if (
        !stages.includes(stage) ||
        !publishedResult(selection, stage, applicationId) ||
        !applications.some((item) => item.id === applicationId)
      )
        return '이미 공개된 판정만 정정할 수 있습니다.'
      if (publishedResult(selection, stage, applicationId) !== before)
        return '공개 결과가 변경되었습니다. 정정 대상을 다시 선택해 주세요.'
      if ((after !== '통과' && after !== '탈락') || before === after)
        return '기존과 다른 결과를 선택해 주세요.'
      const reason = action.reason.trim()
      if (!reason) return '정정 사유를 입력해 주세요.'
      const next: Selection = {
        ...selection,
        decisions: {
          ...selection.decisions,
          [stage]: { ...selection.decisions[stage], [applicationId]: after },
        },
        released: {
          ...selection.released,
          [stage]: { ...selection.released?.[stage], [applicationId]: after },
        },
        corrections: [
          ...(selection.corrections ?? []),
          { applicationId, stage, before, after, reason, correctedAt: now },
        ],
      }
      if (
        after === '통과' &&
        exceedsCapacity(notice.draft, acceptedApplicants(applications, next))
      )
        return '정정하면 최종 합격 인원이 모집 정원을 초과합니다.'
      return next
    }
    case 'interview': {
      if (!action.interview.date || !action.interview.place.trim())
        return '면접 일시와 장소를 입력해 주세요.'
      const next = changeSelection(
        notice,
        applications,
        selection,
        {
          kind: 'decide',
          stage: '면접',
          decisions: { [action.id]: action.decision },
        },
        account,
      )
      if (typeof next === 'string') return next
      return {
        ...next,
        interviews: { ...next.interviews, [action.id]: action.interview },
      }
    }
    case 'announcement':
      if (!stages.includes('면접') || selection.published.includes('면접'))
        return '면접 안내를 수정할 수 없습니다.'
      if (!action.text.trim()) return '공통 면접 안내를 입력해 주세요.'
      return { ...selection, announcement: action.text.trim() }
    case 'memo': {
      const next = changeSelection(
        notice,
        applications,
        selection,
        {
          kind: 'decide',
          stage: '운영진 검토',
          decisions: { [action.id]: action.decision },
        },
        account,
      )
      if (typeof next === 'string') return next
      return {
        ...next,
        memos: { ...next.memos, [action.id]: action.text.trim() },
      }
    }
    case 'advanceDemoClock':
      if (notice.id !== selectionDemoId || !selection.deadline)
        return '시연 공고에서만 시간을 변경할 수 있습니다.'
      return { ...selection, simulatedNow: deadlineTime(selection) + 1 }
    case 'start':
      if (
        selection.startedAt ||
        !confirmedApplicants(applications, selection).some(
          (item) => !selection.withdrawn[item.id],
        )
      )
        return '참여 확정과 시작 조건을 확인해 주세요.'
      return { ...selection, startedAt: now }
    case 'withdraw':
      if (
        !confirmedApplicants(applications, selection).some(
          (item) => item.id === action.id,
        ) ||
        selection.withdrawn[action.id]
      )
        return '하차 처리할 수 있는 참여자를 확인해 주세요.'
      if (!action.details.reason.trim()) return '하차 사유를 입력해 주세요.'
      return {
        ...selection,
        withdrawn: {
          ...selection.withdrawn,
          [action.id]: {
            ...action.details,
            reason: action.details.reason.trim(),
          },
        },
      }
    case 'end':
      if (!selection.startedAt) return '활동을 먼저 시작해 주세요.'
      return { ...selection, endedAt: now, endReason: action.reason.trim() }
    case 'cancel':
      if (!confirmationElapsed(selection))
        return '참여 확정 이후 활동을 취소할 수 있습니다.'
      if (!action.reason.trim()) return '활동 취소 사유를 입력해 주세요.'
      return { ...selection, cancelledAt: now, endReason: action.reason.trim() }
  }
}
