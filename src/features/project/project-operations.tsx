import { useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router'
import {
  Button,
  ButtonLink,
  Field,
  Panel,
  Textarea,
} from '../../components/ui/controls'
import { formatShortDateTime } from './project-data'
import type { Application, ProjectNotice } from './project-data'
import { useProjectDemo } from './project-demo-store'
import {
  acceptedApplicants,
  applicantName,
  confirmationElapsed,
  confirmedApplicants,
  emptySelection,
  finalStage,
  selectionApplicants,
  selectionDemoId,
} from './project-selection-data'
import type {
  Selection,
  SelectionAction,
  Withdrawal,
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

const initialWithdrawal: Withdrawal = {
  kind: '자진하차',
  reason: '',
  restriction: '제한 없음',
  scope: 'Project',
}
type OperationsModal =
  | { kind: 'start' | 'end' | 'cancel' }
  | {
      kind: 'withdraw' | 'confirmWithdrawal' | 'record'
      application: Application
    }

export function ProjectOperations() {
  const { projectId } = useParams()
  const { search } = useLocation()
  const notice = useProjectDemo((state) =>
    state.notices.find(({ id }) => id === projectId),
  )
  const source = useProjectDemo((state) => state.applications)
  const selection = useProjectDemo(
    (state) => state.selections[projectId ?? ''] ?? emptySelection,
  )
  const update = useProjectDemo((state) => state.updateSelection)
  const advance = new URLSearchParams(search).get('demoAfterDeadline') === '1'
  useEffect(() => {
    if (
      advance &&
      projectId === selectionDemoId &&
      selection.deadline &&
      !selection.simulatedNow &&
      !selection.cancelledAt &&
      !selection.endedAt
    )
      update(projectId, { kind: 'advanceDemoClock' })
  }, [
    advance,
    projectId,
    selection.deadline,
    selection.simulatedNow,
    selection.cancelledAt,
    selection.endedAt,
    update,
  ])

  if (!notice?.publishedAt)
    return (
      <MessagePage
        title="운영할 공고가 없습니다."
        description="게시한 공고를 선택해 주세요."
      />
    )
  if (notice.recruitmentCancellation)
    return (
      <MessagePage
        title="모집이 취소된 공고입니다."
        description="공고 관리에서 취소 사유를 확인할 수 있습니다."
      />
    )
  return (
    <OperationsView
      key={notice.id}
      notice={notice}
      selection={selection}
      applications={selectionApplicants(source, notice.id)}
    />
  )
}

function OperationsView({
  notice,
  selection,
  applications,
}: {
  notice: ProjectNotice
  selection: Selection
  applications: Application[]
}) {
  const update = useProjectDemo((state) => state.updateSelection)
  const published = selection.published.includes(finalStage)
  const elapsed = confirmationElapsed(selection)
  const accepted = acceptedApplicants(applications, selection)
  const confirmed = confirmedApplicants(applications, selection)
  const active = confirmed.filter(({ id }) => !selection.withdrawn[id])
  const forfeits =
    accepted.length -
    accepted.filter(({ id }) => !selection.forfeits[id]).length
  const left = confirmed.length - active.length
  const stopped = Boolean(selection.endedAt || selection.cancelledAt)
  const [modal, setModal] = useState<OperationsModal>()
  const [error, setError] = useState('')
  const [reason, setReason] = useState('')
  const [withdrawal, setWithdrawal] = useState(initialWithdrawal)
  const base = '/admin/projects/' + notice.id
  const startDescription =
    '참여가 확정되었습니다. 활동 시작 전 역할과 대기 등 현황을 확인하세요.'
  const canStart =
    elapsed && !selection.startedAt && !stopped && active.length > 0
  const title = selection.cancelledAt
    ? '활동 취소'
    : selection.endedAt
      ? '활동 종료'
      : selection.startedAt
        ? '참여자 관리'
        : elapsed
          ? '활동 예정'
          : '참여 확정 현황'
  const description = stopped
    ? notice.draft.semester + ' · ' + title
    : selection.startedAt
      ? notice.draft.semester + ' · 활동 중'
      : elapsed
        ? startDescription
        : '합격 결과와 실제 참여 확정은 별개입니다.'

  function open(next: OperationsModal) {
    setModal(next)
    setError('')
    setReason('')
    setWithdrawal(initialWithdrawal)
  }

  function save(action: SelectionAction) {
    const result = update(notice.id, action)
    if ('error' in result) {
      setError(result.error)
      return
    }
    setModal(undefined)
    setError('')
  }

  function rowActions(application: Application) {
    const record = selection.withdrawn[application.id]
    if (record)
      return (
        <Button
          tone="secondary"
          onClick={() => open({ kind: 'record', application })}
        >
          처리 기록 조회하기
        </Button>
      )
    if (stopped) return '—'
    return (
      <div className="project-selection-row-actions project-selection-row-actions--tight">
        <Button
          tone="secondary"
          onClick={() => open({ kind: 'withdraw', application })}
        >
          상태 관리
        </Button>
        <Button tone="secondary" disabled>
          {selection.startedAt ? '역할 변경' : '역할 배정하기'}
        </Button>
      </div>
    )
  }

  return (
    <SelectionFrame
      notice={notice}
      section="operations"
      title={title}
      description={description}
    >
      {!published ? (
        <>
          <Panel title="최종 결과 공개 전">
            <p>최종 결과를 공개한 뒤 참여 확정 현황을 확인할 수 있습니다.</p>
          </Panel>
          <SelectionActions>
            <ButtonLink to={base + '/selection'}>선발로 돌아가기</ButtonLink>
          </SelectionActions>
        </>
      ) : !elapsed ? (
        <>
          <Panel title="참여 포기 기간">
            <p>
              최종 확정 예정 {accepted.length - forfeits}명 · 참여 포기{' '}
              {forfeits}명
            </p>
            <p>
              참여 포기 마감 {formatShortDateTime(selection.deadline ?? '')}
            </p>
          </Panel>
          <Panel title="합격자별 상태">
            <SelectionTable
              columns={['지원자', '결과', '참여 상태', '포기 마감']}
              rows={accepted.map((application) => ({
                id: application.id,
                cells: [
                  applicantName(application),
                  '최종 합격',
                  selection.forfeits[application.id]
                    ? '참여 포기'
                    : '포기 기한 대기',
                  formatShortDateTime(selection.deadline ?? ''),
                ],
              }))}
            />
          </Panel>
          <Panel title="자동 처리 안내">
            <p>
              참여 포기 마감 시 포기하지 않은 합격자의 참여가 자동 확정됩니다.
            </p>
          </Panel>
          <SelectionActions>
            <Button disabled>참여자 현황 조회하기</Button>
            <Button tone="secondary" disabled>
              추가합격 검토하기
            </Button>
          </SelectionActions>
        </>
      ) : (
        <>
          {selection.endedAt ? (
            <Panel title="활동 종료 완료">
              <p>
                완료 {active.length}명 · 완료 이력 제외 {left}명
              </p>
              <p>종료 {formatShortDateTime(selection.endedAt)}</p>
              {selection.endReason && (
                <p className="project-multiline">{selection.endReason}</p>
              )}
            </Panel>
          ) : selection.cancelledAt ? (
            <Panel title="활동 취소">
              <p>활동이 취소되었습니다. 참여 완료 이력은 생성되지 않습니다.</p>
              <p className="project-multiline">{selection.endReason}</p>
            </Panel>
          ) : (
            <Panel title={selection.startedAt ? '운영 현황' : '시작 전 확인'}>
              <p>
                {selection.startedAt
                  ? '현재 참여 ' +
                    active.length +
                    '명 · 자진하차 ' +
                    confirmed.filter(
                      ({ id }) => selection.withdrawn[id]?.kind === '자진하차',
                    ).length +
                    '명 · 강제하차 ' +
                    confirmed.filter(
                      ({ id }) => selection.withdrawn[id]?.kind === '강제하차',
                    ).length +
                    '명'
                  : '확정 ' +
                    active.length +
                    '명 · 참여 포기 ' +
                    forfeits +
                    '명 · 응답 대기 0명'}
              </p>
            </Panel>
          )}
          <Panel title="참여자">
            {confirmed.length ? (
              <SelectionTable
                columns={
                  selection.startedAt || stopped
                    ? ['참여자', '최종 역할', '상태', '현재 제한', '처리']
                    : ['참여자', '모집 구분', '희망 역할', '최종 역할', '처리']
                }
                rows={confirmed.map((application) => {
                  const record = selection.withdrawn[application.id]
                  const role = application.firstRole || '—'
                  const status =
                    record?.kind ??
                    (selection.cancelledAt
                      ? '활동 취소'
                      : selection.endedAt
                        ? '완료'
                        : '참여 중')
                  const details =
                    selection.startedAt || stopped
                      ? [role, status, record?.restriction ?? '없음']
                      : [
                          application.group || '—',
                          [application.firstRole, application.secondRole]
                            .filter(Boolean)
                            .join(' / ') || '—',
                          record?.kind ?? role,
                        ]
                  return {
                    id: application.id,
                    cells: [
                      applicantName(application),
                      ...details,
                      rowActions(application),
                    ],
                  }
                })}
              />
            ) : (
              <p>확정된 참여자가 없습니다.</p>
            )}
          </Panel>
          <SelectionActions>
            {stopped ? (
              <ButtonLink tone="secondary" to="/admin/projects">
                프로젝트·스터디 관리
              </ButtonLink>
            ) : selection.startedAt ? (
              <>
                <Button onClick={() => open({ kind: 'end' })}>
                  활동 종료하기
                </Button>
                <Button tone="secondary" disabled>
                  참여 상태 정정하기
                </Button>
                <Button
                  tone="danger-secondary"
                  onClick={() => open({ kind: 'cancel' })}
                >
                  활동 취소하기
                </Button>
              </>
            ) : (
              <>
                <Button
                  disabled={!canStart}
                  onClick={() => open({ kind: 'start' })}
                >
                  시작 조건 확인하기
                </Button>
                <Button
                  tone="danger-secondary"
                  onClick={() => open({ kind: 'cancel' })}
                >
                  활동 취소하기
                </Button>
              </>
            )}
          </SelectionActions>
        </>
      )}

      {modal?.kind === 'start' && (
        <SelectionDialog
          title="활동 시작 확인"
          onDismiss={() => setModal(undefined)}
          error={error}
          actions={
            <Button onClick={() => save({ kind: 'start' })}>
              활동 시작하기
            </Button>
          }
        >
          <SelectionDialogNote title="시작 준비 완료 시나리오">
            <p>참여 확정 {active.length}명 · 응답 대기 0명</p>
            <p>활동 시작 후에는 추가합격자를 받지 않습니다.</p>
          </SelectionDialogNote>
        </SelectionDialog>
      )}

      {modal?.kind === 'withdraw' && (
        <SelectionDialog
          title={'참여 상태 관리 · ' + applicantName(modal.application)}
          onDismiss={() => setModal(undefined)}
          error={error}
          actions={
            <Button
              onClick={() => {
                if (!withdrawal.reason.trim()) {
                  setError('하차 사유를 입력해 주세요.')
                  return
                }
                setError('')
                setModal({
                  kind: 'confirmWithdrawal',
                  application: modal.application,
                })
              }}
            >
              처리 내용 확인하기
            </Button>
          }
        >
          <SelectionDialogNote title="하차와 참여 제한">
            <p>다른 진행 중 활동은 직접 처리하지 않습니다.</p>
            <div className="project-selection-fields">
              <SelectionChoice
                id="withdraw-type"
                label="하차 유형"
                value={withdrawal.kind}
                values={['자진하차', '강제하차']}
                onChange={(kind) =>
                  setWithdrawal({
                    ...withdrawal,
                    kind: kind as Withdrawal['kind'],
                  })
                }
              />
              <SelectionChoice
                id="withdraw-restriction"
                label="추가 제한"
                value={withdrawal.restriction}
                values={['제한 없음', '기간 제한']}
                onChange={(restriction) =>
                  setWithdrawal({ ...withdrawal, restriction })
                }
              />
              <Field id="withdraw-reason" label="하차 사유">
                <Textarea
                  id="withdraw-reason"
                  value={withdrawal.reason}
                  placeholder="사유를 입력하세요"
                  onChange={(event) =>
                    setWithdrawal({ ...withdrawal, reason: event.target.value })
                  }
                />
              </Field>
              <SelectionChoice
                id="withdraw-scope"
                label="제한 범위"
                value={withdrawal.scope}
                values={['Project', 'Study', '둘 다']}
                onChange={(scope) => setWithdrawal({ ...withdrawal, scope })}
              />
            </div>
          </SelectionDialogNote>
        </SelectionDialog>
      )}

      {modal?.kind === 'confirmWithdrawal' && (
        <SelectionDialog
          title="하차 처리 확인"
          onDismiss={() =>
            setModal({ kind: 'withdraw', application: modal.application })
          }
          error={error}
          actions={
            <Button
              tone="danger-secondary"
              onClick={() =>
                save({
                  kind: 'withdraw',
                  id: modal.application.id,
                  details: withdrawal,
                })
              }
            >
              하차 처리하기
            </Button>
          }
        >
          <SelectionDialogNote
            title={
              applicantName(modal.application) + ' · ' + notice.draft.title
            }
          >
            <p>
              처리 {withdrawal.kind} · 추가 제한 {withdrawal.restriction}
            </p>
            <p>
              이 활동의 완료 이력 대상에서 제외되며 운영진 확인 기록으로
              남습니다.
            </p>
          </SelectionDialogNote>
        </SelectionDialog>
      )}

      {modal?.kind === 'record' && (
        <SelectionDialog
          title="처리 기록"
          onDismiss={() => setModal(undefined)}
          actions={<Button onClick={() => setModal(undefined)}>확인</Button>}
        >
          <SelectionDialogNote title={applicantName(modal.application)}>
            <p>
              {selection.withdrawn[modal.application.id]?.kind} ·{' '}
              {selection.withdrawn[modal.application.id]?.restriction}
            </p>
            <p className="project-multiline">
              {selection.withdrawn[modal.application.id]?.reason}
            </p>
          </SelectionDialogNote>
        </SelectionDialog>
      )}

      {modal?.kind === 'end' && (
        <SelectionDialog
          title="활동을 종료하시겠습니까?"
          onDismiss={() => setModal(undefined)}
          error={error}
          actions={
            <Button onClick={() => save({ kind: 'end', reason })}>
              종료 확정하기
            </Button>
          }
        >
          <SelectionDialogNote title="완료 대상 미리보기">
            <p>정상 참여 {active.length}명 → 완료 이력 생성</p>
            <p>하차자 {left}명 → 완료 이력 제외</p>
            <p>
              정상 참여자의 최종 역할:{' '}
              {active.map(({ firstRole }) => firstRole || '미정').join(' / ') ||
                '없음'}
            </p>
          </SelectionDialogNote>
          <SelectionDialogNote title="종료 안내">
            <p>종료하면 실제 참여 이력이 함께 반영됩니다.</p>
            <Field id="end-reason" label="조기 종료 사유 · 해당 시">
              <Textarea
                id="end-reason"
                value={reason}
                placeholder="예정일 이전 종료라면 사유를 작성해 주세요"
                onChange={(event) => setReason(event.target.value)}
              />
            </Field>
          </SelectionDialogNote>
        </SelectionDialog>
      )}

      {modal?.kind === 'cancel' && (
        <SelectionDialog
          title={selection.startedAt ? '진행 중 활동 취소' : '활동 취소'}
          onDismiss={() => setModal(undefined)}
          error={error}
          actions={
            <Button
              tone="danger-secondary"
              onClick={() => save({ kind: 'cancel', reason })}
            >
              {selection.startedAt ? '진행 중 활동 취소하기' : '활동 취소하기'}
            </Button>
          }
        >
          <SelectionDialogNote
            title={
              selection.startedAt ? '활동 종료와 구분' : '모집 취소와 구분'
            }
          >
            <p>참여 완료 이력이 생성되지 않습니다.</p>
            <Field id="cancel-activity-reason" label="활동 취소 사유">
              <Textarea
                id="cancel-activity-reason"
                value={reason}
                placeholder="사유를 입력하세요."
                onChange={(event) => setReason(event.target.value)}
              />
            </Field>
          </SelectionDialogNote>
        </SelectionDialog>
      )}
    </SelectionFrame>
  )
}
