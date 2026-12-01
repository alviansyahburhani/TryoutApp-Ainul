import { redirect } from "next/navigation";

export default function RedirectToUnifiedChatPage() {
  redirect("/dashboard/chat");
}
