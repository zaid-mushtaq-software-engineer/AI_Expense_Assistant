import { Outlet } from 'react-router-dom'
import { ThemeToggle } from '../components/ThemeToggle'
import { IconLogo } from '../components/icons/Icons'
import styles from './AuthLayout.module.css'

export function AuthLayout() {
  return (
    <div className={styles.wrap}>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.brand}>
            <span className={styles.logo} aria-hidden>
              <IconLogo size={20} />
            </span>
            Expense Assistant
          </div>
          <div>
            <h2>Spending clarity, powered by AI.</h2>
            <p>
              Log expenses in plain language, see where your money goes, and ask questions about your
              real data—not guesses.
            </p>
            <div className={styles.chat}>
              <div className={`${styles.bubble} ${styles.bubbleU}`}>How much did I spend on food this month?</div>
              <div className={styles.bubble}>
                You spent ₹12,450 on Food across 18 transactions in November.
              </div>
            </div>
          </div>
        </div>
        <div className={styles.footnote}>Your records are private to your account.</div>
      </section>
      <section className={styles.formPane}>
        <div className={styles.box}>
          <Outlet />
          <div className={styles.themeRow}>
            <ThemeToggle />
          </div>
        </div>
      </section>
    </div>
  )
}