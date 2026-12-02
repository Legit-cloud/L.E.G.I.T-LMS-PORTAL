import Link from "next/link";
import Logo from "@/components/Logo";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-5 py-10">
      <div className="text-2xl">
        <Logo />
      </div>
      <h1 className="mt-6">L.E.G.I.T Innovation Hub LMS Portal</h1>
      <p className="mt-2 text-n700">Set the exam. Share the link. Scores in seconds.</p>
      <div className="card mt-8 p-5">
        <h3>Students</h3>
        <p className="mt-1 text-sm">
          Open the exam link your instructor shared with you. You will need your full name and your
          registration number (for example LEGIT-S3-148).
        </p>
      </div>
      <div className="mt-4">
        <Link href="/admin/login" className="btn-secondary">
          Administrator sign in
        </Link>
      </div>
    </main>
  );
}
