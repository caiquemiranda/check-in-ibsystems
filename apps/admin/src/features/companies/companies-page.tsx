import { PencilIcon, PlusIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { TableState } from '@/components/table-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { isAdmin, useAuth } from '@/features/auth/auth-context'
import { timeZoneLabel } from '@/lib/brazil'
import { formatCnpj } from '@/lib/format'
import { CompanyDialog } from './company-dialog'
import { EstablishmentDialog } from './establishment-dialog'
import { type Company, type Establishment, useCompanies, useEstablishments } from './queries'

type Editing<T> = { open: boolean; item: T | null }

export function CompaniesPage() {
  const { user } = useAuth()
  const canEdit = isAdmin(user)
  const companies = useCompanies()
  const establishments = useEstablishments()
  const [companyDialog, setCompanyDialog] = useState<Editing<Company>>({ open: false, item: null })
  const [establishmentDialog, setEstablishmentDialog] = useState<Editing<Establishment>>({
    open: false,
    item: null,
  })

  const companyNames = useMemo(
    () =>
      new Map(
        (companies.data ?? []).map((company) => [
          company.id,
          company.tradeName || company.legalName,
        ]),
      ),
    [companies.data],
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Empresas e estabelecimentos"
        description="Empregadores e unidades usados na identificação dos registros de ponto."
      />

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>
              <h2>Empresas</h2>
            </CardTitle>
            <CardDescription>Razão social e CNPJ do empregador.</CardDescription>
          </div>
          {canEdit && (
            <Button onClick={() => setCompanyDialog({ open: true, item: null })}>
              <PlusIcon />
              Nova empresa
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Razão social</TableHead>
                <TableHead>Nome fantasia</TableHead>
                <TableHead>CNPJ</TableHead>
                <TableHead>Situação</TableHead>
                {canEdit && <TableHead className="w-12" aria-label="Ações" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableState
                columns={canEdit ? 5 : 4}
                isLoading={companies.isLoading}
                isError={companies.isError}
                isEmpty={companies.data?.length === 0}
                emptyMessage="Nenhuma empresa cadastrada."
              />
              {companies.data?.map((company) => (
                <TableRow key={company.id}>
                  <TableCell className="font-medium">{company.legalName}</TableCell>
                  <TableCell>{company.tradeName ?? '—'}</TableCell>
                  <TableCell className="tabular-nums">{formatCnpj(company.cnpj)}</TableCell>
                  <TableCell>
                    <StatusBadge status={company.status} feminine />
                  </TableCell>
                  {canEdit && (
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Editar ${company.legalName}`}
                        onClick={() => setCompanyDialog({ open: true, item: company })}
                      >
                        <PencilIcon />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>
              <h2>Estabelecimentos</h2>
            </CardTitle>
            <CardDescription>Unidades com endereço e fuso horário próprios.</CardDescription>
          </div>
          {canEdit && (
            <Button
              disabled={!companies.data?.some((company) => company.status === 'ACTIVE')}
              onClick={() => setEstablishmentDialog({ open: true, item: null })}
            >
              <PlusIcon />
              Novo estabelecimento
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Empresa</TableHead>
                <TableHead>Cidade</TableHead>
                <TableHead>Fuso horário</TableHead>
                <TableHead>Situação</TableHead>
                {canEdit && <TableHead className="w-12" aria-label="Ações" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableState
                columns={canEdit ? 6 : 5}
                isLoading={establishments.isLoading}
                isError={establishments.isError}
                isEmpty={establishments.data?.length === 0}
                emptyMessage="Nenhum estabelecimento cadastrado."
              />
              {establishments.data?.map((establishment) => (
                <TableRow key={establishment.id}>
                  <TableCell className="font-medium">{establishment.name}</TableCell>
                  <TableCell>{companyNames.get(establishment.companyId ?? '') ?? '—'}</TableCell>
                  <TableCell>
                    {establishment.city}/{establishment.state}
                  </TableCell>
                  <TableCell>{timeZoneLabel(establishment.timeZone ?? '')}</TableCell>
                  <TableCell>
                    <StatusBadge status={establishment.status} />
                  </TableCell>
                  {canEdit && (
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Editar ${establishment.name}`}
                        onClick={() => setEstablishmentDialog({ open: true, item: establishment })}
                      >
                        <PencilIcon />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <CompanyDialog
        open={companyDialog.open}
        company={companyDialog.item}
        onOpenChange={(open) => setCompanyDialog((current) => ({ ...current, open }))}
      />
      <EstablishmentDialog
        open={establishmentDialog.open}
        establishment={establishmentDialog.item}
        companies={companies.data ?? []}
        onOpenChange={(open) => setEstablishmentDialog((current) => ({ ...current, open }))}
      />
    </div>
  )
}
