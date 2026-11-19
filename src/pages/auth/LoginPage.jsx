import { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { Eye, EyeOff, Loader2, AlertCircle } from "lucide-react";
import leafLogo from "../../assets/Parivartan-Leaf.png";
import { BASE_URL } from "../../constants/config";

function LoginPage({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    const rememberedEmail = localStorage.getItem("rememberedEmail");
    if (rememberedEmail) {
      setEmail(rememberedEmail);
      setRememberMe(true);
    }
  }, []);

  const isFormValid = email.trim().length > 0 && password.length > 0;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isFormValid || isLoading) return;

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`${BASE_URL}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();

      if (res.ok) {
        if (rememberMe) {
          localStorage.setItem("rememberedEmail", email.trim());
        } else {
          localStorage.removeItem("rememberedEmail");
        }
        toast.success("Login successful!");
        onLogin(data);
      } else {
        const errorMsg = data.message || "Invalid Email or Password";
        toast.error(errorMsg);
        setError(errorMsg);
      }
    } catch {
      const errorMsg = "Server connection error. Please try again.";
      toast.error(errorMsg);
      setError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-white flex items-center justify-center p-4 sm:p-6 select-none">
      {/* Centered Login Card */}
      <div className="relative w-full max-w-[440px] bg-white rounded-[24px] sm:rounded-[28px] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.08)] border border-slate-200/80 p-7 sm:p-9 overflow-hidden animate-fade-in">
        {/* Light Green Grid Pattern Background (Reduced Opacity) */}
        <div
          className="absolute inset-0 pointer-events-none z-0 opacity-40"
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(86, 184, 47, 0.15) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(86, 184, 47, 0.15) 1px, transparent 1px)
            `,
            backgroundSize: "36px 36px",
          }}
        />

        {/* Ambient subtle light green glow in background */}
        <div className="absolute -top-[20%] -right-[20%] w-[60%] h-[60%] bg-[#56b82f]/5 rounded-full blur-3xl pointer-events-none z-0" />
        <div className="absolute -bottom-[20%] -left-[20%] w-[60%] h-[60%] bg-[#56b82f]/5 rounded-full blur-3xl pointer-events-none z-0" />

        {/* Card Content */}
        <div className="relative z-10">
          {/* Parivartan Leaf Logo */}
          <div className="flex justify-center mb-4 sm:mb-5">
            <img
              src={leafLogo}
              alt="Parivartan Leaf"
              className="w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 max-w-full object-contain drop-shadow-sm transition-transform duration-300 hover:scale-105"
            />
          </div>

          {/* Header Titles */}
          <div className="text-center mb-6">
            <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#19273c] tracking-tight">
              Log in to your account
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-500 font-normal">
              Welcome back! Please enter your details.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div className="space-y-1.5">
              <label className="block text-xs sm:text-sm font-semibold text-slate-700">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full px-3.5 py-2.5 sm:py-3 rounded-lg border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#56b82f]/20 focus:border-[#56b82f] transition-all bg-white shadow-xs"
              />
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="block text-xs sm:text-sm font-semibold text-slate-700">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-3.5 pr-11 py-2.5 sm:py-3 rounded-lg border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#56b82f]/20 focus:border-[#56b82f] transition-all bg-white shadow-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Remember for 30 days */}
            <div className="flex items-center justify-between pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer select-none group">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#56b82f] focus:ring-[#56b82f] cursor-pointer accent-[#56b82f]"
                />
                <span className="text-xs sm:text-sm text-slate-600 group-hover:text-slate-800 transition-colors">
                  Remember for 30 days
                </span>
              </label>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-100 flex items-center gap-2 text-rose-600 text-xs sm:text-sm animate-fade-in">
                <AlertCircle size={16} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Sign in Button */}
            <div className="pt-1.5">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-lg bg-[#56b82f] hover:bg-[#4ba827] active:bg-[#439623] text-white font-semibold text-sm sm:text-base shadow-sm hover:shadow transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign in</span>
                )}
              </button>
            </div>
          </form>

          {/* Copyright Footer */}
          <div className="text-center pt-6 text-[11px] sm:text-xs text-slate-500 font-normal">
            © Parivartan Software & Multimedia Pvt. Ltd.
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;