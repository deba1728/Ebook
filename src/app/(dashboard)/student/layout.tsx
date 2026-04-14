import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.role !== "STUDENT") {
    if (session.user.role === "ADMIN" || session.user.role === "LIBRARIAN") {
      redirect("/admin");
    }
    if (session.user.role === "PROVIDER") {
      redirect("/provider");
    }
    redirect("/login");
  }

  return <>{children}</>;
}
