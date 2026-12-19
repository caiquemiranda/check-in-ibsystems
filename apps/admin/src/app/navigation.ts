import {
  Building2Icon,
  CalendarClockIcon,
  ClipboardCheckIcon,
  FileBarChartIcon,
  FingerprintIcon,
  LayoutDashboardIcon,
  type LucideIcon,
  MapPinIcon,
  ShieldAlertIcon,
  UsersIcon,
} from 'lucide-react'

export type NavigationItem = {
  title: string
  path: string
  icon: LucideIcon
  milestone?: string
}

export type NavigationGroup = {
  label: string
  items: NavigationItem[]
}

export const navigation: NavigationGroup[] = [
  {
    label: 'Acompanhamento',
    items: [
      { title: 'Dashboard', path: '/', icon: LayoutDashboardIcon },
      { title: 'Marcações', path: '/marcacoes', icon: FingerprintIcon, milestone: 'M6' },
      { title: 'Ocorrências', path: '/ocorrencias', icon: ShieldAlertIcon, milestone: 'M7' },
      { title: 'Ajustes', path: '/ajustes', icon: ClipboardCheckIcon, milestone: 'M9' },
    ],
  },
  {
    label: 'Cadastros',
    items: [
      { title: 'Empresas', path: '/empresas', icon: Building2Icon },
      { title: 'Funcionários', path: '/funcionarios', icon: UsersIcon, milestone: 'M5' },
      { title: 'Clientes e locais', path: '/locais', icon: MapPinIcon, milestone: 'M5' },
      { title: 'Jornadas', path: '/jornadas', icon: CalendarClockIcon, milestone: 'M9' },
    ],
  },
  {
    label: 'Gestão',
    items: [{ title: 'Relatórios', path: '/relatorios', icon: FileBarChartIcon, milestone: 'M9' }],
  },
]

export const plannedItems = navigation.flatMap((group) =>
  group.items.filter((item) => item.milestone),
)
