import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { ApiError } from '../../api/client'
import { Button } from '../../components/Button'
import { Input } from '../../components/Input'
import { PasswordInput } from '../../components/PasswordInput'
import { Spinner } from '../../components/Spinner'
import { loginSchema, type LoginFormValues } from './authSchemas'
import styles from './AuthForms.module.css'

export function LoginPage() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null)
    try {
      await login(values)
      navigate('/', { replace: true })
    } catch (e) {
      if (e instanceof ApiError && e.body.error === 'INVALID_CREDENTIALS') {
        setFormError('Incorrect email or password')
        return
      }
      setFormError(e instanceof ApiError ? e.message : 'Could not sign in. Try again.')
    }
  }

  return (
    <>
      <div className={styles.tabs} role="tablist">
        <span className={`${styles.tab} ${styles.tabActive}`} role="tab" aria-selected>
          Sign in
        </span>
        <Link to="/register" className={styles.tab} role="tab">
          Create account
        </Link>
      </div>
      <h1 className={styles.title}>Welcome back</h1>
      <p className={styles.sub}>Sign in to manage your expenses.</p>
      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}
      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          {...register('email')}
          error={errors.email?.message}
        />
        <PasswordInput
          label="Password"
          autoComplete="current-password"
          {...register('password')}
          error={errors.password?.message}
        />
        <Button
          type="submit"
          variant="primary"
          disabled={isSubmitting}
          className={styles.submitBtn}
        >
          {isSubmitting ? (
            <>
              <Spinner /> Signing in…
            </>
          ) : (
            'Sign in'
          )}
        </Button>
      </form>
    </>
  )
}