/**
 * Barre latérale (grand écran, ≥ 1024 px) : remplace l'en-tête et la barre du bas.
 * Logo, bouton « Ajouter », tous les écrans en accès direct (Échéances,
 * Statistiques et Réglages ne passent plus par « Plus ») et menu de langue.
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'
import { LangButton } from './Header.jsx'

const MAIN = [
  ['today', 'today', 'nav.today'],
  ['planning', 'planning', 'nav.planning'],
  ['focus', 'focus', 'nav.focus'],
]
const SECONDARY = [
  ['exams', 'exams', 'more.exams'],
  ['stats', 'stats', 'more.stats'],
  ['settings', 'settings', 'more.settings'],
]

export default function SideNav({ current, onChange, onAdd, onSetLang, focusRunning }) {
  const { t } = useI18n()
  const link = ([id, icon, label]) => {
    const active = current === id
    return (
      <li key={id}>
        <button
          type="button"
          onClick={() => onChange(id)}
          aria-current={active ? 'page' : undefined}
          className={`flex min-h-[44px] w-full items-center gap-3 rounded-control px-3 text-start text-small font-semibold transition duration-fast ${
            active ? 'bg-primary-soft text-primary-soft-fg' : 'text-muted hover:bg-surface-2 hover:text-fg'
          }`}
        >
          <Icon name={icon} size={20} strokeWidth={active ? 2.1 : 1.75} />
          <span className="flex-1">{t(label)}</span>
          {id === 'focus' && focusRunning && <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />}
        </button>
      </li>
    )
  }
  return (
    <nav aria-label={t('nav.label')} className="fixed inset-y-0 start-0 z-40 hidden w-64 flex-col border-e border-line bg-surface/80 px-4 py-5 backdrop-blur-md lg:flex">
      <div className="px-2">
        <Logo variant="wordmark" size={32} label={t('appName')} />
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="mt-6 flex min-h-[48px] items-center justify-center gap-2 rounded-control bg-primary text-small font-bold text-primary-fg shadow-fab transition duration-fast hover:opacity-95 active:scale-[0.98]"
      >
        <Icon name="plus" size={20} strokeWidth={2.2} />
        {t('nav.add')}
      </button>
      <ul className="mt-6 space-y-1">{MAIN.map(link)}</ul>
      <hr className="my-4 border-line" />
      <ul className="space-y-1">{SECONDARY.map(link)}</ul>
      <div className="mt-auto flex items-center justify-between gap-2 px-1 pt-4">
        <span className="text-caption font-semibold text-muted">{t('more.language')}</span>
        <LangButton onSetLang={onSetLang} up />
      </div>
    </nav>
  )
}
