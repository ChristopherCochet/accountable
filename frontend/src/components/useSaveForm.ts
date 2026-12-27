import { useState } from 'react'
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { ApiError } from '../api/client'
import { useToast } from './Toast'

/**
 * Checks the form, saves it, and puts any problem next to its field.
 * The form stays open with the typed text if saving fails.
 */
export function useSaveForm<In extends FieldValues, Out extends FieldValues, Result>(
  form: UseFormReturn<In, unknown, Out>,
  save: (values: Out) => Promise<Result>,
  onSaved: (result: Result) => void,
) {
  const [error, setError] = useState('')
  const toast = useToast()

  const submit = form.handleSubmit(async (values) => {
    setError('')
    try {
      onSaved(await save(values))
    } catch (problem) {
      const fields = problem instanceof ApiError ? Object.entries(problem.errors) : []
      const known = fields.filter(([name]) => name in form.getValues())
      for (const [name, message] of known) form.setError(name as Path<In>, { message })
      if (known.length === 0) {
        const message = problem instanceof Error ? problem.message : 'Could not save'
        setError(message)
        toast(message)
      }
    }
  })

  return { submit, error, saving: form.formState.isSubmitting }
}
