import Footer from "@/components/Footer"
import Navbar from "@/components/Navbar"

export default function ExternalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="pt-20">{children}</main>
      <Footer />
    </>
  )
}
