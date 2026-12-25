import { LoginForm } from "@/components/login-form";
import { getDemoPasscode, isAuthConfigured, type Role } from "@/lib/auth/session";

export function AdminLogin({ role }: { role: Role | null }) {
  return (
    <LoginForm
      title="Yönetici girişi"
      notice={
        role === "staff"
          ? "Barista olarak giriş yaptın. Bu sayfa için yönetici şifresi gerekir."
          : undefined
      }
      demoPasscode={getDemoPasscode("admin")}
      isConfigured={isAuthConfigured()}
    />
  );
}
