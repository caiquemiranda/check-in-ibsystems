import { CircleAlertIcon } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { TableCell, TableRow } from '@/components/ui/table'

type TableStateProps = {
  columns: number
  isLoading: boolean
  isError: boolean
  isEmpty: boolean
  emptyMessage: string
}

export function TableState({
  columns,
  isLoading,
  isError,
  isEmpty,
  emptyMessage,
}: TableStateProps) {
  if (isLoading) {
    return Array.from({ length: 3 }, (_, index) => (
      <TableRow key={index}>
        <TableCell colSpan={columns}>
          <Skeleton className="h-5 w-full" />
        </TableCell>
      </TableRow>
    ))
  }
  if (isError) {
    return (
      <TableRow>
        <TableCell colSpan={columns} className="py-8 text-center text-destructive">
          <CircleAlertIcon className="mr-2 inline size-4" aria-hidden />
          Não foi possível carregar os dados.
        </TableCell>
      </TableRow>
    )
  }
  if (isEmpty) {
    return (
      <TableRow>
        <TableCell colSpan={columns} className="py-8 text-center text-muted-foreground">
          {emptyMessage}
        </TableCell>
      </TableRow>
    )
  }
  return null
}
