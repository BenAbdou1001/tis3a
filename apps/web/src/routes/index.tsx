import { Link, createFileRoute } from '@tanstack/react-router'
import { BrandMark } from '@/shared/components/common/BrandMark'

export const Route = createFileRoute('/')({ component: Landing })

function Landing() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6 text-center">
      <BrandMark className="size-24" title="تسعة" />
      <h1 className="header-lg">تسعة</h1>
      <p className="paragraph-lg text-muted-foreground">مُتّسَعٌ لما يهمّ.</p>
      <p className="font-num paragraph-xs tracking-[0.3em] text-muted-foreground">
        TIS3A — MAKE ROOM FOR WHAT MATTERS
      </p>
      <Link
        to="/dashboard"
        className="rounded-md bg-primary px-5 py-2 text-primary-foreground"
      >
        لوحة التحكم
      </Link>
    </main>
  )
}
