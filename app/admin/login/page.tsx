import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin/auth";
import LoginForm, { LoginFormView } from "./LoginForm";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ visualState?: string }>;
}) {
  if (process.env.NODE_ENV === "development") {
    const { visualState } = await searchParams;
    if (visualState === "error" || visualState === "loading") {
      return (
        <LoginFormView
          action="#visual-review-only"
          pending={visualState === "loading"}
          state={{ error: visualState === "error" ? "Credenciales inválidas." : "" }}
        />
      );
    }
  }
  if (await getAdminSession()) redirect("/admin");
  return <LoginForm />;
}
