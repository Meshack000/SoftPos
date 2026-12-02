import { redirect } from "next/navigation";

// The landing page has been retired: the splash screen introduces the product
// and then the app opens straight into sign in.
export default function Home() {
  redirect("/terminal");
}
