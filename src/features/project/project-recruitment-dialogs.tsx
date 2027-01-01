import { useState } from 'react'
import { Button, Field, Textarea } from '../../components/ui/controls'
import { SelectionDialog, SelectionDialogNote } from './project-selection-ui'

export function RecruitmentCancellationDialog({
  published = false,
  onDismiss,
  onConfirm,
}: {
  published?: boolean
  onDismiss: () => void
  onConfirm: (reason: string) => void | string
}) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  function confirm() {
    if (published && !reason.trim()) {
      setError('취소 사유를 입력해 주세요.')
      return
    }
    const result = onConfirm(reason.trim())
    if (result) setError(result)
  }

  return (
    <SelectionDialog
      title="모집을 취소하시겠습니까?"
      onDismiss={onDismiss}
      error={error}
      actions={
        <Button tone="danger-secondary" onClick={confirm}>
          모집 취소하기
        </Button>
      }
    >
      <SelectionDialogNote
        title={
          published ? '지원 기록은 보존됩니다' : '저장된 초안은 유지됩니다'
        }
      >
        <p>
          {published
            ? '지원자에게는 모집 취소로 표시됩니다. 접수된 지원 기록은 보존됩니다.'
            : '공고 목록으로 돌아갑니다. 저장하지 않은 변경 사항은 사라집니다.'}
        </p>
        {published && (
          <div className="project-selection-fields project-editor-modal-fields">
            <Field id="recruit-cancel-reason" label="취소 사유">
              <Textarea
                id="recruit-cancel-reason"
                value={reason}
                placeholder="취소 사유를 입력하세요"
                onChange={(event) => setReason(event.currentTarget.value)}
              />
            </Field>
          </div>
        )}
      </SelectionDialogNote>
    </SelectionDialog>
  )
}
