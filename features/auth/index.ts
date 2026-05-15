// Components
export {
  AuthCard,
  AuthHydrator,
  LoginDemoAccountsNote,
  LoginForm,
  RegisterForm,
  ForgotPasswordForm,
  UserButton,
} from "./components";

// Server Actions (safe to import from Client Components)
export { loginAction, registerAction, logoutAction } from "./actions";

// Server-only helpers (Server Components) live in `./server`:
//   import { getCurrentUser } from "@/features/auth/server";

// Hooks
export { useAuth, useCurrentUser } from "./hooks";

// Types
export type {
  User,
  AccessLevel,
  AuthSession,
  LoginInput,
  RegisterInput,
  ForgotPasswordInput,
  ActionResult,
  ActionSuccess,
  ActionFailure,
} from "./types";

// Schemas
export {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  type LoginFormData,
  type RegisterFormData,
  type ForgotPasswordFormData,
} from "./validations";
