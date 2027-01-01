import { useEffect, useId, useRef } from 'react'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { Link } from 'react-router'
import './ui.css'

type Tone =
  | 'primary'
  | 'secondary'
  | 'neutral'
  | 'outline'
  | 'danger'
  | 'danger-secondary'
type ToneProps = { tone?: Tone }

function buttonClass(tone: Tone, className?: string) {
  return ['ui-button', `ui-button--${tone}`, className]
    .filter(Boolean)
    .join(' ')
}

export function Button({
  tone = 'primary',
  type = 'button',
  className,
  ...props
}: ComponentPropsWithoutRef<'button'> & ToneProps) {
  return (
    <button {...props} type={type} className={buttonClass(tone, className)} />
  )
}

export function ButtonLink({
  tone = 'primary',
  className,
  ...props
}: ComponentPropsWithoutRef<typeof Link> & ToneProps) {
  return <Link {...props} className={buttonClass(tone, className)} />
}

export function Panel({
  title,
  children,
  className,
}: {
  title?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={['ui-panel', className].filter(Boolean).join(' ')}>
      {title && <h2 className="ui-panel__title">{title}</h2>}
      {children}
    </section>
  )
}

export function Field({
  id,
  label,
  required,
  error,
  hint,
  children,
}: {
  id: string
  label: string
  required?: boolean
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="ui-field">
      <label htmlFor={id}>
        {label}
        {required && (
          <span className="ui-field__required" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      {error && (
        <span id={`${id}-error`} className="ui-field__error">
          {error}
        </span>
      )}
      {hint && (
        <span id={`${id}-hint`} className="ui-field__hint">
          {hint}
        </span>
      )}
    </div>
  )
}

type FieldA11y = { error?: string; hint?: string }

function fieldA11y(id: string | undefined, error?: string, hint?: string) {
  return {
    'aria-invalid': error ? true : undefined,
    'aria-describedby': id
      ? [error && `${id}-error`, hint && `${id}-hint`]
          .filter(Boolean)
          .join(' ') || undefined
      : undefined,
  }
}

export function Input({
  id,
  error,
  hint,
  className,
  ...props
}: ComponentPropsWithoutRef<'input'> & FieldA11y) {
  return (
    <input
      {...props}
      {...fieldA11y(id, error, hint)}
      id={id}
      className={`ui-control ${className ?? ''}`}
    />
  )
}

export function Select({
  id,
  error,
  hint,
  className,
  ...props
}: ComponentPropsWithoutRef<'select'> & FieldA11y) {
  return (
    <select
      {...props}
      {...fieldA11y(id, error, hint)}
      id={id}
      className={`ui-control ${className ?? ''}`}
    />
  )
}

export function Textarea({
  id,
  error,
  hint,
  className,
  ...props
}: ComponentPropsWithoutRef<'textarea'> & FieldA11y) {
  return (
    <textarea
      {...props}
      {...fieldA11y(id, error, hint)}
      id={id}
      className={`ui-control ${className ?? ''}`}
    />
  )
}

export function Dialog({
  title,
  onDismiss,
  children,
  actions,
  className,
}: {
  title: string
  onDismiss: () => void
  children: ReactNode
  actions: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const element = ref.current
    if (!element) return
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className={['ui-dialog', className].filter(Boolean).join(' ')}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onDismiss()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss()
      }}
    >
      <div className="ui-dialog__content">
        <div className="ui-dialog__heading">
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className="ui-dialog__close"
            aria-label="닫기"
            onClick={onDismiss}
          >
            ×
          </button>
        </div>
        {children}
        <div className="ui-dialog__actions">{actions}</div>
      </div>
    </dialog>
  )
}
