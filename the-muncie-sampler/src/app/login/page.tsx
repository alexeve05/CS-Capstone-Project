"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

const MIN_NAME_LENGTH = 3;
const MIN_PASSWORD_LENGTH = 8;

const inputClass =
  "w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-3 text-stone-900 focus:border-stone-900 focus:bg-white focus:outline-none transition disabled:opacity-60";
const labelClass = "mb-1.5 block text-sm font-semibold text-stone-700";
const hintClass = "text-xs";
const linkClass =
  "font-semibold text-stone-900 underline-offset-2 hover:underline cursor-pointer disabled:opacity-60";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isPending, setIsPending] = useState(false);
  const router = useRouter();
  const { data: session, isPending: sessionLoading } = authClient.useSession();

  useEffect(() => {
    if (session) router.replace("/account");
  }, [session, router]);

  const [sessionChecked, setSessionChecked] = useState(false);
  if (!sessionLoading && !sessionChecked) setSessionChecked(true);

  if (!sessionChecked || session) return null;

  const nameTooShort =
    isRegistering &&
    name.trim().length > 0 &&
    name.trim().length < MIN_NAME_LENGTH;
  const passwordTooShort =
    isRegistering &&
    password.length > 0 &&
    password.length < MIN_PASSWORD_LENGTH;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isPending) return;
    setErrorMessage("");

    if (isRegistering) {
      if (name.trim().length < MIN_NAME_LENGTH) {
        setErrorMessage(
          `Username must be at least ${MIN_NAME_LENGTH} characters.`,
        );
        return;
      }
      if (password.length < MIN_PASSWORD_LENGTH) {
        setErrorMessage(
          `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
        );
        return;
      }
    }

    setIsPending(true);

    const fetchOptions = {
      onSuccess: () => router.push("/account"),
      onError: (ctx: { error: { message?: string } }) =>
        setErrorMessage(
          ctx.error.message || "Something went wrong. Please try again.",
        ),
    };

    try {
      if (isRegistering) {
        await authClient.signUp.email({
          email,
          password,
          name: name.trim(),
          fetchOptions,
        });
      } else {
        await authClient.signIn.email({ email, password, fetchOptions });
      }
    } catch {
      setErrorMessage(
        "Couldn't reach the server. Check your connection and try again.",
      );
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="flex justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border-2 border-stone-900 bg-white p-8 sm:p-10 shadow-[0_4px_0_0_rgba(28,25,23,0.06)]">
        <h1 className="text-3xl font-extrabold tracking-tight text-stone-900">
          {isRegistering ? "Create an account" : "Log in"}
        </h1>
        <p className="mt-2 mb-8 text-stone-600">
          {isRegistering
            ? "Choose an email, username, and password."
            : "Welcome back."}
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-700"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isPending}
              className={inputClass}
            />
          </div>

          {isRegistering && (
            <div>
              <label htmlFor="name" className={labelClass}>
                Username
              </label>
              <input
                id="name"
                type="text"
                autoComplete="username"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={MIN_NAME_LENGTH}
                aria-describedby="name-hint"
                disabled={isPending}
                className={inputClass}
              />
              <p
                id="name-hint"
                className={`${hintClass} mt-1.5 ${
                  nameTooShort ? "font-medium text-red-600" : "text-stone-500"
                }`}
              >
                {nameTooShort
                  ? `Too short. Usernames need to be at least ${MIN_NAME_LENGTH} characters.`
                  : `At least ${MIN_NAME_LENGTH} characters.`}
              </p>
            </div>
          )}

          <div>
            <label htmlFor="password" className={labelClass}>
              Password
            </label>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isRegistering ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={isRegistering ? MIN_PASSWORD_LENGTH : undefined}
              aria-describedby={isRegistering ? "password-hint" : undefined}
              disabled={isPending}
              className={inputClass}
            />
            <div className="mt-1.5 flex items-start justify-between gap-4">
              {isRegistering ? (
                <p
                  id="password-hint"
                  className={`${hintClass} ${
                    passwordTooShort ? "font-medium text-red-600" : "text-stone-500"
                  }`}
                >
                  {passwordTooShort
                    ? `Too short. Passwords need to be at least ${MIN_PASSWORD_LENGTH} characters.`
                    : `At least ${MIN_PASSWORD_LENGTH} characters.`}
                </p>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className={`${hintClass} shrink-0 ${linkClass}`}
              >
                {showPassword ? "Hide password" : "Show password"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="mt-1 w-full rounded-xl bg-stone-900 py-3 font-semibold text-white hover:bg-stone-800 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isPending ? "Please wait" : isRegistering ? "Sign up" : "Log in"}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-stone-600">
          {isRegistering ? "Already have an account? " : "New user? "}
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              setIsRegistering(!isRegistering);
              setErrorMessage("");
            }}
            className={linkClass}
          >
            {isRegistering ? "Log in" : "Create an account"}
          </button>
        </p>
      </div>
    </div>
  );
}
