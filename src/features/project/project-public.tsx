import { useState } from 'react'
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router'
import {
  Button,
  ButtonLink,
  Field,
  Input,
  Panel,
  Select,
} from '../../components/ui/controls'
import { formatDay, getApplyBlock } from './project-data'
import type { ApplyBlock } from './project-data'
import { useProjectDemo } from './project-demo-store'
import { managedStatus } from './project-selection-data'
import {
  Actions,
  Artwork,
  EligibilityDialog,
  MessagePage,
  NoticeContent,
  PageHeading,
} from './project-shared'

const pageSize = 6
const statuses = ['모집 예정', '모집 중', '마감', '진행 중', '완료', '취소']

function listReturn(value: unknown) {
  return typeof value === 'string' &&
    /^\/projects(?:\/all)?(?:\?|$)/.test(value)
    ? value
    : '/projects'
}

export function ProjectList({ archive = false }: { archive?: boolean }) {
  const notices = useProjectDemo((state) => state.notices)
  const selections = useProjectDemo((state) => state.selections)
  const [parameters, setParameters] = useSearchParams()
  const location = useLocation()
  const status = parameters.get('status') ?? ''
  const semester = parameters.get('semester') ?? ''
  const query = parameters.get('q') ?? ''

  const published = notices
    .filter((notice) => notice.publishedAt)
    .map((notice) => ({
      ...notice,
      status: managedStatus(notice, selections[notice.id]),
    }))
  const available = published.filter(
    (notice) => archive || notice.status === '모집 중',
  )
  const semesters = Array.from(
    new Set(available.map((notice) => notice.draft.semester)),
  )
    .sort()
    .reverse()
  const matches = available.filter(
    ({ draft, status: noticeStatus }) =>
      (!semester || semester === draft.semester) &&
      (!status || status === noticeStatus) &&
      (!query.trim() ||
        `${draft.title} ${draft.description}`
          .toLocaleLowerCase()
          .includes(query.trim().toLocaleLowerCase())),
  )
  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize))
  const page = Math.min(
    pageCount,
    Math.max(1, Number.parseInt(parameters.get('page') ?? '1', 10) || 1),
  )
  const shown = matches.slice((page - 1) * pageSize, page * pageSize)
  const returnTo = location.pathname + location.search
  const pageTitle = archive ? '전체 Project' : 'Project'

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(parameters)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParameters(next, { replace: key === 'q' })
  }

  return (
    <div
      className={
        available.length && !archive
          ? 'project-list-view project-list-view--recruiting'
          : 'project-list-view'
      }
    >
      <PageHeading
        title={pageTitle}
        description={
          archive
            ? '학기별 프로젝트를 확인할 수 있습니다.'
            : available.length
              ? '현재 모집 중인 프로젝트를 확인하세요.'
              : '현재 모집 중인 프로젝트를 안내합니다.'
        }
      />
      {(archive || semester || status || query) && (
        <div
          className="project-filters"
          role="search"
          aria-label="Project 검색"
        >
          <Field id="project-semester" label="학기">
            <Select
              id="project-semester"
              value={semester}
              onChange={(event) =>
                setFilter('semester', event.currentTarget.value)
              }
            >
              <option value="">전체 학기</option>
              {semesters.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </Select>
          </Field>
          {archive && (
            <Field id="project-status" label="상태">
              <Select
                id="project-status"
                value={status}
                onChange={(event) =>
                  setFilter('status', event.currentTarget.value)
                }
              >
                <option value="">전체 상태</option>
                {statuses.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </Select>
            </Field>
          )}
          <Field id="project-search" label="프로젝트 검색">
            <Input
              id="project-search"
              type="search"
              placeholder="제목으로 검색"
              value={query}
              onChange={(event) => setFilter('q', event.currentTarget.value)}
            />
          </Field>
        </div>
      )}
      {!shown.length ? (
        <Panel
          title={
            available.length
              ? '검색 결과가 없습니다.'
              : archive
                ? '공개된 프로젝트가 없습니다.'
                : '모집 중인 프로젝트가 없습니다.'
          }
        >
          <p>
            {available.length
              ? '다른 검색어나 필터로 다시 검색해 주세요.'
              : '새 모집이 시작되면 이곳에서 확인할 수 있습니다.'}
          </p>
          {available.length > 0 && (
            <Button
              tone="secondary"
              className="project-margin-top"
              onClick={() => setParameters({})}
            >
              필터 초기화
            </Button>
          )}
        </Panel>
      ) : (
        <ul className="project-card-list" aria-label="Project 목록">
          {shown.map(({ id, draft, status: noticeStatus }) => (
            <li key={id} className="project-card">
              <Artwork value={draft.cover} style="cover" />
              <div className="project-card__body">
                <h2>{draft.title}</h2>
                <p className="project-card__summary">{draft.description}</p>
                <p>
                  {draft.semester} · {noticeStatus} ·{' '}
                  {formatDay(draft.recruitEnd)} 마감
                </p>
              </div>
              <ButtonLink
                to={`/projects/${id}`}
                state={{ returnTo }}
                aria-label={`${draft.title} 공고 조회하기`}
                className="project-card__action"
              >
                공고 조회하기
              </ButtonLink>
            </li>
          ))}
        </ul>
      )}
      {pageCount > 1 && (
        <nav className="project-pagination" aria-label="Project 목록 페이지">
          <Button
            tone="outline"
            disabled={page === 1}
            onClick={() => setFilter('page', String(page - 1))}
          >
            이전
          </Button>
          <span aria-live="polite">
            {page} / {pageCount}
          </span>
          <Button
            tone="outline"
            disabled={page === pageCount}
            onClick={() => setFilter('page', String(page + 1))}
          >
            다음
          </Button>
        </nav>
      )}
      <Actions compact={shown.length > 0}>
        <ButtonLink
          tone="secondary"
          to={archive ? '/projects' : '/projects/all'}
        >
          {archive ? '모집 중인 Project' : '이전 활동 조회하기'}
        </ButtonLink>
        {!archive && (
          <ButtonLink to="/projects/applications">
            내 지원 현황 조회하기
          </ButtonLink>
        )}
      </Actions>
    </div>
  )
}

export function ProjectDetail() {
  const { projectId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const notice = useProjectDemo((state) =>
    state.notices.find((item) => item.id === projectId && item.publishedAt),
  )
  const account = useProjectDemo((state) => state.account)
  const selection = useProjectDemo((state) => state.selections[projectId ?? ''])
  const setAccount = useProjectDemo((state) => state.setAccount)
  const previousApplication = useProjectDemo((state) =>
    state.applications.find(
      (item) =>
        item.noticeId === projectId &&
        item.account === state.account &&
        !item.cancelledAt,
    ),
  )
  const [block, setBlock] = useState<ApplyBlock>()
  const returnTo = listReturn(location.state?.returnTo)

  if (!notice)
    return (
      <MessagePage
        title="공고를 찾을 수 없습니다."
        description="공개된 Project 목록에서 다시 확인해 주세요."
      />
    )
  const { draft } = notice
  const status = managedStatus(notice, selection)

  function startApplication() {
    const reason = getApplyBlock(draft, account)
    if (reason) setBlock(reason)
    else void navigate(`/projects/${projectId}/apply`, { state: { returnTo } })
  }

  return (
    <div className="project-detail-view">
      <PageHeading title={draft.title} />
      <NoticeContent draft={draft} status={status} />
      <Actions compact>
        <ButtonLink tone="secondary" to={returnTo}>
          &lt; Project 목록으로 돌아가기
        </ButtonLink>
        {previousApplication ? (
          <ButtonLink to={`/projects/applications/${previousApplication.id}`}>
            제출한 지원서 조회
          </ButtonLink>
        ) : (
          <Button disabled={status !== '모집 중'} onClick={startApplication}>
            {status === '모집 중'
              ? '지원하기'
              : status === '모집 예정'
                ? '모집 시작 전'
                : status === '마감'
                  ? '모집 마감'
                  : status}
          </Button>
        )}
      </Actions>
      {block && (
        <EligibilityDialog
          block={block}
          onDismiss={() => setBlock(undefined)}
          onLogin={() => {
            setAccount('member')
            setBlock(getApplyBlock(draft, 'member'))
          }}
        />
      )}
    </div>
  )
}
