import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Mail, ArrowRight, ArrowLeft, KeyRound } from "lucide-react";
import useAuth from "../../../hooks/useAuth";
import toast from "react-hot-toast";

const PassRecoverPage = () => {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const { resetPassword } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm();

  const onSubmitEmail = async (data) => {
    try {
      await resetPassword(data.email);
      setEmail(data.email);
      toast.success("Password reset email sent!");
      setStep(2);
    } catch (err) {
      toast.error(err?.message || "Failed to send reset link. Check the email address.");
    }
  };

  const handleResendCode = async () => {
    if (!email) return;
    try {
      await resetPassword(email);
      toast.success("Password reset email resent!");
    } catch {
      toast.error("Please wait before requesting another reset email.");
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4 relative">
      <title>Style Decor | Recover Password</title>
      <div className="absolute inset-0 backdrop-blur-sm bg-black/10" />

      <div className="w-full max-w-md p-8 md:p-10 rounded-3xl shadow-2xl bg-white/10 border border-white/20 relative z-10">
        <div className="absolute inset-0 bg-white/5 rounded-3xl" />

        <div className="relative z-10">
          {step === 1 && (
            <>
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-sky-500/20 backdrop-blur-sm mb-4">
                  <Mail className="w-8 h-8 text-sky-300" />
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-white mb-2">
                  Forgot Password?
                </h2>
                <p className="text-white/80 text-sm md:text-base">
                  No worries! Enter your email and we&apos;ll send you a Firebase reset link
                </p>
              </div>

              <form onSubmit={handleSubmit(onSubmitEmail)} className="space-y-5">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-white/90 mb-2">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/50" />
                    <input
                      type="email"
                      id="email"
                      {...register("email", {
                        required: "Email is required",
                        pattern: {
                          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                          message: "Invalid email address",
                        },
                      })}
                      placeholder="your.email@example.com"
                      className={`w-full pl-12 pr-4 py-3.5 rounded-xl bg-white/10 border ${
                        errors.email ? "border-red-400" : "border-white/20"
                      } text-white placeholder-white/50 focus:ring-2 focus:ring-sky-300`}
                    />
                  </div>
                  {errors.email && (
                    <p className="mt-1.5 text-sm text-red-300">{errors.email.message}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-semibold text-lg shadow-lg hover:from-sky-600 hover:to-blue-700 disabled:opacity-50 transition-all duration-300 flex items-center justify-center gap-2 group"
                >
                  {isSubmitting ? "Sending..." : "Send Reset Link"}
                  {!isSubmitting && (
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  )}
                </button>
              </form>

              <div className="mt-8 text-center">
                <Link
                  to="/auth/login"
                  className="inline-flex items-center gap-2 text-sky-300 hover:text-sky-100 transition duration-300 font-medium text-sm"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to Login
                </Link>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-purple-500/20 backdrop-blur-sm mb-4">
                  <KeyRound className="w-8 h-8 text-purple-300" />
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-white mb-2">
                  Check Your Email
                </h2>
                <p className="text-white/80 text-sm md:text-base mb-2">
                  We&apos;ve sent a password reset link to
                </p>
                <p className="text-sky-300 font-semibold text-sm md:text-base">{email}</p>
              </div>

              <div className="bg-sky-500/10 border border-sky-400/30 rounded-xl p-4 mb-6">
                <p className="text-white/90 text-sm leading-relaxed">
                  Click the link in your email to set a new password, then return to log in.
                </p>
              </div>

              <button
                type="button"
                onClick={handleResendCode}
                className="w-full py-3.5 rounded-xl bg-white/10 border border-white/20 text-white font-semibold hover:bg-white/20 transition-all duration-300 flex items-center justify-center gap-2"
              >
                <Mail className="w-5 h-5" />
                Resend Reset Email
              </button>

              <div className="mt-6 flex justify-between items-center text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    reset();
                  }}
                  className="inline-flex items-center gap-2 text-sky-300 hover:text-sky-100 font-medium"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Try another email
                </button>
                <Link to="/auth/login" className="text-white font-semibold hover:underline">
                  Return to Login →
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PassRecoverPage;
