import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { Button, ButtonLink, Dialog, Panel } from '../../components/ui/controls'
import {
  audienceLabels,
  formatShortDateTime,
  getProjectCapacity,
  getRecruitmentStatus,
} from './project-data'
import { useProjectDemo } from './project-demo-store'
import { RecruitmentCancellationDialog } from './project-recruitment-dialogs'
import { managedStatus } from './project-selection-data'
import { SelectionFrame } from './project-selection-ui'
import {
  Actions,
  MessagePage,
  NoticeContent,
  PageHeading,
  ProjectAdminBar,
  ProjectTabs,
} from './project-shared'

export function AdminProjects() {
  const notices = useProjectDemo((state) => state.notices)
  const selections = useProjectDemo((state) => state.selections)
  const [params] = useSearchParams()
  const published = notices.find(
    (notice) => notice.id === params.get('published'),
  )
  const completed = notices.filter(
    (notice) =>
      selections[notice.id]?.endedAt || selections[notice.id]?.cancelledAt,
  )
  const managing = notices.filter(
    (notice) =>
      !completed.includes(notice) &&
      (!notice.publishedAt ||
        managedStatus(notice, selections[notice.id]) !== '완료'),
  )

  return (
    <>
      <ProjectAdminBar />
      <PageHeading
        title="프로젝트·스터디 관리"
        description="초안부터 모집, 선발, 활동 종료까지 관리합니다."
      />
      <ProjectTabs>
        <Button aria-current="page">프로젝트</Button>
        <Button tone="secondary" aria-disabled="true">
          스터디
        </Button>
      </ProjectTabs>
      {published && (
        <span className="sr-only" role="status">
          {published.draft.title} 공고가 게시되었습니다.
        </span>
      )}
      <div className="project-admin-list">
        <Panel title="현재 관리 중인 프로젝트">
          {managing.length ? (
            <div className="project-admin-table-wrap">
              <table className="project-admin-table">
                <thead>
                  <tr>
                    <th scope="col">프로젝트</th>
                    <th scope="col">학기</th>
                    <th scope="col">상태</th>
                    <th scope="col">정원</th>
                    <th scope="col">관리</th>
                  </tr>
                </thead>
                <tbody>
                  {managing.map((notice) => {
                    const { id, draft, publishedAt } = notice
                    const capacity = getProjectCapacity(draft)
                    return (
                      <tr key={id}>
                        <td>{draft.title || '새 프로젝트'}</td>
                        <td>{draft.semester}</td>
                        <td>
                          {publishedAt
                            ? managedStatus(notice, selections[id])
                            : '초안'}
                        </td>
                        <td>{capacity ? `${capacity}명` : '미설정'}</td>
                        <td>
                          <div className="project-admin-table-actions">
                            <ButtonLink
                              tone="secondary"
                              to={
                                publishedAt
                                  ? `/admin/projects/${id}/preview`
                                  : `/admin/projects/${id}/edit`
                              }
                            >
                              {publishedAt ? '공고 관리' : '이어서 작성하기'}
                            </ButtonLink>
                            {publishedAt ? (
                              <ButtonLink
                                tone="secondary"
                                to={`/admin/projects/${id}/operations`}
                              >
                                참여자 관리
                              </ButtonLink>
                            ) : (
                              <Button tone="secondary" disabled>
                                참여자 관리
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p>현재 관리 중인 프로젝트가 없습니다.</p>
          )}
          <ButtonLink
            className={managing.length ? '' : 'project-margin-top'}
            to="/admin/projects/new"
          >
            + 새 활동 만들기
          </ButtonLink>
        </Panel>
        <Panel title="완료된 활동">
          <p>완료된 프로젝트의 참여 및 기여 이력을 확인합니다.</p>
          {completed.map((item) => (
            <p key={item.id} className="project-margin-top">
              <ButtonLink
                tone="secondary"
                to={`/admin/projects/${item.id}/operations`}
              >
                {item.draft.title} · {managedStatus(item, selections[item.id])}
              </ButtonLink>
            </p>
          ))}
          <ButtonLink
            className="project-margin-top"
            tone="secondary"
            to="/projects/all?status=완료"
          >
            완료 활동 조회하기
          </ButtonLink>
        </Panel>
      </div>
    </>
  )
}

export function AdminProjectPreview() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const notice = useProjectDemo((state) =>
    state.notices.find((item) => item.id === projectId),
  )
  const publish = useProjectDemo((state) => state.publish)
  const setFeatured = useProjectDemo((state) => state.setFeatured)
  const cancelRecruitment = useProjectDemo((state) => state.cancelRecruitment)
  const selection = useProjectDemo((state) => state.selections[projectId ?? ''])
  const [confirm, setConfirm] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [error, setError] = useState('')
  const [featuredMessage, setFeaturedMessage] = useState('')
  if (!notice)
    return (
      <MessagePage
        title="미리 볼 공고가 없습니다."
        description="공고를 작성하고 미리보기로 이동해 주세요."
      />
    )
  const { id, draft, publishedAt } = notice

  if (publishedAt) {
    const canCancel =
      !notice.recruitmentCancellation &&
      !selection?.published.length &&
      ['모집 중', '모집 예정'].includes(getRecruitmentStatus(draft))
    return (
      <SelectionFrame
        notice={notice}
        section="recruit"
        title="모집 공고"
        description="게시한 공고의 공개 내용을 확인합니다."
      >
        <Panel title="게시 설정 · 대표 공고 / 이미지">
          <label className="project-check project-editor-featured">
            <input
              type="checkbox"
              checked={Boolean(draft.featured)}
              disabled={Boolean(notice.recruitmentCancellation)}
              onChange={(event) => {
                const featured = event.currentTarget.checked
                const result = setFeatured(id, featured)
                setFeaturedMessage(
                  'error' in result
                    ? result.error
                    : featured
                      ? '대표 공고로 지정했습니다.'
                      : '대표 공고 지정을 해제했습니다.',
                )
              }}
            />
            대표 공고로 지정
          </label>
          {featuredMessage && <p role="status">{featuredMessage}</p>}
        </Panel>
        {notice.recruitmentCancellation && (
          <Panel title="모집 취소">
            <p>{notice.recruitmentCancellation.reason}</p>
          </Panel>
        )}
        <NoticeContent
          draft={draft}
          status={managedStatus(notice, selection)}
        />
        <Actions compact>
          <ButtonLink tone="secondary" to={`/projects/${id}`}>
            공개 공고 보기
          </ButtonLink>
          {canCancel && (
            <Button tone="danger-secondary" onClick={() => setCancelOpen(true)}>
              모집 취소하기
            </Button>
          )}
        </Actions>
        {cancelOpen && (
          <RecruitmentCancellationDialog
            published
            onDismiss={() => setCancelOpen(false)}
            onConfirm={(reason) => {
              const result = cancelRecruitment(id, reason)
              if ('error' in result) return result.error
              setCancelOpen(false)
            }}
          />
        )}
      </SelectionFrame>
    )
  }

  function confirmPublish() {
    const result = publish(id)
    if ('error' in result) {
      setError(result.error)
      return
    }
    void navigate(
      `/admin/projects?published=${encodeURIComponent(result.value)}`,
      { replace: true },
    )
  }

  return (
    <div className="project-admin-preview">
      <ProjectAdminBar />
      <PageHeading
        title="공고 미리보기"
        description="게시 전 지원자가 보게 될 내용을 확인하세요."
      />
      <div className="project-stack">
        <NoticeContent draft={draft} preview />
      </div>
      <Actions>
        <ButtonLink tone="secondary" to={`/admin/projects/${id}/edit`}>
          작성 화면으로 돌아가기
        </ButtonLink>
        <Button
          onClick={() => {
            setError('')
            setConfirm(true)
          }}
        >
          공고 게시하기
        </Button>
      </Actions>
      {confirm && (
        <Dialog
          title="모집 공고를 게시하시겠습니까?"
          className="project-dialog--top"
          onDismiss={() => setConfirm(false)}
          actions={
            <>
              <Button tone="secondary" onClick={() => setConfirm(false)}>
                취소
              </Button>
              <Button onClick={confirmPublish}>공고 게시하기</Button>
            </>
          }
        >
          <div className="project-dialog-note">
            <strong>게시 내용 확인</strong>
            <p>
              {draft.title} · {draft.semester} ·{' '}
              {audienceLabels[draft.audience]}
            </p>
            <p>
              모집 마감 {formatShortDateTime(draft.recruitEnd)} · 전체 정원{' '}
              {getProjectCapacity(draft) || '미설정'}
              {getProjectCapacity(draft) > 0 && '명'}
            </p>
            <p>첫 지원서가 제출된 뒤 지원 구조는 잠깁니다.</p>
          </div>
          {error && (
            <p className="ui-field__error" role="alert">
              {error}
            </p>
          )}
        </Dialog>
      )}
    </div>
  )
}
