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
import { registerSchema, type RegisterFormValues } from './authSchemas'
import styles from './AuthForms.module.css'

export function RegisterPage() {
  const { register: registerUser, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  })

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  const onSubmit = async (values: RegisterFormValues) => {
    setFormError(null)
    try {
      await registerUser(values)
      navigate('/', { replace: true })
    } catch (e) {
      if (e instanceof ApiError && e.body.error === 'EMAIL_ALREADY_EXISTS') {
        setFormError('Email already registered')
        return
      }
      setFormError(e instanceof ApiError ? e.message : 'Could not create account. Try again.')
    }
  }

  return (
    <>
      <div className={styles.tabs} role="tablist">
        <Link to="/login" className={styles.tab} role="tab">
          Sign in
        </Link>
        <span className={`${styles.tab} ${styles.tabActive}`} role="tab" aria-selected>
          Create account
        </span>
      </div>
      <h1 className={styles.title}>Create your account</h1>
      <p className={styles.sub}>Track spending and chat with your assistant.</p>
      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}
      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        <Input label="Name" autoComplete="name" {...register('name')} error={errors.name?.message} />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          {...register('email')}
          error={errors.email?.message}
        />
        <PasswordInput
          label="Password"
          autoComplete="new-password"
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
              <Spinner /> Creating account…
            </>
          ) : (
            'Create account'
          )}
        </Button>
      </form>
      <p className={styles.footerLink}>
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </>
  )
}