import { useState } from 'react'
import { Button, Dialog } from './controls'
import './date-time-dialog.css'

const pad = (value: number) => String(value).padStart(2, '0')
const timeZone = 'Asia/Seoul'
const week = ['일', '월', '화', '수', '목', '금', '토']

function todayInSeoul() {
  const now = new Date()
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const part = (type: string) =>
    parts.find((value) => value.type === type)?.value
  return part('year') + '-' + part('month') + '-' + part('day')
}

export function DateTimeTrigger({
  id,
  value,
  onClick,
  invalid,
}: {
  id: string
  value: string
  onClick: () => void
  invalid?: boolean
}) {
  const parts = value.split('T')
  const display = value
    ? parts[0].slice(5).replace('-', '.') + ' ' + (parts[1] ?? '')
    : '날짜·시간 선택'
  return (
    <Button
      id={id}
      tone="secondary"
      className="ui-date-trigger"
      aria-haspopup="dialog"
      aria-invalid={invalid || undefined}
      onClick={onClick}
    >
      {display}
      <span aria-hidden="true">⌄</span>
    </Button>
  )
}

export function DateTimeDialog({
  title,
  value,
  onDismiss,
  onSelect,
}: {
  title: string
  value: string
  onDismiss: () => void
  onSelect: (value: string) => void
}) {
  const today = todayInSeoul()
  const [chosen, setChosen] = useState(value.slice(0, 10))
  const [hour, setHour] = useState(value.slice(11, 13) || '18')
  const [minute, setMinute] = useState(value.slice(14, 16) || '00')
  const [month, setMonth] = useState((chosen || today).slice(0, 7))
  const [year, monthNumber] = month.split('-').map(Number)
  const offset = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay()
  const length = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
  const dateCells = Array.from({ length: 42 }, (_, index) =>
    index >= offset && index < offset + length ? index - offset + 1 : null,
  )

  function moveMonth(direction: number) {
    const next = new Date(Date.UTC(year, monthNumber - 1 + direction, 1))
    setMonth(next.toISOString().slice(0, 7))
  }

  return (
    <Dialog
      title={title}
      onDismiss={onDismiss}
      className="ui-date-dialog"
      actions={
        <>
          <Button tone="secondary" onClick={onDismiss}>
            취소
          </Button>
          <Button
            onClick={() =>
              onSelect(chosen ? chosen + 'T' + hour + ':' + minute : '')
            }
          >
            선택하기
          </Button>
        </>
      }
    >
      <div className="ui-calendar">
        <div className="ui-calendar__header">
          <button
            type="button"
            aria-label="이전 달"
            onClick={() => moveMonth(-1)}
          >
            ‹
          </button>
          <strong aria-live="polite">
            {year}년 {monthNumber}월
          </strong>
          <button
            type="button"
            aria-label="다음 달"
            onClick={() => moveMonth(1)}
          >
            ›
          </button>
        </div>
        <div className="ui-calendar__week" aria-hidden="true">
          {week.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <div className="ui-calendar__days" aria-label="날짜 선택" role="group">
          {dateCells.map((day, index) => {
            if (day === null) return <span key={'blank-' + index} />
            const date = month + '-' + pad(day)
            return (
              <button
                type="button"
                key={date}
                aria-label={date}
                aria-pressed={chosen === date}
                aria-current={date === today ? 'date' : undefined}
                onClick={() => setChosen(date)}
              >
                {day}
              </button>
            )
          })}
        </div>
        <div className="ui-calendar__footer">
          <button
            type="button"
            onClick={() => {
              setChosen(today)
              setMonth(today.slice(0, 7))
            }}
          >
            오늘
          </button>
          <button type="button" onClick={() => setChosen('')}>
            지우기
          </button>
        </div>
      </div>
      <div className="ui-date-dialog__time">
        <span>시간</span>
        <select
          aria-label="시"
          value={hour}
          onChange={(event) => setHour(event.target.value)}
        >
          {Array.from({ length: 24 }, (_, index) => pad(index)).map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <span>:</span>
        <select
          aria-label="분"
          value={minute}
          onChange={(event) => setMinute(event.target.value)}
        >
          {Array.from({ length: 60 }, (_, index) => pad(index)).map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <span>· 한국 표준시</span>
      </div>
    </Dialog>
  )
}
