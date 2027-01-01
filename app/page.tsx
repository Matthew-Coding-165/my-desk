import { redirect } from "next/navigation";

/** The whole app is the Desk page — the root address just opens it. */
export default function HomePage() {
  redirect("/desk");
}
