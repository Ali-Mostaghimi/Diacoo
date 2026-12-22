import { messages, useI18n } from '../i18n'
import { syncReminders } from '../lib/diacooNative'
import { accountApi } from '../lib/trackingApi'
import { useAppStore, type Language } from '../store/useAppStore'
import { Icon } from './Icon'

const labels: Record<Language, string> = { fa: 'فارسی', en: 'English' }

/** Switches the interface language and saves it to the account when signed in. */
export function useChangeLanguage() {
  const setLanguage = useAppStore((state) => state.setLanguage)
  return async (language: Language) => {
    setLanguage(language)
    const { user, setUser } = useAppStore.getState()
    if (!user) return
    const profile = { ...user.profile, language }
    setUser({ ...user, profile })
    syncReminders(profile, messages[language])
    try {
      await accountApi.updateProfile({ language })
    } catch {
      // The choice still applies on this device; it syncs on the next change.
    }
  }
}

export function LanguageToggle() {
  const { language } = useI18n()
  const changeLanguage = useChangeLanguage()
  const other: Language = language === 'fa' ? 'en' : 'fa'
  return (
    <button className="language-toggle" type="button" lang={other} onClick={() => changeLanguage(other)}>
      <Icon name="globe" size={17} />
      {labels[other]}
    </button>
  )
}

export function LanguageSegmented() {
  const { language } = useI18n()
  const changeLanguage = useChangeLanguage()
  return (
    <div className="segmented" role="radiogroup">
      {(Object.keys(labels) as Language[]).map((option) => (
        <button
          key={option}
          className={language === option ? 'active' : ''}
          type="button"
          role="radio"
          aria-checked={language === option}
          lang={option}
          onClick={() => changeLanguage(option)}
        >
          {labels[option]}
        </button>
      ))}
    </div>
  )
}
