import { signOut } from "@/auth";

export function SignOutButton() {
  return (
    <form
      action={async () => {
        "use server";
        await signOut({ redirectTo: "/login" });
      }}
    >
      <button
        type="submit"
        className="cursor-pointer rounded-xl bg-[#072c4d] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#04182b]"
      >
        Keluar
      </button>
    </form>
  );
}
