import { useState } from 'react'
import { Button, ButtonLink, Dialog, Panel } from '../../components/ui/controls'
import { demoAccounts, formatShortDateTime } from './project-data'
import type { Application } from './project-data'
import { useProjectDemo } from './project-demo-store'
import {
  applicantName,
  emptySelection,
  memberSelection,
} from './project-selection-data'
import { SelectionTable } from './project-selection-ui'
import { Actions, MessagePage, PageHeading } from './project-shared'

function useProjectActivity() {
  const account = useProjectDemo((state) => state.account)
  const applications = useProjectDemo((state) => state.applications)
  const notices = useProjectDemo((state) => state.notices)
  const selections = useProjectDemo((state) => state.selections)
  const mine = applications
    .filter(
      (application) =>
        application.account === account &&
        !notices.some(
          (notice) =>
            notice.id === application.noticeId &&
            notice.recruitmentCancellation,
        ),
    )
    .map((application) => ({
      application,
      selection: selections[application.noticeId] ?? emptySelection,
    }))
    .map((item) => ({
      ...item,
      status: memberSelection(item.application, item.selection),
    }))

  return { account, mine }
}

export function ProjectMyPage() {
  const { account } = useProjectActivity()
  if (account === 'guest')
    return (
      <MessagePage
        title="로그인이 필요한 화면입니다."
        description="학회원 계정으로 로그인하여 내 활동을 확인해 주세요."
      />
    )
  return (
    <div className="project-my-page">
      <PageHeading
        title="My Page"
        description="내 지원과 진행 활동, 참여 이력을 한곳에서 확인합니다."
      />
      <ProjectMyPageSections />
    </div>
  )
}

export function ProjectMyPageSections() {
  const { account, mine } = useProjectActivity()
  const [record, setRecord] = useState<Application>()
  const active = mine.filter(({ status }) => status.active)
  const completed = mine.filter(({ status }) => status.complete)
  const applications = mine.filter(
    ({ application, status }) => !application.cancelledAt && !status.ended,
  )
  const applicant = mine.find(
    ({ application }) => application.id === 'act-applicant-1',
  )
  const memberName = applicant
    ? applicantName(applicant.application)
    : demoAccounts[account].name

  return (
    <div className="project-stack project-selection">
      <Panel title={memberName}>
        <p>{demoAccounts[account].label}</p>
        <p>
          Project 진행 {active.length}건 · 완료 {completed.length}건
        </p>
      </Panel>
      <Panel title="01 · 내 지원 현황">
        <p>
          {applications.length
            ? '지원 ' +
              applications.length +
              '건의 접수 상태와 공개된 결과를 확인합니다.'
            : '진행 중인 지원이 없습니다.'}
        </p>
        <Actions compact>
          <ButtonLink to="/projects/applications">결과 확인하기</ButtonLink>
          <ButtonLink tone="secondary" to="/projects/applications?tab=ended">
            지원 현황 조회하기
          </ButtonLink>
        </Actions>
      </Panel>
      <Panel title="02 · 진행 중 활동">
        {active.length ? (
          <SelectionTable
            columns={['활동', '상태', '역할 / 진행 현황', '이동']}
            rows={active.map(({ application }) => ({
              id: application.id,
              cells: [
                application.title + ' · ' + application.semester,
                'Project · 진행 중',
                application.firstRole || '참여자',
                <ButtonLink
                  tone="secondary"
                  to={'/projects/' + application.noticeId}
                >
                  공고 상세 조회하기
                </ButtonLink>,
              ],
            }))}
          />
        ) : (
          <p>현재 진행 중인 활동이 없습니다.</p>
        )}
      </Panel>
      <Panel title="03 · 참여 완료 이력">
        {completed.length ? (
          <SelectionTable
            columns={['활동 / 학기', '종류', '역할 / 상태', '기록']}
            rows={completed.map(({ application }) => ({
              id: application.id,
              cells: [
                application.title + ' · ' + application.semester,
                'Project',
                (application.firstRole || '참여자') + ' · 완료',
                <Button tone="secondary" onClick={() => setRecord(application)}>
                  활동 기록 조회하기
                </Button>,
              ],
            }))}
          />
        ) : (
          <p>참여를 완료한 Project가 없습니다.</p>
        )}
        <Actions compact>
          <ButtonLink tone="secondary" to="/mypage/completions">
            전체 이력 조회하기
          </ButtonLink>
        </Actions>
      </Panel>
      {record && (
        <Dialog
          title="참여 완료 이력"
          className="project-dialog--outcome"
          onDismiss={() => setRecord(undefined)}
          actions={
            <Button tone="secondary" onClick={() => setRecord(undefined)}>
              닫기
            </Button>
          }
        >
          <div className="project-dialog-note">
            <strong>{record.title}</strong>
            <p>
              {record.semester} · Project · {record.firstRole || '참여자'} ·
              완료
            </p>
            <p>
              활동 종료{' '}
              {formatShortDateTime(
                mine.find(({ application }) => application.id === record.id)
                  ?.selection.endedAt ?? '',
              )}
            </p>
          </div>
        </Dialog>
      )}
    </div>
  )
}

export function ProjectCompletions() {
  const { account, mine } = useProjectActivity()
  if (account === 'guest')
    return (
      <MessagePage
        title="로그인이 필요한 화면입니다."
        description="학회원 계정으로 로그인하여 참여 완료 이력을 확인해 주세요."
      />
    )
  const completed = mine
    .filter(({ status }) => status.complete)
    .sort((left, right) =>
      (right.selection.endedAt ?? '').localeCompare(
        left.selection.endedAt ?? '',
      ),
    )
  return (
    <div className="project-my-page">
      <PageHeading
        title="전체 참여 완료 이력"
        description="완료한 Project를 날짜순으로 표시합니다."
      />
      <Panel title="완료 활동">
        {completed.length ? (
          <SelectionTable
            columns={['활동', '학기', '종류', '최종 역할 / 상태']}
            rows={completed.map(({ application }) => ({
              id: application.id,
              cells: [
                application.title,
                application.semester,
                'Project',
                (application.firstRole || '참여자') + ' · 완료',
              ],
            }))}
          />
        ) : (
          <p>참여를 완료한 Project가 없습니다.</p>
        )}
      </Panel>
      <Actions>
        <ButtonLink tone="secondary" to="/mypage">
          &lt; My Page로 돌아가기
        </ButtonLink>
      </Actions>
    </div>
  )
}
