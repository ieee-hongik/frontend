import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import {
  Button,
  Dialog,
  Field,
  Input,
  Panel,
  Select,
  Textarea,
} from '../../components/ui/controls'
import {
  blankDraft,
  checkDraft,
  currentSemester,
  formatDay,
  getProjectCapacity,
  maxAnswerLength,
  stages,
} from './project-data'
import type { ProjectDraft, Question } from './project-data'
import { useProjectDemo } from './project-demo-store'
import {
  Actions,
  Artwork,
  MessagePage,
  PageHeading,
  ProjectAdminBar,
  ProjectTabs,
} from './project-shared'

type EditorDialog =
  'activity' | 'group' | 'role' | 'question' | 'stages' | 'leave' | 'delete'
const permittedImages = ['image/png', 'image/jpeg', 'image/webp']
const imageLimit = 500 * 1024
const bodyPlaceholder = [
  '## 프로젝트 소개',
  '활동 소개를 작성하세요',
  '',
  '### 모집 안내',
  '- 지원 자격',
  '- 역할 / 일정',
  '- 기타 안내',
].join('\n')

export function AdminProjectEditor() {
  const { projectId } = useParams()
  const notice = useProjectDemo((state) =>
    state.notices.find((item) => item.id === projectId),
  )
  if (projectId && (!notice || notice.publishedAt)) {
    return (
      <MessagePage
        title="편집할 수 있는 초안이 없습니다."
        description="관리자 공고 목록에서 미게시 초안을 선택해 주세요."
      />
    )
  }
  return (
    <NoticeForm
      key={projectId ?? 'new'}
      id={projectId}
      initial={notice?.draft}
    />
  )
}

function nextSemester(semester: string) {
  const [year, term] = semester.split('-')
  return term === '1' ? `${year}-2` : `${Number(year) + 1}-1`
}

function monthValue(value: string, end: boolean) {
  if (!value) return ''
  const [year, month] = value.split('-').map(Number)
  const day = end ? new Date(Date.UTC(year, month, 0)).getUTCDate() : 1
  return `${value}-${String(day).padStart(2, '0')}T${end ? '23:59' : '00:00'}`
}

function NoticeForm({ id, initial }: { id?: string; initial?: ProjectDraft }) {
  const navigate = useNavigate()
  const saveDraft = useProjectDemo((state) => state.saveDraft)
  const removeDraft = useProjectDemo((state) => state.removeDraft)
  const notices = useProjectDemo((state) => state.notices)
  const [draft, setDraft] = useState(initial ?? blankDraft)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [edited, setEdited] = useState(false)
  const [pendingImage, setPendingImage] = useState(false)
  const [dialog, setDialog] = useState<EditorDialog>()
  const [entry, setEntry] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [question, setQuestion] = useState<Question>()
  const [selectionError, setSelectionError] = useState('')
  const semester = currentSemester()

  function update<K extends keyof ProjectDraft>(
    key: K,
    value: ProjectDraft[K],
  ) {
    setDraft((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: '' }))
    setError('')
    setEdited(true)
  }

  function openDialog(kind: EditorDialog) {
    setEntry('')
    setQuantity(1)
    setSelectionError('')
    setDialog(kind)
  }

  function closeDialog() {
    setDialog(undefined)
    setSelectionError('')
  }

  function save(preview: boolean) {
    const next = {
      ...draft,
      title: draft.title.trim(),
      description: draft.description.trim(),
    }
    if (preview) {
      const nextErrors = checkDraft(next)
      setErrors(nextErrors)
      if (Object.keys(nextErrors).length) {
        setError('필수 입력 항목을 확인해 주세요.')
        return
      }
    }
    const result = saveDraft(next, id)
    if ('error' in result) {
      setError(result.error)
      return
    }
    void navigate(
      preview ? `/admin/projects/${result.value}/preview` : '/admin/projects',
    )
  }

  function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    save(true)
  }

  function readImage(
    key: 'poster' | 'cover',
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    if (!permittedImages.includes(file.type) || file.size > imageLimit) {
      setErrors((current) => ({
        ...current,
        [key]: '500KB 이하의 PNG, JPG, WebP 파일을 선택해 주세요.',
      }))
      return
    }
    setPendingImage(true)
    const reader = new FileReader()
    reader.addEventListener('load', () => {
      if (typeof reader.result === 'string') update(key, reader.result)
    })
    reader.addEventListener('error', () =>
      setErrors((current) => ({
        ...current,
        [key]: '이미지 파일을 읽을 수 없습니다.',
      })),
    )
    reader.addEventListener('loadend', () => setPendingImage(false))
    reader.readAsDataURL(file)
  }

  function addRecruitmentOption() {
    const label = entry.trim()
    if (!label) {
      setSelectionError('이름을 입력해 주세요.')
      return
    }
    if (dialog === 'group') {
      if (
        draft.groups.some((item) => item.label === label) ||
        !Number.isInteger(quantity) ||
        quantity < 1
      ) {
        setSelectionError('다른 구분 이름과 1명 이상의 정원을 입력해 주세요.')
        return
      }
      update('groups', [
        ...draft.groups,
        { id: crypto.randomUUID(), label, capacity: quantity },
      ])
    } else {
      if (draft.roles.includes(label)) {
        setSelectionError('이미 추가한 역할입니다.')
        return
      }
      update('roles', [...draft.roles, label])
    }
    closeDialog()
  }

  function openQuestion(value?: Question) {
    setQuestion(
      value ?? {
        id: crypto.randomUUID(),
        label: '',
        required: true,
        limit: 300,
      },
    )
    openDialog('question')
  }

  function saveQuestion() {
    if (
      !question ||
      !question.label.trim() ||
      !Number.isInteger(question.limit) ||
      !question.limit ||
      question.limit < 1 ||
      question.limit > maxAnswerLength
    ) {
      setSelectionError('문항과 1~3,000자 사이의 답변 제한을 입력해 주세요.')
      return
    }
    const next = { ...question, label: question.label.trim() }
    update(
      'questions',
      draft.questions.some((item) => item.id === question.id)
        ? draft.questions.map((item) => (item.id === question.id ? next : item))
        : [...draft.questions, next],
    )
    closeDialog()
  }

  function confirmDelete() {
    if (id) {
      const result = removeDraft(id)
      if ('error' in result) {
        setSelectionError(result.error)
        return
      }
    }
    void navigate('/admin/projects')
  }

  const activityError = errors.activityStart || errors.activityEnd
  const termOptions = [
    ...new Set([semester, nextSemester(semester), draft.semester]),
  ]
  const related = draft.related ?? []
  const availableRelated = notices.filter(
    (notice) =>
      notice.id !== id && notice.publishedAt && !related.includes(notice.id),
  )

  return (
    <>
      <ProjectAdminBar />
      <PageHeading
        title={
          id
            ? `${draft.title || '프로젝트'} · 공고 관리`
            : '새 프로젝트 모집 공고 만들기'
        }
        description="프로젝트 성격에 필요한 항목만 설정하세요."
      />
      <ProjectTabs>
        <Button aria-current="page">모집</Button>
        <Button tone="secondary" aria-disabled="true">
          선발
        </Button>
        <Button tone="secondary" aria-disabled="true">
          운영·종료
        </Button>
      </ProjectTabs>
      <form
        className="project-stack project-editor"
        noValidate
        onSubmit={preview}
      >
        <Panel title="프로젝트 기본 정보">
          <div className="project-fields">
            <Field id="notice-title" label="프로젝트명" error={errors.title}>
              <Input
                id="notice-title"
                required
                placeholder="프로젝트명을 입력하세요"
                maxLength={100}
                value={draft.title}
                error={errors.title}
                onChange={(event) => update('title', event.currentTarget.value)}
              />
            </Field>
            <Field
              id="notice-semester"
              label="운영 학기"
              error={errors.semester}
            >
              <Select
                id="notice-semester"
                required
                value={draft.semester}
                error={errors.semester}
                onChange={(event) =>
                  update('semester', event.currentTarget.value)
                }
              >
                {termOptions.map((term) => (
                  <option key={term} value={term}>
                    {term}
                    {term === semester ? ' · 현재 학기' : ''}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="notice-audience" label="지원 대상">
              <Select
                id="notice-audience"
                value={draft.audience}
                onChange={(event) =>
                  update(
                    'audience',
                    event.currentTarget.value as ProjectDraft['audience'],
                  )
                }
              >
                <option value="members">학회원 전용</option>
                <option value="all">전체 대상</option>
              </Select>
            </Field>
            <Field id="notice-related" label="관련 활동 · 선택 (최대 3개)">
              <Select
                id="notice-related"
                value=""
                disabled={related.length >= 3}
                onChange={(event) => {
                  if (event.currentTarget.value)
                    update('related', [...related, event.currentTarget.value])
                }}
              >
                <option value="">+ 관련 활동 추가하기</option>
                {availableRelated.map((notice) => (
                  <option key={notice.id} value={notice.id}>
                    {notice.draft.title}
                  </option>
                ))}
              </Select>
              {related.length > 0 && (
                <div className="project-inline-actions">
                  {related.map((item) => (
                    <Button
                      key={item}
                      tone="secondary"
                      onClick={() =>
                        update(
                          'related',
                          related.filter((value) => value !== item),
                        )
                      }
                    >
                      {notices.find((notice) => notice.id === item)?.draft
                        .title ?? '관련 활동'}{' '}
                      ×
                    </Button>
                  ))}
                </div>
              )}
            </Field>
          </div>
        </Panel>

        <Panel title="모집 및 활동 기간">
          <div className="project-fields">
            {(
              [
                ['recruitStart', '모집 시작'],
                ['recruitEnd', '모집 마감'],
              ] as const
            ).map(([key, label]) => (
              <Field key={key} id={key} label={label} error={errors[key]}>
                <div className="project-date-field" data-empty={!draft[key]}>
                  <Input
                    id={key}
                    type="datetime-local"
                    required
                    value={draft[key]}
                    error={errors[key]}
                    onChange={(event) => update(key, event.currentTarget.value)}
                  />
                  {!draft[key] && (
                    <span aria-hidden="true">날짜·시간 선택</span>
                  )}
                </div>
              </Field>
            ))}
            <Field id="activity-mode" label="활동 기간 입력 방식">
              <Select
                id="activity-mode"
                value={draft.activityMode ?? ''}
                onChange={(event) =>
                  update(
                    'activityMode',
                    event.currentTarget.value as ProjectDraft['activityMode'],
                  )
                }
              >
                <option value="">정확한 날짜 / 월 단위</option>
                <option value="date">정확한 날짜</option>
                <option value="month">월 단위</option>
              </Select>
            </Field>
            <Field id="activity-range" label="활동 기간" error={activityError}>
              <Button
                id="activity-range"
                tone="secondary"
                className="project-field-trigger"
                aria-haspopup="dialog"
                aria-invalid={Boolean(activityError)}
                onClick={() => openDialog('activity')}
              >
                {draft.activityStart && draft.activityEnd
                  ? `${formatDay(draft.activityStart)} - ${formatDay(draft.activityEnd)}`
                  : '시작과 종료 선택'}{' '}
                <span aria-hidden="true">⌄</span>
              </Button>
            </Field>
          </div>
        </Panel>

        <Panel title="모집 규모 · 선택">
          <p className="project-panel-hint">
            {draft.groups.length
              ? '모집 구분별 인원을 설정합니다.'
              : '모집 구분을 사용하지 않습니다.'}
          </p>
          <div className="project-fields">
            <Quota
              label="전체 정원"
              value={getProjectCapacity(draft)}
              disabled={draft.groups.length > 0}
              onChange={(value) => update('capacity', value)}
            />
            <Quota
              label="목표 인원"
              value={draft.target ?? 0}
              onChange={(value) => update('target', value)}
            />
          </div>
          {draft.groups.length > 0 && (
            <div className="project-fields project-margin-top">
              {draft.groups.map((group) => (
                <div key={group.id} className="project-inline-actions">
                  <Quota
                    label={group.label}
                    value={group.capacity}
                    min={1}
                    onChange={(capacity) =>
                      update(
                        'groups',
                        draft.groups.map((item) =>
                          item.id === group.id ? { ...item, capacity } : item,
                        ),
                      )
                    }
                  />
                  <Button
                    tone="secondary"
                    onClick={() =>
                      update(
                        'groups',
                        draft.groups.filter((item) => item.id !== group.id),
                      )
                    }
                  >
                    삭제
                  </Button>
                </div>
              ))}
            </div>
          )}
          <Button
            className="project-margin-top project-editor-add"
            tone="secondary"
            onClick={() => openDialog('group')}
          >
            + 모집 구분 추가하기
          </Button>
        </Panel>

        <Panel title="모집 역할 · 선택">
          <p>
            {draft.roles.length
              ? '지원자가 희망 역할을 선택합니다.'
              : '역할을 설정하지 않으면 지원서에 희망 역할을 묻지 않습니다.'}
          </p>
          {draft.roles.length > 0 && (
            <div className="project-inline-actions project-margin-top">
              {draft.roles.map((role) => (
                <Button
                  key={role}
                  tone="secondary"
                  onClick={() =>
                    update(
                      'roles',
                      draft.roles.filter((value) => value !== role),
                    )
                  }
                >
                  {role} ×
                </Button>
              ))}
            </div>
          )}
          <Button
            className="project-margin-top project-editor-add"
            tone="secondary"
            onClick={() => openDialog('role')}
          >
            + 모집 역할 추가하기
          </Button>
        </Panel>

        <Panel
          title="게시 설정 · 대표 공고 / 이미지"
          className="project-editor-media"
        >
          <p>
            초안 저장 시에는 비워둘 수 있습니다. 공고 게시 시 Poster와 Cover가
            모두 필요합니다.
          </p>
          <label className="project-check project-editor-featured">
            <input
              type="checkbox"
              checked={draft.featured ?? false}
              onChange={(event) =>
                update('featured', event.currentTarget.checked)
              }
            />
            게시할 때 대표 공고로 지정
          </label>
          <div className="project-fields">
            {(['poster', 'cover'] as const).map((key) => (
              <div key={key} className="project-editor-upload">
                <strong>
                  {key === 'poster' ? 'Poster 이미지' : 'Cover 이미지'}
                </strong>
                <p>
                  {key === 'poster'
                    ? '상세 게시글용 세로 포스터'
                    : '목록 카드 썸네일 / 대표 공고 Cover'}
                </p>
                {draft[key] && <Artwork value={draft[key]} style={key} />}
                <label className="ui-button project-editor-upload-button">
                  이미지 선택 / 업로드
                  <input
                    id={`notice-${key}`}
                    className="sr-only"
                    type="file"
                    aria-label={
                      key === 'poster' ? 'Poster 이미지' : 'Cover 이미지'
                    }
                    accept={permittedImages.join(',')}
                    disabled={pendingImage}
                    onChange={(event) => readImage(key, event)}
                  />
                </label>
                {errors[key] && (
                  <span className="ui-field__error">{errors[key]}</span>
                )}
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="공고 본문 · Markdown">
          <div className="project-fields">
            <Field
              id="notice-description"
              label="Markdown 본문"
              error={errors.description}
            >
              <Textarea
                id="notice-description"
                className="project-body-field"
                placeholder={bodyPlaceholder}
                required
                error={errors.description}
                value={draft.description}
                onChange={(event) =>
                  update('description', event.currentTarget.value)
                }
              />
            </Field>
            <div
              className="project-preview-body project-multiline"
              aria-label="공고 본문 미리보기"
            >
              {draft.description.replace(/^#{1,6}\s+/gm, '')}
            </div>
          </div>
        </Panel>

        <Panel title="지원서 문항">
          <div className="project-editor-table">
            <div>
              <span>문항</span>
              <span>답변 제한</span>
              <span>관리</span>
            </div>
            {draft.questions.map((item, index) => (
              <div key={item.id}>
                <strong>
                  {index + 1}. {item.label}
                </strong>
                <span>{item.limit ?? maxAnswerLength}자</span>
                <Button tone="secondary" onClick={() => openQuestion(item)}>
                  문항 수정하기
                </Button>
              </div>
            ))}
          </div>
          <Button
            className="project-margin-top project-editor-add"
            tone="secondary"
            onClick={() => openQuestion()}
          >
            + 질문 추가하기
          </Button>
        </Panel>

        <Panel title="선발 단계">
          <p>
            {draft.stages.length
              ? [...draft.stages, '최종 결과 발표'].join(' → ')
              : '심사 단계 없음 → 최종 결과 발표'}
          </p>
          <p>심사 없이 신청자를 확인한 뒤 최종 결과만 발표할 수 있습니다.</p>
          <Button
            className="project-margin-top project-editor-add"
            tone="secondary"
            onClick={() => openDialog('stages')}
          >
            + 전형 단계 추가하기
          </Button>
        </Panel>

        <Panel title="지원서 보관 안내">
          <p>
            지원서 원문과 PDF는 해당 지원자에게 마지막으로 공개된 결과 이벤트 후
            7일까지 제공됩니다.
          </p>
        </Panel>
        {error && (
          <p className="project-error" role="alert">
            {error}
          </p>
        )}
        <Actions>
          <Button
            tone="secondary"
            disabled={pendingImage}
            onClick={() => save(false)}
          >
            초안 저장하기
          </Button>
          <Button type="submit" disabled={pendingImage}>
            공고 미리보기
          </Button>
          <Button
            tone="secondary"
            onClick={() =>
              edited ? openDialog('leave') : void navigate('/admin/projects')
            }
          >
            취소
          </Button>
          <Button tone="danger" onClick={() => openDialog('delete')}>
            초안 삭제하기
          </Button>
        </Actions>
      </form>

      {dialog === 'activity' && (
        <Dialog
          title="활동 기간 선택"
          onDismiss={closeDialog}
          actions={<Button onClick={closeDialog}>선택 완료</Button>}
        >
          <div className="project-fields">
            {(
              [
                ['activityStart', '활동 시작'],
                ['activityEnd', '활동 종료'],
              ] as const
            ).map(([key, label]) => (
              <Field key={key} id={key} label={label} error={errors[key]}>
                <Input
                  id={key}
                  type={
                    draft.activityMode === 'month' ? 'month' : 'datetime-local'
                  }
                  value={
                    draft.activityMode === 'month'
                      ? draft[key].slice(0, 7)
                      : draft[key]
                  }
                  error={errors[key]}
                  onChange={(event) =>
                    update(
                      key,
                      draft.activityMode === 'month'
                        ? monthValue(
                            event.currentTarget.value,
                            key === 'activityEnd',
                          )
                        : event.currentTarget.value,
                    )
                  }
                />
              </Field>
            ))}
          </div>
        </Dialog>
      )}
      {(dialog === 'group' || dialog === 'role') && (
        <Dialog
          title={
            dialog === 'group' ? '모집 구분 추가하기' : '모집 역할 추가하기'
          }
          onDismiss={closeDialog}
          actions={
            <>
              <Button tone="secondary" onClick={closeDialog}>
                취소
              </Button>
              <Button onClick={addRecruitmentOption}>추가하기</Button>
            </>
          }
        >
          <Field
            id="recruitment-option"
            label={dialog === 'group' ? '모집 구분 이름' : '모집 역할 이름'}
          >
            <Input
              id="recruitment-option"
              value={entry}
              onChange={(event) => setEntry(event.currentTarget.value)}
            />
          </Field>
          {dialog === 'group' && (
            <Quota
              label="구분 정원"
              value={quantity}
              min={1}
              onChange={setQuantity}
            />
          )}
          {selectionError && (
            <p className="ui-field__error" role="alert">
              {selectionError}
            </p>
          )}
        </Dialog>
      )}
      {dialog === 'question' && question && (
        <Dialog
          title="지원서 문항 설정"
          onDismiss={closeDialog}
          actions={
            <>
              {draft.questions.some((item) => item.id === question.id) && (
                <Button
                  tone="danger"
                  onClick={() => {
                    update(
                      'questions',
                      draft.questions.filter((item) => item.id !== question.id),
                    )
                    closeDialog()
                  }}
                >
                  삭제하기
                </Button>
              )}
              <Button tone="secondary" onClick={closeDialog}>
                취소
              </Button>
              <Button onClick={saveQuestion}>저장하기</Button>
            </>
          }
        >
          <Field id="question-label" label="문항">
            <Input
              id="question-label"
              value={question.label}
              onChange={(event) =>
                setQuestion({ ...question, label: event.currentTarget.value })
              }
            />
          </Field>
          <Field id="question-limit" label="답변 제한">
            <Input
              id="question-limit"
              type="number"
              min={1}
              max={maxAnswerLength}
              value={question.limit ?? maxAnswerLength}
              onChange={(event) =>
                setQuestion({
                  ...question,
                  limit: Number(event.currentTarget.value),
                })
              }
            />
          </Field>
          <label className="project-check">
            <input
              type="checkbox"
              checked={question.required}
              onChange={(event) =>
                setQuestion({
                  ...question,
                  required: event.currentTarget.checked,
                })
              }
            />
            필수 응답
          </label>
          {selectionError && (
            <p className="ui-field__error" role="alert">
              {selectionError}
            </p>
          )}
        </Dialog>
      )}
      {dialog === 'stages' && (
        <Dialog
          title="전형 단계 추가하기"
          onDismiss={closeDialog}
          actions={<Button onClick={closeDialog}>확인</Button>}
        >
          <fieldset className="project-checklist">
            <legend>진행할 전형을 선택해 주세요.</legend>
            {stages.map((stage) => (
              <label key={stage} className="project-check">
                <input
                  type="checkbox"
                  checked={draft.stages.includes(stage)}
                  onChange={(event) =>
                    update(
                      'stages',
                      event.currentTarget.checked
                        ? [...draft.stages, stage]
                        : draft.stages.filter((item) => item !== stage),
                    )
                  }
                />
                {stage}
              </label>
            ))}
          </fieldset>
        </Dialog>
      )}
      {dialog === 'leave' && (
        <Dialog
          title="작성 중인 내용을 나가시겠습니까?"
          className="project-dialog--compact"
          onDismiss={closeDialog}
          actions={
            <>
              <Button tone="secondary" onClick={closeDialog}>
                계속 작성하기
              </Button>
              <Button
                tone="danger"
                onClick={() => void navigate('/admin/projects')}
              >
                저장 없이 나가기
              </Button>
            </>
          }
        >
          <p>저장하지 않은 입력 내용이 사라집니다.</p>
        </Dialog>
      )}
      {dialog === 'delete' && (
        <Dialog
          title="초안을 삭제하시겠습니까?"
          className="project-dialog--compact"
          onDismiss={closeDialog}
          actions={
            <>
              <Button tone="secondary" onClick={closeDialog}>
                취소
              </Button>
              <Button tone="danger" onClick={confirmDelete}>
                초안 삭제하기
              </Button>
            </>
          }
        >
          <p>삭제한 초안은 복구할 수 없습니다.</p>
          {selectionError && (
            <p className="ui-field__error" role="alert">
              {selectionError}
            </p>
          )}
        </Dialog>
      )}
    </>
  )
}

function Quota({
  label,
  value,
  min = 0,
  disabled = false,
  onChange,
}: {
  label: string
  value: number
  min?: number
  disabled?: boolean
  onChange: (value: number) => void
}) {
  return (
    <div className="project-quota">
      <span>{label}</span>
      <div className="project-quota__control" role="group" aria-label={label}>
        <button
          type="button"
          aria-label={`${label} 줄이기`}
          disabled={disabled || value <= min}
          onClick={() => onChange(value - 1)}
        >
          −
        </button>
        <output>{value ? `${value}명` : '미설정'}</output>
        <button
          type="button"
          aria-label={`${label} 늘리기`}
          disabled={disabled}
          onClick={() => onChange(value + 1)}
        >
          +
        </button>
      </div>
    </div>
  )
}
