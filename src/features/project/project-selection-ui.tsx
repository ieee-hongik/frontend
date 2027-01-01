import type { ReactNode } from 'react'
import { Button, Dialog, Field, Select } from '../../components/ui/controls'
import type { ProjectNotice } from './project-data'
import {
  Actions,
  PageHeading,
  ProjectAdminBar,
  ProjectAdminTabs,
} from './project-shared'

export function SelectionFrame({
  notice,
  section,
  title,
  description,
  children,
}: {
  notice: ProjectNotice
  section: 'recruit' | 'selection' | 'operations'
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <div className="project-selection">
      <ProjectAdminBar />
      <PageHeading
        title={notice.draft.title + ' · ' + title}
        description={description}
      />
      <ProjectAdminTabs active={section} publishedId={notice.id} />
      <div className="project-stack">{children}</div>
    </div>
  )
}

export function SelectionTable({
  columns,
  rows,
}: {
  columns: string[]
  rows: { id: string; cells: ReactNode[] }[]
}) {
  return (
    <div className="project-admin-table-wrap">
      <table className="project-selection-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ id, cells }) => (
            <tr key={id}>
              {cells.map((cell, index) =>
                index === 0 ? (
                  <th scope="row" key={columns[index]}>
                    {cell}
                  </th>
                ) : (
                  <td key={columns[index]}>{cell}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function SelectionDialog({
  title,
  onDismiss,
  actions,
  error,
  children,
}: {
  title: string
  onDismiss: () => void
  actions: ReactNode
  error?: string
  children: ReactNode
}) {
  return (
    <Dialog
      title={title}
      className="project-selection-dialog"
      onDismiss={onDismiss}
      actions={
        <>
          <Button tone="secondary" onClick={onDismiss}>
            취소
          </Button>
          {actions}
        </>
      }
    >
      {children}
      {error && (
        <p className="ui-field__error" role="alert">
          {error}
        </p>
      )}
    </Dialog>
  )
}

export function SelectionDialogNote({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="project-selection-dialog-note">
      <h3>{title}</h3>
      {children}
    </div>
  )
}

export function SelectionChoice({
  id,
  label,
  value,
  values,
  onChange,
}: {
  id: string
  label: string
  value: string
  values: readonly string[]
  onChange: (value: string) => void
}) {
  return (
    <Field label={label} id={id}>
      <Select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {values.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </Select>
    </Field>
  )
}

export function SelectionActions({ children }: { children: ReactNode }) {
  return (
    <div className="project-selection-actions">
      <Actions compact>{children}</Actions>
    </div>
  )
}
