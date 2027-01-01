import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import {
  Button,
  ButtonLink,
  Field,
  Input,
  Panel,
  Select,
  Textarea,
} from '../../components/ui/controls'
import {
  DateTimeDialog,
  DateTimeTrigger,
} from '../../components/ui/date-time-dialog'
import type { Application, ProjectNotice } from './project-data'
import {
  formatShortDateTime,
  getProjectCapacity,
  getRecruitmentStatus,
} from './project-data'
import { useProjectDemo } from './project-demo-store'
import { ResultCorrectionDialog } from './project-result-correction'
import {
  acceptedApplicants,
  applicantName,
  applicantNumber,
  correctionWindowClosed,
  emptySelection,
  finalStage,
  getDecision,
  publishBlock,
  publishedResult,
  selectionApplicants,
  selectionStages,
  stageApplicants,
  stageLabel,
} from './project-selection-data'
import type {
  Decision,
  Interview,
  Selection,
  SelectionAction,
  SelectionStage,
} from './project-selection-data'
import {
  SelectionActions,
  SelectionChoice,
  SelectionDialog,
  SelectionDialogNote,
  SelectionFrame,
  SelectionTable,
} from './project-selection-ui'
import { MessagePage } from './project-shared'

const decisionOptions = ['미결정', '통과', '탈락', '보류'] as const
const all = '전체'
const initialFilters = { query: '', decision: all, group: all, role: all }
const blankInterview: Interview = { date: '', place: '', status: '예정' }

function decisionLabel(decision: Decision, final: boolean) {
  if (decision === '통과') return final ? '최종 합격' : '✓ 통과'
  if (decision === '탈락') return final ? '최종 불합격' : '× 탈락'
  return decision
}

function decisionClass(decision: Decision) {
  return decision === '통과'
    ? 'project-decision--pass'
    : decision === '보류'
      ? 'project-decision--hold'
      : ''
}

function defaultDeadline() {
  return new Date(Date.now() + 86_400_000 + 9 * 3_600_000)
    .toISOString()
    .slice(0, 16)
}

type Modal =
  | {
      kind: 'decision' | 'receipt' | 'interview' | 'memo'
      application: Application
    }
  | { kind: 'announce' | 'bulk' | 'publish' | 'finalists' | 'correct' }

export function ProjectSelection() {
  const { projectId } = useParams()
  const [params] = useSearchParams()
  const notice = useProjectDemo((state) =>
    state.notices.find((item) => item.id === projectId),
  )
  const applications = useProjectDemo((state) => state.applications)
  const selection = useProjectDemo(
    (state) => state.selections[projectId ?? ''] ?? emptySelection,
  )
  if (!notice?.publishedAt)
    return (
      <MessagePage
        title="선발을 진행할 공고가 없습니다."
        description="게시된 공고를 선택해 주세요."
      />
    )
  if (notice.recruitmentCancellation)
    return (
      <MessagePage
        title="모집이 취소된 공고입니다."
        description="공고 관리에서 취소 사유를 확인할 수 있습니다."
      />
    )
  const steps = selectionStages(notice.draft)
  const current =
    steps.find((step) => !selection.published.includes(step)) ?? finalStage
  const index = Number(params.get('stage') ?? steps.indexOf(current))
  const step = steps[index] ?? current
  return (
    <SelectionStageView
      key={notice.id + step}
      notice={notice}
      selection={selection}
      step={step}
      applications={selectionApplicants(applications, notice.id)}
    />
  )
}

function SelectionStageView({
  notice,
  selection,
  step,
  applications,
}: {
  notice: ProjectNotice
  selection: Selection
  step: SelectionStage
  applications: Application[]
}) {
  const navigate = useNavigate()
  const update = useProjectDemo((state) => state.updateSelection)
  const steps = selectionStages(notice.draft)
  const index = steps.indexOf(step)
  const label = stageLabel(step, index)
  const final = step === finalStage
  const review = step === '운영진 검토'
  const interview = step === '면접'
  const published = selection.published.includes(step)
  const eligible =
    final && published
      ? acceptedApplicants(applications, selection)
      : stageApplicants(applications, steps, step, selection)
  const previousDone = steps
    .slice(0, index)
    .every((stage) => selection.published.includes(stage))
  const recruitStatus = getRecruitmentStatus(notice.draft)
  const canEdit =
    previousDone &&
    !published &&
    !selection.cancelledAt &&
    recruitStatus !== '모집 중' &&
    recruitStatus !== '모집 예정'
  const [filters, setFilters] = useState(initialFilters)
  const [applied, setApplied] = useState(initialFilters)
  const [checked, setChecked] = useState<string[]>([])
  const [pendingDecisions, setPendingDecisions] = useState<
    Record<string, Decision>
  >({})
  const [modal, setModal] = useState<Modal>()
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const [deadline, setDeadline] = useState(defaultDeadline)
  const [schedule, setSchedule] = useState(blankInterview)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [decision, setDecision] = useState<Decision>('미결정')
  const [showPdf, setShowPdf] = useState(false)
  const [clock, setClock] = useState(Date.now)
  const confirmationDeadline = selection.deadline
  const simulatedNow = selection.simulatedNow

  useEffect(() => {
    if (!final || !confirmationDeadline || simulatedNow !== undefined) return
    const deadlineAt = Date.parse(confirmationDeadline + '+09:00')
    if (!(deadlineAt > clock)) return
    const delay = Math.max(
      1,
      Math.min(deadlineAt - Date.now() + 1, 2_147_483_647),
    )
    const timer = window.setTimeout(() => setClock(Date.now()), delay)
    return () => window.clearTimeout(timer)
  }, [clock, confirmationDeadline, final, simulatedNow])

  const correctionBlocked = correctionWindowClosed(selection, clock)
  const correctionTargets = final
    ? steps.flatMap((stage, stepIndex) =>
        applications.flatMap((application) => {
          const before = publishedResult(selection, stage, application.id)
          return before
            ? [
                {
                  applicationId: application.id,
                  stage,
                  before,
                  label:
                    applicantName(application) +
                    ' / ' +
                    stageLabel(stage, stepIndex),
                },
              ]
            : []
        }),
      )
    : []
  const publishLabel = final
    ? '최종 결과 공개하기'
    : review
      ? '검토 결과 공개하기'
      : interview
        ? '면접 결과 공개하기'
        : '판정 공개하기'

  const rows = eligible.filter((application) => {
    if (final) return getDecision(selection, step, application.id) === '통과'
    if (step !== '서류') return true
    const query = applied.query.trim().toLowerCase()
    const filterDecision =
      selection.forfeits[application.id] === 'selection'
        ? '선발 포기'
        : (pendingDecisions[application.id] ??
          getDecision(selection, step, application.id))
    return (
      (!query ||
        (applicantName(application) + ' ' + applicantNumber(application))
          .toLowerCase()
          .includes(query)) &&
      (applied.decision === all || filterDecision === applied.decision) &&
      (applied.group === all || application.group === applied.group) &&
      (applied.role === all ||
        [application.firstRole, application.secondRole].includes(applied.role))
    )
  })
  const checkedRows = rows.filter(({ id }) => checked.includes(id))
  const passed = eligible.filter(
    ({ id }) => getDecision(selection, step, id) === '통과',
  ).length
  const failed = eligible.filter(
    ({ id }) => getDecision(selection, step, id) === '탈락',
  ).length
  const held = eligible.filter(
    ({ id }) => getDecision(selection, step, id) === '보류',
  ).length
  const summary = final
    ? '최종 합격 ' + passed + '명 · 최종 불합격 ' + failed + '명'
    : '통과 ' +
      passed +
      '명 · 탈락 ' +
      failed +
      '명 · 미결정 ' +
      (eligible.length - passed - failed - held) +
      '명 · 보류 ' +
      held +
      '명'
  const base = '/admin/projects/' + notice.id

  function open(next: Modal) {
    setModal(next)
    setError('')
    setShowPdf(false)
    setCalendarOpen(false)
    if (next.kind === 'announce') setText(selection.announcement)
    if (next.kind === 'finalists') setPendingDecisions({})
    if ('application' in next) {
      const { id } = next.application
      setText(selection.memos[id] ?? '')
      setSchedule(selection.interviews[id] ?? blankInterview)
      setDecision(pendingDecisions[id] ?? getDecision(selection, step, id))
    }
  }

  function save(action: SelectionAction) {
    const result = update(notice.id, action)
    if ('error' in result) {
      setError(result.error)
      return
    }
    setError('')
    setModal(undefined)
    if (action.kind === 'correct') setError('공개 결과를 정정했습니다.')
    if (action.kind === 'decide') setChecked([])
    if (action.kind === 'interview')
      setPendingDecisions((current) => {
        const next = { ...current }
        delete next[action.id]
        return next
      })
    if (action.kind === 'publish') {
      void navigate(
        final ? base + '/operations' : base + '/selection?stage=' + (index + 1),
      )
    }
  }

  function toggle(id: string) {
    setChecked((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    )
  }

  const publish = () => open({ kind: 'publish' })
  const hasPendingDecisions = Object.keys(pendingDecisions).length > 0
  const blocked =
    modal?.kind === 'publish'
      ? hasPendingDecisions
        ? '공개하기 전에 내부 판정을 저장해 주세요.'
        : publishBlock(notice, selection, applications, step)
      : undefined

  function savePendingDecisions() {
    if (hasPendingDecisions) {
      const result = update(notice.id, {
        kind: 'decide',
        stage: step,
        decisions: pendingDecisions,
      })
      if ('error' in result) {
        setError(result.error)
        return
      }
      setPendingDecisions({})
    }
    if (final) {
      setModal(undefined)
      setError('')
    } else
      setError(
        interview ? '내부 판정이 저장되었습니다.' : '판정이 저장되었습니다.',
      )
  }

  function decide(ids: string[], value: Decision) {
    const decisions = Object.fromEntries(ids.map((id) => [id, value]))
    if (step === '서류') {
      setPendingDecisions((current) => ({ ...current, ...decisions }))
      setModal(undefined)
      setChecked([])
      setError('')
      return
    }
    save({
      kind: 'decide',
      stage: step,
      decisions,
    })
  }
  const title = final
    ? '최종 선발'
    : interview
      ? '면접'
      : review
        ? '운영진 검토'
        : '지원자·선발'
  const description = final
    ? '심사 단계가 0개인 공고도 이 최종 화면에서 시작합니다.'
    : interview
      ? (index ? index + '차 결과 공개 후 · ' : '') +
        '면접 대상 ' +
        eligible.length +
        '명'
      : review
        ? label + ' · 내부 검토 대상 ' + eligible.length + '명'
        : '모집 마감 후 · ' + label + ' 심사'

  function choiceButton(application: Application) {
    const value =
      pendingDecisions[application.id] ??
      getDecision(selection, step, application.id)
    if (selection.forfeits[application.id] === 'selection')
      return (
        <Button tone="secondary" className="project-decision" disabled>
          선발 포기
        </Button>
      )
    return (
      <Button
        tone={value === '탈락' ? 'danger' : 'secondary'}
        className={'project-decision ' + decisionClass(value)}
        onClick={() => open({ kind: 'decision', application })}
        disabled={!canEdit}
      >
        {decisionLabel(value, final)}
      </Button>
    )
  }

  function receiptButton(application: Application) {
    return (
      <Button
        tone="secondary"
        className="project-decision"
        onClick={() => open({ kind: 'receipt', application })}
      >
        {final ? '조회하기' : '지원서 조회하기'}
      </Button>
    )
  }

  return (
    <SelectionFrame
      notice={notice}
      section="selection"
      title={title}
      description={description}
    >
      {!final && (
        <Panel title="선발 단계">
          <nav className="project-selection-steps" aria-label="선발 단계">
            {steps.map((stage, stepIndex) => (
              <ButtonLink
                key={stage}
                to={base + '/selection?stage=' + stepIndex}
                tone={step === stage ? 'primary' : 'secondary'}
                aria-current={step === stage ? 'page' : undefined}
              >
                {stageLabel(stage, stepIndex)}
              </ButtonLink>
            ))}
          </nav>
        </Panel>
      )}

      {step === '서류' && (
        <Panel title="지원자 검색·필터">
          <form
            className="project-selection-filter"
            onSubmit={(event) => {
              event.preventDefault()
              setApplied(filters)
              setChecked([])
            }}
          >
            <div className="project-selection-fields">
              <Field label="이름 / 학번 / 지원번호" id="applicant-query">
                <Input
                  id="applicant-query"
                  placeholder="검색어 입력"
                  value={filters.query}
                  onChange={(event) =>
                    setFilters({ ...filters, query: event.target.value })
                  }
                />
              </Field>
              <SelectionChoice
                id="applicant-decision"
                label="현재 판정"
                value={filters.decision}
                values={[all, ...decisionOptions, '선발 포기']}
                onChange={(decision) => setFilters({ ...filters, decision })}
              />
              <SelectionChoice
                id="applicant-group"
                label="모집 구분"
                value={filters.group}
                values={[all, ...notice.draft.groups.map(({ label }) => label)]}
                onChange={(group) => setFilters({ ...filters, group })}
              />
              <SelectionChoice
                id="applicant-role"
                label="희망 역할 / 회원 구분"
                value={filters.role}
                values={[all, ...notice.draft.roles]}
                onChange={(role) => setFilters({ ...filters, role })}
              />
            </div>
            <Button tone="secondary" type="submit">
              검색하기
            </Button>
          </form>
        </Panel>
      )}

      {final && (
        <Panel title="정원 확인">
          <p>
            {notice.draft.groups.length
              ? notice.draft.groups
                  .map(
                    ({ label, capacity }) =>
                      label +
                      ' 합격 ' +
                      eligible.filter(
                        (item) =>
                          item.group === label &&
                          getDecision(selection, step, item.id) === '통과',
                      ).length +
                      ' / ' +
                      capacity,
                  )
                  .join(' · ') + ' · '
              : ''}{' '}
            전체 합격 {passed} / {getProjectCapacity(notice.draft)}
          </p>
          <p>정원은 상한이며, 미달이어도 최종 결과 공개가 가능합니다.</p>
          {canEdit && eligible.length > 0 && (
            <Button
              className="project-margin-top"
              tone="secondary"
              onClick={() => open({ kind: 'finalists' })}
            >
              최종 판정하기
            </Button>
          )}
        </Panel>
      )}

      {!rows.length ? (
        <Panel
          title={
            final
              ? '최종 판정'
              : step === '서류'
                ? '검색 결과가 없습니다'
                : '지원자가 없습니다'
          }
        >
          <p>
            {final
              ? '최종 합격자가 없습니다.'
              : previousDone
                ? '검색 조건을 바꾸거나 지원자 목록을 확인해 주세요.'
                : '이전 전형 결과 공개 후 지원자를 확인할 수 있습니다.'}
          </p>
          {step === '서류' && applied !== initialFilters && (
            <Button
              className="project-margin-top"
              tone="secondary"
              onClick={() => {
                setFilters(initialFilters)
                setApplied(initialFilters)
              }}
            >
              필터 초기화
            </Button>
          )}
        </Panel>
      ) : (
        <Panel
          title={
            final
              ? '최종 판정'
              : review
                ? '운영진 검토'
                : interview
                  ? '개별 면접 일정'
                  : '지원자 · ' +
                    rows.length +
                    '명 · 선발 포기 ' +
                    Object.values(selection.forfeits).filter(
                      (value) => value === 'selection',
                    ).length +
                    '명'
          }
        >
          {review && (
            <p className="project-selection-caption">
              별도 투표 없이 내부 검토합니다. 검토 메모는 지원자에게 공개되지
              않습니다.
            </p>
          )}
          {interview && canEdit && (
            <div className="project-selection-panel-action">
              <Button
                tone="secondary"
                onClick={() => open({ kind: 'announce' })}
              >
                공통 면접 안내 작성하기
              </Button>
            </div>
          )}
          <SelectionTable
            columns={
              interview
                ? ['지원자', '일정 / 장소', '면접 상태', '판정', '처리']
                : review
                  ? ['지원자', '희망 역할', '내부 판정', '메모']
                  : [
                      '지원자',
                      '모집 구분',
                      '희망 역할 1 / 2',
                      final ? '최종 내부 판정' : '내부 판정',
                      '지원서',
                    ]
            }
            rows={rows.map((application) => {
              const { id, group, firstRole, secondRole } = application
              const name = applicantName(application)
              const roles =
                [firstRole, secondRole].filter(Boolean).join(' / ') || '—'
              const currentSchedule = selection.interviews[id]
              const currentDecision = getDecision(selection, step, id)
              if (interview)
                return {
                  id,
                  cells: [
                    name,
                    currentSchedule
                      ? formatShortDateTime(currentSchedule.date) +
                        ' · ' +
                        currentSchedule.place
                      : '미정',
                    currentSchedule?.status ?? '미정',
                    <Select
                      className="project-selection-inline-choice"
                      aria-label={name + ' 판정'}
                      value={pendingDecisions[id] ?? currentDecision}
                      disabled={!canEdit}
                      onChange={(event) => {
                        setError('')
                        setPendingDecisions({
                          ...pendingDecisions,
                          [id]: event.target.value as Decision,
                        })
                      }}
                    >
                      {decisionOptions.map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </Select>,
                    currentSchedule?.status === '완료' &&
                    currentDecision === '통과' ? (
                      receiptButton(application)
                    ) : (
                      <Button
                        tone="secondary"
                        className="project-decision"
                        disabled={!canEdit}
                        onClick={() => open({ kind: 'interview', application })}
                      >
                        일정 수정하기
                      </Button>
                    ),
                  ],
                }
              if (review)
                return {
                  id,
                  cells: [
                    name,
                    roles,
                    currentDecision,
                    <Button
                      tone="secondary"
                      className="project-decision"
                      disabled={!canEdit}
                      onClick={() => open({ kind: 'memo', application })}
                    >
                      메모 작성하기
                    </Button>,
                  ],
                }
              return {
                id,
                cells: [
                  final ? (
                    name
                  ) : (
                    <label className="project-applicant-check">
                      <input
                        type="checkbox"
                        checked={checked.includes(id)}
                        onChange={() => toggle(id)}
                        aria-label={name + ' 선택'}
                        disabled={!canEdit}
                      />
                      {name}
                    </label>
                  ),
                  group || '—',
                  roles,
                  choiceButton(application),
                  receiptButton(application),
                ],
              }
            })}
          />
          {step === '서류' && (
            <Button
              tone="secondary"
              disabled={!checkedRows.length || !canEdit}
              onClick={() => open({ kind: 'bulk' })}
            >
              선택 {checkedRows.length}명 일괄 판정하기
            </Button>
          )}
        </Panel>
      )}

      {step === '서류' && (
        <Panel title="결과 공개 전 확인">
          <p>미결정 및 보류 {eligible.length - passed - failed}명</p>
          <p className="project-selection-warning">
            모든 대상자의 판정을 마친 뒤 결과를 공개할 수 있습니다.
          </p>
        </Panel>
      )}
      <SelectionActions>
        {published ? (
          <>
            <ButtonLink
              to={
                final
                  ? base + '/operations'
                  : base + '/selection?stage=' + (index + 1)
              }
            >
              {final ? '참여 확정 현황 조회하기' : '다음 전형으로 이동하기'}
            </ButtonLink>
          </>
        ) : (
          <>
            {(interview || step === '서류') && (
              <Button
                tone="secondary"
                disabled={!canEdit}
                onClick={savePendingDecisions}
              >
                {interview ? '내부 판정 저장하기' : '판정 저장하기'}
              </Button>
            )}
            <Button
              tone={final || review || interview ? 'primary' : 'secondary'}
              onClick={publish}
            >
              {publishLabel}
            </Button>
          </>
        )}
        {final && (
          <Button
            tone="secondary"
            disabled={correctionBlocked || !correctionTargets.length}
            onClick={() => open({ kind: 'correct' })}
          >
            공개 결과 정정하기
          </Button>
        )}
      </SelectionActions>
      {!modal && error && (
        <p className="project-selection-page-message" role="status">
          {error}
        </p>
      )}

      {modal?.kind === 'correct' && correctionTargets.length > 0 && (
        <ResultCorrectionDialog
          targets={correctionTargets}
          blocked={correctionBlocked}
          error={error}
          onDismiss={() => {
            setError('')
            setModal(undefined)
          }}
          onConfirm={(correction) => save({ kind: 'correct', ...correction })}
        />
      )}

      {modal?.kind === 'publish' && (
        <SelectionDialog
          title={
            blocked
              ? '결과를 공개할 수 없습니다'
              : final
                ? '최종 결과 공개'
                : interview
                  ? '면접 결과 공개 확인'
                  : review
                    ? '검토 결과 공개 확인'
                    : index + 1 + '차 결과를 공개하시겠습니까?'
          }
          onDismiss={() => setModal(undefined)}
          error={error}
          actions={
            <Button
              onClick={() =>
                blocked
                  ? setModal(undefined)
                  : save({ kind: 'publish', stage: step, deadline })
              }
            >
              {blocked
                ? '판정으로 돌아가기'
                : step === '서류'
                  ? index + 1 + '차 결과 공개하기'
                  : publishLabel}
            </Button>
          }
        >
          <SelectionDialogNote
            title={
              blocked
                ? '판정 확인 필요'
                : final
                  ? '공개 대상 확인'
                  : interview || review
                    ? '저장된 판정 확인'
                    : '공개 대상 ' + eligible.length + '명'
            }
          >
            <p className={blocked ? 'project-selection-warning' : undefined}>
              {blocked || summary}
            </p>
            {final && !blocked && (
              <Field id="participation-deadline" label="참여 포기 마감">
                <Input
                  id="participation-deadline"
                  type="datetime-local"
                  value={deadline}
                  onChange={(event) => setDeadline(event.target.value)}
                />
              </Field>
            )}
            {!final && !blocked && (
              <p>공개 후 판정은 정해진 정정 절차에서만 변경할 수 있습니다.</p>
            )}
          </SelectionDialogNote>
          {final && !blocked && (
            <SelectionDialogNote title="자동 참여 확정">
              <p>
                합격자가 마감까지 참여 포기를 제출하지 않으면 참여가 자동
                확정됩니다.
              </p>
            </SelectionDialogNote>
          )}
        </SelectionDialog>
      )}

      {modal?.kind === 'bulk' && (
        <SelectionDialog
          title={'선택한 ' + checkedRows.length + '명 일괄 판정'}
          onDismiss={() => setModal(undefined)}
          error={error}
          actions={
            <>
              <Button
                className="project-decision--pass"
                onClick={() =>
                  decide(
                    checkedRows.map(({ id }) => id),
                    '통과',
                  )
                }
              >
                선택 인원 통과 처리하기
              </Button>
              <Button
                tone="danger"
                onClick={() =>
                  decide(
                    checkedRows.map(({ id }) => id),
                    '탈락',
                  )
                }
              >
                선택 인원 탈락 처리하기
              </Button>
            </>
          }
        >
          <SelectionDialogNote title="대상 확인">
            <p>{checkedRows.map(applicantName).join(' / ')}</p>
            <p>
              내부 판정만 저장되며 결과 공개 전까지 지원자에게 노출되지
              않습니다.
            </p>
          </SelectionDialogNote>
        </SelectionDialog>
      )}

      {modal?.kind === 'decision' && (
        <SelectionDialog
          title={'내부 판정 · ' + applicantName(modal.application)}
          onDismiss={() => setModal(undefined)}
          error={error}
          actions={
            <Button
              tone="secondary"
              onClick={() => decide([modal.application.id], '미결정')}
            >
              미결정으로 두기
            </Button>
          }
        >
          <SelectionDialogNote title={final ? '최종 판정' : label + ' 심사'}>
            <p>
              이 판정은 내부용이며 결과 공개 전까지 지원자에게 표시되지
              않습니다.
            </p>
            <div className="project-selection-modal-choices">
              {decisionOptions
                .filter(
                  (value) => value !== '미결정' && (!final || value !== '보류'),
                )
                .map((value) => (
                  <Button
                    key={value}
                    tone={value === '탈락' ? 'danger' : 'secondary'}
                    className={decisionClass(value)}
                    onClick={() => decide([modal.application.id], value)}
                  >
                    {decisionLabel(value, final)}
                  </Button>
                ))}
            </div>
          </SelectionDialogNote>
        </SelectionDialog>
      )}

      {modal?.kind === 'finalists' && (
        <SelectionDialog
          title="최종 판정"
          onDismiss={() => {
            setPendingDecisions({})
            setModal(undefined)
            setError('')
          }}
          error={error}
          actions={
            <Button
              disabled={!hasPendingDecisions}
              onClick={savePendingDecisions}
            >
              판정 저장하기
            </Button>
          }
        >
          <SelectionDialogNote title="공개 대상 판정">
            <SelectionTable
              columns={['지원자', '모집 구분', '최종 판정']}
              rows={eligible.map((application) => ({
                id: application.id,
                cells: [
                  applicantName(application),
                  application.group || '—',
                  <Select
                    aria-label={applicantName(application) + ' 최종 판정'}
                    value={
                      pendingDecisions[application.id] ??
                      getDecision(selection, finalStage, application.id)
                    }
                    onChange={(event) =>
                      setPendingDecisions({
                        ...pendingDecisions,
                        [application.id]: event.target.value as Decision,
                      })
                    }
                  >
                    <option value="미결정">미결정</option>
                    <option value="통과">최종 합격</option>
                    <option value="탈락">최종 불합격</option>
                  </Select>,
                ],
              }))}
            />
          </SelectionDialogNote>
        </SelectionDialog>
      )}

      {modal?.kind === 'receipt' && (
        <SelectionDialog
          title={
            showPdf
              ? '지원서 PDF 미리보기'
              : '지원서 조회 · ' + applicantName(modal.application)
          }
          onDismiss={() => setModal(undefined)}
          actions={
            showPdf ? (
              <Button onClick={() => window.print()}>PDF 인쇄하기</Button>
            ) : (
              <Button onClick={() => setShowPdf(true)}>PDF 미리보기</Button>
            )
          }
        >
          <SelectionDialogNote
            title={applicantNumber(modal.application) + ' · 제출본'}
          >
            <p>
              모집 구분 {modal.application.group || '없음'} · 희망 역할{' '}
              {modal.application.firstRole || '없음'}
            </p>
            {modal.application.answers.map((answer) => (
              <div className="project-selection-answer" key={answer.id}>
                <strong>{answer.label}</strong>
                <p className="project-multiline">{answer.value || '—'}</p>
              </div>
            ))}
          </SelectionDialogNote>
        </SelectionDialog>
      )}

      {modal?.kind === 'interview' && (
        <SelectionDialog
          title={'면접 일정 · ' + applicantName(modal.application)}
          onDismiss={() => setModal(undefined)}
          error={error}
          actions={
            <Button
              onClick={() =>
                save({
                  kind: 'interview',
                  id: modal.application.id,
                  interview: schedule,
                  decision,
                })
              }
            >
              일정 저장하기
            </Button>
          }
        >
          <SelectionDialogNote title="일정과 진행 상태">
            <p>일정 저장 내용은 해당 지원자에게 안내됩니다.</p>
            <div className="project-selection-fields">
              <Field id="interview-date" label="면접 일시">
                <DateTimeTrigger
                  id="interview-date"
                  value={schedule.date}
                  onClick={() => setCalendarOpen(true)}
                />
              </Field>
              <Field id="interview-place" label="방식 / 장소">
                <Input
                  id="interview-place"
                  value={schedule.place}
                  onChange={(event) =>
                    setSchedule({ ...schedule, place: event.target.value })
                  }
                />
              </Field>
              <SelectionChoice
                id="interview-state"
                label="면접 상태"
                values={['예정', '완료', '불참', '재일정']}
                value={schedule.status}
                onChange={(status) => setSchedule({ ...schedule, status })}
              />
              <SelectionChoice
                id="interview-decision"
                label="내부 판정"
                values={decisionOptions}
                value={decision}
                onChange={(value) => setDecision(value as Decision)}
              />
            </div>
          </SelectionDialogNote>
        </SelectionDialog>
      )}

      {modal?.kind === 'interview' && calendarOpen && (
        <DateTimeDialog
          title="면접 날짜·시간"
          value={schedule.date}
          onDismiss={() => setCalendarOpen(false)}
          onSelect={(date) => {
            setSchedule({ ...schedule, date })
            setCalendarOpen(false)
          }}
        />
      )}

      {modal?.kind === 'announce' && (
        <SelectionDialog
          title="공통 면접 안내"
          onDismiss={() => setModal(undefined)}
          error={error}
          actions={
            <Button onClick={() => save({ kind: 'announcement', text })}>
              안내 저장하기
            </Button>
          }
        >
          <SelectionDialogNote title="면접 대상자 공통 안내">
            <Field id="interview-announcement" label="안내 내용">
              <Textarea
                id="interview-announcement"
                value={text}
                onChange={(event) => setText(event.target.value)}
              />
            </Field>
          </SelectionDialogNote>
        </SelectionDialog>
      )}

      {modal?.kind === 'memo' && (
        <SelectionDialog
          title={'운영진 검토 · ' + applicantName(modal.application)}
          onDismiss={() => setModal(undefined)}
          error={error}
          actions={
            <Button
              onClick={() =>
                save({
                  kind: 'memo',
                  id: modal.application.id,
                  text,
                  decision,
                })
              }
            >
              저장하기
            </Button>
          }
        >
          <SelectionDialogNote title="내부 검토 메모">
            <Field id="review-memo" label="메모">
              <Textarea
                id="review-memo"
                value={text}
                onChange={(event) => setText(event.target.value)}
              />
            </Field>
            <SelectionChoice
              id="review-decision"
              label="내부 판정"
              values={decisionOptions}
              value={decision}
              onChange={(value) => setDecision(value as Decision)}
            />
          </SelectionDialogNote>
        </SelectionDialog>
      )}
    </SelectionFrame>
  )
}
