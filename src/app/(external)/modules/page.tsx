import ModulesPage from "./modules-page"
import { pageMetadata } from "@/lib/site"

export const metadata = pageMetadata({
  path: "/modules",
  title: "Modules: fees, attendance, academics, exams and more",
  description:
    "Explore SchoolBase one module at a time: fees, attendance, virtual classrooms and meetings, academics, exams, users, communication, and devices for NFC and face check-in.",
})

export default function Page() {
  return <ModulesPage />
}
