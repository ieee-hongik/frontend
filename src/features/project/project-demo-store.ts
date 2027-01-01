import { create } from 'zustand'
import {
  checkApplication,
  checkDraft,
  demoNotices,
  getApplyBlock,
  getRecruitmentStatus,
} from './project-data'
import type {
  Application,
  ApplicationInput,
  ApplyBlock,
  DemoAccount,
  ProjectDraft,
  ProjectNotice,
} from './project-data'

const storageKey = 'ieee-project-demo-v1'
const accountKey = 'ieee-project-demo-account'

type DemoWithdrawal = 'selection' | 'participation'
type Workspace = {
  notices: ProjectNotice[]
  applications: Application[]
  demoWithdrawals: Partial<Record<DemoAccount, Record<string, DemoWithdrawal>>>
}
type Result<T> = { value: T } | { error: string; block?: ApplyBlock }

function readWorkspace(): Workspace {
  try {
    const stored = localStorage.getItem(storageKey)
    if (stored) {
      const workspace = JSON.parse(stored) as Partial<Workspace>
      if (
        Array.isArray(workspace.notices) &&
        Array.isArray(workspace.applications)
      )
        return {
          notices: workspace.notices,
          applications: workspace.applications,
          demoWithdrawals: workspace.demoWithdrawals ?? {},
        }
    }
  } catch {
    // A fresh demo also works when browser storage is unavailable.
  }
  return { notices: demoNotices(), applications: [], demoWithdrawals: {} }
}

function readAccount(): DemoAccount {
  try {
    const account = sessionStorage.getItem(accountKey)
    if (
      account === 'student' ||
      account === 'member' ||
      account === 'restricted' ||
      account === 'admin'
    )
      return account
  } catch {
    // Start as a visitor when browser storage is unavailable.
  }
  return 'guest'
}

type ProjectDemo = Workspace & {
  account: DemoAccount
  setAccount: (account: DemoAccount) => void
  saveDraft: (draft: ProjectDraft, id?: string) => Result<string>
  removeDraft: (id: string) => Result<string>
  publish: (id: string) => Result<string>
  submit: (
    id: string,
    input: ApplicationInput,
    editing?: boolean,
  ) => Result<string>
  cancelApplication: (id: string) => Result<string>
  withdrawDemoApplication: (
    id: string,
    kind: DemoWithdrawal,
  ) => Result<DemoWithdrawal>
}

export const useProjectDemo = create<ProjectDemo>((set, get) => {
  function saveWorkspace<T>(changes: Partial<Workspace>, value: T): Result<T> {
    const { notices, applications, demoWithdrawals } = get()
    const workspace = { notices, applications, demoWithdrawals, ...changes }
    try {
      localStorage.setItem(storageKey, JSON.stringify(workspace))
    } catch {
      return {
        error:
          '브라우저에 저장할 수 없습니다. 이미지 용량 또는 브라우저 저장 공간을 확인해 주세요.',
      }
    }
    set(workspace)
    return { value }
  }

  return {
    ...readWorkspace(),
    account: readAccount(),
    setAccount: (account) => {
      try {
        sessionStorage.setItem(accountKey, account)
      } catch {
        // The demo account can still change for the current view.
      }
      set({ account })
    },
    withdrawDemoApplication: (id, kind) => {
      const { account, demoWithdrawals } = get()
      if (account === 'guest') {
        return { error: '로그인이 필요합니다.' }
      }
      const accountWithdrawals = demoWithdrawals[account] ?? {}
      const recorded = accountWithdrawals[id]
      if (recorded) return { value: recorded }

      return saveWorkspace(
        {
          demoWithdrawals: {
            ...demoWithdrawals,
            [account]: { ...accountWithdrawals, [id]: kind },
          },
        },
        kind,
      )
    },
    saveDraft: (draft, id) => {
      const { account, applications, notices } = get()
      if (account !== 'admin')
        return { error: '관리자만 공고를 저장할 수 있습니다.' }
      const current = notices.find((notice) => notice.id === id)
      if (id && (!current || current.publishedAt))
        return { error: '편집할 수 있는 초안이 없습니다.' }

      const notice: ProjectNotice = { id: id ?? crypto.randomUUID(), draft }
      const next = current
        ? notices.map((item) => (item.id === notice.id ? notice : item))
        : [...notices, notice]
      return saveWorkspace({ notices: next, applications }, notice.id)
    },
    removeDraft: (id) => {
      const { account, applications, notices } = get()
      if (
        account !== 'admin' ||
        !notices.some((notice) => notice.id === id && !notice.publishedAt)
      ) {
        return { error: '삭제할 수 있는 초안이 없습니다.' }
      }
      return saveWorkspace(
        { notices: notices.filter((notice) => notice.id !== id), applications },
        id,
      )
    },
    publish: (id) => {
      const { account, notices, applications } = get()
      if (account !== 'admin')
        return { error: '관리자만 공고를 게시할 수 있습니다.' }
      const notice = notices.find((item) => item.id === id)
      if (!notice) return { error: '게시할 초안을 찾을 수 없습니다.' }
      if (notice.publishedAt) return { value: id }
      if (Object.keys(checkDraft(notice.draft)).length)
        return { error: '공고의 필수 입력 항목을 확인해 주세요.' }

      const now = Date.now()
      if (
        ['마감', '진행 중', '완료'].includes(
          getRecruitmentStatus(notice.draft, now),
        )
      ) {
        return { error: '모집 마감이 지난 공고는 게시할 수 없습니다.' }
      }
      const openCount = notices.filter(
        (item) =>
          item.publishedAt &&
          getRecruitmentStatus(item.draft, now) === '모집 중',
      ).length
      if (
        getRecruitmentStatus(notice.draft, now) === '모집 중' &&
        openCount >= 10
      ) {
        return { error: '모집 중인 공개 공고는 10개까지 게시할 수 있습니다.' }
      }
      const next = notices.map((item) =>
        item.id === id
          ? { ...item, publishedAt: new Date(now).toISOString() }
          : item,
      )
      return saveWorkspace({ notices: next, applications }, id)
    },
    submit: (id, input, editing = false) => {
      const { account, applications, notices } = get()
      const notice = notices.find((item) => item.id === id && item.publishedAt)
      if (!notice) return { error: '공개된 공고를 찾을 수 없습니다.' }
      const duplicate = applications.find(
        (item) => item.noticeId === id && item.account === account,
      )
      if (duplicate && !duplicate.cancelledAt && !editing)
        return { value: duplicate.id }
      if (editing && (!duplicate || duplicate.cancelledAt))
        return { error: '수정할 수 있는 지원서가 없습니다.' }
      const block = getApplyBlock(notice.draft, account)
      if (block) return { error: '현재 이 공고에 지원할 수 없습니다.', block }
      if (Object.keys(checkApplication(notice.draft, input)).length)
        return { error: '지원서 입력 내용을 확인해 주세요.' }

      const { draft } = notice
      const now = new Date().toISOString()
      const application: Application = {
        id: duplicate?.id ?? crypto.randomUUID(),
        noticeId: id,
        title: draft.title,
        semester: draft.semester,
        submittedAt: duplicate?.submittedAt ?? now,
        updatedAt: duplicate ? now : undefined,
        account,
        group:
          draft.groups.find((group) => group.id === input.group)?.label ?? '',
        firstRole: input.firstRole,
        secondRole: input.secondRole,
        answers: draft.questions.map((question) => ({
          id: question.id,
          label: question.label,
          value: input.answers[question.id]?.trim() ?? '',
        })),
      }
      return saveWorkspace(
        {
          notices,
          applications: duplicate
            ? applications.map((item) =>
                item.id === duplicate.id ? application : item,
              )
            : [...applications, application],
        },
        application.id,
      )
    },
    cancelApplication: (id) => {
      const { account, applications, notices } = get()
      const application = applications.find(
        (item) => item.id === id && item.account === account,
      )
      const notice = notices.find((item) => item.id === application?.noticeId)
      if (!application || !notice || application.cancelledAt)
        return { error: '지원 내역을 찾을 수 없습니다.' }
      if (getRecruitmentStatus(notice.draft) !== '모집 중')
        return { error: '모집 마감 후에는 지원을 취소할 수 없습니다.' }
      return saveWorkspace(
        {
          notices,
          applications: applications.map((item) =>
            item.id === id
              ? { ...item, cancelledAt: new Date().toISOString() }
              : item,
          ),
        },
        id,
      )
    },
  }
})
