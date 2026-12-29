import { zodResolver } from '@hookform/resolvers/zod'
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import {
  Button,
  Checkbox,
  Form,
  FormControl,
  FormField,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetSection,
  SheetTitle,
  SheetTrigger,
  Textarea,
} from 'ui'
import { FormItemLayout } from 'ui-patterns/form/FormItemLayout/FormItemLayout'
import { z } from 'zod'

export type EntryField = {
  name: string
  label: string
  description?: string
  type?: 'text' | 'textarea' | 'datetime' | 'checkbox' | 'select'
  options?: { value: string; label: string }[]
  defaultValue?: string | boolean
}
export type EntryValues = Record<string, string | boolean>

interface AddEntrySheetProps {
  id: string
  title: string
  description: string
  submitLabel: string
  fields: EntryField[]
  isPending: boolean
  onSubmit: (values: EntryValues, close: () => void) => void
}

const getSchema = (fields: EntryField[]) =>
  z.object(
    Object.fromEntries(
      fields.map((field) => [
        field.name,
        field.type === 'checkbox'
          ? z.boolean()
          : z.string().trim().min(1, `${field.label} is required`),
      ])
    )
  )

const getDefaults = (fields: EntryField[]): EntryValues =>
  Object.fromEntries(
    fields.map((field) => [
      field.name,
      field.defaultValue ?? (field.type === 'checkbox' ? false : ''),
    ])
  )

export const AddEntrySheet = ({
  id,
  title,
  description,
  submitLabel,
  fields,
  isPending,
  onSubmit,
}: AddEntrySheetProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const form = useForm<EntryValues>({
    resolver: zodResolver(getSchema(fields)),
    defaultValues: getDefaults(fields),
  })

  const handleOpenChange = (open: boolean) => {
    if (open) form.reset(getDefaults(fields))
    setIsOpen(open)
  }

  const renderControl = (field: EntryField, input: ReturnType<typeof form.register>): ReactNode => {
    if (field.type === 'textarea') return <Textarea {...input} rows={3} className="resize-none" />
    return <Input {...input} type={field.type === 'datetime' ? 'datetime-local' : 'text'} />
  }

  return (
    <Sheet open={isOpen} onOpenChange={handleOpenChange}>
      <SheetTrigger asChild>
        <Button variant="primary">{title}</Button>
      </SheetTrigger>
      <SheetContent className="flex flex-col gap-0">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        <Form {...form}>
          <form
            id={id}
            className="flex-1 overflow-auto"
            onSubmit={form.handleSubmit((values) => onSubmit(values, () => setIsOpen(false)))}
          >
            {fields.map((entry) => (
              <SheetSection key={entry.name}>
                <FormField
                  control={form.control}
                  name={entry.name}
                  render={({ field }) => (
                    <FormItemLayout
                      layout={entry.type === 'checkbox' ? 'flex' : 'vertical'}
                      label={entry.label}
                      description={entry.description}
                    >
                      {entry.type === 'checkbox' && (
                        <FormControl>
                          <Checkbox
                            checked={field.value === true}
                            onCheckedChange={(checked) => field.onChange(checked === true)}
                          />
                        </FormControl>
                      )}
                      {entry.type === 'select' && (
                        <Select value={String(field.value)} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Choose one" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {entry.options?.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                      {entry.type !== 'checkbox' && entry.type !== 'select' && (
                        <FormControl>{renderControl(entry, form.register(entry.name))}</FormControl>
                      )}
                    </FormItemLayout>
                  )}
                />
              </SheetSection>
            ))}
          </form>
        </Form>
        <SheetFooter>
          <Button variant="default" disabled={isPending} onClick={() => setIsOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form={id} loading={isPending}>
            {submitLabel}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
