'use client'

import { useId, useState, type CSSProperties, type FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { actionClass } from '@/components/sheet/action'
import { Marker } from '@/components/sheet/marker'
import { invalidFields, LIMITS, type ContactField } from '@/lib/contact/schema'
import { sendContact, type ContactOutcome, type ContactValues } from '@/lib/contact/submit'
import { useHydrated } from '@/lib/use-hydrated'

type Status = 'idle' | 'sending' | Exclude<ContactOutcome['kind'], 'invalid'>

const CONTROL =
  'mt-2 block w-full border border-subtle bg-transparent px-3 py-2.5 text-body text-fg aria-[invalid=true]:border-fg aria-[invalid=true]:shadow-[inset_0_0_0_1px_var(--fg)]'

/** A marker and one or two lines of text beside it. */
const NOTICE = 'flex max-w-[52ch] items-start gap-2 text-small text-fg'

/** The hidden field's name: nothing an address book or a password manager would think to fill. */
const TRAP_FIELD = 'contact_extra'

const readValues = (form: HTMLFormElement): ContactValues => {
  const data = new FormData(form)
  const text = (name: keyof ContactValues) => String(data.get(name === 'trap' ? TRAP_FIELD : name) ?? '')
  return { name: text('name'), email: text('email'), message: text('message'), trap: text('trap') }
}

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
 * The three-field message form. It checks a message with the same schema the
 * API uses, shows what is wrong beside each field, and says in words whether
 * the message went. Until the page is interactive the fields are disabled, so
 * the browser can never submit the form on its own and put a message in a URL.
 */
export function ContactForm() {
  const t = useTranslations('contact.form')
  const hydrated = useHydrated()
  const [status, setStatus] = useState<Status>('idle')
  const [errors, setErrors] = useState<readonly ContactField[]>([])
  const errorFor = (field: ContactField) => (errors.includes(field) ? t(`errors.${field}`) : null)

  const showErrors = (form: HTMLFormElement, fields: readonly ContactField[]) => {
    setStatus('idle')
    setErrors(fields)
    focusField(form, fields[0])
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'sending') return
    const form = event.currentTarget
    const values = readValues(form)
    const invalid = invalidFields(values)
    if (invalid.length > 0) return showErrors(form, invalid)

    setErrors([])
    setStatus('sending')
    const outcome = await sendContact(values)
    if (outcome.kind === 'invalid') return showErrors(form, outcome.fields)
    if (outcome.kind === 'sent') form.reset()
    setStatus(outcome.kind)
  }

  const failure = status === 'rate_limited' ? t('rateLimited') : status === 'unavailable' ? t('unavailable') : null

  return (
    <form noValidate onSubmit={handleSubmit}>
      <fieldset disabled={!hydrated} className="flex min-w-0 flex-col gap-6">
        <legend className="pb-6 text-heading">{t('legend')}</legend>
        <Field field="name" label={t('name')} error={errorFor('name')}>
          {(props) => <input {...props} type="text" autoComplete="name" required maxLength={LIMITS.nameMax} className={`${CONTROL} min-h-11`} />}
        </Field>
        <Field field="email" label={t('email')} error={errorFor('email')}>
          {(props) => (
            <input {...props} type="email" autoComplete="email" inputMode="email" spellCheck={false} required maxLength={LIMITS.emailMax} className={`${CONTROL} min-h-11`} />
          )}
        </Field>
        <Field field="message" label={t('message')} error={errorFor('message')}>
          {(props) => <textarea {...props} rows={6} required maxLength={LIMITS.messageMax} className={`${CONTROL} resize-y`} />}
        </Field>
        {/* A trap for automated senders: people never see, reach or hear this field. */}
        <div aria-hidden="true" className="absolute left-[-9999px] size-px overflow-hidden">
          <label>
            Leave this empty
            <input type="text" name={TRAP_FIELD} tabIndex={-1} autoComplete="off" defaultValue="" />
          </label>
        </div>
        <div className="flex flex-col items-start">
          <button type="submit" disabled={status === 'sending'} className={`${actionClass('primary')} disabled:cursor-progress disabled:border-line disabled:bg-surface disabled:text-muted`}>
            {status === 'sending' ? t('sending') : t('send')}
            {status === 'sending' ? (
              <span data-sending-ticks aria-hidden="true" className="send-ticks">
                {[0, 1, 2].map((tick) => (
                  <span key={tick} style={{ '--tick': String(tick) } as CSSProperties} />
                ))}
              </span>
            ) : null}
          </button>
          {/* Always on the page, empty or not: a live region is only announced if it was there before its text. */}
          <p role="status" className={status === 'sent' ? `${NOTICE} mt-4` : NOTICE}>
            {status === 'sent' ? (
              <>
                <Marker kind="done" />
                <span>{t('sent')}</span>
              </>
            ) : null}
          </p>
          {failure ? (
            <p role="alert" className={`${NOTICE} mt-4`}>
              <Marker kind="problem" />
              <span>{failure}</span>
            </p>
          ) : null}
        </div>
      </fieldset>
    </form>
  )
}
