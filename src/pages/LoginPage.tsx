import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, ShoppingCart, Leaf } from 'lucide-react'
import { useAuthStore } from '@/hooks/useAuth'
import { Button } from '@/components/ui'
import toast from 'react-hot-toast'

const schema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})
type FormData = z.infer<typeof schema>

export function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuthStore()
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setIsLoading(true)
    const { error } = await login(data.email, data.password)
    setIsLoading(false)
    if (error) {
      toast.error(error)
    } else {
      navigate('/dashboard')
    }
  }

  return (
    <div className="login-bg min-h-screen flex">
      {/* Left panel - branding */}
      <div className="hidden lg:flex flex-col justify-between w-[45%] bg-brand-dark p-12 relative overflow-hidden">
        {/* Background decorative elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full opacity-10"
            style={{ background: 'radial-gradient(circle, #5BA829, transparent)' }} />
          <div className="absolute -bottom-20 -left-20 w-80 h-80 rounded-full opacity-10"
            style={{ background: 'radial-gradient(circle, #F5A02A, transparent)' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full opacity-5"
            style={{ background: 'radial-gradient(circle, #5BA829, transparent)' }} />
        </div>

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 bg-brand-logo rounded-xl flex items-center justify-center">
            <ShoppingCart size={20} className="text-white" />
          </div>
          <div>
            <p className="font-display text-white font-bold text-base leading-none">Fresh Fruits Company</p>
            <p className="text-white/40 text-xs">Purchase Management System</p>
          </div>
        </div>

        {/* Centre content */}
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-8">
            <Leaf size={20} className="text-brand-logo" />
            <span className="text-brand-logo text-sm font-semibold tracking-wide uppercase">Established 1979</span>
          </div>
          <h1 className="font-display text-4xl font-bold text-white leading-tight mb-4">
            Streamlined<br />
            <span style={{ color: '#5BA829' }}>Procurement</span><br />
            for FFC
          </h1>
          <p className="text-white/50 text-base leading-relaxed max-w-sm">
            From purchase requests to delivery acknowledgement — manage your entire procurement workflow in one place.
          </p>

          {/* Feature list */}
          <div className="mt-10 space-y-4">
            {[
              'Multi-level approval workflow',
              'Quotation comparison & vendor management',
              'Purchase order generation & tracking',
              'Real-time delivery status updates',
            ].map(feature => (
              <div key={feature} className="flex items-center gap-3">
                <div className="w-5 h-5 bg-brand-logo/20 rounded-full flex items-center justify-center flex-shrink-0">
                  <div className="w-2 h-2 bg-brand-logo rounded-full" />
                </div>
                <span className="text-white/70 text-sm">{feature}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom */}
        <div className="relative z-10">
          <p className="text-white/25 text-xs">© {new Date().getFullYear()} Fresh Fruits Company. All rights reserved.</p>
        </div>
      </div>

      {/* Right panel - form */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-10 lg:hidden">
            <div className="w-9 h-9 bg-brand-logo rounded-xl flex items-center justify-center">
              <ShoppingCart size={18} className="text-white" />
            </div>
            <div>
              <p className="font-display text-brand-dark font-bold text-sm">Fresh Fruits Company</p>
              <p className="text-brand-muted text-xs">Purchase Management System</p>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="font-display text-3xl font-bold text-brand-dark">Welcome back</h2>
            <p className="text-brand-muted mt-2 text-sm">Sign in with your FFC account credentials</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Email */}
            <div>
              <label className="form-label">Email Address <span className="text-red-500">*</span></label>
              <input
                {...register('email')}
                type="email"
                placeholder="yourname@freshfruits.ae"
                autoComplete="email"
                className="form-input"
              />
              {errors.email && <p className="form-error">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="form-label mb-0">Password <span className="text-red-500">*</span></label>
                <a href="/forgot-password" className="text-xs text-brand-logo hover:underline font-semibold">
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="form-input pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-dark"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="form-error">{errors.password.message}</p>}
            </div>

            <Button
              type="submit"
              loading={isLoading}
              className="w-full justify-center py-3 text-base"
              size="lg"
            >
              Sign In
            </Button>
          </form>

          {/* Divider */}
          <div className="mt-8 pt-6 border-t border-brand-border">
            <p className="text-xs text-brand-muted text-center">
              Having trouble signing in? Contact your IT Administrator at{' '}
              <a href="mailto:it@freshfruits.ae" className="text-brand-logo hover:underline font-semibold">
                it@freshfruits.ae
              </a>
            </p>
          </div>

          {/* Demo credentials hint */}
          <div className="mt-4 p-3 bg-brand-light rounded-xl border border-brand-border">
            <p className="text-xs text-brand-muted font-semibold mb-2 uppercase tracking-wide">Demo Credentials</p>
            <div className="space-y-1 text-xs text-brand-muted font-mono">
              <p>requester@ffc.ae / password123</p>
              <p>manager@ffc.ae / password123</p>
              <p>purchexec@ffc.ae / password123</p>
              <p>purchdept@ffc.ae / password123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
