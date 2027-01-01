import { useState } from 'react'
import { Button, Field, Input, Select } from '../../components/ui/controls'
import type { ResultCorrection } from './project-selection-data'
import { SelectionDialog, SelectionDialogNote } from './project-selection-ui'

export type CorrectionTarget = Pick<
  ResultCorrection,
  'applicationId' | 'stage' | 'before'
> & {
  label: string
}

function targetKey(target: CorrectionTarget) {
  return target.applicationId + ':' + target.stage
}

export function ResultCorrectionDialog({
  targets,
  blocked,
  error,
  onDismiss,
  onConfirm,
}: {
  targets: CorrectionTarget[]
  blocked: boolean
  error: string
  onDismiss: () => void
  onConfirm: (correction: Omit<ResultCorrection, 'correctedAt'>) => void
}) {
  const [target, setTarget] = useState(targets[0])
  const [reason, setReason] = useState('')
  const [missingReason, setMissingReason] = useState(false)
  const { applicationId, stage, before } = target
  const after = before === '통과' ? '탈락' : '통과'
  const reasonError = missingReason ? '정정 사유를 입력해 주세요.' : undefined

  function confirm() {
    if (!reason.trim()) {
      setMissingReason(true)
      return
    }
    onConfirm({ applicationId, stage, before, after, reason })
  }

  return (
    <SelectionDialog
      title="공개 결과 정정"
      onDismiss={onDismiss}
      error={
        blocked ? '참여 확정 후에는 공개 결과를 정정할 수 없습니다.' : error
      }
      actions={
        <Button disabled={blocked} onClick={confirm}>
          정정 내용 확인하기
        </Button>
      }
    >
      <SelectionDialogNote title="변경 전후 확인">
        <p>
          기존 결과와 정정 기록을 보존하고 대상자의 지원 현황에 정정 안내를
          표시합니다.
        </p>
        <div className="project-selection-fields project-editor-modal-fields">
          <Field id="correction-target" label="대상 / 단계">
            <Select
              id="correction-target"
              value={targetKey(target)}
              onChange={(event) => {
                const selected = targets.find(
                  (item) => targetKey(item) === event.currentTarget.value,
                )
                if (selected) setTarget(selected)
              }}
            >
              {targets.map((item) => (
                <option key={targetKey(item)} value={targetKey(item)}>
                  {item.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="correction-transition" label="변경 전 → 후">
            <Select
              id="correction-transition"
              key={before}
              defaultValue={after}
            >
              <option value={after}>
                {before} → {after}
              </option>
            </Select>
          </Field>
          <Field id="correction-reason" label="정정 사유" error={reasonError}>
            <Input
              id="correction-reason"
              value={reason}
              error={reasonError}
              placeholder="정정 사유를 작성하세요"
              onChange={(event) => {
                setReason(event.currentTarget.value)
                setMissingReason(false)
              }}
            />
          </Field>
        </div>
      </SelectionDialogNote>
    </SelectionDialog>
  )
}
