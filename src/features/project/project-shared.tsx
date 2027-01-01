import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import ieeeMark from '../../assets/ieee-mark.svg'
import { Button, ButtonLink, Dialog, Panel } from '../../components/ui/controls'
import {
  audienceLabels,
  currentSemester,
  demoAccounts,
  formatDay,
  formatShortDateTime,
  getProjectCapacity,
  getRecruitmentStatus,
} from './project-data'
import type { ApplyBlock, DemoAccount, ProjectDraft } from './project-data'
import { useProjectDemo } from './project-demo-store'
import { ProjectMarkdown } from './project-markdown'

export function ProjectLayout() {
  const account = useProjectDemo((state) => state.account)
  const setAccount = useProjectDemo((state) => state.setAccount)
  const { pathname, search } = useLocation()
  const main = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const requested = new URLSearchParams(search).get('demo')
    if (requested && Object.hasOwn(demoAccounts, requested)) {
      setAccount(requested as DemoAccount)
    }
  }, [search, setAccount])

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [pathname])
  return (
    <div className="project-shell">
      <a className="project-skip" href="#project-content">
        본문으로 이동
      </a>
      <header className="project-header">
        <Link
          to="/projects"
          className="project-brand"
          aria-label="IEEE Hongik Student Branch"
        >
          <img src={ieeeMark} alt="" width="134" height="43" />
          <span>IEEE Hongik Student Branch</span>
        </Link>
        <nav aria-label="Project 메뉴" className="project-nav">
          <details className="project-nav-dropdown">
            <summary className="ui-button ui-button--outline">
              About Us <span className="project-nav-caret" aria-hidden="true" />
            </summary>
            <div className="project-nav-menu">IEEE Hongik Student Branch</div>
          </details>
          <details className="project-nav-dropdown">
            <summary className="ui-button ui-button--outline">
              Tech Hub <span className="project-nav-caret" aria-hidden="true" />
            </summary>
            <div className="project-nav-menu">
              <Link
                to="/projects"
                onClick={(event) => {
                  event.currentTarget
                    .closest('details')
                    ?.removeAttribute('open')
                }}
              >
                Project
              </Link>
              {account !== 'guest' && account !== 'admin' && (
                <Link
                  to="/mypage"
                  onClick={(event) => {
                    event.currentTarget
                      .closest('details')
                      ?.removeAttribute('open')
                  }}
                >
                  My Page
                </Link>
              )}
              {account === 'admin' && (
                <Link
                  to="/admin/projects"
                  onClick={(event) => {
                    event.currentTarget
                      .closest('details')
                      ?.removeAttribute('open')
                  }}
                >
                  프로젝트·스터디 관리
                </Link>
              )}
            </div>
          </details>
          {account === 'guest' ? (
            <Button tone="outline" onClick={() => setAccount('member')}>
              Log in
            </Button>
          ) : (
            <Button tone="outline" onClick={() => setAccount('guest')}>
              Logout
            </Button>
          )}
        </nav>
      </header>
      <main
        id="project-content"
        className="project-content"
        tabIndex={-1}
        ref={main}
      >
        <Outlet />
      </main>
    </div>
  )
}

export function PageHeading({
  title,
  description,
}: {
  title: string
  description?: string
}) {
  return (
    <div className="project-heading">
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
  )
}

export function Actions({
  children,
  compact = false,
}: {
  children: ReactNode
  compact?: boolean
}) {
  return (
    <div
      className={
        compact ? 'project-actions project-actions--compact' : 'project-actions'
      }
    >
      {children}
    </div>
  )
}

export function ProjectAdminBar() {
  return (
    <div className="project-admin-bar">
      <p>{currentSemester()} · 관리자</p>
      <div>
        <ButtonLink tone="secondary" to="/admin/projects">
          프로젝트·스터디 관리
        </ButtonLink>
        <Button tone="secondary" aria-disabled="true">
          학회원 관리
        </Button>
      </div>
    </div>
  )
}

export function ProjectTabs({ children }: { children: ReactNode }) {
  return <div className="project-tabs">{children}</div>
}

const projectAdminTabs = [
  { id: 'recruit', label: '모집', route: 'preview' },
  { id: 'selection', label: '선발', route: 'selection' },
  { id: 'operations', label: '운영·종료', route: 'operations' },
] as const

export function ProjectAdminTabs({
  active = 'recruit',
  publishedId,
}: {
  active?: (typeof projectAdminTabs)[number]['id']
  publishedId?: string
} = {}) {
  return (
    <ProjectTabs>
      {projectAdminTabs.map(({ id, label, route }) => {
        if (id === active)
          return (
            <Button key={id} aria-current="page">
              {label}
            </Button>
          )
        return publishedId ? (
          <ButtonLink
            key={id}
            tone="secondary"
            to={`/admin/projects/${publishedId}/${route}`}
          >
            {label}
          </ButtonLink>
        ) : (
          <Button key={id} tone="secondary" aria-disabled="true">
            {label}
          </Button>
        )
      })}
    </ProjectTabs>
  )
}

export function MessagePage({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <>
      <PageHeading title={title} />
      <Panel>
        <p>{description}</p>
      </Panel>
      <Actions>
        <ButtonLink tone="secondary" to="/projects">
          Project 목록으로 돌아가기
        </ButtonLink>
      </Actions>
    </>
  )
}

export function AdminOnly({ children }: { children: ReactNode }) {
  const account = useProjectDemo((state) => state.account)
  if (account !== 'admin') {
    return (
      <MessagePage
        title="관리자 권한이 필요합니다."
        description="관리자 계정으로 공고를 관리할 수 있습니다."
      />
    )
  }
  return children
}

export function Artwork({
  value,
  style,
}: {
  value: string
  style: 'cover' | 'poster'
}) {
  const placeholder = !value || value.startsWith('demo:')

  return (
    <div className={`project-artwork project-artwork--${style}`}>
      {placeholder ? (
        <div
          className={
            value === 'demo:green' && style === 'poster'
              ? 'project-artwork__placeholder project-artwork__placeholder--act'
              : 'project-artwork__placeholder'
          }
        >
          {style === 'cover' ? 'Cover 썸네일' : 'Poster 이미지'}
        </div>
      ) : (
        <img src={value} alt={style === 'poster' ? '모집 공고 포스터' : ''} />
      )}
    </div>
  )
}

export function ScheduleDetails({ draft }: { draft: ProjectDraft }) {
  return (
    <dl className="project-schedule">
      <div>
        <dt>모집</dt>
        <dd>
          {formatShortDateTime(draft.recruitStart)} -{' '}
          {formatShortDateTime(draft.recruitEnd)}
        </dd>
      </div>
      <div>
        <dt>활동</dt>
        <dd>
          {formatDay(draft.activityStart)} - {formatDay(draft.activityEnd)}
        </dd>
      </div>
      <div>
        <dt>정원</dt>
        <dd>
          {getProjectCapacity(draft)
            ? `${getProjectCapacity(draft)}명`
            : '미설정'}
        </dd>
      </div>
    </dl>
  )
}

export function NoticeContent({
  draft,
  preview = false,
  status = getRecruitmentStatus(draft),
}: {
  draft: ProjectDraft
  preview?: boolean
  status?: string
}) {
  const information = (
    <>
      <p className="project-notice-meta">
        {draft.semester} · {audienceLabels[draft.audience]} · {status}
      </p>
      <ScheduleDetails draft={draft} />
      <Artwork value={draft.poster} style="poster" />
    </>
  )
  const bodySections = draft.description
    .split(/\n(?=#{1,6}\s)/)
    .map((block) => block.trim())
    .filter(Boolean)
  const qualificationSection = bodySections.find((block) =>
    /^#{1,6}\s+(?:지원 자격|모집 안내)\s*\n/.test(block),
  )
  const introduction = bodySections
    .filter((block) => block !== qualificationSection)
    .map((block) => block.replace(/^#{1,6}\s+프로젝트 소개\s*\n/, ''))
    .join('\n\n')

  const qualification = (
    <>
      <ProjectMarkdown
        source={
          qualificationSection?.replace(/^#{1,6}[^\n]*\n/, '') ||
          draft.eligibility ||
          (draft.audience === 'members'
            ? '현 학기 학회원이 지원할 수 있습니다.'
            : '공고의 지원 조건을 확인해 주세요.')
        }
      />
      {draft.groups.length > 0 && (
        <ul className="project-bullets">
          <li>
            모집 구분:{' '}
            {draft.groups
              .map((group) => `${group.label} ${group.capacity}명`)
              .join(' / ')}
          </li>
          {draft.roles.length > 0 && (
            <li>모집 역할: {draft.roles.join(' / ')}</li>
          )}
          {draft.roles.length > 0 && <li>희망 역할 1순위 필수, 2순위 선택</li>}
        </ul>
      )}
      {!draft.groups.length && draft.roles.length > 0 && (
        <p>모집 역할: {draft.roles.join(' / ')}</p>
      )}
    </>
  )
  const selection = (
    <ul className="project-bullets">
      {draft.questions.length > 0 && (
        <li>{draft.questions.map((question) => question.label).join(' / ')}</li>
      )}
      <li>
        {[
          '지원서 심사',
          ...draft.stages.filter((stage) => stage !== '서류'),
          '최종 결과 발표',
        ].join(' → ')}
      </li>
      <li>모집 마감 전까지 제출 내용을 수정할 수 있습니다.</li>
    </ul>
  )

  if (preview) {
    return (
      <>
        <Panel
          title={`${draft.title} · ${draft.semester} 모집`}
          className="project-preview-summary"
        >
          <p>
            {audienceLabels[draft.audience]} · {formatDay(draft.recruitEnd)}{' '}
            마감
          </p>
          <p>
            전체 정원 {getProjectCapacity(draft)}명
            {draft.groups.length > 0 &&
              ` · ${draft.groups.map((group) => `${group.label} ${group.capacity}명`).join(' / ')}`}
          </p>
          <p>
            활동 {formatDay(draft.activityStart)}-{formatDay(draft.activityEnd)}
          </p>
          {draft.roles.length > 0 && <p>{draft.roles.join(' / ')}</p>}
        </Panel>
        <Panel title="프로젝트 소개">
          <ProjectMarkdown source={introduction} />
        </Panel>
        {qualificationSection && (
          <Panel title="지원 자격">{qualification}</Panel>
        )}
        <Panel title="지원서 및 선발">{selection}</Panel>
      </>
    )
  }

  return (
    <div className="project-notice-detail">
      {information}
      <section>
        <h2>프로젝트 소개</h2>
        <ProjectMarkdown source={introduction} />
      </section>
      <section>
        <h2>지원 자격</h2>
        {qualification}
      </section>
      <section>
        <h2>지원 및 선발</h2>
        {selection}
      </section>
    </div>
  )
}

const applyMessages: Record<
  ApplyBlock,
  { title: string; heading: string; body: string }
> = {
  login: {
    title: '로그인이 필요한 화면입니다.',
    heading: '학회원 전용 콘텐츠',
    body: 'Study와 학회원 전용 Project는 이용하려면 로그인이 필요합니다. 전체 대상 Project도 지원하려면 로그인해야 합니다.',
  },
  membership: {
    title: '지원 자격을 확인해 주세요.',
    heading: '학회원 전용 콘텐츠',
    body: '현 학기 학회원 자격이 확인된 계정으로 지원할 수 있습니다.',
  },
  restriction: {
    title: '프로젝트 참여가 제한된 계정입니다.',
    heading: '참여 제한 안내',
    body: '참여 제한 기간에는 새 프로젝트에 지원할 수 없습니다.',
  },
  closed: {
    title: '현재 지원할 수 없습니다.',
    heading: '모집 기간 안내',
    body: '지원은 공고에 표시된 모집 기간에만 제출할 수 있습니다.',
  },
}

export function EligibilityDialog({
  block,
  onDismiss,
  onLogin,
}: {
  block: ApplyBlock
  onDismiss: () => void
  onLogin: () => void
}) {
  const message = applyMessages[block]
  return (
    <Dialog
      title={message.title}
      onDismiss={onDismiss}
      actions={
        <>
          <Button tone="secondary" onClick={onDismiss}>
            {block === 'login' ? '취소' : '확인'}
          </Button>
          {block === 'login' && <Button onClick={onLogin}>Log in</Button>}
        </>
      }
    >
      <div className="project-dialog-note">
        <strong>{message.heading}</strong>
        <p>{message.body}</p>
      </div>
    </Dialog>
  )
}
