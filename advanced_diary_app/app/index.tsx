import { Redirect } from "expo-router";
import CLoading from "../components/CLoading";
import { useAuthContext } from "../context/AuthContext";

export default function Index() {
  const { token, loading, authenticating } = useAuthContext();

  if (loading || authenticating) return <CLoading />;

  return <Redirect href={token ? "/home" : "/signin"} />;
}
