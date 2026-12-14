'use client'

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { Sel } from '@/components/brand/sel'
import { actionClass } from '@/components/sheet/action'
import { Marker } from '@/components/sheet/marker'
import { mailtoFor } from '@/lib/contact/compose'
import { contactSchema, invalidFields, LIMITS, type ContactField } from '@/lib/contact/schema'
import { CONTACT } from '@/data/profile'
import { selTiming } from '@/lib/motion/tokens'
import { useHydrated } from '@/lib/use-hydrated'

type Status = 'idle' | 'opening' | 'opened'

/** How long Sel runs before the tick, in ms: the time a mail app takes to come to the front. */
const OPENING_MS = (selTiming.contentIn + selTiming.contentOut) * 1000 + 600

const CONTROL = 'field mt-2 block w-full px-4 py-3 text-body'

/** A marker and one or two lines of text beside it. */
const NOTICE = 'flex max-w-[52ch] items-start gap-2 text-small text-fg'

const focusField = (form: HTMLFormElement, field: ContactField) => {
  const control = form.elements.namedItem(field)
  if (control instanceof HTMLElement) control.focus()
}

type FieldProps = {
  field: ContactField
  label: string
  /** The message to show when the field is invalid, or null when it is fine. */
  error: string | null
  children: (props: { id: string; name: ContactField; 'aria-invalid': boolean; 'aria-describedby': string | undefined }) => React.ReactNode
}

function Field({ field, label, error, children }: FieldProps) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div>
      <label htmlFor={id} className="block text-small font-medium text-fg">
        {label}
      </label>
      {children({ id, name: field, 'aria-invalid': error !== null, 'aria-describedby': error ? errorId : undefined })}
      {error ? (
        <p role="alert" className={`${NOTICE} mt-2`}>
          <Marker kind="problem" />
          <span id={errorId}>{error}</span>
        </p>
      ) : null}
    </div>
  )
}

/**
 * The message form. Nothing is sent from the site: a message that is in
 * order is handed to the writer's own mail app, addressed and signed, and
 * leaves from there. What is wrong is shown beside each field. The button
 * carries a small Sel, which runs while the mail app is called up and shows a
 * tick once it has been. Until the page is interactive the fields are
 * disabled, so the browser can never submit the form on its own and put a
 * message in a URL.
 */
export function ContactForm() {
  const t = useTranslations('contact.form')
  const hydrated = useHydrated()
  const [status, setStatus] = useState<Status>('idle')
  const [errors, setErrors] = useState<readonly ContactField[]>([])
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const errorFor = (field: ContactField) => (errors.includes(field) ? t(`errors.${field}`) : null)

  useEffect(() => () => clearTimeout(timer.current), [])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'opening') return
    const form = event.currentTarget
    const data = new FormData(form)
    const values = { name: String(data.get('name') ?? ''), message: String(data.get('message') ?? '') }
    const invalid = invalidFields(values)
    if (invalid.length > 0) {
      setStatus('idle')
      setErrors(invalid)
      return focusField(form, invalid[0])
    }

    const message = contactSchema.parse(values)
    setErrors([])
    setStatus('opening')
    window.location.assign(mailtoFor(message, CONTACT.email, t('subject', { name: message.name })))
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setStatus('opened'), OPENING_MS)
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <fieldset disabled={!hydrated} className="flex min-w-0 flex-col gap-5">
        <legend className="pb-6 text-h3">{t('legend')}</legend>
        <Field field="name" label={t('name')} error={errorFor('name')}>
          {(props) => <input {...props} type="text" autoComplete="name" required maxLength={LIMITS.nameMax} className={`${CONTROL} min-h-12`} />}
        </Field>
        <Field field="message" label={t('message')} error={errorFor('message')}>
          {(props) => <textarea {...props} rows={5} required maxLength={LIMITS.messageMax} className={`${CONTROL} resize-y`} />}
        </Field>
        <div className="flex flex-col items-start">
          <button type="submit" data-status={status} disabled={status === 'opening'} className={`${actionClass('primary')} send-button`}>
            <span className="send-sel">
              <Sel size={24} content={status === 'opening' ? 'running' : status === 'opened' ? 'done' : 'eyes'} idleBlink />
            </span>
            {status === 'opening' ? t('sending') : t('send')}
          </button>
          {/* Always on the page, empty or not: a live region is only announced if it was there before its text. */}
          <p role="status" className={status === 'opened' ? `${NOTICE} mt-4` : NOTICE}>
            {status === 'opened' ? (
              <>
                <Marker kind="done" />
                <span>{t('sent')}</span>
              </>
            ) : null}
          </p>
        </div>
      </fieldset>
    </form>
  )
}
