'use client'

// Sign-in form: email + password via NextAuth (checked against user_catalog), plus the configured OAuth providers
import { signIn } from 'next-auth/react'
import { useState, useEffect } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Loader2, LogIn, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { FcGoogle } from 'react-icons/fc'
import { FaGithub, FaDiscord, FaApple, FaSlack, FaTwitter } from 'react-icons/fa'
import { useEmailSettingsStore } from '@/features/email-settings/store'
import { AuthProviderConfig } from '@/features/email-settings/types'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/password-input'

// Login only checks that fields are filled; length rules apply at sign-up, so older accounts can still log in
const formSchema = z.object({
  email: z.email({
    error: (iss) => (iss.input === '' ? 'Please enter your email.' : undefined),
  }),
  password: z.string().min(1, 'Please enter your password.'),
})

// Messages for NextAuth error codes (same message for wrong email or wrong password)
const LOGIN_ERRORS: Record<string, string> = {
  CredentialsSignin: 'Wrong email or password.',
  LoginUnavailable: 'Login is not available right now. Please try again shortly.',
}

interface UserAuthFormProps extends React.HTMLAttributes<HTMLFormElement> {
  redirectTo?: string
}

export function UserAuthForm({
  className,
  redirectTo,
  ...props
}: UserAuthFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [activeLoadingProvider, setActiveLoadingProvider] = useState<string | null>(null)
  const searchParams = useSearchParams()
  const emailParam = searchParams ? searchParams.get('email') || '' : ''

  const [mounted, setMounted] = useState(false)
  const { config } = useEmailSettingsStore()

  useEffect(() => {
    setMounted(true)
  }, [])

  const authProviders = config?.authProviders || []
  const activeProviders = mounted ? authProviders.filter((p) => p.isEnabled) : []

  // Persist the intended redirect in sessionStorage as a reliable fallback
  useEffect(() => {
    if (typeof window !== 'undefined' && redirectTo && redirectTo !== '/') {
      sessionStorage.setItem('post_login_redirect', redirectTo)
    }
  }, [redirectTo])

  const renderProviderIcon = (provider: { name: string; iconUrl?: string }) => {
    if (provider.iconUrl) {
      return (
        <img
          src={provider.iconUrl}
          alt={provider.name}
          className='h-4 w-4 object-contain shrink-0 rounded-xs'
        />
      )
    }
    const lower = provider.name.toLowerCase()
    if (lower.includes('google')) return <FcGoogle className='h-4 w-4 shrink-0' />
    if (lower.includes('github')) return <FaGithub className='h-4 w-4 shrink-0' />
    if (lower.includes('discord')) return <FaDiscord className='h-4 w-4 shrink-0 text-[#5865F2]' />
    if (lower.includes('apple')) return <FaApple className='h-4 w-4 shrink-0' />
    if (lower.includes('slack')) return <FaSlack className='h-4 w-4 shrink-0' />
    if (lower.includes('twitter') || lower.includes('x'))
      return <FaTwitter className='h-4 w-4 shrink-0 text-[#1DA1F2]' />
    return <ShieldCheck className='h-4 w-4 shrink-0 text-sky-500' />
  }

  const handleProviderLogin = async (
    provider: AuthProviderConfig | { name: string; preset?: string }
  ) => {
    const providerPreset =
      ('preset' in provider && provider.preset)
        ? provider.preset
        : provider.name.toLowerCase()

    const oauthProvider = providerPreset.includes('github')
      ? 'github'
      : providerPreset.includes('discord')
      ? 'discord'
      : providerPreset.includes('apple')
      ? 'apple'
      : providerPreset.includes('slack')
      ? 'slack'
      : providerPreset.includes('twitter')
      ? 'twitter'
      : providerPreset.includes('google')
      ? 'google'
      : providerPreset

    setActiveLoadingProvider(provider.name)
    try {
      const redirectValue = redirectTo || '/'
      const targetUrl = redirectValue && redirectValue !== '/' ? redirectValue : '/'

      if (oauthProvider === 'github') {
        const authProviderObj = provider as AuthProviderConfig
        const clientId = authProviderObj.clientId
        const clientSecret = authProviderObj.clientSecret

        if (clientId) {
          if (typeof window !== 'undefined' && clientSecret) {
            document.cookie = `auth_custom_github=${encodeURIComponent(
              JSON.stringify({ clientId, clientSecret })
            )}; path=/; max-age=600; SameSite=Lax`
          }

          const redirectUri = `${window.location.origin}/api/auth/callback/github`
          const githubAuthUrl = `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(
            clientId
          )}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=read:user,user:email&state=${encodeURIComponent(
            targetUrl
          )}`

          window.location.href = githubAuthUrl
          return
        }
      }

      if (oauthProvider === 'google') {
        await signIn('google', {
          callbackUrl: targetUrl,
        })
      } else {
        await signIn(oauthProvider, { callbackUrl: targetUrl })
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : `${provider.name} sign in failed. Please try again.`
      console.error(`[DEBUG client] handleProviderLogin failed for ${provider.name}:`, err)
      toast.error(message)
    } finally {
      setActiveLoadingProvider(null)
    }
  }

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: emailParam,
      password: '',
    },
  })

  async function onSubmit(data: z.infer<typeof formSchema>) {
    setIsLoading(true)

    try {
      const storedRedirect =
        typeof window !== 'undefined' ? sessionStorage.getItem('post_login_redirect') : null
      const destination = redirectTo || storedRedirect || '/'

      const res = await signIn('credentials', {
        email: data.email.trim(),
        password: data.password,
        redirect: false,
        callbackUrl: destination,
      })

      if (!res || res.error) {
        toast.error(LOGIN_ERRORS[res?.error ?? ''] || 'Sign in failed. Please try again.')
        return
      }

      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('post_login_redirect')
      }
      toast.success(`Welcome back, ${data.email.trim()}!`)
      // Full reload so every part of the app picks up the new session (same as Google login)
      window.location.assign(res.url || destination)
    } catch (err: unknown) {
      console.error('Sign in error:', err instanceof Error ? err.message : err)
      toast.error('Sign in failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn('grid gap-3', className)}
        {...props}
      >
        <FormField
          control={form.control}
          name='email'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input placeholder='name@example.com' autoComplete='email' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='password'
          render={({ field }) => (
            <FormItem className='relative'>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <PasswordInput placeholder='********' autoComplete='current-password' {...field} />
              </FormControl>
              <FormMessage />
              <Link
                href='/forgot-password'
                className='absolute inset-e-0 -top-0.5 text-sm font-medium text-muted-foreground hover:opacity-75'
              >
                Forgot password?
              </Link>
            </FormItem>
          )}
        />
        <Button className='mt-2' disabled={isLoading || activeLoadingProvider !== null}>
          {isLoading ? <Loader2 className='animate-spin' /> : <LogIn />}
          Sign in
        </Button>

        <div className='relative my-2'>
          <div className='absolute inset-0 flex items-center'>
            <span className='w-full border-t' />
          </div>
          <div className='relative flex justify-center text-xs uppercase'>
            <span className='bg-background px-2 text-muted-foreground'>
              Or continue with
            </span>
          </div>
        </div>

        {/* Dynamic Auth Providers configured in App Settings */}
        <div className='space-y-2'>
          {activeProviders.length > 0 ? (
            activeProviders.map((provider) => (
              <Button
                key={provider.id}
                variant='outline'
                type='button'
                className='w-full'
                disabled={isLoading || activeLoadingProvider !== null}
                onClick={() => handleProviderLogin(provider)}
              >
                {activeLoadingProvider === provider.name ? (
                  <Loader2 className='h-4 w-4 animate-spin' />
                ) : (
                  renderProviderIcon(provider)
                )}
                Continue with {provider.name}
              </Button>
            ))
          ) : (
            <Button
              variant='outline'
              type='button'
              className='w-full'
              disabled={isLoading || activeLoadingProvider !== null}
              onClick={() => handleProviderLogin({ name: 'Google', preset: 'google' })}
            >
              {activeLoadingProvider === 'Google' ? (
                <Loader2 className='h-4 w-4 animate-spin' />
              ) : (
                <FcGoogle className='h-4 w-4' />
              )}
              Continue with Google
            </Button>
          )}
        </div>
      </form>
    </Form>
  )
}