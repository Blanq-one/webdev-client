import SignupForm from "./SignupForm";
import { safeNextPath } from "../redirects";

export default async function Signup({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  return <SignupForm next={safeNextPath(next)} />;
}
