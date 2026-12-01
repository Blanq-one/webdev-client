import SigninForm from "./SigninForm";
import { safeNextPath } from "../redirects";

export default async function Signin({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  return <SigninForm next={safeNextPath(next)} />;
}
