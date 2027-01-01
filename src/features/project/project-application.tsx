import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router'
import {
  Button,
  ButtonLink,
  Dialog,
  Field,
  Panel,
  Select,
  Textarea,
} from '../../components/ui/controls'
import {
  checkApplication,
  demoAccounts,
  formatShortDateTime,
  getProjectCapacity,
  getApplyBlock,
  getRecruitmentStatus,
  maxAnswerLength,
} from './project-data'
import type {
  Application,
  ApplicationInput,
  ApplyBlock,
  DemoAccount,
  ProjectNotice,
} from './project-data'
import { useProjectDemo } from './project-demo-store'
import {
  emptySelection,
  finalStage,
  memberSelection,
} from './project-selection-data'
import {
  Actions,
  EligibilityDialog,
  MessagePage,
  PageHeading,
  ProjectTabs,
} from './project-shared'

const blankApplication: ApplicationInput = {
  group: '',
  firstRole: '',
  secondRole: '',
  answers: {},
  consent: false,
}

export function ProjectApply() {
  const { projectId } = useParams()
  const account = useProjectDemo((state) => state.account)
  const notice = useProjectDemo((state) =>
    state.notices.find((item) => item.id === projectId && item.publishedAt),
  )
  if (!notice)
    return (
      <MessagePage
        title="공고를 찾을 수 없습니다."
        description="지원할 공개 공고를 목록에서 선택해 주세요."
      />
    )
  return (
    <ApplicationForm
      key={`${notice.id}:${account}`}
      notice={notice}
      account={account}
    />
  )
}

function ApplicationForm({
  notice,
  account,
}: {
  notice: ProjectNotice
  account: DemoAccount
}) {
  const { id, draft } = notice
  const navigate = useNavigate()
  const location = useLocation()
  const setAccount = useProjectDemo((state) => state.setAccount)
  const submit = useProjectDemo((state) => state.submit)
  const [previous] = useState(() =>
    useProjectDemo
      .getState()
      .applications.find(
        (item) =>
          item.noticeId === id && item.account === account && !item.cancelledAt,
      ),
  )
  const editing = Boolean(
    previous && new URLSearchParams(location.search).has('edit'),
  )
  const [input, setInput] = useState(() =>
    editing && previous
      ? {
          group:
            draft.groups.find((item) => item.label === previous.group)?.id ??
            '',
          firstRole: previous.firstRole,
          secondRole: previous.secondRole,
          answers: Object.fromEntries(
            previous.answers.map((item) => [item.id, item.value]),
          ),
          consent: true,
        }
      : blankApplication,
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [leaving, setLeaving] = useState(false)
  const [edited, setEdited] = useState(false)
  const [blockedOnSubmit, setBlockedOnSubmit] = useState<ApplyBlock>()
  const block = notice.recruitmentCancellation
    ? 'closed'
    : getApplyBlock(draft, account)
  const detailUrl = editing ? '/projects/applications' : `/projects/${id}`

  function returnToDetail() {
    void navigate(detailUrl, { state: location.state })
  }

  useEffect(() => {
    if (!edited) return
    function confirmReload(event: BeforeUnloadEvent) {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', confirmReload)
    return () => window.removeEventListener('beforeunload', confirmReload)
  }, [edited])

  function update(changes: Partial<ApplicationInput>, key: string) {
    setInput((current) => ({ ...current, ...changes }))
    setEdited(true)
    setErrors((current) => ({ ...current, [key]: '' }))
    setError('')
  }

  function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = checkApplication(draft, input)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      setError('입력 항목을 확인해 주세요.')
      return
    }

    const result = submit(id, input, editing)
    if ('error' in result) {
      setError(result.error)
      setBlockedOnSubmit(result.block)
      return
    }
    void navigate(
      editing
        ? '/projects/applications'
        : `/projects/applications/${result.value}/complete`,
      {
        replace: true,
      },
    )
  }

  if (previous && !editing) {
    return <Navigate to={`/projects/applications/${previous.id}`} replace />
  }

  if (block) {
    return (
      <>
        <MessagePage
          title={`${draft.title} · 지원서 작성`}
          description="모집 기간과 지원 자격을 확인해 주세요."
        />
        <EligibilityDialog
          block={block}
          onDismiss={returnToDetail}
          onLogin={() => setAccount('member')}
        />
      </>
    )
  }

  return (
    <>
      <PageHeading
        title={`${displayApplicationTitle(draft.title)} · ${editing ? '지원서 수정' : '지원서 작성'}`}
        description={
          draft.groups.length
            ? '모집 마감 전까지 제출 내용을 수정할 수 있습니다.'
            : `정원 ${getProjectCapacity(draft) || '미설정'}${getProjectCapacity(draft) > 0 ? '명' : ''}`
        }
      />
      <form
        className="project-stack project-application-form"
        onSubmit={submitApplication}
        noValidate
      >
        <Panel title="지원자 정보">
          <p>22 {demoAccounts[account].name} · 회원정보를 자동 입력합니다.</p>
        </Panel>
        {(draft.groups.length > 0 || draft.roles.length > 0) && (
          <Panel title="모집 구분 · 희망 역할">
            <div className="project-fields">
              {draft.groups.length > 0 && (
                <Field id="apply-group" label="모집 구분" error={errors.group}>
                  <Select
                    id="apply-group"
                    required
                    value={input.group}
                    error={errors.group}
                    onChange={(event) =>
                      update({ group: event.currentTarget.value }, 'group')
                    }
                  >
                    <option value="">모집 구분 선택</option>
                    {draft.groups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.label} ({group.capacity}명)
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
              {draft.roles.length > 0 && (
                <>
                  <Field
                    id="apply-first-role"
                    label="희망 역할 1순위 · 필수"
                    error={errors.firstRole}
                  >
                    <Select
                      id="apply-first-role"
                      required
                      value={input.firstRole}
                      error={errors.firstRole}
                      onChange={(event) => {
                        const firstRole = event.currentTarget.value
                        update(
                          {
                            firstRole,
                            secondRole:
                              firstRole === input.secondRole
                                ? ''
                                : input.secondRole,
                          },
                          'firstRole',
                        )
                      }}
                    >
                      <option value="">1순위 선택</option>
                      {draft.roles.map((role) => (
                        <option key={role}>{role}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field
                    id="apply-second-role"
                    label="희망 역할 2순위 · 선택"
                    error={errors.secondRole}
                  >
                    <Select
                      id="apply-second-role"
                      value={input.secondRole}
                      error={errors.secondRole}
                      onChange={(event) =>
                        update(
                          { secondRole: event.currentTarget.value },
                          'secondRole',
                        )
                      }
                    >
                      <option value="">선택 안 함</option>
                      {draft.roles
                        .filter((role) => role !== input.firstRole)
                        .map((role) => (
                          <option key={role}>{role}</option>
                        ))}
                    </Select>
                  </Field>
                </>
              )}
            </div>
          </Panel>
        )}
        {draft.questions.length > 0 && (
          <Panel title="지원서 문항">
            <div className="project-stack project-stack--compact">
              {draft.questions.map((question, index) => {
                const field = `apply-question-${question.id}`
                const answer = input.answers[question.id] ?? ''
                const limit = question.limit ?? maxAnswerLength
                const hint = `${answer.length} / ${limit}`
                return (
                  <Field
                    key={question.id}
                    id={field}
                    label={`${index + 1}. ${question.label}`}
                    error={errors[question.id]}
                    hint={hint}
                  >
                    <Textarea
                      id={field}
                      required={question.required}
                      error={errors[question.id]}
                      hint={hint}
                      value={answer}
                      maxLength={limit}
                      placeholder={
                        question.label === '지원동기'
                          ? '지원동기를 작성하세요'
                          : question.label === '자기소개 / 관련 경험'
                            ? '관련 경험을 작성하세요'
                            : '답변을 작성하세요'
                      }
                      onChange={(event) =>
                        update(
                          {
                            answers: {
                              ...input.answers,
                              [question.id]: event.currentTarget.value,
                            },
                          },
                          question.id,
                        )
                      }
                    />
                  </Field>
                )
              })}
            </div>
          </Panel>
        )}
        <Panel
          title="지원 정보 이용 안내"
          className="project-application-terms"
        >
          <label className="project-check">
            <input
              type="checkbox"
              checked={input.consent}
              required
              aria-invalid={Boolean(errors.consent)}
              aria-describedby={
                errors.consent ? 'application-consent-error' : undefined
              }
              onChange={(event) =>
                update({ consent: event.currentTarget.checked }, 'consent')
              }
            />
            <span>지원 정보 이용 목적과 보관 기간을 확인했습니다.</span>
          </label>
          {errors.consent && (
            <p className="ui-field__error" id="application-consent-error">
              {errors.consent}
            </p>
          )}
        </Panel>
        {error && (
          <p className="project-error" role="alert">
            {error}
          </p>
        )}
        <Actions>
          <Button tone="secondary" onClick={() => setLeaving(true)}>
            취소
          </Button>
          <Button type="submit">
            {editing ? '수정 저장하기' : '지원서 제출하기'}
          </Button>
        </Actions>
      </form>
      {leaving && (
        <Dialog
          title="작성 중인 내용을 나가시겠습니까?"
          className="project-dialog--compact project-dialog--application-leave"
          onDismiss={() => setLeaving(false)}
          actions={
            <>
              <Button tone="neutral" onClick={() => setLeaving(false)}>
                계속 작성하기
              </Button>
              <Button tone="danger-secondary" onClick={returnToDetail}>
                저장 없이 나가기
              </Button>
            </>
          }
        >
          <p>
            나가면 저장하지 않은 변경만 사라집니다. 기존 제출·저장 기록은
            유지됩니다.
          </p>
        </Dialog>
      )}
      {blockedOnSubmit && (
        <EligibilityDialog
          block={blockedOnSubmit}
          onDismiss={returnToDetail}
          onLogin={() => setAccount('member')}
        />
      )}
    </>
  )
}

function displayApplicationTitle(title: string) {
  return title.replace(/^A\.C\.T /, 'ACT ')
}

type OutcomePreview =
  'rejected' | 'accepted' | 'passed' | 'selection' | 'participation'
const applicationStatusPath = '/projects/applications'

const endedApplicationExamples: Array<
  Omit<Application, 'account'> & {
    result: 'rejected' | 'accepted'
    statusLabel: string
    applicationNumber?: string
  }
> = [
  {
    id: 'demo-ended-act',
    noticeId: 'act-festival',
    title: 'ACT 페스티벌',
    semester: '2026-2',
    submittedAt: '2026-09-25T09:30:00.000Z',
    group: '공대',
    firstRole: '개발',
    secondRole: '운영',
    result: 'rejected',
    statusLabel: '1차 지원서 심사 불합격',
    applicationNumber: 'ACT-026-001',
    answers: [
      {
        id: 'motivation',
        label: '지원동기',
        value:
          '전공에서 배운 기술로 공학과 예술을 연결하는 프로젝트를 진행하고 싶습니다.',
      },
      {
        id: 'experience',
        label: '자기소개 / 관련 경험',
        value: '팀 프로젝트에서 개발과 일정 조율을 맡았습니다.',
      },
    ],
  },
  {
    id: 'demo-ended-iot',
    noticeId: 'raspberry-pi',
    title: '라즈베리파이 IoT',
    semester: '2026-2',
    submittedAt: '2026-09-26T02:00:00.000Z',
    group: '',
    firstRole: '',
    secondRole: '',
    result: 'accepted',
    statusLabel: '최종 합격',
    answers: [
      {
        id: 'motivation',
        label: '지원동기',
        value: '라즈베리파이와 센서로 IoT 서비스를 만들어 보고 싶습니다.',
      },
      {
        id: 'experience',
        label: '자기소개 / 관련 경험',
        value: '센서 데이터를 수집하고 화면에 표시하는 실습을 했습니다.',
      },
    ],
  },
]

const outcomePreviews = {
  rejected: {
    title: 'ACT 페스티벌 · 1차 결과',
    heading: '불합격',
    description: [
      '이번 모집에서는 다음 단계로 진행하지 않습니다.',
      '지원 결과는 활동 완료 이력과 별개로 보존됩니다.',
    ],
    primaryLabel: '확인',
    primaryTone: 'secondary',
    actionLabel: '종료된 지원 조회하기',
    actionTone: 'secondary',
  },
  accepted: {
    title: '라즈베리파이 IoT · 최종 결과',
    heading: '최종 합격',
    description: [
      '10.13 12:00까지 별도 참여 포기가 없으면 참여가 자동 확정됩니다. 참여 확인 버튼을 누를 필요는 없습니다.',
    ],
    primaryLabel: '확인',
    primaryTone: 'secondary',
    actionLabel: '참여 포기하기',
    actionTone: 'danger-secondary',
  },
  passed: {
    title: '선발 결과',
    heading: '통과',
    description: ['다음 전형을 진행합니다.'],
    primaryLabel: '확인',
    primaryTone: 'secondary',
    actionLabel: '선발 포기하기',
    actionTone: 'danger-secondary',
  },
  selection: {
    title: '선발을 포기하시겠습니까?',
    heading: '포기 후 재진입할 수 없습니다',
    description: [
      '진행 중인 이 모집의 이후 선발 대상에서 제외됩니다. 다른 지원에는 영향이 없으며 참여 제한을 부과하지 않습니다.',
    ],
    primaryLabel: '취소',
    primaryTone: 'neutral',
    actionLabel: '선발 포기하기',
    actionTone: 'danger-secondary',
  },
  participation: {
    title: '참여 포기를 제출하시겠습니까?',
    heading: '제출 후 취소할 수 없습니다.',
    description: [
      '라즈베리파이 IoT 자동 참여 확정 대상에서 제외됩니다. 실제 참여 전 포기로 기록되며 하차 이력 제한과 구분합니다.',
    ],
    primaryLabel: '취소',
    primaryTone: 'secondary',
    actionLabel: '참여 포기하기',
    actionTone: 'danger-secondary',
  },
} as const satisfies Record<OutcomePreview, object>

function findEndedExample(id?: string) {
  return endedApplicationExamples.find((example) => example.id === id)
}

function ApplicationStatusTabs({ ended }: { ended: boolean }) {
  return (
    <ProjectTabs>
      <ButtonLink
        to={applicationStatusPath}
        tone={ended ? 'secondary' : 'primary'}
        aria-current={!ended ? 'page' : undefined}
      >
        진행 중 지원
      </ButtonLink>
      <ButtonLink
        to={applicationStatusPath + '?tab=ended'}
        tone={ended ? 'primary' : 'secondary'}
        aria-current={ended ? 'page' : undefined}
      >
        종료된 지원
      </ButtonLink>
    </ProjectTabs>
  )
}

export function ProjectApplications({
  selectedId,
}: { selectedId?: string } = {}) {
  const account = useProjectDemo((state) => state.account)
  const applications = useProjectDemo((state) => state.applications)
  const notices = useProjectDemo((state) => state.notices)
  const selections = useProjectDemo((state) => state.selections)
  const updateSelection = useProjectDemo((state) => state.updateSelection)
  const cancelApplication = useProjectDemo((state) => state.cancelApplication)
  const withdrawDemoApplication = useProjectDemo(
    (state) => state.withdrawDemoApplication,
  )
  const withdrawals = useProjectDemo(
    (state) => state.demoWithdrawals[state.account],
  )
  const location = useLocation()
  const navigate = useNavigate()
  const params = new URLSearchParams(location.search)
  const ended = params.get('tab') === 'ended'
  const completedId = params.get('participationComplete')
  const [pendingCancel, setPendingCancel] = useState<string>()
  const [error, setError] = useState('')
  const [pdf, setPdf] = useState(false)
  const [showRetention, setShowRetention] = useState(false)
  const [outcomePreview, setOutcomePreview] = useState<{
    kind: OutcomePreview
    applicationId: string
  }>()
  const [clock] = useState(Date.now)
  const mine = applications
    .filter((item) => item.account === account)
    .toReversed()
  const activePage = applicationStatusPath
  const querySuffix = ended ? '?tab=ended' : ''
  const receiptExample = ended ? findEndedExample(selectedId) : undefined
  const receipt =
    mine.find((item) => item.id === selectedId) ??
    (receiptExample && { ...receiptExample, account })

  if (account === 'guest')
    return (
      <MessagePage
        title="로그인이 필요한 화면입니다."
        description="학회원 계정으로 로그인하여 지원 현황을 확인해 주세요."
      />
    )

  const completedExample =
    (completedId && withdrawals?.[completedId] === 'participation'
      ? findEndedExample(completedId)
      : undefined) ??
    mine.find(
      (application) =>
        application.id === completedId &&
        selections[application.noticeId]?.forfeits[application.id] ===
          'participation',
    )
  if (completedExample) {
    return (
      <div className="project-status-view">
        <PageHeading
          title="최종 합격 후 참여 포기"
          description={`${completedExample.title}의 참여 포기를 제출했습니다.`}
        />
        <ApplicationStatusTabs ended={false} />
        <Panel title="참여 포기 완료">
          <p>
            실제 참여자의 완료 이력은 생성되지 않습니다. 다른 지원이나 참여 중인
            활동에는 영향이 없습니다.
          </p>
        </Panel>
        <Actions>
          <ButtonLink to={activePage + '?tab=ended'}>
            종료된 지원 조회하기
          </ButtonLink>
        </Actions>
      </div>
    )
  }

  function noticeFor(application: Application) {
    return notices.find((item) => item.id === application.noticeId)
  }

  const matched = mine.filter((application) => {
    const notice = noticeFor(application)
    const finished =
      Boolean(application.cancelledAt) ||
      Boolean(notice?.recruitmentCancellation) ||
      memberSelection(
        application,
        selections[application.noticeId] ?? emptySelection,
      ).ended ||
      Boolean(notice && getRecruitmentStatus(notice.draft, clock) === '완료')
    return finished === ended
  })

  function confirmCancel() {
    if (!pendingCancel) return
    const result = cancelApplication(pendingCancel)
    if ('error' in result) {
      setError(result.error)
      return
    }
    setPendingCancel(undefined)
    void navigate(activePage + '?tab=ended')
  }

  function endedProjectActions(applicationId: string) {
    const example = findEndedExample(applicationId)
    const application = mine.find((item) => item.id === applicationId)
    const status =
      application &&
      memberSelection(
        application,
        selections[application.noticeId] ?? emptySelection,
      )
    const kind =
      example?.result ??
      (status?.accepted
        ? 'accepted'
        : status?.rejected
          ? 'rejected'
          : status?.stage
            ? 'passed'
            : undefined)
    return (
      <div className="project-status-card__actions project-status-card__actions--center">
        <Button
          disabled={!kind}
          onClick={() => {
            if (kind) openOutcome(kind, applicationId)
          }}
        >
          결과 확인하기
        </Button>
        <ButtonLink
          tone="secondary"
          to={`${activePage}/${applicationId}${querySuffix}`}
        >
          지원서 조회하기
        </ButtonLink>
        <Button
          tone="secondary"
          disabled={
            example ? Boolean(withdrawals?.[applicationId]) : !status?.canSelect
          }
          onClick={() => openOutcome('selection', applicationId)}
        >
          선발 포기하기
        </Button>
      </div>
    )
  }

  const previewKind = outcomePreview?.kind
  const outcome = previewKind && outcomePreviews[previewKind]
  const previewApplication = mine.find(
    ({ id }) => id === outcomePreview?.applicationId,
  )
  const previewSelection =
    previewApplication && selections[previewApplication.noticeId]
  const previewStatus =
    previewApplication &&
    memberSelection(previewApplication, previewSelection ?? emptySelection)
  const previewNotice = previewApplication && noticeFor(previewApplication)
  const previewStage = previewStatus?.stage
  const actualTitle =
    previewApplication &&
    previewStage &&
    previewApplication.title +
      ' · ' +
      (previewStage === finalStage
        ? '최종'
        : (previewNotice?.draft.stages.indexOf(previewStage) ?? 0) + 1 + '차') +
      ' 결과'
  const announcement =
    previewApplication &&
    previewSelection?.announcement &&
    previewStage !== finalStage &&
    previewStatus?.result === '통과' &&
    previewNotice?.draft.stages[
      previewNotice.draft.stages.indexOf(previewStage ?? '서류') + 1
    ] === '면접'
  const interview =
    announcement &&
    previewApplication &&
    previewSelection.interviews[previewApplication.id]
  const previewWithdrawal =
    previewStatus?.forfeit ??
    (outcomePreview && withdrawals?.[outcomePreview.applicationId])

  function openOutcome(kind: OutcomePreview, applicationId: string) {
    setError('')
    setOutcomePreview({ kind, applicationId })
  }

  function closeOutcome() {
    setOutcomePreview(undefined)
    setError('')
  }

  function advanceOutcome() {
    if (!outcomePreview) return
    const { kind, applicationId } = outcomePreview

    if (kind === 'accepted') {
      openOutcome('participation', applicationId)
      return
    }
    if (kind === 'rejected') {
      closeOutcome()
      return
    }
    if (kind === 'passed') {
      openOutcome('selection', applicationId)
      return
    }

    const result = previewApplication
      ? updateSelection(previewApplication.noticeId, {
          kind: 'forfeit',
          id: applicationId,
          value: kind,
        })
      : withdrawDemoApplication(applicationId, kind)
    if ('error' in result) {
      setError(result.error)
      return
    }

    closeOutcome()
    if (
      kind === 'participation' &&
      (previewApplication || result.value === 'participation')
    ) {
      void navigate(
        `${activePage}?participationComplete=${encodeURIComponent(applicationId)}`,
      )
      window.scrollTo(0, 0)
    }
    if (kind === 'selection' && previewApplication)
      void navigate(activePage + '?tab=ended')
  }

  return (
    <>
      <div
        className={
          ended
            ? 'project-status-view project-status-view--ended'
            : 'project-status-view'
        }
      >
        <PageHeading
          title={ended ? '종료된 지원' : '내 지원 현황'}
          description={
            ended
              ? '지원 기록과 실제 참여 완료 이력은 별개입니다.'
              : '접수 완료 · 결과 발표 전'
          }
        />
        <ApplicationStatusTabs ended={ended} />
        <div className="project-status-list">
          {ended &&
            endedApplicationExamples.map((example) => (
              <Panel
                key={example.id}
                title={`${example.title} · ${example.semester}`}
                className="project-status-card"
              >
                <p aria-live="polite">
                  {withdrawals?.[example.id] === 'selection'
                    ? '선발 포기'
                    : withdrawals?.[example.id] === 'participation'
                      ? '참여 포기'
                      : example.statusLabel}
                </p>
                <p>최초 제출 {formatShortDateTime(example.submittedAt)}</p>
                {endedProjectActions(example.id)}
              </Panel>
            ))}
          {matched.length
            ? matched.map((item) => {
                const notice = noticeFor(item)
                const selection = selections[item.noticeId] ?? emptySelection
                const status = memberSelection(item, selection)
                const correction = selection.corrections?.findLast(
                  ({ applicationId }) => applicationId === item.id,
                )
                const statusLabel = notice?.recruitmentCancellation
                  ? '모집 취소'
                  : item.cancelledAt
                    ? '지원 취소'
                    : status.forfeit === 'selection'
                      ? '선발 포기'
                      : status.forfeit === 'participation'
                        ? '참여 포기'
                        : status.rejected
                          ? '불합격'
                          : status.accepted
                            ? '최종 합격'
                            : status.stage
                              ? '선발 진행 중'
                              : '접수 완료'
                const canChange =
                  !item.cancelledAt &&
                  Boolean(
                    notice &&
                    !notice.recruitmentCancellation &&
                    getRecruitmentStatus(notice.draft, clock) === '모집 중',
                  )
                return (
                  <Panel
                    key={item.id}
                    className="project-status-card"
                    title={`${displayApplicationTitle(item.title)} · ${statusLabel}`}
                  >
                    <p>
                      최초 제출 {formatShortDateTime(item.submittedAt)} ·{' '}
                      {item.updatedAt
                        ? `마지막 수정 ${formatShortDateTime(item.updatedAt)}`
                        : '마지막 수정 없음'}
                    </p>
                    {correction && (
                      <p role="status">
                        {correction.stage === finalStage
                          ? '최종'
                          : (notice?.draft.stages.indexOf(correction.stage) ??
                              0) +
                            1 +
                            '차'}{' '}
                        결과 정정 · {correction.before} → {correction.after}
                      </p>
                    )}
                    {canChange && notice && (
                      <p>
                        {formatShortDateTime(notice.draft.recruitEnd)}까지
                        수정할 수 있습니다.
                      </p>
                    )}
                    {item.cancelledAt && (
                      <p>지원 취소 {formatShortDateTime(item.cancelledAt)}</p>
                    )}
                    {ended ? (
                      endedProjectActions(item.id)
                    ) : (
                      <div className="project-status-card__actions project-status-card__actions--center">
                        {status.stage && (
                          <Button
                            onClick={() => openOutcome('passed', item.id)}
                          >
                            결과 확인하기
                          </Button>
                        )}
                        <ButtonLink
                          tone="secondary"
                          to={`${activePage}/${item.id}${querySuffix}`}
                        >
                          지원서 조회하기
                        </ButtonLink>
                        {canChange && (
                          <>
                            <ButtonLink
                              tone="secondary"
                              to={`/projects/${item.noticeId}/apply?edit=1`}
                            >
                              지원서 수정하기
                            </ButtonLink>
                            <Button
                              tone="secondary"
                              onClick={() => {
                                setError('')
                                setPendingCancel(item.id)
                              }}
                            >
                              지원 취소하기
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </Panel>
                )
              })
            : !ended && (
                <Panel title="진행 중인 지원이 없습니다.">
                  <p>
                    프로젝트에 지원하면 이곳에서 지원 내역을 확인할 수 있습니다.
                  </p>
                </Panel>
              )}
          {ended && (
            <Panel
              title="과거 지원 · 보관 종료"
              className="project-status-card"
            >
              <p>
                지원서 원문 보관 기간이 종료되었습니다. 지원 사실과 결과 기록은
                유지됩니다.
              </p>
              <div className="project-status-card__actions project-status-card__actions--center">
                <Button tone="secondary" onClick={() => setShowRetention(true)}>
                  보관 안내 조회하기
                </Button>
              </div>
            </Panel>
          )}
        </div>
        <Actions>
          {ended ? (
            <ButtonLink tone="secondary" to="/mypage">
              내 활동 조회하기
            </ButtonLink>
          ) : (
            <ButtonLink tone="secondary" to="/projects">
              &lt; Project 목록으로 돌아가기
            </ButtonLink>
          )}
        </Actions>
      </div>

      {pendingCancel && (
        <Dialog
          title="지원서를 취소하시겠습니까?"
          className="project-dialog--application-cancel"
          onDismiss={() => setPendingCancel(undefined)}
          actions={
            <>
              <Button
                tone="secondary"
                onClick={() => setPendingCancel(undefined)}
              >
                취소
              </Button>
              <Button tone="danger-secondary" onClick={confirmCancel}>
                지원 취소하기
              </Button>
            </>
          }
        >
          <div className="project-dialog-note">
            <strong>모집 마감 전 지원 취소</strong>
            <p>
              모집 마감 전에는 같은 지원서로 다시 지원할 수 있습니다. 마감
              후에는 재지원할 수 없습니다.
            </p>
          </div>
          {error && (
            <p className="ui-field__error" role="alert">
              {error}
            </p>
          )}
        </Dialog>
      )}

      {ended && showRetention && (
        <Dialog
          title="지원서 원문 보관 종료"
          className="project-dialog--application-cancel"
          onDismiss={() => setShowRetention(false)}
          actions={
            <Button tone="secondary" onClick={() => setShowRetention(false)}>
              확인
            </Button>
          }
        >
          <div className="project-dialog-note">
            <strong>지원 사실과 결과는 유지됩니다</strong>
            <p>
              해당 지원자에게 마지막으로 공개된 결과 이벤트 후 7일이 지나 지원서
              원문과 PDF를 더 이상 제공하지 않습니다.
            </p>
          </div>
        </Dialog>
      )}

      {outcome && (
        <Dialog
          title={
            actualTitle &&
            ['passed', 'accepted', 'rejected'].includes(previewKind ?? '')
              ? actualTitle
              : outcome.title
          }
          className={
            previewKind === 'selection'
              ? 'project-dialog--outcome project-dialog--outcome-selection'
              : 'project-dialog--outcome'
          }
          onDismiss={closeOutcome}
          actions={
            <>
              <Button tone={outcome.primaryTone} onClick={closeOutcome}>
                {outcome.primaryLabel}
              </Button>
              <Button
                className="project-dialog__wide-action"
                tone={outcome.actionTone}
                disabled={
                  (previewKind !== 'rejected' && Boolean(previewWithdrawal)) ||
                  (previewKind === 'accepted' &&
                    Boolean(previewStatus && !previewStatus.canParticipate)) ||
                  (previewKind === 'passed' &&
                    Boolean(previewStatus && !previewStatus.canSelect))
                }
                onClick={advanceOutcome}
              >
                {outcome.actionLabel}
              </Button>
            </>
          }
        >
          <div className="project-dialog-note">
            <strong>{outcome.heading}</strong>
            {(previewApplication && previewKind === 'accepted'
              ? [
                  previewStatus?.confirmed
                    ? '참여가 확정되었습니다.'
                    : formatShortDateTime(previewSelection?.deadline ?? '') +
                      '까지 참여 포기를 제출하지 않으면 참여가 자동 확정됩니다.',
                ]
              : previewApplication && previewKind === 'participation'
                ? [
                    previewApplication.title +
                      ' 자동 참여 확정 대상에서 제외됩니다.',
                  ]
                : outcome.description
            ).map((line) => (
              <p key={line}>{line}</p>
            ))}
            {announcement && (
              <p className="project-multiline">
                {previewSelection.announcement}
              </p>
            )}
            {interview && (
              <p>
                {formatShortDateTime(interview.date)} · {interview.place}
              </p>
            )}
          </div>
          {error && (
            <p className="ui-field__error" role="alert">
              {error}
            </p>
          )}
        </Dialog>
      )}

      {receipt && (
        <Dialog
          title={
            pdf
              ? '지원서 PDF 미리보기'
              : `제출한 지원서 · ${receipt.noticeId === 'act-festival' ? 'ACT' : displayApplicationTitle(receipt.title)}`
          }
          className="project-dialog--receipt"
          onDismiss={() => {
            setPdf(false)
            void navigate(activePage + querySuffix)
          }}
          actions={
            pdf ? (
              <>
                <Button tone="secondary" onClick={() => setPdf(false)}>
                  돌아가기
                </Button>
                <Button onClick={() => window.print()}>PDF 저장</Button>
              </>
            ) : (
              <>
                <Button
                  tone="secondary"
                  onClick={() => void navigate(activePage + querySuffix)}
                >
                  취소
                </Button>
                <Button
                  className="project-dialog__wide-action"
                  onClick={() => setPdf(true)}
                >
                  PDF 미리보기
                </Button>
              </>
            )
          }
        >
          <Panel title={`22 ${demoAccounts[account].name}`}>
            <p>
              {receiptExample?.applicationNumber ?? receipt.semester}
              {receipt.group ? ` · ${receipt.group}` : ''}
            </p>
            {receipt.firstRole && (
              <p>
                희망 1순위 {receipt.firstRole}
                {receipt.secondRole ? ` / 2순위 ${receipt.secondRole}` : ''}
              </p>
            )}
            <p>
              최초 제출 {formatShortDateTime(receipt.submittedAt)}
              {receipt.updatedAt
                ? ` · 마지막 수정 ${formatShortDateTime(receipt.updatedAt)}`
                : ''}
            </p>
          </Panel>
          {receipt.answers.map((answer, index) => (
            <Panel
              key={answer.id}
              title={`${index + 1}. ${answer.label}`}
              className="project-receipt-question"
            >
              <p className="project-multiline">{answer.value || '미응답'}</p>
            </Panel>
          ))}
        </Dialog>
      )}

      {selectedId && !receipt && (
        <Dialog
          title="지원 내역을 찾을 수 없습니다."
          onDismiss={() => void navigate(activePage + querySuffix)}
          actions={
            <Button onClick={() => void navigate(activePage + querySuffix)}>
              확인
            </Button>
          }
        >
          <p>지원서를 제출한 계정에서 지원 내역을 확인해 주세요.</p>
        </Dialog>
      )}
    </>
  )
}

export function ProjectSubmission({
  complete = false,
}: {
  complete?: boolean
}) {
  const { applicationId } = useParams()
  const application = useProjectDemo((state) =>
    state.applications.find(
      (item) => item.id === applicationId && item.account === state.account,
    ),
  )
  const notice = useProjectDemo((state) =>
    state.notices.find((item) => item.id === application?.noticeId),
  )

  if (!complete) return <ProjectApplications selectedId={applicationId} />
  if (!application || application.cancelledAt) {
    return (
      <MessagePage
        title="지원 내역을 찾을 수 없습니다."
        description="지원서를 제출한 계정에서 지원 내역을 확인해 주세요."
      />
    )
  }

  return (
    <>
      <PageHeading
        title={`${displayApplicationTitle(application.title)} · 지원 완료`}
        description="지원서가 제출되었습니다."
      />
      <Panel title="접수 완료">
        <p>최초 제출 {formatShortDateTime(application.submittedAt)}</p>
        {notice && getRecruitmentStatus(notice.draft) === '모집 중' && (
          <p>모집 마감 전까지 기존 지원서를 수정할 수 있습니다.</p>
        )}
      </Panel>
      <Actions>
        <ButtonLink tone="secondary" to="/projects">
          &lt; Project 목록으로 돌아가기
        </ButtonLink>
        <ButtonLink to="/projects/applications">지원 현황 조회하기</ButtonLink>
      </Actions>
    </>
  )
}
